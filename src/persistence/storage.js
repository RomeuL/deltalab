/**
 * Persistência Local (cap. 12, camada 6): JSON files for export/import and the
 * browser's Web Storage for the student's project library.
 */
import {
  AUTOMATON_TYPES,
  AutomatonError,
  addState,
  createAutomaton,
  setFinal,
  setInitialState,
  setTransition,
} from '../engine/automaton.js';

const FORMAT = 'deltalab-project';
const VERSION = 1;
const LIBRARY_KEY = 'deltalab:projects';
const LAST_OPENED_KEY = 'deltalab:last-project';

export function serializeProject(model) {
  return JSON.stringify({ format: FORMAT, version: VERSION, automaton: model }, null, 2);
}

export function parseProject(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new AutomatonError('O arquivo não é um JSON válido.', { cause: error });
  }
  if (data?.format !== FORMAT)
    throw new AutomatonError('Este arquivo não é um projeto do DeltaLab.');
  if (data.version !== VERSION) {
    throw new AutomatonError(`Versão de projeto não suportada: ${data.version}.`);
  }
  return rebuildAutomaton(data.automaton);
}

/**
 * Replays the stored data through the engine so a file can never bypass its
 * rules; ids are renumbered because they are internal.
 */
function rebuildAutomaton(raw) {
  try {
    return replay(raw);
  } catch (error) {
    if (!(error instanceof AutomatonError)) throw error;
    throw new AutomatonError(`Arquivo inválido: ${error.message}`, { cause: error });
  }
}

function replay(raw) {
  if (!isPlainObject(raw)) throw new AutomatonError('o autômato está ausente.');
  if (raw.type !== AUTOMATON_TYPES.DFA) {
    throw new AutomatonError('Somente AFD é suportado nesta versão (AFND chega no Estágio 2).');
  }
  if (!Array.isArray(raw.states)) throw new AutomatonError('falta a lista de estados.');
  if (!Array.isArray(raw.alphabet)) throw new AutomatonError('falta o alfabeto Σ.');
  if (!isPlainObject(raw.transitions)) throw new AutomatonError('falta a função de transição δ.');

  let model = createAutomaton({ name: raw.name, alphabet: raw.alphabet });
  const ids = new Map();

  for (const state of raw.states) {
    if (!isPlainObject(state) || typeof state.id !== 'string') {
      throw new AutomatonError('há um estado sem identificador.');
    }
    if (ids.has(state.id))
      throw new AutomatonError(`identificador de estado repetido: ${state.id}.`);
    model = addState(model, { name: state.name, x: state.x, y: state.y });
    const id = model.states.at(-1).id;
    ids.set(state.id, id);
    if (state.final === true) model = setFinal(model, id, true);
  }

  if (raw.initial !== null && raw.initial !== undefined) {
    if (!ids.has(raw.initial)) throw new AutomatonError('o estado inicial indicado não existe.');
    model = setInitialState(model, ids.get(raw.initial));
  }

  for (const [from, row] of Object.entries(raw.transitions)) {
    if (!ids.has(from) || !isPlainObject(row)) {
      throw new AutomatonError('há transição saindo de um estado inexistente.');
    }
    for (const [symbol, to] of Object.entries(row)) {
      if (!ids.has(to)) throw new AutomatonError('há transição para um estado inexistente.');
      model = setTransition(model, ids.get(from), symbol, ids.get(to));
    }
  }
  return model;
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Projects saved in Web Storage, keyed by project id. A corrupted library is
 * reported through `onError` and treated as empty so the app stays usable.
 */
export function createProjectLibrary(storage, { onError = console.error } = {}) {
  function readAll() {
    const raw = storage.getItem(LIBRARY_KEY);
    if (!raw) return {};
    try {
      const entries = JSON.parse(raw);
      return isPlainObject(entries) ? entries : {};
    } catch (error) {
      onError(
        new AutomatonError('A biblioteca de projetos salva está corrompida.', { cause: error }),
      );
      return {};
    }
  }

  function writeAll(entries) {
    storage.setItem(LIBRARY_KEY, JSON.stringify(entries));
  }

  return {
    list() {
      return Object.entries(readAll())
        .map(([id, entry]) => ({
          id,
          name: entry.automaton?.name ?? 'Sem nome',
          updatedAt: entry.updatedAt ?? 0,
          stateCount: entry.automaton?.states?.length ?? 0,
        }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    },

    load(id) {
      const entry = readAll()[id];
      if (!entry) return null;
      return rebuildAutomaton(entry.automaton);
    },

    save(id, model, updatedAt = Date.now()) {
      writeAll({ ...readAll(), [id]: { updatedAt, automaton: model } });
    },

    remove(id) {
      const { [id]: _removed, ...rest } = readAll();
      writeAll(rest);
      if (this.lastOpened() === id) storage.removeItem(LAST_OPENED_KEY);
    },

    lastOpened() {
      const id = storage.getItem(LAST_OPENED_KEY);
      return id && readAll()[id] ? id : null;
    },

    setLastOpened(id) {
      storage.setItem(LAST_OPENED_KEY, id);
    },
  };
}

export function createProjectId() {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** In-memory Web Storage stand-in for browsers where localStorage is blocked. */
export function createMemoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}
