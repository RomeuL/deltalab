/**
 * Holds the current automaton and its undo history. Interactions in the visual
 * editor or in the transition table only reach the model through `apply`, and
 * every view re-renders from the notification (one-way data flow, cap. 12).
 */
export function createStore(initialModel, { historyLimit = 100 } = {}) {
  let current = initialModel;
  let past = [];
  let future = [];
  const listeners = new Set();

  function notify(type) {
    for (const listener of listeners) listener(current, { type });
  }

  return {
    get model() {
      return current;
    },
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },

    /** `record: false` folds the change into the last history entry (e.g. while dragging). */
    apply(update, { record = true } = {}) {
      const next = update(current);
      if (next === current) return current;
      if (record) {
        past = [...past, current].slice(-historyLimit);
        future = [];
      }
      current = next;
      notify('apply');
      return current;
    },

    undo() {
      if (past.length === 0) return false;
      future = [current, ...future];
      current = past.at(-1);
      past = past.slice(0, -1);
      notify('undo');
      return true;
    },

    redo() {
      if (future.length === 0) return false;
      past = [...past, current];
      current = future[0];
      future = future.slice(1);
      notify('redo');
      return true;
    },

    reset(model) {
      current = model;
      past = [];
      future = [];
      notify('reset');
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
