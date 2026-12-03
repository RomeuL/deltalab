import { describe, expect, it } from 'vitest';
import {
  addState,
  createAutomaton,
  setFinal,
  setInitialState,
  setTransition,
} from '../../../src/engine/automaton.js';
import {
  analyzeStructure,
  cartesianProduct,
  isTotalFunction,
  missingPairs,
  powerSetSize,
  reachableStates,
  stringsOfLength,
  transitionImage,
  transitionTable,
  unreachableStates,
} from '../../../src/math/formal.js';
import { buildEndsWithOne, buildStartsWithA } from '../support/fixtures.js';

describe('cartesian product Q × Σ', () => {
  it('lists the four ordered pairs of the manual example in order', () => {
    expect(cartesianProduct(buildEndsWithOne())).toEqual([
      { state: 's1', symbol: '0' },
      { state: 's1', symbol: '1' },
      { state: 's2', symbol: '0' },
      { state: 's2', symbol: '1' },
    ]);
  });

  it('has |Q| · |Σ| elements', () => {
    let model = createAutomaton({ alphabet: ['a', 'b', 'c'] });
    model = addState(addState(model));

    expect(cartesianProduct(model)).toHaveLength(6);
  });
});

describe('transition table', () => {
  it('crosses states (rows) with symbols (columns) like the manual table', () => {
    const table = transitionTable(buildEndsWithOne());

    expect(table.symbols).toEqual(['0', '1']);
    expect(
      table.rows.map((row) => ({
        state: row.state.name,
        initial: row.initial,
        final: row.final,
        targets: row.cells.map((cell) => cell.target?.name ?? null),
      })),
    ).toEqual([
      { state: 'q0', initial: true, final: false, targets: ['q0', 'q1'] },
      { state: 'q1', initial: false, final: true, targets: ['q0', 'q1'] },
    ]);
  });

  it('leaves undefined cells empty', () => {
    const table = transitionTable(buildStartsWithA());

    expect(table.rows[0].cells.map((cell) => cell.target?.name ?? null)).toEqual(['q1', null]);
  });
});

describe('totality of δ', () => {
  it('is total when every pair of Q × Σ has a target', () => {
    expect(isTotalFunction(buildEndsWithOne())).toBe(true);
    expect(missingPairs(buildEndsWithOne())).toEqual([]);
  });

  it('lists the pairs without a target', () => {
    const model = buildStartsWithA();

    expect(isTotalFunction(model)).toBe(false);
    expect(missingPairs(model)).toEqual([{ state: 's1', symbol: 'b' }]);
  });

  it('is not total while Q or Σ is empty', () => {
    expect(isTotalFunction(createAutomaton())).toBe(false);
  });
});

describe('image and reachability', () => {
  it('collects the image of δ in state order', () => {
    expect(transitionImage(buildEndsWithOne())).toEqual(['s1', 's2']);
    expect(transitionImage(buildStartsWithA())).toEqual(['s2']);
  });

  it('finds the states reachable from q0', () => {
    let model = addState(buildEndsWithOne());
    model = setTransition(model, 's3', '0', 's1');

    expect(reachableStates(model)).toEqual(['s1', 's2']);
    expect(unreachableStates(model)).toEqual(['s3']);
  });

  it('reports no reachability without an initial state', () => {
    const model = setInitialState(buildEndsWithOne(), null);

    expect(reachableStates(model)).toEqual([]);
    expect(unreachableStates(model)).toEqual([]);
  });
});

describe('cardinality and combinatorics', () => {
  it('computes |℘(Q)| = 2^|Q|', () => {
    expect(powerSetSize(0)).toBe(1);
    expect(powerSetSize(2)).toBe(4);
    expect(powerSetSize(5)).toBe(32);
  });

  it('generates the |Σ|^k strings of length k in alphabet order', () => {
    expect(stringsOfLength(['0', '1'], 0)).toEqual(['']);
    expect(stringsOfLength(['0', '1'], 2)).toEqual(['00', '01', '10', '11']);
    expect(stringsOfLength(['a', 'b', 'c'], 3)).toHaveLength(27);
    expect(stringsOfLength([], 2)).toEqual([]);
  });
});

describe('structural analysis', () => {
  it('summarises a complete automaton without issues', () => {
    const analysis = analyzeStructure(buildEndsWithOne());

    expect(analysis).toMatchObject({
      stateCount: 2,
      symbolCount: 2,
      finalCount: 1,
      pairCount: 4,
      definedCount: 4,
      total: true,
      issues: [],
    });
  });

  it('flags every missing piece of an empty automaton', () => {
    const codes = analyzeStructure(createAutomaton()).issues.map((issue) => issue.code);

    expect(codes).toEqual(['no-states', 'no-alphabet']);
  });

  it('flags a missing q0, an empty F, missing transitions and unreachable states', () => {
    let model = createAutomaton({ alphabet: ['0'] });
    model = addState(addState(model));
    model = setTransition(model, 's1', '0', 's1');
    const withoutInitial = analyzeStructure(model).issues.map((issue) => issue.code);

    model = setInitialState(model, 's1');
    const withInitial = analyzeStructure(model).issues;

    expect(withoutInitial).toEqual(['no-initial', 'no-finals', 'missing-transitions']);
    expect(withInitial.map((issue) => issue.code)).toEqual([
      'no-finals',
      'missing-transitions',
      'unreachable',
    ]);
    expect(withInitial[1].pairs).toEqual([{ state: 's2', symbol: '0' }]);
    expect(withInitial[2].states).toEqual(['s2']);
  });

  it('does not flag F when at least one state is final', () => {
    const model = setFinal(buildStartsWithA(), 's1', true);

    expect(analyzeStructure(model).issues.map((issue) => issue.code)).toEqual([
      'missing-transitions',
    ]);
  });
});
