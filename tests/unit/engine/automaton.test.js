import { describe, expect, it } from 'vitest';
import {
  AutomatonError,
  addState,
  addSymbol,
  clearStates,
  createAutomaton,
  getTransition,
  groupedEdges,
  listTransitions,
  moveState,
  removeState,
  removeSymbol,
  renameProject,
  renameState,
  setEdgeSymbols,
  setFinal,
  setInitialState,
  setTransition,
} from '../../../src/engine/automaton.js';
import { buildEndsWithOne } from '../support/fixtures.js';

describe('createAutomaton', () => {
  it('starts as an empty deterministic automaton', () => {
    const model = createAutomaton({ name: 'Reconhecedor_1', alphabet: ['0', '1'] });

    expect(model).toEqual({
      name: 'Reconhecedor_1',
      type: 'AFD',
      states: [],
      alphabet: ['0', '1'],
      initial: null,
      transitions: {},
    });
  });

  it('rejects an empty project name', () => {
    expect(() => createAutomaton({ name: '   ' })).toThrow(AutomatonError);
  });
});

describe('states (Q)', () => {
  it('names new states q0, q1, … and gives them unique ids', () => {
    const model = addState(addState(createAutomaton(), { x: 10, y: 20 }), { x: 30, y: 40 });

    expect(model.states).toEqual([
      { id: 's1', name: 'q0', x: 10, y: 20, final: false },
      { id: 's2', name: 'q1', x: 30, y: 40, final: false },
    ]);
  });

  it('reuses the lowest free default name after a removal', () => {
    let model = addState(addState(addState(createAutomaton())));
    model = removeState(model, 's1');
    model = addState(model);

    expect(model.states.map((state) => state.name)).toEqual(['q1', 'q2', 'q0']);
    expect(model.states.at(-1).id).toBe('s4');
  });

  it('renames a state and validates the new name', () => {
    const model = addState(addState(createAutomaton()));

    expect(renameState(model, 's1', ' inicio ').states[0].name).toBe('inicio');
    expect(() => renameState(model, 's1', '')).toThrow('não pode ficar vazio');
    expect(() => renameState(model, 's1', 'q1')).toThrow('Já existe um estado chamado q1');
    expect(() => renameState(model, 's1', 'q{0}')).toThrow(AutomatonError);
    expect(() => renameState(model, 's1', 'nome_muito_longo')).toThrow('até 12 caracteres');
  });

  it('keeps the same name when a state is renamed to itself', () => {
    const model = addState(createAutomaton());

    expect(renameState(model, 's1', 'q0').states[0].name).toBe('q0');
  });

  it('removes a state together with every transition that touches it', () => {
    const model = buildEndsWithOne();
    const withoutQ1 = removeState(model, 's2');

    expect(withoutQ1.states.map((state) => state.id)).toEqual(['s1']);
    expect(withoutQ1.transitions).toEqual({ s1: { 0: 's1' } });
  });

  it('clears the initial state when it is removed', () => {
    const model = removeState(buildEndsWithOne(), 's1');

    expect(model.initial).toBeNull();
  });

  it('moves a state to finite coordinates only', () => {
    const model = addState(createAutomaton());

    expect(moveState(model, 's1', 50, 60).states[0]).toMatchObject({ x: 50, y: 60 });
    expect(() => moveState(model, 's1', Number.NaN, 0)).toThrow(AutomatonError);
  });

  it('rejects operations on unknown states', () => {
    const model = createAutomaton();

    expect(() => renameState(model, 'nope', 'a')).toThrow('Estado não encontrado');
    expect(() => setInitialState(model, 'nope')).toThrow('Estado não encontrado');
  });

  it('clears every state but keeps the alphabet and the project name', () => {
    const model = clearStates(buildEndsWithOne());

    expect(model).toMatchObject({ name: 'Reconhecedor_1', alphabet: ['0', '1'], states: [] });
    expect(model.initial).toBeNull();
    expect(model.transitions).toEqual({});
  });
});

describe('initial (q0) and final (F) states', () => {
  it('keeps a single initial state', () => {
    const model = addState(addState(createAutomaton()));

    expect(setInitialState(setInitialState(model, 's1'), 's2').initial).toBe('s2');
    expect(setInitialState(model, null).initial).toBeNull();
  });

  it('marks and unmarks final states, allowing F to be empty', () => {
    const model = setFinal(addState(createAutomaton()), 's1', true);

    expect(model.states[0].final).toBe(true);
    expect(setFinal(model, 's1', false).states[0].final).toBe(false);
  });
});

describe('alphabet (Σ)', () => {
  it('accepts single-character symbols in insertion order', () => {
    const model = addSymbol(addSymbol(createAutomaton(), 'b'), 'a');

    expect(model.alphabet).toEqual(['b', 'a']);
  });

  it.each([
    ['', 'Digite um símbolo'],
    ['ab', 'um único caractere'],
    ['ε', 'cadeia vazia'],
    [',', 'reservado'],
    ['{', 'reservado'],
  ])('rejects the symbol %j', (symbol, message) => {
    expect(() => addSymbol(createAutomaton(), symbol)).toThrow(message);
  });

  it('rejects a duplicated symbol', () => {
    expect(() => addSymbol(createAutomaton({ alphabet: ['0'] }), '0')).toThrow('já pertence a Σ');
  });

  it('removes a symbol and the transitions labelled with it', () => {
    const model = removeSymbol(buildEndsWithOne(), '0');

    expect(model.alphabet).toEqual(['1']);
    expect(model.transitions).toEqual({ s1: { 1: 's2' }, s2: { 1: 's2' } });
  });

  it('refuses to remove a symbol outside Σ', () => {
    expect(() => removeSymbol(createAutomaton(), 'x')).toThrow('não pertence a Σ');
  });
});

describe('transition function (δ)', () => {
  it('keeps δ deterministic: a new target replaces the previous one', () => {
    const model = setTransition(buildEndsWithOne(), 's1', '0', 's2');

    expect(getTransition(model, 's1', '0')).toBe('s2');
  });

  it('clears a transition when the target is null', () => {
    const model = setTransition(buildEndsWithOne(), 's2', '0', null);

    expect(getTransition(model, 's2', '0')).toBeNull();
    expect(model.transitions.s2).toEqual({ 1: 's2' });
  });

  it('only accepts labels that belong to Σ', () => {
    expect(() => setTransition(buildEndsWithOne(), 's1', '2', 's2')).toThrow('não pertence a Σ');
  });

  it('only connects existing states', () => {
    expect(() => setTransition(buildEndsWithOne(), 's1', '0', 's9')).toThrow(
      'Estado não encontrado',
    );
  });

  it('sets the symbols of one edge and removes the ones left out', () => {
    let model = buildEndsWithOne();
    model = setEdgeSymbols(model, 's2', 's2', ['0', '1']);

    expect(model.transitions.s2).toEqual({ 0: 's2', 1: 's2' });
    expect(setEdgeSymbols(model, 's2', 's2', []).transitions.s2).toBeUndefined();
  });

  it('rejects edge symbols outside Σ', () => {
    expect(() => setEdgeSymbols(buildEndsWithOne(), 's1', 's2', ['x'])).toThrow('não pertence a Σ');
  });

  it('lists transitions ordered by state and by symbol', () => {
    expect(listTransitions(buildEndsWithOne())).toEqual([
      { from: 's1', symbol: '0', to: 's1' },
      { from: 's1', symbol: '1', to: 's2' },
      { from: 's2', symbol: '0', to: 's1' },
      { from: 's2', symbol: '1', to: 's2' },
    ]);
  });

  it('groups the symbols that share an edge', () => {
    const model = setEdgeSymbols(buildEndsWithOne(), 's2', 's2', ['0', '1']);

    expect(groupedEdges(model)).toEqual([
      { from: 's1', to: 's1', symbols: ['0'] },
      { from: 's1', to: 's2', symbols: ['1'] },
      { from: 's2', to: 's2', symbols: ['0', '1'] },
    ]);
  });
});

describe('immutability', () => {
  it('never mutates the model it receives', () => {
    const model = Object.freeze(buildEndsWithOne());

    expect(() => removeState(model, 's1')).not.toThrow();
    expect(() => setTransition(model, 's1', '0', null)).not.toThrow();
    expect(renameProject(model, 'Outro').name).toBe('Outro');
    expect(model.name).toBe('Reconhecedor_1');
  });
});
