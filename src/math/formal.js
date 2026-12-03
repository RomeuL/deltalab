/**
 * Módulo Matemático (cap. 12, camada 4): derives the set-theoretic view of the
 * automaton — Q × Σ, the transition table, the image of δ, reachability and the
 * structural diagnosis shown in the "Área de Análise".
 */
import { findState, getTransition } from '../engine/automaton.js';

export function cartesianProduct(model) {
  return model.states.flatMap((state) =>
    model.alphabet.map((symbol) => ({ state: state.id, symbol })),
  );
}

export function transitionTable(model) {
  return {
    symbols: [...model.alphabet],
    rows: model.states.map((state) => ({
      state,
      initial: model.initial === state.id,
      final: state.final,
      cells: model.alphabet.map((symbol) => ({
        symbol,
        target: findState(model, getTransition(model, state.id, symbol)),
      })),
    })),
  };
}

export function missingPairs(model) {
  return cartesianProduct(model).filter(
    (pair) => getTransition(model, pair.state, pair.symbol) === null,
  );
}

/** δ is a total function when every pair of Q × Σ (with Q, Σ ≠ ∅) has a target. */
export function isTotalFunction(model) {
  return model.states.length > 0 && model.alphabet.length > 0 && missingPairs(model).length === 0;
}

/** Im(δ) ⊆ Q, in the order the states were created. */
export function transitionImage(model) {
  const targets = new Set(Object.values(model.transitions).flatMap((row) => Object.values(row)));
  return model.states.filter((state) => targets.has(state.id)).map((state) => state.id);
}

/** Vertices reachable from q0 in the directed graph of δ. */
export function reachableStates(model) {
  if (!model.initial) return [];
  const seen = new Set([model.initial]);
  const pending = [model.initial];
  while (pending.length > 0) {
    const from = pending.pop();
    for (const to of Object.values(model.transitions[from] ?? {})) {
      if (seen.has(to)) continue;
      seen.add(to);
      pending.push(to);
    }
  }
  return model.states.filter((state) => seen.has(state.id)).map((state) => state.id);
}

export function unreachableStates(model) {
  if (!model.initial) return [];
  const reachable = new Set(reachableStates(model));
  return model.states.filter((state) => !reachable.has(state.id)).map((state) => state.id);
}

export function powerSetSize(cardinality) {
  return 2 ** cardinality;
}

/** All |Σ|^k strings of length k, ordered by the order of Σ. */
export function stringsOfLength(alphabet, length) {
  if (length === 0) return [''];
  if (alphabet.length === 0) return [];
  return stringsOfLength(alphabet, length - 1).flatMap((prefix) =>
    alphabet.map((symbol) => prefix + symbol),
  );
}

/**
 * Metrics and issues for the "Área de Análise". Issues carry codes and ids so the
 * interface can phrase them; they are ordered from blocking to advisory.
 */
export function analyzeStructure(model) {
  const pairs = cartesianProduct(model);
  const missing = missingPairs(model);
  const unreachable = unreachableStates(model);
  const finalCount = model.states.filter((state) => state.final).length;
  const hasStates = model.states.length > 0;
  const issues = [];

  if (!hasStates) issues.push({ code: 'no-states', level: 'error' });
  if (model.alphabet.length === 0) issues.push({ code: 'no-alphabet', level: 'error' });
  if (hasStates && !model.initial) issues.push({ code: 'no-initial', level: 'error' });
  if (hasStates && finalCount === 0) issues.push({ code: 'no-finals', level: 'warning' });
  if (missing.length > 0) {
    issues.push({ code: 'missing-transitions', level: 'warning', pairs: missing });
  }
  if (unreachable.length > 0) {
    issues.push({ code: 'unreachable', level: 'warning', states: unreachable });
  }

  return {
    stateCount: model.states.length,
    symbolCount: model.alphabet.length,
    finalCount,
    pairCount: pairs.length,
    definedCount: pairs.length - missing.length,
    total: isTotalFunction(model),
    missing,
    unreachable,
    issues,
  };
}
