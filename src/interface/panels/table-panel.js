/**
 * Módulo 3 — Tabela de Transições: states × symbols, editable cell by cell. It
 * is the keyboard-complete twin of the diagram (cap. 13 and 16).
 */
import { transitionTable } from '../../math/formal.js';
import { html, render } from '../html.js';
import { icon } from '../icons.js';
import { linkKeyForPair, linkKeyForState, nameHtml, nameText, symbolHtml } from '../notation.js';

export function createTablePanel(card, { commands }) {
  const body = card.querySelector('[data-panel-body]');

  card.addEventListener('change', (event) => {
    const select = event.target.closest('select[data-from]');
    if (!select) return;
    commands.setTransition(select.dataset.from, select.dataset.symbol, select.value || null);
  });

  card.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    if (button.dataset.action === 'select-state') {
      commands.select({ kind: 'state', id: button.dataset.id });
    }
    if (button.dataset.action === 'add-state') commands.addState();
  });

  return {
    render(context) {
      render(body, tableView(context));
    },
  };
}

function tableView({ model, ui, simulating, config, analysis }) {
  if (model.states.length === 0 || model.alphabet.length === 0) {
    return html`<div class="panel-empty">
      ${icon('table')}
      <p>A tabela δ aparece quando <span class="math">Q</span> e <span class="math">Σ</span> tiverem elementos.</p>
      ${simulating ? '' : html`<button type="button" class="button small" data-action="add-state">${icon('plus')} Adicionar estado</button>`}
    </div>`;
  }

  const table = transitionTable(model);
  const step = simulating ? config.lastStep : null;
  const selectedState = ui.selection?.kind === 'state' ? ui.selection.id : null;

  return html`<table class="delta-table">
      <caption class="sr-only">Tabela de transições δ: cada linha é um estado de Q e cada coluna um símbolo de Σ.</caption>
      <thead>
        <tr>
          <th scope="col" class="corner">Estado \\ Símbolo</th>
          ${table.symbols.map((symbol) => html`<th scope="col">${symbolHtml(symbol)}</th>`)}
        </tr>
      </thead>
      <tbody>
        ${table.rows.map((row) => {
          const id = row.state.id;
          const rowClasses = [
            simulating && config.current === id && 'is-current-row',
            !simulating && selectedState === id && 'is-selected-row',
          ];
          const traits = [row.initial && 'inicial', row.final && 'final'].filter(Boolean);
          return html`<tr class="${rowClasses.filter(Boolean).join(' ')}">
            <th scope="row">
              <button type="button" class="row-head" data-action="select-state" data-id="${id}"
                data-link="${linkKeyForState(id)}" data-focus-key="row:${id}"
                aria-label="Selecionar ${nameText(row.state.name)}${traits.length ? ` (${traits.join(', ')})` : ''}">
                <span class="row-markers" aria-hidden="true">${row.initial ? '→' : ''}${row.final ? '*' : ''}</span>
                ${nameHtml(row.state.name)}
              </button>
            </th>
            ${row.cells.map((cell) => {
              const current = step && step.from === id && step.symbol === cell.symbol;
              const cellClasses = [!cell.target && 'is-missing', current && 'is-current-cell'];
              return html`<td class="${cellClasses.filter(Boolean).join(' ')}" data-link="${linkKeyForPair(id, cell.symbol)}">
                ${simulating ? cellText(cell) : cellSelect(model, id, cell)}
              </td>`;
            })}
          </tr>`;
        })}
      </tbody>
    </table>
    <p class="table-legend">
      <span><b>→</b> estado inicial</span><span><b>*</b> estado final</span><span><b>—</b> indefinida</span>
      <span class="legend-count">${analysis.definedCount} de ${analysis.pairCount} pares de Q × Σ definidos</span>
    </p>`;
}

function cellSelect(model, stateId, cell) {
  const state = model.states.find((item) => item.id === stateId);
  return html`<select class="cell-select" data-from="${stateId}" data-symbol="${cell.symbol}"
    data-focus-key="cell:${stateId}:${cell.symbol}" aria-label="δ(${nameText(state.name)}, ${cell.symbol})">
    <option value="" ${cell.target ? '' : 'selected'}>—</option>
    ${model.states.map(
      (option) =>
        html`<option value="${option.id}" ${cell.target?.id === option.id ? 'selected' : ''}>${nameText(option.name)}</option>`,
    )}
  </select>`;
}

function cellText(cell) {
  return html`<span class="cell-value">${cell.target ? nameHtml(cell.target.name) : '—'}</span>`;
}
