import { describe, expect, it, vi } from 'vitest';
import { addState, createAutomaton } from '../../../src/engine/automaton.js';
import { createStore } from '../../../src/engine/store.js';

describe('createStore', () => {
  it('applies an update and notifies subscribers', () => {
    const store = createStore(createAutomaton());
    const listener = vi.fn();
    store.subscribe(listener);

    store.apply((model) => addState(model));

    expect(store.model.states).toHaveLength(1);
    expect(listener).toHaveBeenCalledWith(store.model, { type: 'apply' });
  });

  it('ignores updates that return the same model', () => {
    const store = createStore(createAutomaton());
    const listener = vi.fn();
    store.subscribe(listener);

    store.apply((model) => model);

    expect(listener).not.toHaveBeenCalled();
    expect(store.canUndo).toBe(false);
  });

  it('undoes and redoes recorded changes', () => {
    const store = createStore(createAutomaton());
    store.apply((model) => addState(model));
    store.apply((model) => addState(model));

    expect(store.undo()).toBe(true);
    expect(store.model.states).toHaveLength(1);
    expect(store.redo()).toBe(true);
    expect(store.model.states).toHaveLength(2);
  });

  it('drops the redo branch after a new change', () => {
    const store = createStore(createAutomaton());
    store.apply((model) => addState(model));
    store.undo();
    store.apply((model) => addState(model, { x: 5 }));

    expect(store.canRedo).toBe(false);
  });

  it('merges unrecorded updates into the previous history entry', () => {
    const store = createStore(createAutomaton());
    store.apply((model) => addState(model, { x: 0 }));
    store.apply((model) => ({ ...model, name: 'Movido' }), { record: false });

    store.undo();

    expect(store.model.states).toHaveLength(0);
  });

  it('keeps the history bounded', () => {
    const store = createStore(createAutomaton(), { historyLimit: 2 });
    for (let index = 0; index < 4; index += 1) store.apply((model) => addState(model));

    expect(store.undo()).toBe(true);
    expect(store.undo()).toBe(true);
    expect(store.undo()).toBe(false);
  });

  it('resets to another model and clears the history', () => {
    const store = createStore(createAutomaton());
    store.apply((model) => addState(model));
    const listener = vi.fn();
    store.subscribe(listener);

    store.reset(createAutomaton({ name: 'Novo' }));

    expect(store.model.name).toBe('Novo');
    expect(store.canUndo).toBe(false);
    expect(listener).toHaveBeenCalledWith(store.model, { type: 'reset' });
  });

  it('lets a subscriber stop listening', () => {
    const store = createStore(createAutomaton());
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    unsubscribe();
    store.apply((model) => addState(model));

    expect(listener).not.toHaveBeenCalled();
  });
});
