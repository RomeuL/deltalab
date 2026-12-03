/** Tela 1 — Página Inicial e Acolhimento. */
import { staticDiagram } from '../editor/render.js';
import { EXAMPLES } from '../examples.js';
import { BRAND_LOCKUP, BRAND_MARK } from './brand.js';
import { html } from './html.js';
import { icon } from './icons.js';
import { bindThemeToggle, themeButton } from './theme.js';

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function mountHome(root, actions) {
  function paint() {
    root.innerHTML = String(homeView(actions.listProjects(), actions.lastProjectId()));
  }
  paint();

  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  const unbindTheme = bindThemeToggle(root);

  function onClick(event) {
    const button = event.target.closest('[data-home]');
    if (!button) return;
    const { home, id } = button.dataset;
    if (home === 'create') actions.createProject();
    if (home === 'open-file') root.querySelector('[data-file-input]').click();
    if (home === 'examples') {
      const gallery = root.querySelector('#examples');
      gallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
      gallery.querySelector('button')?.focus({ preventScroll: true });
    }
    if (home === 'learn') location.hash = '#/aprendizado';
    if (home === 'open-project') actions.openProject(id);
    if (home === 'delete-project') actions.deleteProject(id).then((deleted) => deleted && paint());
    if (home === 'simulate-example') actions.openExample(id, 'simulate');
    if (home === 'edit-example') actions.openExample(id, 'build');
  }

  function onChange(event) {
    if (!event.target.matches('[data-file-input]')) return;
    const [file] = event.target.files;
    if (file) actions.importFile(file);
    event.target.value = '';
  }

  return () => {
    unbindTheme();
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
  };
}

function homeView(projects, lastId) {
  const manual = EXAMPLES[0];
  const last = projects.find((project) => project.id === lastId);
  return html`<header class="topbar topbar-home">
      <a class="brand" href="#/" aria-label="DeltaLab — página inicial">${BRAND_MARK}${BRAND_LOCKUP}</a>
      <nav class="site-nav" aria-label="Seções">
        <a href="#/" aria-current="page">Início</a>
        <a href="#/aprendizado">Aprendizado</a>
      </nav>
      <div class="topbar-actions">${themeButton()}</div>
    </header>
    <main id="main" class="home" tabindex="-1">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">Teoria da Computação · Estruturas Matemáticas</p>
          <h1>DeltaLab — Laboratório Interativo de Autômatos Finitos</h1>
          <p class="lede">Construa, formalize matematicamente e simule autômatos em um ambiente integrado: diagrama, tabela de transições e quíntupla <span class="math">M = (Q, Σ, δ, q<sub>0</sub>, F)</span> sincronizados em tempo real.</p>
          <div class="button-row">
            <button type="button" class="button primary large" data-home="create">${icon('plus')} Criar autômato</button>
            <button type="button" class="button large" data-home="simulate-example" data-id="${manual.id}">${icon('simulate')} Simular o exemplo do manual</button>
          </div>
          ${
            last
              ? html`<p class="continue">${icon('reset')} Continuar de onde parou:
                <button type="button" class="link-button" data-home="open-project" data-id="${last.id}">${last.name}</button></p>`
              : ''
          }
        </div>
        <figure class="hero-figure">
          ${staticDiagram(manual.build(), { label: 'AFD que reconhece cadeias binárias terminadas em 1' })}
          <figcaption class="math">M = ({q<sub>0</sub>, q<sub>1</sub>}, {0, 1}, δ, q<sub>0</sub>, {q<sub>1</sub>})</figcaption>
        </figure>
      </section>

      <section class="entry-grid" aria-label="Por onde começar">
        ${entryCard('create', 'plus', 'Criar autômato', 'Iniciar um novo modelo AFD em branco.')}
        ${entryCard('open-file', 'open', 'Abrir projeto', 'Carregar um arquivo .json salvo no seu computador.')}
        ${entryCard('examples', 'simulate', 'Acessar simulador', 'Testar cadeias em exemplos prontos.')}
        ${entryCard('learn', 'book', 'Área de aprendizado', 'Guias de conjuntos, δ e Q × Σ.')}
        <input type="file" accept=".json,application/json" data-file-input hidden>
      </section>

      <section class="home-section" aria-labelledby="projects-title">
        <div class="section-head">
          <h2 id="projects-title">Seus projetos</h2>
          <p class="muted">Salvos automaticamente neste navegador. Use “Exportar” no laboratório para guardar uma cópia em arquivo.</p>
        </div>
        ${
          projects.length === 0
            ? html`<div class="empty-note">${icon('info')}<p>Nenhum projeto ainda. Crie um autômato ou abra um exemplo — suas edições ficam salvas aqui.</p></div>`
            : html`<ul class="project-list">
              ${projects.map(
                (project) => html`<li class="project-item">
                  <button type="button" class="project-open" data-home="open-project" data-id="${project.id}">
                    <span class="project-title">${project.name}</span>
                    <span class="muted">${project.stateCount} ${project.stateCount === 1 ? 'estado' : 'estados'} · editado em ${DATE_FORMAT.format(project.updatedAt)}</span>
                  </button>
                  <button type="button" class="icon-button" data-home="delete-project" data-id="${project.id}"
                    aria-label="Excluir ${project.name}" title="Excluir projeto">${icon('trash')}</button>
                </li>`,
              )}
            </ul>`
        }
      </section>

      <section class="home-section" id="examples" aria-labelledby="examples-title" tabindex="-1">
        <div class="section-head">
          <h2 id="examples-title">Exemplos prontos</h2>
          <p class="muted">Abra no simulador para testar cadeias ou edite uma cópia no construtor.</p>
        </div>
        <ul class="example-grid">
          ${EXAMPLES.map((example) => {
            const model = example.build();
            return html`<li class="example-card">
              <div class="example-figure">${staticDiagram(model, { label: `Diagrama: ${example.title}` })}</div>
              <h3>${example.title}</h3>
              <p class="math example-language">${example.language}</p>
              <p class="muted">${example.summary}</p>
              <div class="button-row">
                <button type="button" class="button small primary" data-home="simulate-example" data-id="${example.id}">${icon('simulate')} Simular</button>
                <button type="button" class="button small" data-home="edit-example" data-id="${example.id}">${icon('edit')} Editar cópia</button>
              </div>
            </li>`;
          })}
        </ul>
      </section>
    </main>
    <footer class="site-footer">
      <p>DeltaLab · Projeto A3 (UC HUB) · MVP de Autômatos Finitos Determinísticos (AFD). AFND, ε-transições e expressões regulares estão no roadmap.</p>
    </footer>`;
}

function entryCard(action, iconName, title, description) {
  return html`<button type="button" class="entry-card" data-home="${action}">
    <span class="entry-icon">${icon(iconName)}</span>
    <span class="entry-title">${title}</span>
    <span class="entry-text">${description}</span>
  </button>`;
}
