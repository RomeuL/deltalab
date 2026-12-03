/**
 * Módulo 1 — Construtor (painel de propriedades da Tela 2): Σ, the selected
 * state or edge, and the one-line analysis "2 estados, 4 transições (AFD completo)".
 */
import { findState, getTransition } from '../../engine/automaton.js';
import { html, render } from '../html.js';
import { icon } from '../icons.js';
import { deltaHtml, nameText, stateHtml, symbolHtml } from '../notation.js';

export function createPropertiesPanel(card, { commands }) {
  const body = card.querySelector('[data-panel-body]');

  card.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.dataset.form === 'add-symbol') {
      const input = form.elements.symbol;
      if (commands.addSymbol(input.value)) input.value = '';
    }
  });

  card.addEventListener('change', (event) => {
    const target = event.target;
    const id = target.dataset.id;
    switch (target.dataset.action) {
      case 'rename-state':
        commands.renameState(id, target.value);
        break;
      case 'toggle-initial':
        commands.setInitial(target.checked ? id : null);
        break;
      case 'toggle-final':
        commands.setFinal(id, target.checked);
        break;
      case 'state-transition':
        commands.setTransition(id, target.dataset.symbol, target.value || null);
        break;
      case 'edge-symbol': {
        const symbols = [...card.querySelectorAll('[data-action="edge-symbol"]:checked')].map(
          (input) => input.dataset.symbol,
        );
        commands.setEdgeSymbols(target.dataset.from, target.dataset.to, symbols);
        break;
      }
      default:
    }
  });

  card.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    switch (button.dataset.action) {
      case 'remove-symbol':
        commands.removeSymbol(button.dataset.symbol);
        break;
      case 'remove-state':
        commands.removeState(button.dataset.id);
        break;
      case 'remove-edge':
        commands.removeEdge(button.dataset.from, button.dataset.to);
        break;
      case 'add-state':
        commands.addState();
        break;
      default:
    }
  });

  return {
    render(context) {
      render(body, propertiesView(context));
    },
  };
}

function propertiesView({ model, ui, analysis }) {
  return html`${alphabetSection(model)}${selectionSection(model, ui.selection, analysis)}
    <p class="summary-line">
      ${icon(analysis.total ? 'check' : 'info')}
      <span><b>Análise:</b> ${plural(analysis.stateCount, 'estado', 'estados')}, ${plural(
        analysis.definedCount,
        'transição',
        'transições',
      )} ${analysis.stateCount > 0 ? `(AFD ${analysis.total ? 'completo' : 'incompleto'})` : ''}</span>
    </p>`;
}

function alphabetSection(model) {
  return html`<section class="prop-section" aria-labelledby="sigma-title">
    <h3 id="sigma-title">Alfabeto <span class="math">Σ</span><span class="count math">|Σ| = ${model.alphabet.length}</span></h3>
    ${
      model.alphabet.length > 0
        ? html`<ul class="chip-list">
          ${model.alphabet.map(
            (symbol) => html`<li class="chip">${symbolHtml(symbol)}
              <button type="button" class="chip-remove" data-action="remove-symbol" data-symbol="${symbol}"
                data-focus-key="remove-symbol:${symbol}" aria-label="Remover ${symbol} de Σ">${icon('close')}</button>
            </li>`,
          )}
        </ul>`
        : html`<p class="muted">Σ = ∅. Adicione os símbolos que a máquina pode ler.</p>`
    }
    <form class="inline-form" data-form="add-symbol">
      <label class="sr-only" for="new-symbol">Novo símbolo de Σ</label>
      <input id="new-symbol" name="symbol" autocomplete="off" spellcheck="false" maxlength="2"
        placeholder="ex.: 0, 1, a" data-focus-key="new-symbol">
      <button type="submit" class="button small">${icon('plus')} Adicionar</button>
    </form>
  </section>`;
}

function selectionSection(model, selection, analysis) {
  if (selection?.kind === 'state' && findState(model, selection.id)) {
    return stateSection(model, findState(model, selection.id), analysis);
  }
  if (selection?.kind === 'edge') return edgeSection(model, selection);
  return html`<section class="prop-section hint-section">
    <h3>Seleção</h3>
    <p class="muted">Selecione um estado ou uma transição no diagrama ou na tabela δ.</p>
    <ul class="tips">
      <li><kbd>Duplo clique</kbd> na área cria um estado</li>
      <li><kbd>T</kbd> + arrastar entre estados cria uma transição</li>
      <li><kbd>Enter</kbd> renomeia · <kbd>Del</kbd> remove</li>
    </ul>
    <button type="button" class="button small" data-action="add-state">${icon('plus')} Adicionar estado</button>
  </section>`;
}

function stateSection(model, state, analysis) {
  const isInitial = model.initial === state.id;
  const reachable = model.initial && !analysis.unreachable.includes(state.id);
  return html`<section class="prop-section" aria-labelledby="state-title">
    <h3 id="state-title">Estado selecionado</h3>
    <label class="field-label" for="state-name">Nome</label>
    <input id="state-name" class="text-input" value="${state.name}" data-action="rename-state" data-id="${state.id}"
      data-focus-key="state-name:${state.id}" autocomplete="off" spellcheck="false" maxlength="12">
    <div class="check-group">
      <label class="check">
        <input type="checkbox" data-action="toggle-initial" data-id="${state.id}" data-focus-key="initial:${state.id}" ${isInitial ? 'checked' : ''}>
        <span>Estado inicial <span class="math">(q<sub>0</sub>)</span></span>
      </label>
      <label class="check">
        <input type="checkbox" data-action="toggle-final" data-id="${state.id}" data-focus-key="final:${state.id}" ${state.final ? 'checked' : ''}>
        <span>Estado final <span class="math">(∈ F)</span></span>
      </label>
    </div>
    <p class="membership math">
      ${stateHtml(model, state.id)} ∈ Q · ${stateHtml(model, state.id)} ${state.final ? '∈' : '∉'} F
      ${model.initial ? html` · ${reachable ? 'alcançável' : 'inacessível'} a partir de ${stateHtml(model, model.initial)}` : ''}
    </p>
    ${
      model.alphabet.length > 0
        ? html`<h4>Transições de saída</h4>
        <table class="mini-delta">
          <tbody>
            ${model.alphabet.map((symbol) => {
              const target = getTransition(model, state.id, symbol);
              return html`<tr>
                <th scope="row" class="math">${deltaHtml(model, state.id, symbol)} =</th>
                <td>
                  <select class="cell-select" data-action="state-transition" data-id="${state.id}" data-symbol="${symbol}"
                    data-focus-key="out:${state.id}:${symbol}" aria-label="Transição de saída δ(${nameText(state.name)}, ${symbol})">
                    <option value="" ${target ? '' : 'selected'}>— indefinida</option>
                    ${model.states.map(
                      (option) =>
                        html`<option value="${option.id}" ${target === option.id ? 'selected' : ''}>${nameText(option.name)}</option>`,
                    )}
                  </select>
                </td>
              </tr>`;
            })}
          </tbody>
        </table>`
        : ''
    }
    <button type="button" class="button small danger-ghost" data-action="remove-state" data-id="${state.id}">
      ${icon('trash')} Remover estado
    </button>
  </section>`;
}

function edgeSection(model, { from, to }) {
  if (!findState(model, from) || !findState(model, to)) return '';
  return html`<section class="prop-section" aria-labelledby="edge-title">
    <h3 id="edge-title">Transição selecionada</h3>
    <p class="edge-heading math">${stateHtml(model, from)} → ${stateHtml(model, to)}</p>
    <fieldset class="symbol-checks">
      <legend>Símbolos lidos</legend>
      ${model.alphabet.map((symbol) => {
        const target = getTransition(model, from, symbol);
        const elsewhere = target !== null && target !== to;
        return html`<label class="check">
          <input type="checkbox" data-action="edge-symbol" data-from="${from}" data-to="${to}" data-symbol="${symbol}"
            data-focus-key="edge-symbol:${symbol}" ${target === to ? 'checked' : ''}>
          <span>${symbolHtml(symbol)}${elsewhere ? html` <small class="muted">(hoje ${deltaHtml(model, from, symbol)} = ${stateHtml(model, target)})</small>` : ''}</span>
        </label>`;
      })}
    </fieldset>
    <p class="caption">Em um AFD cada par (estado, símbolo) leva a um único estado: marcar um símbolo já usado redireciona aquela transição.</p>
    <button type="button" class="button small danger-ghost" data-action="remove-edge" data-from="${from}" data-to="${to}">
      ${icon('trash')} Remover transição
    </button>
  </section>`;
}

function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
