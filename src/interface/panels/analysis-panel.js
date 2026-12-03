/**
 * Módulo 6 — Área de Análise: cardinalities, completeness of δ, actionable
 * alerts and, while simulating, the summary of the runs.
 */
import { powerSetSize } from '../../math/formal.js';
import { html, render } from '../html.js';
import { icon } from '../icons.js';
import { deltaHtml, stateHtml, stateSetHtml, wordHtml } from '../notation.js';

export function createAnalysisPanel(card, { commands, onLoadRun, onFocusCell }) {
  const body = card.querySelector('[data-panel-body]');

  card.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action } = button.dataset;
    if (action === 'focus-cell') onFocusCell(button.dataset.state, button.dataset.symbol);
    if (action === 'select-state') commands.select({ kind: 'state', id: button.dataset.state });
    if (action === 'load-run') onLoadRun(button.dataset.input);
  });

  return {
    render(context) {
      render(body, analysisView(context));
    },
  };
}

function analysisView({ model, analysis, simulating, ui }) {
  const metrics = [
    ['|Q|', analysis.stateCount, 'estados'],
    ['|Σ|', analysis.symbolCount, 'símbolos'],
    ['|F|', analysis.finalCount, 'finais'],
    ['|Q × Σ|', analysis.pairCount, 'pares'],
    ['δ', `${analysis.definedCount}/${analysis.pairCount}`, 'definidas'],
    ['|℘(Q)|', powerSetSize(analysis.stateCount).toLocaleString('pt-BR'), 'subconjuntos'],
  ];

  return html`<dl class="metrics">
      ${metrics.map(
        ([symbol, value, label]) => html`<div class="metric">
          <dt><span class="math">${symbol}</span> <span class="metric-label">${label}</span></dt>
          <dd>${value}</dd>
        </div>`,
      )}
    </dl>
    ${completeness(analysis)}
    ${
      analysis.issues.length > 0
        ? html`<ul class="issues">${analysis.issues.map((issue) => issueView(model, issue))}</ul>`
        : ''
    }
    ${simulating ? runsView(ui.runs) : ''}`;
}

function completeness(analysis) {
  if (analysis.stateCount === 0) return '';
  return analysis.total
    ? html`<p class="status-line ok">${icon('check')}<span><b>AFD completo:</b> δ é uma função total — todo par de Q × Σ tem destino.</span></p>`
    : html`<p class="status-line warn">${icon('alert')}<span><b>AFD incompleto:</b> ${analysis.missing.length} de ${analysis.pairCount} pares sem transição.</span></p>`;
}

function issueView(model, issue) {
  const tone = issue.level === 'error' ? 'error' : 'warn';
  const iconName = issue.level === 'error' ? 'alert' : 'info';
  const content = {
    'no-states': html`<span><b>Q está vazio.</b> Um AFD precisa de ao menos um estado (Q ≠ ∅).</span>`,
    'no-alphabet': html`<span><b>Σ está vazio.</b> Adicione ao menos um símbolo de entrada.</span>`,
    'no-initial': html`<span><b>Sem estado inicial.</b> Escolha q₀ ∈ Q para poder simular.</span>`,
    'no-finals': html`<span><b>F = ∅.</b> Sem estados finais, nenhuma cadeia será aceita.</span>`,
    'missing-transitions': html`<span><b>δ parcial.</b> Ao ler um destes pares a máquina para e rejeita a cadeia:</span>
      <span class="issue-chips">${(issue.pairs ?? []).map(
        (
          pair,
        ) => html`<button type="button" class="pair-button" data-action="focus-cell" data-state="${pair.state}"
          data-symbol="${pair.symbol}" data-link="pair:${pair.state}:${pair.symbol}">${deltaHtml(model, pair.state, pair.symbol)}</button>`,
      )}</span>`,
    unreachable: html`<span><b>Estados inacessíveis</b> a partir de q₀: ${stateSetHtml(model, issue.states ?? [])}. Eles nunca participam do processamento.</span>
      <span class="issue-chips">${(issue.states ?? []).map(
        (
          id,
        ) => html`<button type="button" class="pair-button" data-action="select-state" data-state="${id}"
          data-link="state:${id}">${stateHtml(model, id)}</button>`,
      )}</span>`,
  }[issue.code];
  return html`<li class="issue ${tone}">${icon(iconName)}<div>${content}</div></li>`;
}

function runsView(runs) {
  return html`<section class="runs" aria-labelledby="runs-title">
    <h3 id="runs-title">Resumo da simulação</h3>
    ${
      runs.length === 0
        ? html`<p class="muted">Os resultados das cadeias executadas aparecem aqui.</p>`
        : html`<ul class="run-list">
          ${runs.map(
            (run) => html`<li>
              <button type="button" class="run-item ${run.accepted ? 'accepted' : 'rejected'}" data-action="load-run" data-input="${run.input}"
                aria-label="Carregar a cadeia ${run.input || 'vazia'} (${run.accepted ? 'aceita' : 'rejeitada'})">
                <span class="run-word">${wordHtml(run.input)}</span>
                <span class="run-verdict">${icon(run.accepted ? 'check' : 'close')} ${run.accepted ? 'aceita' : 'rejeitada'}</span>
              </button>
            </li>`,
          )}
        </ul>`
    }
  </section>`;
}
