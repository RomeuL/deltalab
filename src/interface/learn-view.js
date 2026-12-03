/** Área de Aprendizado: guides on sets, Q × Σ and δ (manual, caps. 7 and 8). */
import { staticDiagram } from '../editor/render.js';
import { EXAMPLES } from '../examples.js';
import { BRAND_LOCKUP, BRAND_MARK } from './brand.js';
import { html } from './html.js';
import { icon } from './icons.js';
import { bindThemeToggle, themeButton } from './theme.js';

const SECTIONS = [
  ['afd', 'O que é um AFD'],
  ['conjuntos', 'Teoria dos conjuntos'],
  ['produto', 'Produto cartesiano Q × Σ'],
  ['funcao', 'Função de transição δ'],
  ['cadeias', 'Cadeias, δ* e linguagem'],
  ['grafos', 'Grafos dirigidos'],
  ['afnd', 'Prévia: AFND e ℘(Q)'],
];

export function mountLearn(root, actions) {
  root.innerHTML = String(learnView());
  const unbindTheme = bindThemeToggle(root);

  function onClick(event) {
    const jump = event.target.closest('[data-jump]');
    if (jump) {
      const section = root.querySelector(`#${jump.dataset.jump}`);
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      section.focus({ preventScroll: true });
      return;
    }
    const open = event.target.closest('[data-open-example]');
    if (open) actions.openExample(open.dataset.openExample, open.dataset.mode);
  }
  root.addEventListener('click', onClick);
  return () => {
    unbindTheme();
    root.removeEventListener('click', onClick);
  };
}

function tryIt(mode, label) {
  return html`<button type="button" class="button small" data-open-example="termina-em-1" data-mode="${mode}">
    ${icon(mode === 'simulate' ? 'simulate' : 'build')} ${label}</button>`;
}

function learnView() {
  const example = EXAMPLES[0].build();
  return html`<header class="topbar topbar-home">
      <a class="brand" href="#/" aria-label="DeltaLab — página inicial">${BRAND_MARK}${BRAND_LOCKUP}</a>
      <nav class="site-nav" aria-label="Seções">
        <a href="#/">Início</a>
        <a href="#/aprendizado" aria-current="page">Aprendizado</a>
      </nav>
      <div class="topbar-actions">${themeButton()}</div>
    </header>
    <div class="learn">
      <nav class="learn-toc" aria-label="Tópicos">
        <p class="eyebrow">Área de aprendizado</p>
        <ol>${SECTIONS.map(([id, title]) => html`<li><button type="button" data-jump="${id}">${title}</button></li>`)}</ol>
      </nav>
      <main id="main" class="learn-content" tabindex="-1">
        <header class="learn-intro">
          <h1>Autômatos finitos pela lente das estruturas matemáticas</h1>
          <p class="lede">Conjuntos, produtos cartesianos, relações e funções não são só formalismo introdutório: são a engrenagem lógica do autômato. Cada guia termina com um atalho para experimentar no laboratório.</p>
        </header>

        <section id="afd" class="learn-section" tabindex="-1">
          <h2>1. O que é um AFD</h2>
          <p>Um <b>Autômato Finito Determinístico</b> é definido por uma quíntupla ordenada:</p>
          <p class="formula-block math">M = (Q, Σ, δ, q<sub>0</sub>, F)</p>
          <dl class="definition-list">
            <dt class="math">Q</dt><dd>conjunto finito e não vazio de estados (Q ≠ ∅).</dd>
            <dt class="math">Σ</dt><dd>alfabeto: conjunto finito e não vazio de símbolos de entrada.</dd>
            <dt class="math">δ</dt><dd>função de transição, que governa a mudança de estado a cada símbolo lido.</dd>
            <dt class="math">q<sub>0</sub></dt><dd>estado inicial, com q<sub>0</sub> ∈ Q.</dd>
            <dt class="math">F</dt><dd>conjunto de estados finais (de aceitação), com F ⊆ Q. Pode ser vazio: então nenhuma cadeia é aceita.</dd>
          </dl>
          <figure class="learn-figure">
            ${staticDiagram(example, { label: 'AFD que aceita cadeias binárias terminadas em 1' })}
            <figcaption>Exemplo do manual: <span class="math">M = ({q<sub>0</sub>, q<sub>1</sub>}, {0, 1}, δ, q<sub>0</sub>, {q<sub>1</sub>})</span> aceita toda cadeia binária terminada em 1.</figcaption>
          </figure>
          <div class="button-row">${tryIt('build', 'Abrir no construtor')}</div>
        </section>

        <section id="conjuntos" class="learn-section" tabindex="-1">
          <h2>2. Teoria dos conjuntos na quíntupla</h2>
          <p>No exemplo, <span class="math">Q = {q<sub>0</sub>, q<sub>1</sub>}</span> e <span class="math">Σ = {0, 1}</span>. Duas relações aparecem logo na definição:</p>
          <ul class="learn-list">
            <li><b>Pertinência (∈):</b> o estado inicial é um <em>elemento</em> de Q — <span class="math">q<sub>0</sub> ∈ Q</span>.</li>
            <li><b>Inclusão (⊆):</b> os estados finais formam um <em>subconjunto</em> de Q — <span class="math">F = {q<sub>1</sub>} ⊆ Q</span>.</li>
            <li><b>Cardinalidade:</b> <span class="math">|Q| = 2</span> e <span class="math">|Σ| = 2</span>. A Área de Análise do laboratório mostra esses números o tempo todo.</li>
          </ul>
          <aside class="callout">${icon('bulb')}<p>No laboratório, passe o mouse sobre um estado em <span class="math">Q = {…}</span>: ele se acende no diagrama e na tabela ao mesmo tempo.</p></aside>
        </section>

        <section id="produto" class="learn-section" tabindex="-1">
          <h2>3. Produto cartesiano Q × Σ</h2>
          <p>Todas as situações de leitura possíveis são os pares ordenados <span class="math">(q, a)</span> com <span class="math">q ∈ Q</span> e <span class="math">a ∈ Σ</span>. Esse conjunto é o <b>domínio</b> da função de transição, e sua cardinalidade é <span class="math">|Q × Σ| = |Q| · |Σ|</span>.</p>
          <p class="formula-block math">Q × Σ = {(q<sub>0</sub>, 0), (q<sub>0</sub>, 1), (q<sub>1</sub>, 0), (q<sub>1</sub>, 1)} &nbsp;·&nbsp; |Q × Σ| = 2 · 2 = 4</p>
          <div class="table-scroll">
            <table class="learn-table">
              <thead><tr><th scope="col">Par (q, a) ∈ Q × Σ</th><th scope="col">Estado atual</th><th scope="col">Símbolo lido</th><th scope="col">δ(q, a) ∈ Q</th><th scope="col">Na tabela δ</th></tr></thead>
              <tbody>
                ${[
                  ['0', '0', '0'],
                  ['0', '1', '1'],
                  ['1', '0', '0'],
                  ['1', '1', '1'],
                ].map(
                  ([state, symbol, target]) => html`<tr>
                    <td class="math">(q<sub>${state}</sub>, ${symbol})</td><td class="math">q<sub>${state}</sub></td><td class="math">${symbol}</td>
                    <td class="math">q<sub>${target}</sub></td><td>Linha q<sub>${state}</sub>, coluna ${symbol} → q<sub>${target}</sub></td>
                  </tr>`,
                )}
              </tbody>
            </table>
          </div>
          <div class="button-row">${tryIt('build', 'Ver Q × Σ sincronizado')}</div>
        </section>

        <section id="funcao" class="learn-section" tabindex="-1">
          <h2>4. Função de transição δ</h2>
          <p>No AFD, <span class="math">δ: Q × Σ → Q</span> é uma <b>função</b>: cada par do domínio leva a <em>exatamente um</em> estado do contradomínio Q. É isso que torna a máquina determinística.</p>
          <ul class="learn-list">
            <li><b>Domínio:</b> Q × Σ. <b>Contradomínio:</b> Q. <b>Imagem:</b> os estados que realmente são destino, <span class="math">Im(δ) ⊆ Q</span>.</li>
            <li><b>Função total:</b> todo par tem destino — o laboratório indica “AFD completo”.</li>
            <li><b>Função parcial:</b> se algum <span class="math">δ(q, a)</span> não estiver definido e esse par for lido, a máquina para e a cadeia é rejeitada (equivale a um estado de erro implícito). O laboratório aponta esses pares como alerta.</li>
          </ul>
          <aside class="callout">${icon('info')}<p>Ao tentar criar uma segunda transição para o mesmo par <span class="math">(q, a)</span>, o laboratório avisa e substitui a anterior: o determinismo nunca é violado.</p></aside>
        </section>

        <section id="cadeias" class="learn-section" tabindex="-1">
          <h2>5. Cadeias, δ* e a linguagem reconhecida</h2>
          <p>Uma <b>cadeia</b> <span class="math">w</span> é uma sequência finita de símbolos de Σ; <span class="math">|w|</span> é seu comprimento e <span class="math">ε</span> é a cadeia vazia (<span class="math">|ε| = 0</span>). Existem <span class="math">|Σ|<sup>k</sup></span> cadeias de comprimento k — a base da “bateria de testes” do simulador.</p>
          <p>A <b>função de transição estendida</b> processa uma cadeia inteira, por recursão:</p>
          <p class="formula-block math">δ*(q, ε) = q &nbsp;&nbsp;(caso base) &nbsp;·&nbsp; δ*(q, wa) = δ(δ*(q, w), a)</p>
          <p>Para <span class="math">w = 101</span> no exemplo: <span class="math">δ*(q<sub>0</sub>, 1) = q<sub>1</sub></span>, <span class="math">δ*(q<sub>0</sub>, 10) = δ(q<sub>1</sub>, 0) = q<sub>0</sub></span>, <span class="math">δ*(q<sub>0</sub>, 101) = δ(q<sub>0</sub>, 1) = q<sub>1</sub></span>.</p>
          <p>O critério de aceitação é uma proposição lógica: <span class="math">w ∈ L(M) ⇔ δ*(q<sub>0</sub>, w) ∈ F</span>. Como <span class="math">q<sub>1</sub> ∈ F</span>, a cadeia 101 é aceita.</p>
          <div class="button-row">${tryIt('simulate', 'Simular 101 passo a passo')}</div>
        </section>

        <section id="grafos" class="learn-section" tabindex="-1">
          <h2>6. Grafos dirigidos</h2>
          <p>O diagrama de estados é um <b>grafo orientado</b>: estados são vértices e transições são arestas rotuladas por símbolos. Processar uma cadeia é percorrer um <b>caminho</b> a partir de q<sub>0</sub>.</p>
          <ul class="learn-list">
            <li><b>Laço:</b> aresta de um vértice para ele mesmo, como <span class="math">δ(q<sub>0</sub>, 0) = q<sub>0</sub></span>.</li>
            <li><b>Alcançabilidade:</b> um estado é alcançável se existe caminho de q<sub>0</sub> até ele. Estados <b>inacessíveis</b> aparecem tracejados no laboratório: nunca participam do processamento.</li>
          </ul>
        </section>

        <section id="afnd" class="learn-section" tabindex="-1">
          <h2>7. Prévia: AFND e o conjunto potência</h2>
          <p>No AFND (planejado para o Estágio 2 do DeltaLab), ler um símbolo pode levar a zero, um ou vários estados. O contradomínio passa a ser o <b>conjunto potência</b> <span class="math">℘(Q)</span>, com <span class="math">|℘(Q)| = 2<sup>|Q|</sup></span>. Para <span class="math">Q = {q<sub>0</sub>, q<sub>1</sub>}</span>: <span class="math">℘(Q) = {∅, {q<sub>0</sub>}, {q<sub>1</sub>}, {q<sub>0</sub>, q<sub>1</sub>}}</span>.</p>
          <div class="table-scroll">
            <table class="learn-table">
              <thead><tr><th scope="col">Dimensão</th><th scope="col">AFD (MVP)</th><th scope="col">AFND (evolução futura)</th></tr></thead>
              <tbody>
                <tr><th scope="row">Assinatura</th><td class="math">δ: Q × Σ → Q</td><td class="math">δ: Q × (Σ ∪ {ε}) → ℘(Q)</td></tr>
                <tr><th scope="row">Destino de (q, a)</th><td>exatamente um estado q′ ∈ Q</td><td>um subconjunto S ⊆ Q (inclusive ∅)</td></tr>
                <tr><th scope="row">Transições vazias (ε)</th><td>não permitidas</td><td>permitidas, exigindo o cálculo de ε-fecho</td></tr>
                <tr><th scope="row">Operações de conjuntos</th><td>pertinência (∈) e inclusão (⊆)</td><td>união (∪) dos destinos e interseção (∩) com F</td></tr>
                <tr><th scope="row">Aceitação</th><td class="math">q<sub>atual</sub> ∈ F</td><td class="math">S ∩ F ≠ ∅</td></tr>
              </tbody>
            </table>
          </div>
          <aside class="callout">${icon('bulb')}<p>O simulador já mostra o conjunto de estados ativos <span class="math">S</span> a cada passo. No AFD ele tem sempre um elemento — ou fica vazio quando δ está indefinida —, preparando a leitura do AFND.</p></aside>
        </section>
      </main>
    </div>`;
}
