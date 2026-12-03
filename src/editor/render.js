/**
 * SVG markup of a state diagram (Módulo 2 — Diagrama Visual): circular nodes,
 * an entry arrow on q0, a double circle on F, directed edges, standard loops
 * and symbol labels. Status is always shown by shape and text, never by colour
 * alone (cap. 13).
 */
import { groupedEdges } from '../engine/automaton.js';
import { html } from '../interface/html.js';
import { linkKeyForPair, linkKeyForState, nameSvg, nameText } from '../interface/notation.js';
import { chooseLoopAngle, edgeGeometry, initialArrowGeometry, STATE_RADIUS } from './geometry.js';

const INITIAL_ANGLE = Math.PI;

/**
 * @param view.interactive  focusable nodes and edges (the editor)
 * @param view.selection    { kind: 'state', id } | { kind: 'edge', from, to } | null
 * @param view.unreachable  Set of state ids not reachable from q0
 * @param view.run          simulation highlight: { current, visited:Set, takenEdge, visitedEdges:Set, verdict }
 */
export function diagramMarkup(model, view = {}) {
  const { interactive = false, selection = null, unreachable = new Set(), run = null } = view;
  const statesById = new Map(model.states.map((state) => [state.id, state]));
  const edges = groupedEdges(model);
  const edgeKeys = new Set(edges.map((edge) => `${edge.from}→${edge.to}`));

  const neighbours = (id) =>
    edges
      .filter((edge) => edge.from !== edge.to && (edge.from === id || edge.to === id))
      .map((edge) => statesById.get(edge.from === id ? edge.to : edge.from));

  const edgeViews = edges.map((edge) => {
    const from = statesById.get(edge.from);
    const to = statesById.get(edge.to);
    const loop = edge.from === edge.to;
    const geometry = edgeGeometry(from, to, {
      curved: !loop && edgeKeys.has(`${edge.to}→${edge.from}`),
      loopAngle: loop
        ? chooseLoopAngle(from, neighbours(from.id), {
            initialAngle: model.initial === from.id ? INITIAL_ANGLE : null,
          })
        : undefined,
    });
    const key = `${edge.from}→${edge.to}`;
    const classes = [
      'edge',
      isSelectedEdge(selection, edge) && 'is-selected',
      run?.takenEdge === key && 'is-taken',
      run?.visitedEdges.has(key) && 'is-visited',
    ];
    const label = `Transição de ${nameText(from.name)} para ${nameText(to.name)} lendo ${edge.symbols.join(', ')}`;
    return html`<g class="${classNames(classes)}" data-edge-from="${edge.from}" data-edge-to="${edge.to}"
      data-link="${edge.symbols.map((symbol) => linkKeyForPair(edge.from, symbol)).join(' ')}"
      ${interactive ? html`tabindex="0" role="button" data-focus-key="edge:${key}"` : ''} aria-label="${label}">
      <path class="edge-hit" d="${geometry.path}"/>
      <path class="edge-line" d="${geometry.path}"/>
      <polygon class="edge-arrow" points="${geometry.arrow}"/>
      <text class="edge-label" x="${geometry.label.x.toFixed(1)}" y="${geometry.label.y.toFixed(1)}">${edge.symbols.join(', ')}</text>
    </g>`;
  });

  const initialState = statesById.get(model.initial);
  const initialArrow = initialState
    ? (() => {
        const arrow = initialArrowGeometry(initialState, INITIAL_ANGLE);
        return html`<g class="initial-arrow" aria-hidden="true">
          <path d="${arrow.path}"/>
          <polygon points="${arrow.arrow}"/>
          <text x="${arrow.start.x.toFixed(1)}" y="${(arrow.start.y - 9).toFixed(1)}">início</text>
        </g>`;
      })()
    : '';

  const stateViews = model.states.map((state) => {
    const status = stateStatus(state, { unreachable, run });
    const classes = [
      'state',
      model.initial === state.id && 'is-initial',
      state.final && 'is-final',
      selection?.kind === 'state' && selection.id === state.id && 'is-selected',
      ...status.classes,
    ];
    return html`<g class="${classNames(classes)}" data-state-id="${state.id}" data-link="${linkKeyForState(state.id)}"
      transform="translate(${state.x.toFixed(1)} ${state.y.toFixed(1)})"
      ${interactive ? html`tabindex="0" role="button" data-focus-key="state:${state.id}"` : ''}
      aria-label="${stateAriaLabel(model, state, status.badge)}">
      <circle class="state-halo" r="${STATE_RADIUS + 7}"/>
      <circle class="state-body" r="${STATE_RADIUS}"/>
      ${state.final ? html`<circle class="state-inner" r="${STATE_RADIUS - 5}"/>` : ''}
      <text class="state-label" dy="0.35em">${nameSvg(state.name)}</text>
      ${status.badge ? html`<text class="state-badge" y="${STATE_RADIUS + 18}">${status.badge}</text>` : ''}
    </g>`;
  });

  return html`<g class="edges">${edgeViews}</g>${initialArrow}<g class="states">${stateViews}</g>`;
}

/** Bounding box of the drawing, padded for loops, labels and the entry arrow. */
export function diagramBounds(model, padding = 96) {
  if (model.states.length === 0) return null;
  const xs = model.states.map((state) => state.x);
  const ys = model.states.map((state) => state.y);
  return {
    minX: Math.min(...xs) - padding,
    minY: Math.min(...ys) - padding,
    maxX: Math.max(...xs) + padding,
    maxY: Math.max(...ys) + padding,
  };
}

/** Standalone, read-only SVG (home page thumbnails and the learning area). */
export function staticDiagram(model, { label } = {}) {
  const bounds = diagramBounds(model, 84) ?? { minX: 0, minY: 0, maxX: 400, maxY: 200 };
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;
  return html`<svg class="diagram diagram-static" viewBox="${bounds.minX} ${bounds.minY} ${width} ${height}"
    role="img" aria-label="${label ?? `Diagrama de estados de ${model.name}`}">${diagramMarkup(model)}</svg>`;
}

function stateStatus(state, { unreachable, run }) {
  if (run) {
    if (run.current !== state.id) {
      return { classes: [run.visited.has(state.id) && 'is-visited'], badge: '' };
    }
    if (run.verdict === 'accepted')
      return { classes: ['is-current', 'is-accepted'], badge: 'aceita ✓' };
    if (run.verdict === 'rejected')
      return { classes: ['is-current', 'is-rejected'], badge: 'rejeita ✕' };
    if (run.verdict === 'halted')
      return { classes: ['is-current', 'is-rejected'], badge: 'sem transição ✕' };
    return { classes: ['is-current'], badge: 'atual' };
  }
  if (unreachable.has(state.id)) return { classes: ['is-unreachable'], badge: 'inacessível' };
  return { classes: [], badge: '' };
}

function stateAriaLabel(model, state, badge) {
  const traits = [
    model.initial === state.id && 'inicial',
    state.final && 'final',
    badge?.replace(/[✓✕]/g, '').trim(),
  ].filter(Boolean);
  return `Estado ${nameText(state.name)}${traits.length ? `, ${traits.join(', ')}` : ''}`;
}

function isSelectedEdge(selection, edge) {
  return selection?.kind === 'edge' && selection.from === edge.from && selection.to === edge.to;
}

function classNames(classes) {
  return classes.filter(Boolean).join(' ');
}
