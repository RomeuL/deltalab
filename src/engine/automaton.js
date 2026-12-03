/**
 * Motor de Autômatos (cap. 12, camada 3): the single source of truth of the
 * quintuple M = (Q, Σ, δ, q0, F). Every function is pure and returns a new model,
 * so the store can keep an undo history and every view derives from the same data.
 *
 * Model shape:
 *   { name, type: 'AFD', states: [{ id, name, x, y, final }], alphabet: [symbol],
 *     initial: stateId | null, transitions: { [fromId]: { [symbol]: toId } } }
 *
 * δ is stored as a map from (state, symbol) to one target, which makes the
 * deterministic rule of the AFD structural instead of something to re-check.
 */

export const AUTOMATON_TYPES = Object.freeze({ DFA: 'AFD', NFA: 'AFND' });

const MAX_PROJECT_NAME_LENGTH = 60;
const MAX_STATE_NAME_LENGTH = 12;
const STATE_NAME_PATTERN = /^[\p{L}\p{N}_'-]+$/u;
const EMPTY_STRING_SYMBOL = 'ε';
const RESERVED_SYMBOLS = new Set([',', '{', '}', '(', ')', '|']);

export class AutomatonError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'AutomatonError';
  }
}

export function createAutomaton({ name = 'Automato_1', alphabet = [] } = {}) {
  const empty = {
    name: validateProjectName(name),
    type: AUTOMATON_TYPES.DFA,
    states: [],
    alphabet: [],
    initial: null,
    transitions: {},
  };
  return alphabet.reduce(addSymbol, empty);
}

export function renameProject(model, name) {
  return { ...model, name: validateProjectName(name) };
}

export function validateProjectName(name) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) throw new AutomatonError('Dê um nome ao projeto.');
  if (trimmed.length > MAX_PROJECT_NAME_LENGTH) {
    throw new AutomatonError(
      `O nome do projeto pode ter até ${MAX_PROJECT_NAME_LENGTH} caracteres.`,
    );
  }
  return trimmed;
}

// ── Q: states ────────────────────────────────────────────────────────────────

export function findState(model, id) {
  return model.states.find((state) => state.id === id) ?? null;
}

function requireState(model, id) {
  const state = findState(model, id);
  if (!state) throw new AutomatonError('Estado não encontrado.');
  return state;
}

export function nextStateId(model) {
  const highest = model.states.reduce(
    (max, state) => Math.max(max, Number(state.id.slice(1)) || 0),
    0,
  );
  return `s${highest + 1}`;
}

export function defaultStateName(model) {
  const used = new Set(model.states.map((state) => state.name));
  let index = 0;
  while (used.has(`q${index}`)) index += 1;
  return `q${index}`;
}

export function validateStateName(model, name, ignoredId = null) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) throw new AutomatonError('O nome do estado não pode ficar vazio.');
  if ([...trimmed].length > MAX_STATE_NAME_LENGTH) {
    throw new AutomatonError(`O nome do estado pode ter até ${MAX_STATE_NAME_LENGTH} caracteres.`);
  }
  if (!STATE_NAME_PATTERN.test(trimmed)) {
    throw new AutomatonError("Use apenas letras, números, _, ' ou - no nome do estado.");
  }
  const taken = model.states.some((state) => state.name === trimmed && state.id !== ignoredId);
  if (taken) throw new AutomatonError(`Já existe um estado chamado ${trimmed}.`);
  return trimmed;
}

export function addState(model, { x = 0, y = 0, name } = {}) {
  const state = {
    id: nextStateId(model),
    name: validateStateName(model, name ?? defaultStateName(model)),
    x: requireCoordinate(x),
    y: requireCoordinate(y),
    final: false,
  };
  return { ...model, states: [...model.states, state] };
}

export function renameState(model, id, name) {
  requireState(model, id);
  return updateState(model, id, { name: validateStateName(model, name, id) });
}

export function moveState(model, id, x, y) {
  requireState(model, id);
  return updateState(model, id, { x: requireCoordinate(x), y: requireCoordinate(y) });
}

export function removeState(model, id) {
  requireState(model, id);
  const transitions = {};
  for (const [from, row] of Object.entries(model.transitions)) {
    if (from === id) continue;
    const kept = Object.fromEntries(Object.entries(row).filter(([, to]) => to !== id));
    if (Object.keys(kept).length > 0) transitions[from] = kept;
  }
  return {
    ...model,
    states: model.states.filter((state) => state.id !== id),
    initial: model.initial === id ? null : model.initial,
    transitions,
  };
}

/** "Limpar tela": removes Q, q0, F and δ while keeping Σ and the project name. */
export function clearStates(model) {
  return { ...model, states: [], initial: null, transitions: {} };
}

// ── q0 and F ─────────────────────────────────────────────────────────────────

export function setInitialState(model, id) {
  if (id !== null) requireState(model, id);
  return { ...model, initial: id };
}

export function setFinal(model, id, final) {
  requireState(model, id);
  return updateState(model, id, { final: Boolean(final) });
}

// ── Σ: alphabet ──────────────────────────────────────────────────────────────

export function addSymbol(model, symbol) {
  const candidate = String(symbol ?? '').trim();
  if (!candidate) throw new AutomatonError('Digite um símbolo para adicionar a Σ.');
  if ([...candidate].length !== 1) {
    throw new AutomatonError('Cada símbolo de Σ deve ter um único caractere.');
  }
  if (candidate === EMPTY_STRING_SYMBOL) {
    throw new AutomatonError('ε representa a cadeia vazia e não pode pertencer a Σ.');
  }
  if (RESERVED_SYMBOLS.has(candidate)) {
    throw new AutomatonError(`O caractere "${candidate}" é reservado para a notação de conjuntos.`);
  }
  if (model.alphabet.includes(candidate)) {
    throw new AutomatonError(`O símbolo ${candidate} já pertence a Σ.`);
  }
  return { ...model, alphabet: [...model.alphabet, candidate] };
}

export function removeSymbol(model, symbol) {
  requireSymbol(model, symbol);
  const transitions = {};
  for (const [from, row] of Object.entries(model.transitions)) {
    const kept = Object.fromEntries(Object.entries(row).filter(([label]) => label !== symbol));
    if (Object.keys(kept).length > 0) transitions[from] = kept;
  }
  return { ...model, alphabet: model.alphabet.filter((item) => item !== symbol), transitions };
}

function requireSymbol(model, symbol) {
  if (!model.alphabet.includes(symbol)) {
    throw new AutomatonError(
      `O símbolo ${symbol} não pertence a Σ. Adicione-o ao alfabeto antes de usá-lo.`,
    );
  }
}

// ── δ: transition function ───────────────────────────────────────────────────

export function getTransition(model, from, symbol) {
  return model.transitions[from]?.[symbol] ?? null;
}

/** Defines δ(from, symbol) = to, replacing any previous target; `to = null` clears it. */
export function setTransition(model, from, symbol, to) {
  requireState(model, from);
  requireSymbol(model, symbol);
  if (to !== null) requireState(model, to);

  const row = { ...model.transitions[from] };
  if (to === null) delete row[symbol];
  else row[symbol] = to;

  const transitions = { ...model.transitions, [from]: row };
  if (Object.keys(row).length === 0) delete transitions[from];
  return { ...model, transitions };
}

/** Makes `symbols` exactly the labels of the edge from → to. */
export function setEdgeSymbols(model, from, to, symbols) {
  for (const symbol of symbols) requireSymbol(model, symbol);
  const wanted = new Set(symbols);
  return model.alphabet.reduce((current, symbol) => {
    if (wanted.has(symbol)) return setTransition(current, from, symbol, to);
    if (getTransition(current, from, symbol) === to) {
      return setTransition(current, from, symbol, null);
    }
    return current;
  }, model);
}

export function listTransitions(model) {
  return model.states.flatMap((state) =>
    model.alphabet
      .map((symbol) => ({ from: state.id, symbol, to: getTransition(model, state.id, symbol) }))
      .filter((transition) => transition.to !== null),
  );
}

/** One entry per drawn arrow: the symbols that share the same pair of states. */
export function groupedEdges(model) {
  const edges = new Map();
  for (const { from, symbol, to } of listTransitions(model)) {
    const key = `${from}→${to}`;
    if (!edges.has(key)) edges.set(key, { from, to, symbols: [] });
    edges.get(key).symbols.push(symbol);
  }
  return [...edges.values()];
}

// ── helpers ──────────────────────────────────────────────────────────────────

function updateState(model, id, patch) {
  return {
    ...model,
    states: model.states.map((state) => (state.id === id ? { ...state, ...patch } : state)),
  };
}

function requireCoordinate(value) {
  if (!Number.isFinite(value)) throw new AutomatonError('Posição inválida para o estado.');
  return value;
}
