import { expect, test } from '@playwright/test';

const tableCell = (page, label) => page.locator('[data-card="table"]').getByLabel(label);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

async function centerOf(locator) {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function dragBetween(page, from, to) {
  const start = await centerOf(from);
  const end = await centerOf(to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move((start.x + end.x) / 2, (start.y + end.y) / 2, { steps: 5 });
  await page.mouse.move(end.x, end.y, { steps: 5 });
  await page.mouse.up();
}

test('builds a DFA from scratch with every view in sync and simulates it', async ({ page }) => {
  await page.getByRole('button', { name: 'Criar autômato' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Criar autômato' });
  await dialog.getByLabel('Nome do projeto').fill('Começa com a');
  await dialog.getByLabel(/Alfabeto/).fill('a, b');
  await dialog.getByRole('button', { name: 'Criar e abrir' }).click();
  await expect(page).toHaveURL(/#\/laboratorio/);

  // Q: one state from the empty-canvas button (it becomes q0), one by double click.
  await page.locator('.canvas-empty').getByRole('button', { name: 'Adicionar estado' }).click();
  const canvas = page.locator('svg.diagram');
  const box = await canvas.boundingBox();
  await page.mouse.dblclick(box.x + box.width * 0.7, box.y + box.height * 0.55);
  const q0 = page.locator('[data-state-id="s1"]');
  const q1 = page.locator('[data-state-id="s2"]');
  await expect(q0).toHaveAttribute('aria-label', 'Estado q₀, inicial');
  await expect(q1).toBeVisible();

  // δ: drag q0 → q1 with the transition tool and pick the symbol with the keyboard.
  await page.keyboard.press('Escape');
  await page.keyboard.press('t');
  await dragBetween(page, q0, q1);
  const picker = page.getByRole('dialog', { name: /Nova transição/ });
  await expect(picker).toBeVisible();
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  await expect(tableCell(page, 'δ(q₀, a)')).toHaveValue('s2');

  // F: select q1 and mark it final in the properties panel.
  await page.keyboard.press('v');
  await q1.click();
  await page.getByLabel(/Estado final/).check();
  await expect(q1).toHaveAttribute('aria-label', /final/);

  // The table edits δ too, and the formalization follows.
  await tableCell(page, 'δ(q₁, a)').selectOption('s2');
  await tableCell(page, 'δ(q₁, b)').selectOption('s2');
  const formal = page.locator('[data-card="formal"]');
  await expect(formal).toContainText('δ(q1, a) = q1');
  await expect(formal).toContainText('parcial: 1 par sem destino');
  await expect(page.locator('[data-card="analysis"]')).toContainText('AFD incompleto');

  // Simulation: accepted, then rejected because δ(q0, b) is undefined.
  await page.getByRole('radio', { name: 'Simular' }).click();
  const input = page.getByLabel(/Cadeia de entrada/);
  await input.fill('ab');
  await page.locator('[data-sim="goToEnd"]').click();
  await expect(page.locator('.verdict')).toContainText('Cadeia aceita');
  await expect(page.locator('[data-state-id="s2"]')).toHaveAttribute('aria-label', /aceita/);

  await input.fill('ba');
  await page.locator('[data-sim="next"]').click();
  await expect(page.locator('.verdict')).toContainText('Cadeia rejeitada');
  await expect(page.locator('.verdict')).toContainText('não está definida');
  await expect(page.locator('.run-list')).toContainText('ab');
});

test('steps forward and backward through the manual example', async ({ page }) => {
  await page.getByRole('button', { name: 'Simular o exemplo do manual' }).click();
  const execution = page.locator('[data-card="execution"]');
  await expect(page.getByLabel(/Cadeia de entrada/)).toHaveValue('101');

  await page.locator('[data-sim="next"]').click();
  await page.locator('[data-sim="next"]').click();
  await expect(execution).toContainText('Passo 2 de 3');
  await expect(page.locator('.tape-cell.is-last-read')).toContainText('0');

  await page.locator('[data-sim="previous"]').click();
  await expect(execution).toContainText('Passo 1 de 3');

  await page.locator('[data-sim="goToEnd"]').click();
  await expect(execution).toContainText('Cadeia aceita');
  await expect(page.locator('.delta-table td.is-current-cell')).toHaveCount(1);
});

test('rejects input symbols outside Σ before running', async ({ page }) => {
  await page.getByRole('button', { name: 'Simular o exemplo do manual' }).click();
  await page.getByLabel(/Cadeia de entrada/).fill('1a1');

  await expect(page.locator('.input-feedback')).toContainText('não pertence a Σ');
  await expect(page.locator('[data-sim="togglePlay"]')).toBeDisabled();
  await expect(page.locator('.tape-cell.is-invalid')).toHaveCount(1);
});

test('removes a state and brings it back with undo', async ({ page }) => {
  await page.locator('.example-card').first().getByRole('button', { name: 'Editar cópia' }).click();
  await page.locator('[data-state-id="s2"]').click();
  await page.keyboard.press('Delete');
  await expect(page.locator('[data-state-id="s2"]')).toHaveCount(0);

  await page.keyboard.press('Control+z');
  await expect(page.locator('[data-state-id="s2"]')).toHaveCount(1);
  await expect(tableCell(page, 'δ(q₀, 1)')).toHaveValue('s2');
});

test('exports a project and opens the file again', async ({ page }, testInfo) => {
  await page.locator('.example-card').nth(3).getByRole('button', { name: 'Editar cópia' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar' }).click(),
  ]);
  const file = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(file);
  expect(download.suggestedFilename()).toBe('divisivel-por-3.deltalab.json');

  await page.goto('/#/');
  await page.locator('[data-file-input]').setInputFiles(file);
  await expect(page).toHaveURL(/#\/laboratorio/);
  await expect(page.getByLabel('Nome do projeto')).toHaveValue('Divisível por 3');
  await expect(page.locator('[data-state-id]')).toHaveCount(3);
});

test('opens the learning area and jumps into the simulator', async ({ page }) => {
  await page.getByRole('link', { name: 'Aprendizado' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('estruturas matemáticas');
  await page.getByRole('button', { name: 'Simular 101 passo a passo' }).click();
  await expect(page.getByLabel(/Cadeia de entrada/)).toHaveValue('101');
});

test('keeps one handler per view after navigating back and forth', async ({ page }) => {
  await page.getByRole('link', { name: 'Aprendizado' }).click();
  await page.getByRole('link', { name: 'Início' }).click();
  await page.locator('.example-card').first().getByRole('button', { name: 'Editar cópia' }).click();
  await page.getByRole('link', { name: 'DeltaLab — página inicial' }).click();
  await page.locator('.example-card').first().getByRole('button', { name: 'Editar cópia' }).click();

  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.locator('[data-state-id="s2"]').click();
  await page.keyboard.press('Delete');
  await page.locator('[data-state-id="s1"]').click();
  await page.keyboard.press('Delete');
  await page.getByRole('button', { name: 'Desfazer', exact: true }).first().click();
  await expect(page.locator('[data-state-id]')).toHaveCount(1);
});
