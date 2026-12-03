import { describe, expect, it, vi } from 'vitest';
import { createUiState, sameSelection } from '../../../src/interface/ui-state.js';

describe('createUiState', () => {
  it('notifies listeners about real changes', () => {
    const ui = createUiState({ tool: 'select', selection: null });
    const listener = vi.fn();
    ui.subscribe(listener);

    ui.set({ tool: 'state' });

    expect(listener).toHaveBeenCalledWith({ tool: 'state', selection: null });
  });

  it('stays silent when a patch changes nothing (prevents focus → select → render loops)', () => {
    const ui = createUiState({ tool: 'select', selection: { kind: 'state', id: 's1' } });
    const listener = vi.fn();
    ui.subscribe(listener);

    ui.set({ tool: 'select' });
    ui.set({ selection: { kind: 'state', id: 's1' } });

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('sameSelection', () => {
  it('compares selections by what they point at', () => {
    expect(sameSelection(null, null)).toBe(true);
    expect(sameSelection({ kind: 'state', id: 's1' }, { kind: 'state', id: 's1' })).toBe(true);
    expect(sameSelection({ kind: 'state', id: 's1' }, { kind: 'state', id: 's2' })).toBe(false);
    expect(
      sameSelection({ kind: 'edge', from: 's1', to: 's2' }, { kind: 'edge', from: 's1', to: 's2' }),
    ).toBe(true);
    expect(sameSelection({ kind: 'edge', from: 's1', to: 's2' }, null)).toBe(false);
  });
});
