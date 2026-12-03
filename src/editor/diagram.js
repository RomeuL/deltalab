/**
 * Editor Visual (cap. 12, camada 2): renders the diagram and turns clicks,
 * drags and keys into engine commands. It never changes the model directly.
 */
import { findState, getTransition } from '../engine/automaton.js';
import { attributeSelectorValue, html, render } from '../interface/html.js';
import { icon } from '../interface/icons.js';
import { deltaHtml, stateHtml, symbolHtml } from '../interface/notation.js';
import { STATE_RADIUS } from './geometry.js';
import { diagramBounds, diagramMarkup } from './render.js';

const DRAG_THRESHOLD = 3;
const KEYBOARD_STEP = 10;
const KEYBOARD_BIG_STEP = 40;
const MIN_CANVAS = { width: 320, height: 240 };

export function createDiagramEditor({ wrap, store, ui, commands }) {
  const svg = wrap.querySelector('svg.diagram');
  const content = svg.querySelector('.diagram-content');
  const overlay = svg.querySelector('.diagram-overlay');
  const popover = wrap.querySelector('.popover');
  const renameInput = wrap.querySelector('.inline-rename');

  let viewBox = { x: 0, y: 0, ...MIN_CANVAS };
  let frozenViewBox = null;
  let interaction = null;
  let editing = null;

  // ── rendering ──────────────────────────────────────────────────────────────

  function canvasSize() {
    const rect = wrap.getBoundingClientRect();
    return {
      width: Math.max(MIN_CANVAS.width, rect.width),
      height: Math.max(MIN_CANVAS.height, rect.height),
    };
  }

  function computeViewBox(model) {
    const { width, height } = canvasSize();
    const bounds = diagramBounds(model);
    if (!bounds) return { x: 0, y: 0, width, height };
    const minX = Math.min(0, bounds.minX);
    const minY = Math.min(0, bounds.minY);
    return {
      x: minX,
      y: minY,
      width: Math.max(width, bounds.maxX) - minX,
      height: Math.max(height, bounds.maxY) - minY,
    };
  }

  function renderDiagram(context) {
    const { model, ui: state, analysis, simulating, run } = context;
    viewBox = frozenViewBox ?? computeViewBox(model);
    svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`);
    wrap.dataset.tool = simulating ? 'locked' : state.tool;
    const hadFocus = content.contains(document.activeElement);
    content.innerHTML = String(
      diagramMarkup(model, {
        interactive: !simulating,
        selection: state.selection,
        unreachable: new Set(analysis.unreachable),
        run: simulating ? run : null,
      }),
    );
    if (hadFocus) focusSelection(state.selection);
    renderOverlay();
    if (simulating) closeEditors();
  }

  /**
   * Focus follows the selection (never the reverse): restoring focus to a node
   * that was just deselected would re-select it through focusin.
   */
  function focusSelection(selection) {
    if (!selection) return;
    const key =
      selection.kind === 'state'
        ? `state:${selection.id}`
        : `edge:${selection.from}→${selection.to}`;
    content
      .querySelector(`[data-focus-key="${attributeSelectorValue(key)}"]`)
      ?.focus({ preventScroll: true });
  }

  function renderOverlay() {
    if (interaction?.kind !== 'link') {
      overlay.innerHTML = '';
      return;
    }
    const model = store.model;
    const from = findState(model, interaction.from);
    const target = interaction.hover ? findState(model, interaction.hover) : null;
    const point = target && target.id !== from.id ? target : interaction.pointer;
    const angle = Math.atan2(point.y - from.y, point.x - from.x);
    const start = {
      x: from.x + Math.cos(angle) * STATE_RADIUS,
      y: from.y + Math.sin(angle) * STATE_RADIUS,
    };
    const end =
      target && target.id !== from.id
        ? {
            x: point.x - Math.cos(angle) * STATE_RADIUS,
            y: point.y - Math.sin(angle) * STATE_RADIUS,
          }
        : point;
    overlay.innerHTML = String(html`
      <circle class="link-source" cx="${from.x}" cy="${from.y}" r="${STATE_RADIUS + 7}"/>
      ${target ? html`<circle class="link-target" cx="${target.x}" cy="${target.y}" r="${STATE_RADIUS + 7}"/>` : ''}
      ${
        interaction.moved || interaction.awaitingClick
          ? html`<line class="link-preview" x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}"/>`
          : ''
      }`);
  }

  // ── coordinates and hit testing ────────────────────────────────────────────

  function toDiagramPoint(event) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  }

  function toWrapPoint(point) {
    const matrix = svg.getScreenCTM();
    const wrapRect = wrap.getBoundingClientRect();
    if (!matrix) return { x: wrapRect.width / 2, y: wrapRect.height / 2 };
    const screen = new DOMPoint(point.x, point.y).matrixTransform(matrix);
    return { x: screen.x - wrapRect.left, y: screen.y - wrapRect.top };
  }

  function stateAt(point) {
    const states = store.model.states;
    for (let index = states.length - 1; index >= 0; index -= 1) {
      const state = states[index];
      if (Math.hypot(state.x - point.x, state.y - point.y) <= STATE_RADIUS + 4) return state;
    }
    return null;
  }

  function clampToCanvas(x, y) {
    const box = frozenViewBox ?? viewBox;
    const margin = STATE_RADIUS + 6;
    return {
      x: Math.min(Math.max(x, box.x + margin), box.x + box.width - margin),
      y: Math.min(Math.max(y, box.y + margin), box.y + box.height - margin),
    };
  }

  // ── pointer interactions ───────────────────────────────────────────────────

  function onPointerDown(event) {
    if (event.button !== 0 || ui.get().mode !== 'build') return;
    closeEditors();
    const point = toDiagramPoint(event);
    const stateElement = event.target.closest('[data-state-id]');
    const edgeElement = event.target.closest('[data-edge-from]');
    const stateId = stateElement?.dataset.stateId;
    const edge = edgeElement && {
      from: edgeElement.dataset.edgeFrom,
      to: edgeElement.dataset.edgeTo,
    };

    if (interaction?.kind === 'link' && interaction.awaitingClick) {
      const target = stateAt(point);
      if (target) {
        const { from } = interaction;
        interaction = null;
        renderOverlay();
        afterNativeFocus(() => openSymbolPicker(from, target.id, 'create'));
      } else cancelInteraction();
      return;
    }

    switch (ui.get().tool) {
      case 'transition':
        if (stateId) {
          interaction = { kind: 'link', from: stateId, start: point, pointer: point, moved: false };
          svg.setPointerCapture(event.pointerId);
          renderOverlay();
        } else if (edge) commands.select({ kind: 'edge', ...edge });
        else commands.select(null);
        return;
      case 'edit':
        if (stateId) afterNativeFocus(() => openRename(stateId));
        else if (edge) afterNativeFocus(() => openSymbolPicker(edge.from, edge.to, 'edit'));
        return;
      case 'remove':
        if (stateId) commands.removeState(stateId);
        else if (edge) commands.removeEdge(edge.from, edge.to);
        return;
      default:
        if (stateId) startDrag(event, stateId, point);
        else if (edge) commands.select({ kind: 'edge', ...edge });
        else if (ui.get().tool === 'state') commands.addState(clampToCanvas(point.x, point.y));
        else commands.select(null);
    }
  }

  function startDrag(event, stateId, point) {
    const state = findState(store.model, stateId);
    commands.select({ kind: 'state', id: stateId });
    interaction = {
      kind: 'drag',
      id: stateId,
      start: point,
      offset: { x: state.x - point.x, y: state.y - point.y },
      moved: false,
    };
    frozenViewBox = viewBox;
    svg.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!interaction) return;
    const point = toDiagramPoint(event);
    const travelled = Math.hypot(point.x - interaction.start.x, point.y - interaction.start.y);

    if (interaction.kind === 'drag') {
      if (!interaction.moved && travelled < DRAG_THRESHOLD) return;
      const position = clampToCanvas(
        point.x + interaction.offset.x,
        point.y + interaction.offset.y,
      );
      commands.moveState(interaction.id, position.x, position.y, { record: !interaction.moved });
      interaction.moved = true;
      wrap.classList.add('is-dragging');
      return;
    }

    interaction.pointer = point;
    interaction.moved = interaction.moved || travelled > DRAG_THRESHOLD * 2;
    interaction.hover = stateAt(point)?.id ?? null;
    renderOverlay();
  }

  function onPointerUp(event) {
    if (!interaction) return;
    if (interaction.kind === 'drag') {
      interaction = null;
      frozenViewBox = null;
      wrap.classList.remove('is-dragging');
      commands.refresh();
      return;
    }
    if (interaction.awaitingClick) return;
    const target = stateAt(toDiagramPoint(event));
    if (!interaction.moved) {
      interaction.awaitingClick = true;
      commands.hint(
        'Agora clique no estado de destino (ou no mesmo estado para criar um laço). Esc cancela.',
      );
      renderOverlay();
      return;
    }
    if (target) finishLink(interaction.from, target.id);
    else cancelInteraction();
  }

  function finishLink(from, to) {
    interaction = null;
    renderOverlay();
    openSymbolPicker(from, to, 'create');
  }

  function cancelInteraction() {
    if (interaction?.kind === 'drag') commands.refresh();
    interaction = null;
    frozenViewBox = null;
    wrap.classList.remove('is-dragging');
    renderOverlay();
  }

  function onDoubleClick(event) {
    if (ui.get().mode !== 'build' || ui.get().tool !== 'select') return;
    const stateElement = event.target.closest('[data-state-id]');
    const edgeElement = event.target.closest('[data-edge-from]');
    if (stateElement) openRename(stateElement.dataset.stateId);
    else if (edgeElement) {
      openSymbolPicker(edgeElement.dataset.edgeFrom, edgeElement.dataset.edgeTo, 'edit');
    } else {
      const point = toDiagramPoint(event);
      commands.addState(clampToCanvas(point.x, point.y));
    }
  }

  // ── keyboard on focused nodes and edges ────────────────────────────────────

  function onKeyDown(event) {
    if (ui.get().mode !== 'build') return;
    const stateElement = event.target.closest?.('[data-state-id]');
    const edgeElement = event.target.closest?.('[data-edge-from]');
    if (stateElement) handleStateKey(event, stateElement.dataset.stateId);
    else if (edgeElement) {
      handleEdgeKey(event, edgeElement.dataset.edgeFrom, edgeElement.dataset.edgeTo);
    }
  }

  function handleStateKey(event, id) {
    const state = findState(store.model, id);
    const step = event.shiftKey ? KEYBOARD_BIG_STEP : KEYBOARD_STEP;
    const moves = {
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
    };
    if (moves[event.key]) {
      const [dx, dy] = moves[event.key];
      const position = clampToCanvas(state.x + dx, state.y + dy);
      commands.moveState(id, position.x, position.y);
    } else if (event.key === 'Enter' || event.key === 'F2') openRename(id);
    else if (event.key === 'Delete' || event.key === 'Backspace') commands.removeState(id);
    else if (event.key.toLowerCase() === 'i') commands.setInitial(id);
    else if (event.key.toLowerCase() === 'f') commands.setFinal(id, !state.final);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function handleEdgeKey(event, from, to) {
    if (event.key === 'Enter') openSymbolPicker(from, to, 'edit');
    else if (event.key === 'Delete' || event.key === 'Backspace') commands.removeEdge(from, to);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onFocusIn(event) {
    if (ui.get().mode !== 'build') return;
    const stateElement = event.target.closest('[data-state-id]');
    const edgeElement = event.target.closest('[data-edge-from]');
    if (stateElement) commands.select({ kind: 'state', id: stateElement.dataset.stateId });
    else if (edgeElement) {
      commands.select({
        kind: 'edge',
        from: edgeElement.dataset.edgeFrom,
        to: edgeElement.dataset.edgeTo,
      });
    }
  }

  // ── inline rename ──────────────────────────────────────────────────────────

  function openRename(id) {
    const state = findState(store.model, id);
    if (!state) return;
    closeEditors();
    commands.select({ kind: 'state', id });
    editing = { kind: 'rename', id };
    const position = toWrapPoint(state);
    renameInput.value = state.name;
    renameInput.style.left = `${position.x}px`;
    renameInput.style.top = `${position.y}px`;
    renameInput.hidden = false;
    renameInput.focus();
    renameInput.select();
  }

  /** Renames when the text changed; returns false (keeping the editor open) on invalid names. */
  function applyRename(id) {
    const state = findState(store.model, id);
    if (!state || renameInput.value.trim() === state.name) return true;
    return commands.renameState(id, renameInput.value);
  }

  function closeRename({ commit, focus }) {
    if (editing?.kind !== 'rename') return;
    const { id } = editing;
    if (commit && !applyRename(id)) return;
    editing = null;
    renameInput.hidden = true;
    if (focus) focusDiagramElement(`state:${id}`);
  }

  renameInput.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      closeRename({ commit: true, focus: true });
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeRename({ commit: false, focus: true });
    }
  });
  renameInput.addEventListener('blur', () => {
    if (editing?.kind !== 'rename') return;
    applyRename(editing.id);
    editing = null;
    renameInput.hidden = true;
  });

  // ── symbol picker (create / edit a transition) ─────────────────────────────

  function openSymbolPicker(from, to, purpose) {
    const model = store.model;
    if (!findState(model, from) || !findState(model, to)) return;
    closeEditors();
    const current = model.alphabet.filter((symbol) => getTransition(model, from, symbol) === to);
    const free = model.alphabet.filter((symbol) => getTransition(model, from, symbol) === null);
    const selected = new Set(purpose === 'edit' ? current : free.length === 1 ? free : []);
    editing = { kind: 'symbols', from, to, purpose, selected };
    commands.select(current.length > 0 ? { kind: 'edge', from, to } : { kind: 'state', id: from });
    popover.hidden = false;
    renderSymbolPicker();
    const focusTarget =
      model.alphabet.length > 0
        ? popover.querySelector('.symbol-toggle')
        : popover.querySelector('input[name="symbol"]');
    focusTarget?.focus();
  }

  function renderSymbolPicker() {
    const model = store.model;
    const { from, to, purpose, selected } = editing;
    const conflicts = [...selected].filter((symbol) => {
      const target = getTransition(model, from, symbol);
      return target !== null && target !== to;
    });
    const loop = from === to;
    const title = loop
      ? html`Laço em ${stateHtml(model, from)}`
      : html`${stateHtml(model, from)} → ${stateHtml(model, to)}`;
    const confirmLabel =
      purpose === 'edit' && selected.size === 0 ? 'Remover transição' : 'Confirmar';

    render(
      popover,
      html`<div class="popover-card" role="dialog" aria-modal="false" aria-labelledby="picker-title">
        <header class="popover-head">
          <h3 id="picker-title">${purpose === 'edit' ? 'Editar transição' : 'Nova transição'}: ${title}</h3>
          <button type="button" class="icon-button" data-picker="cancel" aria-label="Fechar">${icon('close')}</button>
        </header>
        ${
          model.alphabet.length > 0
            ? html`<p class="popover-help">Quais símbolos de Σ levam ${stateHtml(model, from)} a ${stateHtml(model, to)}? Tecle o símbolo para marcá-lo.</p>
            <div class="symbol-picker" role="group" aria-label="Símbolos de Σ">
              ${model.alphabet.map((symbol) => {
                const target = getTransition(model, from, symbol);
                const elsewhere = target !== null && target !== to;
                return html`<button type="button" class="symbol-toggle ${elsewhere ? 'has-conflict' : ''}"
                  aria-pressed="${selected.has(symbol)}" data-symbol="${symbol}" data-focus-key="toggle:${symbol}">
                  ${symbolHtml(symbol)}
                  ${elsewhere ? html`<small>hoje → ${stateHtml(model, target)}</small>` : ''}
                </button>`;
              })}
            </div>`
            : html`<p class="popover-help">Σ ainda está vazio. Adicione o primeiro símbolo para rotular a transição.</p>`
        }
        <form class="popover-add" data-picker="add-symbol">
          <label class="sr-only" for="picker-symbol">Novo símbolo para Σ</label>
          <input id="picker-symbol" name="symbol" autocomplete="off" placeholder="novo símbolo" data-focus-key="picker-symbol" maxlength="2">
          <button type="submit" class="button small">${icon('plus')} Σ</button>
        </form>
        ${
          conflicts.length > 0
            ? html`<p class="popover-warning" role="note">${icon('alert')}<span>Em um AFD cada par (q, a) tem um único destino. Confirmar substitui ${conflicts.map(
                (symbol, index) =>
                  html`${index > 0 ? ', ' : ''}${deltaHtml(model, from, symbol)} = ${stateHtml(model, getTransition(model, from, symbol))}`,
              )}.</span></p>`
            : ''
        }
        <footer class="popover-actions">
          <button type="button" class="button ghost" data-picker="cancel">Cancelar</button>
          <button type="button" class="button ${confirmLabel === 'Confirmar' ? 'primary' : 'danger'}" data-picker="confirm"
            ${purpose === 'create' && selected.size === 0 ? 'disabled' : ''}>${confirmLabel}</button>
        </footer>
      </div>`,
    );
    positionPopover(from, to);
  }

  /** Opens below the states, else above, else beside them, so they stay visible. */
  function positionPopover(from, to) {
    const model = store.model;
    const a = findState(model, from);
    const b = findState(model, to);
    const wrapRect = wrap.getBoundingClientRect();
    const width = Math.min(340, wrapRect.width - 24);
    popover.style.width = `${width}px`;
    const height = popover.offsetHeight;
    const middle = toWrapPoint({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const below = toWrapPoint({ x: a.x, y: Math.max(a.y, b.y) + STATE_RADIUS + 14 }).y;
    const loopRoom = from === to ? 70 : 0;
    const above =
      toWrapPoint({ x: a.x, y: Math.min(a.y, b.y) - STATE_RADIUS - 14 - loopRoom }).y - height;
    let left = middle.x - width / 2;
    let top = below;
    if (below + height > wrapRect.height - 8) {
      top = above;
      if (above < 8) {
        const right = toWrapPoint({ x: Math.max(a.x, b.x) + STATE_RADIUS + 16, y: a.y }).x;
        const leftSide =
          toWrapPoint({ x: Math.min(a.x, b.x) - STATE_RADIUS - 16, y: a.y }).x - width;
        left = right + width <= wrapRect.width - 12 ? right : leftSide;
        top = middle.y - height / 2;
      }
    }
    popover.style.left = `${clamp(left, 12, wrapRect.width - width - 12)}px`;
    popover.style.top = `${clamp(top, 8, wrapRect.height - height - 8)}px`;
  }

  function toggleSymbol(symbol) {
    if (editing?.kind !== 'symbols') return;
    if (editing.selected.has(symbol)) editing.selected.delete(symbol);
    else editing.selected.add(symbol);
    renderSymbolPicker();
  }

  function confirmSymbols() {
    const { from, to, selected } = editing;
    closeEditors();
    commands.setEdgeSymbols(from, to, [...selected]);
    focusDiagramElement(`state:${from}`);
  }

  popover.addEventListener('click', (event) => {
    const toggle = event.target.closest('.symbol-toggle');
    if (toggle) {
      toggleSymbol(toggle.dataset.symbol);
      return;
    }
    const action = event.target.closest('[data-picker]')?.dataset.picker;
    if (action === 'cancel') closeEditors();
    if (action === 'confirm') confirmSymbols();
  });

  popover.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = event.target.querySelector('input[name="symbol"]');
    const symbol = input.value.trim();
    if (!commands.addSymbol(symbol)) return;
    editing.selected.add(symbol);
    renderSymbolPicker();
    popover.querySelector(`[data-focus-key="toggle:${attributeSelectorValue(symbol)}"]`)?.focus();
  });

  popover.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      const origin = editing?.from;
      closeEditors();
      if (origin) focusDiagramElement(`state:${origin}`);
      return;
    }
    if (event.target.matches('input')) return;
    if (event.key === 'Enter' && !event.target.matches('[data-picker]')) {
      event.preventDefault();
      if (editing.selected.size > 0 || editing.purpose === 'edit') confirmSymbols();
      return;
    }
    if (event.key.length === 1 && store.model.alphabet.includes(event.key)) {
      event.preventDefault();
      toggleSymbol(event.key);
      popover
        .querySelector(`[data-focus-key="toggle:${attributeSelectorValue(event.key)}"]`)
        ?.focus();
    }
  });

  // ── shared ─────────────────────────────────────────────────────────────────

  /** Runs after the browser has focused the node under the pointer (mousedown default). */
  function afterNativeFocus(open) {
    setTimeout(open, 0);
  }

  function closeEditors() {
    if (editing?.kind === 'symbols') {
      popover.hidden = true;
      popover.innerHTML = '';
    }
    if (editing?.kind === 'rename') {
      const { id } = editing;
      editing = null;
      renameInput.hidden = true;
      applyRename(id);
    }
    editing = null;
  }

  function focusDiagramElement(key) {
    queueMicrotask(() =>
      content.querySelector(`[data-focus-key="${attributeSelectorValue(key)}"]`)?.focus(),
    );
  }

  function onDocumentPointerDown(event) {
    if (
      editing?.kind === 'symbols' &&
      !popover.contains(event.target) &&
      !wrap.contains(event.target)
    ) {
      closeEditors();
    }
  }

  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointercancel', cancelInteraction);
  svg.addEventListener('dblclick', onDoubleClick);
  svg.addEventListener('keydown', onKeyDown);
  svg.addEventListener('focusin', onFocusIn);
  document.addEventListener('pointerdown', onDocumentPointerDown);

  return {
    render: renderDiagram,
    canvasSize,
    /** Esc: closes the picker, cancels a pending transition, then clears the selection. */
    escape() {
      if (editing) {
        closeEditors();
        return true;
      }
      if (interaction) {
        cancelInteraction();
        return true;
      }
      return false;
    },
    isBusy: () => editing !== null || interaction !== null,
    destroy() {
      document.removeEventListener('pointerdown', onDocumentPointerDown);
    },
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}
