/**
 * Mathematical notation used across the views: q0 becomes q₀, sets are written
 * with braces and the empty set as ∅, and the empty string as ε.
 */
import { findState } from '../engine/automaton.js';
import { html, join } from './html.js';

const INDEXED_NAME = /^(\p{L}+)(\d+)$/u;

export function stateName(model, id) {
  return findState(model, id)?.name ?? '?';
}

export function nameHtml(name) {
  const match = INDEXED_NAME.exec(name);
  if (!match) return html`<span class="state-name">${name}</span>`;
  return html`<span class="state-name">${match[1]}<sub>${match[2]}</sub></span>`;
}

export function stateHtml(model, id) {
  return nameHtml(stateName(model, id));
}

/** SVG has no <sub>, so the index is lowered with a smaller tspan. */
export function nameSvg(name) {
  const match = INDEXED_NAME.exec(name);
  if (!match) return html`${name}`;
  return html`${match[1]}<tspan class="sub" dy="5">${match[2]}</tspan>`;
}

/** Plain-text version for aria-labels and tooltips. */
export function nameText(name) {
  const match = INDEXED_NAME.exec(name);
  if (!match) return name;
  const subscripts = '₀₁₂₃₄₅₆₇₈₉';
  return match[1] + [...match[2]].map((digit) => subscripts[Number(digit)]).join('');
}

export function symbolHtml(symbol) {
  return html`<span class="symbol">${symbol}</span>`;
}

export function setHtml(items) {
  if (items.length === 0) return html`<span class="empty-set" title="conjunto vazio">∅</span>`;
  return html`{${join(items, ', ')}}`;
}

export function stateSetHtml(model, ids) {
  return setHtml(ids.map((id) => stateHtml(model, id)));
}

export function pairHtml(model, stateId, symbol) {
  return html`(${stateHtml(model, stateId)}, ${symbolHtml(symbol)})`;
}

export function deltaHtml(model, stateId, symbol) {
  return html`δ(${stateHtml(model, stateId)}, ${symbolHtml(symbol)})`;
}

export function wordHtml(word) {
  if (word === '') return html`<span class="symbol">ε</span>`;
  return html`<span class="word">${word}</span>`;
}

export function linkKeyForPair(stateId, symbol) {
  return `pair:${stateId}:${symbol}`;
}

export function linkKeyForState(stateId) {
  return `state:${stateId}`;
}
