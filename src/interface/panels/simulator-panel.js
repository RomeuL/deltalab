/**
 * Módulo 4 — Simulador de Cadeias (Tela 4): the input w, the reading tape,
 * the step controls and the |Σ|^k test battery (Combinatória, cap. 8).
 */
import { stringsOfLength } from '../../math/formal.js';
import { simulate, VERDICT_REASONS } from '../../simulator/simulator.js';
import { html, render } from '../html.js';
import { icon } from '../icons.js';
import { setHtml, symbolHtml, wordHtml } from '../notation.js';

const MAX_BATTERY = 256;
const MAX_BATTERY_LENGTH = 8;

export function createSimulatorPanel(card, { simulation, ui }) {
  const input = card.querySelector('[data-sim-input]');
  const speed = card.querySelector('[data-sim-speed]');
  const body = card.querySelector('[data-panel-body]');

  input.addEventListener('input', () => simulation.setInput(input.value));
  speed.addEventListener('change', () => simulation.setSpeed(speed.value));

  card.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-sim]');
    if (!button) return;
    const action = button.dataset.sim;
    if (action === 'empty') {
      simulation.setInput('');
      simulation.run();
    } else if (action === 'suggestion' || action === 'battery-item') {
      simulation.setInput(button.dataset.input);
      if (action === 'battery-item') simulation.goToEnd();
    } else simulation[action]?.();
  });

  card.addEventListener('change', (event) => {
    if (!event.target.matches('[data-battery-length]')) return;
    const length = Math.min(MAX_BATTERY_LENGTH, Math.max(0, Number(event.target.value) || 0));
    ui.set({ batteryLength: length });
  });

  return {
    render(context) {
      if (input.value !== context.ui.simulation.input) input.value = context.ui.simulation.input;
      speed.value = context.ui.simulation.speed;
      input.setAttribute('aria-invalid', String(context.trace.invalid.length > 0));
      render(body, simulatorView(context));
    },
    focusInput() {
      input.focus();
    },
  };
}

function simulatorView(context) {
  const { model, trace, ui } = context;
  if (model.states.length === 0 || !model.initial) {
    return html`<div class="panel-empty">
      ${icon('alert')}
      <p>${model.states.length === 0 ? 'Construa o autômato antes de simular: Q está vazio.' : 'Defina o estado inicial q₀ para simular.'}</p>
      <button type="button" class="button small" data-sim="backToBuild">${icon('build')} Voltar a Construir</button>
    </div>`;
  }
  return html`${inputFeedback(model, trace)}
    ${tapeView(context)}
    ${controlsView(context)}
    ${suggestionsView(context)}
    ${batteryView(model, ui.batteryLength)}`;
}

function inputFeedback(model, trace) {
  if (trace.reason === VERDICT_REASONS.INVALID_SYMBOL) {
    const [first] = trace.invalid;
    return html`<p class="input-feedback error" role="alert">${icon('alert')}
      <span>O símbolo <b>${first.symbol}</b> (posição ${first.index + 1}) não pertence a Σ = ${setHtml(model.alphabet.map(symbolHtml))}.
      ${trace.invalid.length > 1 ? `Há ${trace.invalid.length} símbolos inválidos.` : ''}</span></p>`;
  }
  return html`<p class="input-feedback"><span class="math">|w| = ${trace.symbols.length}</span>
    <span class="muted">· símbolos de Σ = ${setHtml(model.alphabet.map(symbolHtml))}</span></p>`;
}

function tapeView({ trace, config }) {
  const invalid = new Set(trace.invalid.map((item) => item.index));
  const runnable = trace.invalid.length === 0;
  const haltPosition = config.halted ? config.lastStep.position : null;
  const cells = trace.symbols.map((symbol, index) => {
    const position = index + 1;
    const classes = [
      'tape-cell',
      runnable && position <= config.step && 'is-read',
      runnable && position === config.step && 'is-last-read',
      runnable && !config.finished && position === config.step + 1 && 'is-next',
      position === haltPosition && 'is-halt',
      invalid.has(index) && 'is-invalid',
    ];
    return html`<li class="${classes.filter(Boolean).join(' ')}">
      <span class="tape-index">${position}</span><span class="tape-symbol">${symbol}</span>
    </li>`;
  });
  const endClasses = [
    'tape-cell',
    'tape-end',
    runnable && config.finished && !config.halted && 'is-next',
  ];
  return html`<div class="tape-wrap">
    <ol class="tape" aria-label="Fita de leitura: ${trace.symbols.length === 0 ? 'cadeia vazia ε' : trace.input}">
      ${trace.symbols.length === 0 ? html`<li class="tape-cell tape-empty"><span class="tape-index">w</span><span class="tape-symbol">ε</span></li>` : cells}
      <li class="${endClasses.filter(Boolean).join(' ')}" aria-label="fim da cadeia"><span class="tape-index">fim</span><span class="tape-symbol">⊣</span></li>
    </ol>
  </div>`;
}

function controlsView({ trace, config, ui }) {
  const runnable = trace.invalid.length === 0;
  const { playing } = ui.simulation;
  const percent =
    config.total === 0 ? (config.finished ? 100 : 0) : (config.step / config.total) * 100;
  const disabledIf = (condition) => (condition || !runnable ? 'disabled' : '');

  return html`<div class="sim-controls" role="toolbar" aria-label="Controles da simulação">
      <button type="button" class="button" data-sim="reset" data-focus-key="sim-reset" title="Reiniciar (Home)"
        ${disabledIf(config.step === 0 && !ui.simulation.started)}>${icon('reset')}<span>Reiniciar</span></button>
      <button type="button" class="button icon-only" data-sim="previous" data-focus-key="sim-previous" title="Passo anterior (←)"
        ${disabledIf(config.step === 0)}>${icon('previous')}<span class="sr-only">Passo anterior</span></button>
      <button type="button" class="button primary play" data-sim="togglePlay" data-focus-key="sim-play" title="Executar / pausar (Espaço)"
        ${disabledIf(false)}>${icon(playing ? 'pause' : 'play')}<span>${playLabel(config, ui.simulation)}</span></button>
      <button type="button" class="button" data-sim="next" data-focus-key="sim-next" title="Próximo passo (→)"
        ${disabledIf(config.finished && ui.simulation.started)}>${icon('next')}<span>Próximo passo</span></button>
      <button type="button" class="button icon-only" data-sim="goToEnd" data-focus-key="sim-end" title="Ir ao resultado (End)"
        ${disabledIf(config.finished && ui.simulation.started)}>${icon('end')}<span class="sr-only">Ir ao resultado</span></button>
    </div>
    <div class="sim-progress" role="progressbar" aria-label="Progresso da leitura" aria-valuemin="0"
      aria-valuemax="${config.total}" aria-valuenow="${config.step}">
      <span style="width: ${percent.toFixed(1)}%"></span>
    </div>`;
}

function playLabel(config, simulation) {
  if (simulation.playing) return 'Pausar';
  if (config.finished && simulation.started) return 'Repetir';
  return 'Executar';
}

function suggestionsView({ model, suggestions, ui }) {
  const list = suggestions ?? defaultSuggestions(model);
  if (list.length === 0) return '';
  return html`<div class="suggestions">
    <span class="muted">Experimente:</span>
    ${list.map(
      (
        word,
      ) => html`<button type="button" class="chip-button ${word === ui.simulation.input ? 'is-active' : ''}"
        data-sim="suggestion" data-input="${word}">${wordHtml(word)}</button>`,
    )}
    <button type="button" class="chip-button" data-sim="empty" title="Simular a cadeia vazia">ε vazia</button>
  </div>`;
}

function defaultSuggestions(model) {
  return [1, 2, 3].flatMap((length) => stringsOfLength(model.alphabet, length).slice(0, 2));
}

function batteryView(model, length) {
  const count = model.alphabet.length ** length;
  const tooMany = count > MAX_BATTERY;
  const results = tooMany
    ? []
    : stringsOfLength(model.alphabet, length).map((word) => ({
        word,
        accepted: simulate(model, word).accepted,
      }));
  const accepted = results.filter((result) => result.accepted).length;

  return html`<details class="battery" data-persist="battery">
    <summary>${icon('flask')} Bateria de testes <span class="math">|Σ|<sup>k</sup></span><span class="summary-note">todas as cadeias de comprimento k</span></summary>
    <div class="battery-head">
      <label for="battery-length">Comprimento <span class="math">k</span></label>
      <input id="battery-length" type="number" min="0" max="${MAX_BATTERY_LENGTH}" value="${length}" data-battery-length data-focus-key="battery-length">
      <span class="math">|Σ|<sup>k</sup> = ${model.alphabet.length}<sup>${length}</sup> = ${count.toLocaleString('pt-BR')} cadeias</span>
    </div>
    ${
      tooMany
        ? html`<p class="muted">São muitas cadeias para listar (máximo ${MAX_BATTERY}). Diminua k.</p>`
        : html`<p class="battery-summary"><b>${accepted}</b> aceitas e <b>${results.length - accepted}</b> rejeitadas. Clique em uma cadeia para simulá-la.</p>
        <ul class="battery-grid">
          ${results.map(
            (
              result,
            ) => html`<li><button type="button" class="battery-item ${result.accepted ? 'accepted' : 'rejected'}"
              data-sim="battery-item" data-input="${result.word}" aria-label="${result.word || 'ε'}: ${result.accepted ? 'aceita' : 'rejeitada'}">
              ${icon(result.accepted ? 'check' : 'close')}${wordHtml(result.word)}</button></li>`,
          )}
        </ul>`
    }
  </details>`;
}
