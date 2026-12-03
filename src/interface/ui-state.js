/** Observable interface state (mode, tool, selection, simulation cursor). */
export function createUiState(initial) {
  let state = initial;
  const listeners = new Set();

  return {
    get() {
      return state;
    },
    /** A patch that changes nothing is ignored, so re-renders can't feed back into themselves. */
    set(patch) {
      if (typeof patch !== 'function' && isNoOp(state, patch)) return;
      const next = typeof patch === 'function' ? patch(state) : { ...state, ...patch };
      if (next === state) return;
      state = next;
      for (const listener of listeners) listener(state);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function isNoOp(state, patch) {
  return Object.entries(patch).every(([key, value]) =>
    key === 'selection' ? sameSelection(state.selection, value) : Object.is(state[key], value),
  );
}

export function sameSelection(first, second) {
  if (!first || !second) return first === second;
  return (
    first.kind === second.kind &&
    first.id === second.id &&
    first.from === second.from &&
    first.to === second.to
  );
}

export const SPEEDS = Object.freeze({
  slow: { label: 'Lenta', delay: 1400 },
  normal: { label: 'Normal', delay: 800 },
  fast: { label: 'Rápida', delay: 350 },
});

export function initialUiState({ mode = 'build', input = '' } = {}) {
  return {
    mode,
    tool: 'select',
    selection: null,
    showCaptions: true,
    guideOpen: false,
    saveStatus: 'saved',
    simulation: { input, step: 0, playing: false, started: false, speed: 'normal' },
    batteryLength: 3,
    runs: [],
  };
}
