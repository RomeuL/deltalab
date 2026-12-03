import { describe, expect, it } from 'vitest';
import { AutomatonError } from '../../../src/engine/automaton.js';
import {
  createMemoryStorage,
  createProjectLibrary,
  parseProject,
  serializeProject,
} from '../../../src/persistence/storage.js';
import { buildEndsWithOne } from '../support/fixtures.js';

const memoryStorage = createMemoryStorage;

function projectJson(automaton) {
  return JSON.stringify({ format: 'deltalab-project', version: 1, automaton });
}

describe('serializeProject / parseProject', () => {
  it('round-trips an automaton', () => {
    const model = buildEndsWithOne();

    expect(parseProject(serializeProject(model))).toEqual(model);
  });

  it('renumbers foreign ids while keeping the structure', () => {
    const model = parseProject(
      projectJson({
        name: 'Importado',
        type: 'AFD',
        alphabet: ['a'],
        initial: 'x',
        states: [
          { id: 'x', name: 'p', x: 1, y: 2, final: false },
          { id: 'y', name: 'r', x: 3, y: 4, final: true },
        ],
        transitions: { x: { a: 'y' } },
      }),
    );

    expect(model.initial).toBe('s1');
    expect(model.transitions).toEqual({ s1: { a: 's2' } });
    expect(model.states[1]).toEqual({ id: 's2', name: 'r', x: 3, y: 4, final: true });
  });

  it.each([
    ['not json', 'não é um JSON válido'],
    [JSON.stringify({ format: 'other' }), 'não é um projeto do DeltaLab'],
    [JSON.stringify({ format: 'deltalab-project', version: 9 }), 'Versão de projeto'],
  ])('rejects %j', (text, message) => {
    expect(() => parseProject(text)).toThrow(message);
  });

  it.each([
    [{ type: 'AFND' }, 'Somente AFD'],
    [{ states: 'q0' }, 'lista de estados'],
    [
      {
        states: [
          { id: 'a', name: 'q0', x: 0, y: 0 },
          { id: 'a', name: 'q1', x: 0, y: 0 },
        ],
      },
      'repetido',
    ],
    [{ states: [{ id: 'a', name: 'q0', x: 'left', y: 0 }] }, 'Posição inválida'],
    [{ initial: 'ghost' }, 'estado inicial'],
    [{ transitions: { s1: { 0: 'ghost' } } }, 'estado inexistente'],
    [{ transitions: { s1: { 9: 's2' } } }, 'não pertence a Σ'],
    [{ alphabet: ['ab'] }, 'único caractere'],
  ])('rejects an automaton with %j', (override, message) => {
    const automaton = {
      ...JSON.parse(serializeProject(buildEndsWithOne())).automaton,
      ...override,
    };

    expect(() => parseProject(projectJson(automaton))).toThrow(message);
    expect(() => parseProject(projectJson(automaton))).toThrow(AutomatonError);
  });
});

describe('createProjectLibrary', () => {
  it('saves, lists, loads and removes projects', () => {
    const library = createProjectLibrary(memoryStorage());
    const model = buildEndsWithOne();

    library.save('p1', model, 100);
    library.save('p2', { ...model, name: 'Segundo' }, 200);

    expect(library.list()).toEqual([
      { id: 'p2', name: 'Segundo', updatedAt: 200, stateCount: 2 },
      { id: 'p1', name: 'Reconhecedor_1', updatedAt: 100, stateCount: 2 },
    ]);
    expect(library.load('p1')).toEqual(model);

    library.remove('p2');

    expect(library.list().map((entry) => entry.id)).toEqual(['p1']);
  });

  it('returns null for an unknown project', () => {
    expect(createProjectLibrary(memoryStorage()).load('missing')).toBeNull();
  });

  it('starts empty when the stored library is corrupted', () => {
    const storage = memoryStorage();
    storage.setItem('deltalab:projects', '{oops');
    const library = createProjectLibrary(storage, { onError: () => {} });

    expect(library.list()).toEqual([]);
  });

  it('remembers the last opened project', () => {
    const library = createProjectLibrary(memoryStorage());

    library.save('p1', buildEndsWithOne(), 1);
    library.setLastOpened('p1');

    expect(library.lastOpened()).toBe('p1');
    library.remove('p1');
    expect(library.lastOpened()).toBeNull();
  });
});
