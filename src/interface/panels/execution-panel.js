/**
 * Estado da Execução e Resultado Final (Tela 4): current symbol and state, the
 * transition taken, δ* on the prefix, the path, the visited states and the
 * verdict explained in words (Lógica Proposicional, cap. 8).
 */
import { findState } from '../../engine/automaton.js';
import { VERDICT_REASONS } from '../../simulator/simulator.js';
import { html, render } from '../html.js';
import { icon } from '../icons.js';
import { deltaHtml, stateHtml, stateSetHtml, symbolHtml, wordHtml } from '../notation.js';

export function createExecutionPanel(card) {
  const body = card.querySelector('[data-panel-body]');
  return {
    render(context) {
      render(body, executionView(context));
    },
  };
}

function executionView({ model, trace, config }) {
  if (!model.initial || trace.reason === VERDICT_REASONS.INVALID_SYMBOL) {
    return html`<p class="muted">Informe uma cadeia válida e use os controles da simulação para acompanhar a execução.</p>`;
  }
  const { lastStep } = config;
  const current = config.current;
  const isFinal = Boolean(findState(model, current)?.final);
  const nextSymbol = config.halted ? null : config.remaining[0];

  return html`<p class="exec-step">
      ${config.step === 0 ? 'Configuração inicial' : `Passo ${config.step} de ${config.total}`}
      ${config.total > 0 ? html`<span class="muted"> · |w| = ${trace.symbols.length}</span>` : ''}
    </p>
    <dl class="exec-grid">
      <dt>Símbolo lido</dt>
      <dd>${lastStep ? html`${symbolHtml(lastStep.symbol)} <span class="muted">(posição ${lastStep.position})</span>` : html`<span class="muted">nenhum ainda</span>`}</dd>
      <dt>Transição</dt>
      <dd class="math">${
        lastStep
          ? lastStep.to
            ? html`${stateHtml(model, lastStep.from)} → ${deltaHtml(model, lastStep.from, lastStep.symbol)} = ${stateHtml(model, lastStep.to)}`
            : html`${deltaHtml(model, lastStep.from, lastStep.symbol)} <b class="text-danger">indefinida</b>`
          : '—'
      }</dd>
      <dt>Estado atual</dt>
      <dd><span class="math state-now">${stateHtml(model, current)}</span>
        <span class="status-pill ${isFinal ? 'ok' : 'neutral'}">${stateHtml(model, current)} ${isFinal ? '∈' : '∉'} F</span></dd>
      <dt>Próximo símbolo</dt>
      <dd>${config.halted ? html`<span class="muted">máquina parada</span>` : nextSymbol ? symbolHtml(nextSymbol) : html`<span class="muted">fim da cadeia</span>`}</dd>
      <dt>Estados ativos</dt>
      <dd class="math">S = ${stateSetHtml(model, config.activeSet)}</dd>
    </dl>
    ${deltaStar(model, trace, config)}
    <h3 class="exec-heading">Caminho percorrido</h3>
    <p class="path">${pathView(model, trace, config)}</p>
    <h3 class="exec-heading">Estados visitados</h3>
    <p class="math visited">(${trace.visited.slice(0, config.halted ? config.step : config.step + 1).map((id, index) => html`${index > 0 ? ', ' : ''}${stateHtml(model, id)}`)})</p>
    ${config.finished && config.step === config.total ? verdictView(model, trace, config) : ''}`;
}

/** δ*(q0, wa) = δ(δ*(q0, w), a), with the base case δ*(q0, ε) = q0. */
function deltaStar(model, trace, config) {
  const start = stateHtml(model, model.initial);
  const prefix = config.prefix;
  if (config.step === 0) {
    return html`<div class="delta-star"><p class="math">δ*(${start}, ε) = ${start}</p>
      <p class="caption">Caso base da função de transição estendida: sem ler nada, a máquina está em q₀.</p></div>`;
  }
  const { lastStep } = config;
  const shorter = trace.symbols.slice(0, config.step - 1).join('');
  return html`<div class="delta-star">
    <p class="math">δ*(${start}, ${wordHtml(prefix)}) = δ(δ*(${start}, ${wordHtml(shorter)}), ${symbolHtml(lastStep.symbol)})
      = ${deltaHtml(model, lastStep.from, lastStep.symbol)} = ${lastStep.to ? stateHtml(model, lastStep.to) : html`<b class="text-danger">indefinida</b>`}</p>
    <p class="caption">Função de transição estendida: o prefixo lido é processado de forma recursiva, um símbolo por vez.</p>
  </div>`;
}

function pathView(model, trace, config) {
  const steps = trace.steps.slice(0, config.step);
  return html`<span class="path-state">${stateHtml(model, model.initial)}</span>${steps.map(
    (
      step,
    ) => html`<span class="path-arrow ${step.to ? '' : 'is-broken'}" aria-label="lendo ${step.symbol}">
        <span class="path-symbol">${step.symbol}</span></span>
      ${step.to ? html`<span class="path-state">${stateHtml(model, step.to)}</span>` : html`<span class="path-state is-broken">✕</span>`}`,
  )}`;
}

function verdictView(model, trace, config) {
  const word = wordHtml(trace.input);
  const start = stateHtml(model, model.initial);
  const final = stateHtml(model, config.current);
  if (trace.accepted) {
    return html`<div class="verdict accepted" role="status">
      <p class="verdict-title">${icon('check')} Cadeia aceita</p>
      <p class="math">δ*(${start}, ${word}) = ${final} e ${final} ∈ F, portanto ${word} ∈ L(M).</p>
    </div>`;
  }
  if (trace.reason === VERDICT_REASONS.UNDEFINED_TRANSITION) {
    return html`<div class="verdict rejected" role="status">
      <p class="verdict-title">${icon('close')} Cadeia rejeitada</p>
      <p><span class="math">${deltaHtml(model, trace.halt.state, trace.halt.symbol)}</span> não está definida: a máquina para na posição ${trace.halt.position}
        sem ler a cadeia inteira. Portanto <span class="math">${word} ∉ L(M)</span>.</p>
    </div>`;
  }
  return html`<div class="verdict rejected" role="status">
    <p class="verdict-title">${icon('close')} Cadeia rejeitada</p>
    <p class="math">δ*(${start}, ${word}) = ${final} e ${final} ∉ F, portanto ${word} ∉ L(M).</p>
  </div>`;
}
