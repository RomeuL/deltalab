<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/deltalab-horizontal-dark.svg">
    <img src="brand/deltalab-horizontal.svg" alt="DeltaLab" height="56">
  </picture>
</h1>

Ambiente web educacional para **construir, visualizar, simular e compreender matematicamente autômatos finitos**. O diagrama de estados, a tabela de transições e a quíntupla `M = (Q, Σ, δ, q₀, F)` ficam sincronizados em tempo real. O escopo inicial é o de Autômatos Finitos Determinísticos (AFD).

O DeltaLab implementa o MVP descrito no *Manual Metodológico do Projeto A3*, que concebeu a ferramenta com o nome **AutomaLab**. As referências a capítulos neste README seguem esse manual.

A aplicação roda inteiramente no navegador (cap. 12 do manual): não usa servidor, banco de dados, autenticação nem serviços externos. Os projetos ficam no `localStorage` e podem ser exportados e importados em `.json`.

## Executar

Requer Node.js 20.19+ ou 22.12+ (exigência do Vite 8). Com o mise, `mise install` instala a versão fixada em `.mise.toml`.

```sh
npm install
npm run dev        # http://localhost:5173
```

Para gerar a versão estática que vai para o ar (GitHub Pages, Netlify ou qualquer servidor de arquivos):

```sh
npm run build      # gera dist/
npm run preview    # serve dist/ localmente
```

## Deploy com Docker Compose

Na raiz do projeto, execute `docker compose up -d --build`. O build usa Node.js 22 e o contêiner final serve os arquivos estáticos com Nginx. A aplicação fica disponível em `http://localhost:8080` na máquina do deploy.

Use `DELTALAB_PORT` para mudar a porta publicada. Por padrão, ela fica disponível em todas as interfaces IPv4. Defina `DELTALAB_BIND=127.0.0.1` para aceitar conexões apenas da própria máquina. `docker compose ps` mostra o estado do contêiner e `docker compose down` encerra o serviço.

## Testes e qualidade

```sh
npm test           # testes unitários (Vitest): motor, matemática, simulador, persistência, geometria
npm run test:e2e   # testes funcionais (Playwright) contra o build de produção
npm run lint       # Biome: lint + formatação (npm run format corrige)
```

Os testes E2E usam o Chromium do Playwright, que se instala com `npx playwright install chromium`. Para usar o Google Chrome já instalado na máquina, rode `PW_CHANNEL=chrome npm run test:e2e`.

## Arquitetura (cap. 12 do manual)

O fluxo de dados é unidirecional. O Editor Visual e a Tabela só disparam comandos; o Motor atualiza a única fonte de verdade, e todas as visões são re-renderizadas a partir dela.

| Camada do manual        | Pasta / arquivo                        | Responsabilidade |
|-------------------------|----------------------------------------|------------------|
| 1. Interface do Usuário | `src/interface/`                       | Telas, painéis, atalhos, acessibilidade |
| 2. Editor Visual        | `src/editor/`                          | SVG, geometria de arestas e laços, interações de arrastar |
| 3. Motor de Autômatos   | `src/engine/automaton.js`, `store.js`  | Quíntupla M, regras estruturais, histórico desfazer/refazer |
| 4. Módulo Matemático    | `src/math/formal.js`                   | Q × Σ, tabela δ, imagem, alcançabilidade, diagnóstico |
| 5. Módulo Simulador     | `src/simulator/simulator.js`           | Leitura passo a passo, histórico, veredito |
| 6. Persistência Local   | `src/persistence/storage.js`           | JSON (exportar/importar) e `localStorage` |

## Rastreabilidade com o manual

| Manual | Onde está |
|--------|-----------|
| Tela 1: Página Inicial (Criar, Abrir, Simulador, Aprendizado) | `src/interface/home-view.js` |
| Tela 2: Construtor Visual (ferramentas, diagrama SVG, propriedades) | `src/interface/lab-view.js`, `src/editor/`, `panels/properties-panel.js` |
| Tela 3: Formalização e Tabela de Transições | `panels/formal-panel.js`, `panels/table-panel.js` |
| Tela 4: Simulador Passo a Passo | `panels/simulator-panel.js`, `panels/execution-panel.js` |
| Módulo 6: Área de Análise | `panels/analysis-panel.js` |
| Fluxo operacional em 15 etapas (Figura 1) | `src/interface/roadmap.js`: o guia "Próximo passo" sobre o diagrama |
| Cap. 8: sugestões de Estruturas Matemáticas | Inspetor de conjuntos, Q × Σ ligado às células, verificador de totalidade, vértices inacessíveis, fita de leitura, \|℘(Q)\| = 2^\|Q\|, explicação lógica do veredito, bateria \|Σ\|ᵏ e δ* recursivo |
| Cap. 13: Acessibilidade | Diagrama, tabela e texto equivalentes; estados distinguidos por forma e rótulo, além da cor; edição completa por teclado; atalhos de simulação; `prefers-reduced-motion`; tema claro/escuro |
| Cap. 14: Plano de testes | `tests/unit/` (consistência formal) e `tests/e2e/` (funcionais) |
| Cap. 16: Mitigação de riscos | Geometria padronizada para laços, escopo AFD, formalização progressiva com legendas, modos Construir e Simular separados, equivalência tabela/teclado |

## Decisões de comportamento

- **δ parcial:** se a máquina lê um par `(q, a)` sem transição, ela para e a cadeia é rejeitada, o que equivale a um estado de erro implícito. A Área de Análise lista esses pares.
- **Determinismo:** cada par `(q, a)` tem no máximo um destino, garantido pela estrutura de dados. Ao marcar um símbolo já usado, a transição anterior é substituída com aviso.
- **Símbolos de Σ:** um único caractere cada; `ε` e os caracteres da notação de conjuntos (`, { } ( ) |`) são reservados.
- **Modo Simular:** o autômato fica somente leitura, separando claramente edição e simulação (cap. 16).
- **Primeiro estado:** passa a ser q₀ automaticamente, e isso pode ser trocado no painel de propriedades.
- **AFND, ε-transições, minimização e expressões regulares:** fora do MVP. Aparecem como "em breve" e estão no roadmap (cap. 18).

## Atalhos

| Tecla | Ação |
|-------|------|
| `C` / `S` | Construir / Simular |
| `V` `A` `T` `E` `X` | Selecionar, Estado, Transição, Editar, Remover |
| Duplo clique | Cria estado, renomeia estado ou edita transição |
| `Enter`, `I`, `F`, setas | No estado focado: renomear, tornar inicial, alternar final, mover |
| `Delete` | Remove a seleção |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Desfazer / refazer |
| `→` `←` `Espaço` `Home` `End` | Simulação: próximo, anterior, executar/pausar, reiniciar, resultado |
| `?` | Lista de atalhos |
