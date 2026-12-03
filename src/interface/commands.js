/**
 * The operations a student can perform, shared by the diagram, the table and
 * the panels. Every one goes through the engine; rule violations surface as a
 * plain-language toast instead of an exception.
 */

import { findFreeSpot, layeredLayout } from '../editor/layout.js';
import {
  AutomatonError,
  addState,
  addSymbol,
  clearStates,
  findState,
  getTransition,
  moveState,
  removeState,
  removeSymbol,
  renameProject,
  renameState,
  setEdgeSymbols,
  setFinal,
  setInitialState,
  setTransition,
} from '../engine/automaton.js';
import { nameText } from './notation.js';

export function createCommands({ store, ui, toast, canvasSize, refresh }) {
  function attempt(update, options) {
    try {
      store.apply(update, options);
      return true;
    } catch (error) {
      if (!(error instanceof AutomatonError)) throw error;
      toast.error(error.message);
      return false;
    }
  }

  /** Destructive edits are not confirmed up front: they offer an undo instead. */
  function attemptWithUndo(message, update) {
    if (!attempt(update)) return false;
    const after = store.model;
    toast.info(message, {
      action: {
        label: 'Desfazer',
        run: () => {
          if (store.model === after) store.undo();
        },
      },
    });
    return true;
  }

  const label = (id) => nameText(findState(store.model, id)?.name ?? '?');

  return {
    refresh,
    hint: (message) => toast.info(message),
    select(selection) {
      ui.set({ selection });
    },
    setTool(tool) {
      ui.set({ tool });
    },

    addState(position) {
      const spot = position ?? findFreeSpot(store.model.states, canvasSize());
      const added = attempt((model) => {
        const next = addState(model, spot);
        return next.initial ? next : setInitialState(next, next.states.at(-1).id);
      });
      if (!added) return null;
      const state = store.model.states.at(-1);
      ui.set({ selection: { kind: 'state', id: state.id } });
      if (store.model.states.length === 1) {
        toast.info(
          `${nameText(state.name)} foi definido como estado inicial. Você pode trocá-lo no painel de propriedades.`,
        );
      }
      return state.id;
    },

    renameState: (id, name) => attempt((model) => renameState(model, id, name)),

    moveState: (id, x, y, { record = true } = {}) =>
      attempt((model) => moveState(model, id, x, y), { record }),

    removeState(id) {
      const removed = attemptWithUndo(
        `Estado ${label(id)} removido com as transições ligadas a ele.`,
        (model) => removeState(model, id),
      );
      if (removed) ui.set({ selection: null });
    },

    removeEdge(from, to) {
      const removed = attemptWithUndo(
        `Transição ${label(from)} → ${label(to)} removida.`,
        (model) => setEdgeSymbols(model, from, to, []),
      );
      if (removed) ui.set({ selection: null });
    },

    setEdgeSymbols(from, to, symbols) {
      const redirected = symbols.filter((symbol) => {
        const target = getTransition(store.model, from, symbol);
        return target !== null && target !== to;
      });
      if (!attempt((model) => setEdgeSymbols(model, from, to, symbols))) return;
      ui.set({ selection: symbols.length > 0 ? { kind: 'edge', from, to } : null });
      if (redirected.length > 0) {
        toast.info(
          `Determinismo mantido: ${redirected.map((symbol) => `δ(${label(from)}, ${symbol})`).join(', ')} agora leva a ${label(to)}.`,
        );
      }
    },

    setTransition: (from, symbol, to) => attempt((model) => setTransition(model, from, symbol, to)),
    setInitial: (id) => attempt((model) => setInitialState(model, id)),
    setFinal: (id, final) => attempt((model) => setFinal(model, id, final)),
    addSymbol: (symbol) => attempt((model) => addSymbol(model, symbol)),

    removeSymbol(symbol) {
      const affected = Object.values(store.model.transitions).filter((row) => symbol in row).length;
      const message =
        affected > 0
          ? `Símbolo ${symbol} removido de Σ com ${affected} ${affected === 1 ? 'transição' : 'transições'}.`
          : `Símbolo ${symbol} removido de Σ.`;
      attemptWithUndo(message, (model) => removeSymbol(model, symbol));
    },

    renameProject: (name) => attempt((model) => renameProject(model, name)),

    clearCanvas() {
      if (store.model.states.length === 0) return;
      const cleared = attemptWithUndo(
        'Diagrama limpo. Σ e o nome do projeto foram mantidos.',
        clearStates,
      );
      if (cleared) ui.set({ selection: null });
    },

    organize() {
      const positions = layeredLayout(store.model, canvasSize());
      attempt((model) =>
        [...positions].reduce((next, [id, point]) => moveState(next, id, point.x, point.y), model),
      );
    },

    undo: () => store.undo(),
    redo: () => store.redo(),
  };
}
