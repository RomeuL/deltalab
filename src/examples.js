/**
 * Ready-made automata for "Acessar Simulador" (Tela 1). They are built through
 * the engine, so every example obeys the same rules as a student's project.
 */
import {
  addState,
  createAutomaton,
  setEdgeSymbols,
  setFinal,
  setInitialState,
} from './engine/automaton.js';

function build({ name, alphabet, states, initial, finals, edges }) {
  let model = createAutomaton({ name, alphabet });
  for (const [stateName, x, y] of states) model = addState(model, { name: stateName, x, y });
  const id = (stateName) => model.states.find((state) => state.name === stateName).id;
  model = setInitialState(model, id(initial));
  for (const final of finals) model = setFinal(model, id(final), true);
  for (const [from, to, symbols] of edges) model = setEdgeSymbols(model, id(from), id(to), symbols);
  return model;
}

export const EXAMPLES = Object.freeze([
  {
    id: 'termina-em-1',
    title: 'Cadeias terminadas em 1',
    summary: 'O exemplo do manual: aceita toda cadeia binária cujo último símbolo é 1.',
    language: 'L = { w ∈ {0,1}* | w termina em 1 }',
    suggestions: ['101', '10', '1', '', '0011'],
    build: () =>
      build({
        name: 'Reconhecedor_1',
        alphabet: ['0', '1'],
        states: [
          ['q0', 260, 230],
          ['q1', 500, 230],
        ],
        initial: 'q0',
        finals: ['q1'],
        edges: [
          ['q0', 'q0', ['0']],
          ['q0', 'q1', ['1']],
          ['q1', 'q0', ['0']],
          ['q1', 'q1', ['1']],
        ],
      }),
  },
  {
    id: 'numero-par-de-zeros',
    title: 'Número par de zeros',
    summary: 'Conta a paridade dos 0 lidos. O estado inicial também é final: ε é aceita.',
    language: 'L = { w ∈ {0,1}* | w tem uma quantidade par de 0 }',
    suggestions: ['1001', '0', '', '000', '0110'],
    build: () =>
      build({
        name: 'Par de zeros',
        alphabet: ['0', '1'],
        states: [
          ['par', 260, 230],
          ['ímpar', 500, 230],
        ],
        initial: 'par',
        finals: ['par'],
        edges: [
          ['par', 'par', ['1']],
          ['par', 'ímpar', ['0']],
          ['ímpar', 'par', ['0']],
          ['ímpar', 'ímpar', ['1']],
        ],
      }),
  },
  {
    id: 'contem-01',
    title: 'Contém a subcadeia 01',
    summary: 'Procura o padrão 01; depois de encontrá-lo, permanece no estado final.',
    language: 'L = { w ∈ {0,1}* | 01 é subcadeia de w }',
    suggestions: ['1101', '110', '01', '1110', ''],
    build: () =>
      build({
        name: 'Contém 01',
        alphabet: ['0', '1'],
        states: [
          ['q0', 200, 240],
          ['q1', 400, 240],
          ['q2', 600, 240],
        ],
        initial: 'q0',
        finals: ['q2'],
        edges: [
          ['q0', 'q0', ['1']],
          ['q0', 'q1', ['0']],
          ['q1', 'q1', ['0']],
          ['q1', 'q2', ['1']],
          ['q2', 'q2', ['0', '1']],
        ],
      }),
  },
  {
    id: 'divisivel-por-3',
    title: 'Binário divisível por 3',
    summary: 'Cada estado guarda o resto da divisão por 3 do número lido até agora.',
    language: 'L = { w ∈ {0,1}* | o valor binário de w é múltiplo de 3 }',
    suggestions: ['110', '111', '1001', '0', '10010'],
    build: () =>
      build({
        name: 'Divisível por 3',
        alphabet: ['0', '1'],
        states: [
          ['r0', 220, 240],
          ['r1', 420, 240],
          ['r2', 620, 240],
        ],
        initial: 'r0',
        finals: ['r0'],
        edges: [
          ['r0', 'r0', ['0']],
          ['r0', 'r1', ['1']],
          ['r1', 'r2', ['0']],
          ['r1', 'r0', ['1']],
          ['r2', 'r1', ['0']],
          ['r2', 'r2', ['1']],
        ],
      }),
  },
  {
    id: 'comeca-com-a',
    title: 'Começa com a (δ parcial)',
    summary: 'δ(q0, b) não está definida: ao ler b no início, a máquina para e rejeita.',
    language: 'L = { w ∈ {a,b}* | w começa com a }',
    suggestions: ['ab', 'ba', 'a', '', 'abba'],
    build: () =>
      build({
        name: 'Começa com a',
        alphabet: ['a', 'b'],
        states: [
          ['q0', 260, 240],
          ['q1', 500, 240],
        ],
        initial: 'q0',
        finals: ['q1'],
        edges: [
          ['q0', 'q1', ['a']],
          ['q1', 'q1', ['a', 'b']],
        ],
      }),
  },
]);

export function findExample(id) {
  return EXAMPLES.find((example) => example.id === id) ?? null;
}
