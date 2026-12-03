/**
 * Módulo Simulador (cap. 12, camada 5): reads w symbol by symbol, consults δ in
 * the engine, records the history and returns the verdict. The whole trace is
 * computed up front so the interface can move forward and backward freely.
 */
import { findState, getTransition } from '../engine/automaton.js';

export const VERDICT_REASONS = Object.freeze({
  ACCEPTED: 'accepted',
  NOT_FINAL: 'not-final',
  UNDEFINED_TRANSITION: 'undefined-transition',
  INVALID_SYMBOL: 'invalid-symbol',
  NO_INITIAL: 'no-initial',
});

export function findInvalidSymbols(model, input) {
  return [...input]
    .map((symbol, index) => ({ index, symbol }))
    .filter(({ symbol }) => !model.alphabet.includes(symbol));
}

export function simulate(model, input) {
  const symbols = [...input];
  const blank = {
    input,
    symbols,
    steps: [],
    visited: [],
    finalState: null,
    halt: null,
    invalid: [],
    accepted: false,
  };

  if (!model.initial) return { ...blank, reason: VERDICT_REASONS.NO_INITIAL };

  const invalid = findInvalidSymbols(model, input);
  if (invalid.length > 0) return { ...blank, invalid, reason: VERDICT_REASONS.INVALID_SYMBOL };

  let current = model.initial;
  const visited = [current];
  const steps = [];

  for (const [index, symbol] of symbols.entries()) {
    const next = getTransition(model, current, symbol);
    steps.push({ position: index + 1, symbol, from: current, to: next });
    if (next === null) {
      return {
        ...blank,
        steps,
        visited,
        finalState: current,
        halt: { position: index + 1, symbol, state: current },
        reason: VERDICT_REASONS.UNDEFINED_TRANSITION,
      };
    }
    current = next;
    visited.push(current);
  }

  const accepted = Boolean(findState(model, current)?.final);
  return {
    ...blank,
    steps,
    visited,
    finalState: current,
    accepted,
    reason: accepted ? VERDICT_REASONS.ACCEPTED : VERDICT_REASONS.NOT_FINAL,
  };
}

/** The machine configuration after `step` symbols have been read. */
export function configurationAt(trace, step) {
  const total = trace.steps.length;
  const index = Math.min(Math.max(step, 0), total);
  const lastStep = index > 0 ? trace.steps[index - 1] : null;
  const halted = lastStep !== null && lastStep.to === null;
  const current = lastStep ? (halted ? lastStep.from : lastStep.to) : (trace.visited[0] ?? null);

  return {
    step: index,
    total,
    lastStep,
    current,
    halted,
    prefix: trace.symbols.slice(0, index).join(''),
    remaining: trace.symbols.slice(index).join(''),
    finished: index === total,
    activeSet: halted || current === null ? [] : [current],
  };
}
