/**
 * Módulo 5 — Formalização Matemática: the quintuple, Q × Σ, the mapping of δ,
 * its image and reachability. Shown progressively, each line with a short
 * caption (risk "sobrecarga na integração matemática", cap. 16).
 */

import { getTransition } from '../../engine/automaton.js';
import {
  cartesianProduct,
  missingPairs,
  powerSetSize,
  reachableStates,
  transitionImage,
} from '../../math/formal.js';
import { html, render } from '../html.js';
import { icon } from '../icons.js';
import {
  deltaHtml,
  linkKeyForPair,
  linkKeyForState,
  pairHtml,
  setHtml,
  stateHtml,
  stateSetHtml,
  symbolHtml,
} from '../notation.js';

export function createFormalPanel(card, { ui }) {
  const body = card.querySelector('[data-panel-body]');
  const captionsToggle = card.querySelector('[data-captions-toggle]');

  captionsToggle.addEventListener('change', () => ui.set({ showCaptions: captionsToggle.checked }));

  return {
    render(context) {
      captionsToggle.checked = context.ui.showCaptions;
      render(body, formalView(context));
    },
  };
}

function formalView({ model, analysis, ui }) {
  const captions = ui.showCaptions;
  const caption = (text) => (captions ? html`<p class="caption">${text}</p>` : '');
  const linkedState = (id) =>
    html`<span class="set-member" data-link="${linkKeyForState(id)}">${stateHtml(model, id)}</span>`;
  const stateIds = model.states.map((state) => state.id);
  const finals = model.states.filter((state) => state.final).map((state) => state.id);
  const q = stateIds.length;
  const s = model.alphabet.length;
  const missing = missingPairs(model).length;

  return html`<p class="formula-main math">M = (Q, Σ, δ, q<sub>0</sub>, F)</p>
    <dl class="formal-list">
      <div class="formal-row">
        <dt class="math">Q</dt>
        <dd>
          <span class="math">= ${setHtml(stateIds.map(linkedState))}</span>
          <span class="cardinality math">|Q| = ${q}</span>
          ${q === 0 ? html`<span class="status-pill warn">${icon('alert')} Q precisa ser não vazio</span>` : ''}
          ${caption('Conjunto finito e não vazio de estados (Q ≠ ∅).')}
        </dd>
      </div>
      <div class="formal-row">
        <dt class="math">Σ</dt>
        <dd>
          <span class="math">= ${setHtml(model.alphabet.map(symbolHtml))}</span>
          <span class="cardinality math">|Σ| = ${s}</span>
          ${caption('Alfabeto: conjunto finito e não vazio de símbolos de entrada.')}
        </dd>
      </div>
      <div class="formal-row">
        <dt class="math">δ</dt>
        <dd>
          <span class="math">: Q × Σ → Q</span>
          ${deltaStatus(analysis, missing)}
          ${caption('Função de transição: associa a cada par (estado, símbolo) um único estado de destino.')}
        </dd>
      </div>
      <div class="formal-row">
        <dt class="math">q<sub>0</sub></dt>
        <dd>
          ${
            model.initial
              ? html`<span class="math">${linkedState(model.initial)} ∈ Q</span>
                <span class="status-pill ok">${icon('check')} pertence a Q</span>`
              : html`<span class="status-pill warn">${icon('alert')} estado inicial não definido</span>`
          }
          ${caption('Estado inicial: um único elemento de Q (q₀ ∈ Q).')}
        </dd>
      </div>
      <div class="formal-row">
        <dt class="math">F</dt>
        <dd>
          <span class="math">= ${setHtml(finals.map(linkedState))} ⊆ Q</span>
          <span class="cardinality math">|F| = ${finals.length}</span>
          ${finals.length === 0 && q > 0 ? html`<span class="status-pill warn">${icon('alert')} F = ∅: nenhuma cadeia é aceita</span>` : ''}
          ${caption('Estados finais (de aceitação): subconjunto de Q, que pode ser vazio.')}
        </dd>
      </div>
    </dl>

    <details class="formal-section" data-persist="product" open>
      <summary>Produto cartesiano <span class="math">Q × Σ</span><span class="summary-note">domínio de δ</span></summary>
      <p class="math pair-set">Q × Σ = ${setHtml(
        cartesianProduct(model).map(
          (pair) =>
            html`<span class="pair-chip ${getTransition(model, pair.state, pair.symbol) === null ? 'is-missing' : ''}"
              data-link="${linkKeyForPair(pair.state, pair.symbol)}">${pairHtml(model, pair.state, pair.symbol)}</span>`,
        ),
      )}</p>
      <p class="math">|Q × Σ| = |Q| · |Σ| = ${q} · ${s} = ${q * s}</p>
      ${caption('Cada par ordenado (q, a) é uma situação de leitura possível e corresponde a uma célula da tabela δ. Passe o mouse sobre um par para ver a correspondência.')}
    </details>

    <details class="formal-section" data-persist="mapping" open>
      <summary>Mapeamento de <span class="math">δ</span><span class="summary-note">${analysis.definedCount} de ${analysis.pairCount} definidos</span></summary>
      ${
        analysis.pairCount === 0
          ? html`<p class="muted">Sem pares para mapear ainda.</p>`
          : html`<ul class="mapping-list">
          ${cartesianProduct(model).map((pair) => {
            const target = getTransition(model, pair.state, pair.symbol);
            return html`<li class="${target === null ? 'is-missing' : ''}" data-link="${linkKeyForPair(pair.state, pair.symbol)}">
              <span class="math">${deltaHtml(model, pair.state, pair.symbol)} = ${target === null ? html`<em>indefinida</em>` : stateHtml(model, target)}</span>
            </li>`;
          })}
        </ul>`
      }
      <p class="math codomain">Contradomínio: Q = ${stateSetHtml(model, stateIds)}</p>
      <p class="math codomain">Imagem: Im(δ) = ${stateSetHtml(model, transitionImage(model))} ⊆ Q</p>
      ${caption('A imagem reúne os estados que são destino de alguma transição; ela sempre está contida no contradomínio Q.')}
    </details>

    <details class="formal-section" data-persist="sets">
      <summary>Alcançabilidade e conjunto potência</summary>
      ${
        model.initial
          ? html`<p class="math">Alcançáveis a partir de ${stateHtml(model, model.initial)}: ${stateSetHtml(model, reachableStates(model))}</p>
          ${
            analysis.unreachable.length > 0
              ? html`<p class="math">Inacessíveis: ${stateSetHtml(model, analysis.unreachable)}</p>`
              : ''
          }`
          : html`<p class="muted">Defina q₀ para calcular os estados alcançáveis.</p>`
      }
      <p class="math">|℘(Q)| = 2<sup>|Q|</sup> = 2<sup>${q}</sup> = ${powerSetSize(q).toLocaleString('pt-BR')}</p>
      ${caption('℘(Q) reúne todos os subconjuntos de Q. Em um AFND (Estágio 2), o conjunto de estados ativos pode ser qualquer um deles; no AFD ele tem sempre um único elemento.')}
    </details>`;
}

function deltaStatus(analysis, missing) {
  if (analysis.pairCount === 0) return '';
  if (analysis.total)
    return html`<span class="status-pill ok">${icon('check')} função total</span>`;
  return html`<span class="status-pill warn">${icon('alert')} parcial: ${missing} ${missing === 1 ? 'par' : 'pares'} sem destino</span>`;
}
