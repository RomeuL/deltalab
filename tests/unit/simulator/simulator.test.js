import { describe, expect, it } from 'vitest';
import { setFinal, setInitialState } from '../../../src/engine/automaton.js';
import {
  configurationAt,
  findInvalidSymbols,
  simulate,
  VERDICT_REASONS,
} from '../../../src/simulator/simulator.js';
import { buildEndsWithOne, buildStartsWithA } from '../support/fixtures.js';

describe('simulate', () => {
  it('accepts "101" following the path of the manual (Tela 4)', () => {
    const trace = simulate(buildEndsWithOne(), '101');

    expect(trace.accepted).toBe(true);
    expect(trace.reason).toBe(VERDICT_REASONS.ACCEPTED);
    expect(trace.visited).toEqual(['s1', 's2', 's1', 's2']);
    expect(trace.steps).toEqual([
      { position: 1, symbol: '1', from: 's1', to: 's2' },
      { position: 2, symbol: '0', from: 's2', to: 's1' },
      { position: 3, symbol: '1', from: 's1', to: 's2' },
    ]);
    expect(trace.finalState).toBe('s2');
  });

  it('rejects a string that stops outside F', () => {
    const trace = simulate(buildEndsWithOne(), '10');

    expect(trace.accepted).toBe(false);
    expect(trace.reason).toBe(VERDICT_REASONS.NOT_FINAL);
    expect(trace.finalState).toBe('s1');
  });

  it('decides the empty string ε by q0 alone', () => {
    const model = buildEndsWithOne();

    expect(simulate(model, '')).toMatchObject({ accepted: false, steps: [], visited: ['s1'] });
    expect(simulate(setFinal(model, 's1', true), '').accepted).toBe(true);
  });

  it('refuses symbols outside Σ before running', () => {
    const trace = simulate(buildEndsWithOne(), '1a0b');

    expect(trace.reason).toBe(VERDICT_REASONS.INVALID_SYMBOL);
    expect(trace.invalid).toEqual([
      { index: 1, symbol: 'a' },
      { index: 3, symbol: 'b' },
    ]);
    expect(trace.steps).toEqual([]);
  });

  it('halts and rejects when δ is undefined for the pair read', () => {
    const trace = simulate(buildStartsWithA(), 'ba');

    expect(trace.accepted).toBe(false);
    expect(trace.reason).toBe(VERDICT_REASONS.UNDEFINED_TRANSITION);
    expect(trace.halt).toEqual({ position: 1, symbol: 'b', state: 's1' });
    expect(trace.steps).toEqual([{ position: 1, symbol: 'b', from: 's1', to: null }]);
  });

  it('cannot run without an initial state', () => {
    const trace = simulate(setInitialState(buildEndsWithOne(), null), '1');

    expect(trace.reason).toBe(VERDICT_REASONS.NO_INITIAL);
    expect(trace.accepted).toBe(false);
  });
});

describe('findInvalidSymbols', () => {
  it('returns the position of every symbol outside Σ', () => {
    expect(findInvalidSymbols(buildEndsWithOne(), '0x1')).toEqual([{ index: 1, symbol: 'x' }]);
    expect(findInvalidSymbols(buildEndsWithOne(), '')).toEqual([]);
  });
});

describe('configurationAt', () => {
  const trace = simulate(buildEndsWithOne(), '101');

  it('starts in q0 before reading any symbol', () => {
    expect(configurationAt(trace, 0)).toMatchObject({
      step: 0,
      total: 3,
      current: 's1',
      lastStep: null,
      prefix: '',
      remaining: '101',
      finished: false,
      activeSet: ['s1'],
    });
  });

  it('describes the configuration after k symbols', () => {
    expect(configurationAt(trace, 2)).toMatchObject({
      step: 2,
      current: 's1',
      lastStep: { position: 2, symbol: '0', from: 's2', to: 's1' },
      prefix: '10',
      remaining: '1',
      finished: false,
    });
  });

  it('clamps the step and marks the end of the string', () => {
    expect(configurationAt(trace, 99)).toMatchObject({ step: 3, current: 's2', finished: true });
    expect(configurationAt(trace, -1).step).toBe(0);
  });

  it('empties the active set once the machine halts', () => {
    const halted = configurationAt(simulate(buildStartsWithA(), 'ba'), 1);

    expect(halted).toMatchObject({ halted: true, current: 's1', activeSet: [], finished: true });
    expect(halted.remaining).toBe('a');
  });
});
