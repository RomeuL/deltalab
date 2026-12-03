# DeltaLab — Diretrizes de marca (compactas)

![Lockup horizontal do DeltaLab](deltalab-horizontal.svg)

## 1. A marca

**Ideia:** a fita de entrada de um autômato. A célula que está sendo lida aparece cheia, em índigo; as vizinhas ficam vazadas; a cabeça de leitura ▼ aponta para o símbolo atual. É exatamente o que o estudante vê no simulador, ao executar uma cadeia passo a passo.

Duas outras relações fazem parte do sistema:

- **Cheio × vazado** se repete no wordmark: "**Delta**" em negrito (a função de transição, o que está em ação) e "Lab" em regular.
- **Tinta × índigo** separa os papéis: a tinta desenha a estrutura (a fita), e o índigo marca o que está acontecendo agora (o símbolo lido e a cabeça).

| Versão | Arquivo | Uso |
|---|---|---|
| Horizontal (principal) | `deltalab-horizontal.svg` · `-dark.svg` | Topbar, README, documentos |
| Empilhada | `deltalab-stacked.svg` · `-dark.svg` | Capas, slides, espaços quadrados |
| Símbolo | `deltalab-symbol.svg` · `-dark.svg` | Avatares, ícones, quando o nome já aparece por perto |
| Símbolo pequeno (grade de 16 px) | `deltalab-symbol-small.svg` · `-dark.svg` | Abaixo de 24 px: favicon, abas |
| Wordmark | `deltalab-wordmark.svg` · `-dark.svg` | Quando o símbolo já está na mesma vista |
| Uma cor / invertida | `variants/*-black.svg`, `*-white.svg`, `*-mono-3846b0.svg` | Impressão em uma cor, fundos fotográficos, carimbos |
| Ícone de app | `variants/deltalab-symbol-app-icon.svg` e `public/*.png` | PWA, tela inicial do celular |

Os arquivos `-dark` são para fundos escuros: neles, a tinta vira `#e9edf7` e o índigo vira `#9eaeff`. No app, o logo é inserido em `src/interface/brand.js` e acompanha o tema sozinho.

## 2. Área de proteção

Mantenha livre, em volta da marca, **1 × a altura da cabeça de leitura ▼**. Essa medida equivale a 34 unidades no master de 256 e a cerca de 28 % da altura do símbolo. A área cresce e diminui junto com o logo.

## 3. Tamanho mínimo

| Versão | Tela | Impressão |
|---|---|---|
| Horizontal | 96 px de largura | 25 mm |
| Símbolo | 24 px de largura | 8 mm |
| Símbolo pequeno | 16 px | — |

Abaixo de 24 px use sempre o **símbolo pequeno**. Ele foi redesenhado na grade de pixels, com bordas de 1 px que não somem.

## 4. Cores

| Nome | HEX | RGB | Papel |
|---|---|---|---|
| Índigo (claro) | `#3846b0` | 56, 70, 176 | Símbolo lido e cabeça de leitura |
| Tinta (claro) | `#151d33` | 21, 29, 51 | Fita e wordmark |
| Índigo (escuro) | `#9eaeff` | 158, 174, 255 | Símbolo lido sobre fundo escuro |
| Névoa (escuro) | `#e9edf7` | 233, 237, 247 | Fita e wordmark sobre fundo escuro |

Para impressão, peça à gráfica a conversão de `#3846b0` para CMYK com prova de cor, porque índigos saturados mudam bastante.

**Pares aprovados:**
- cores normais sobre branco ou sobre o fundo claro do app (`#f4f6fb`);
- versão `-dark` sobre `#0d121d` / `#151b28`;
- branco sobre o índigo `#3846b0`;
- preto sobre branco.

## 5. Tipografia

- **Wordmark:** Ubuntu Sans (700 em "Delta", 400 em "Lab"), convertida em contornos e com espaçamento ajustado à mão. Nunca redigite o nome numa fonte para "imitar" o logo; use os arquivos.
- **Interface:** a pilha de fontes do sistema, definida em `src/styles/main.css`.
- **Licença:** a Ubuntu Sans segue a Ubuntu Font Licence 1.0, que permite embutir a fonte em trabalhos. Antes de uso comercial ou registro, confirme com quem cuida da parte jurídica e faça uma busca de anterioridade de marca.

## 6. Não faça

- **Ao desenhar:** não distorça, não gire e não espelhe a marca (a cabeça de leitura sempre aponta para baixo).
- **Nas cores:** não pinte a célula lida com a cor da fita nem as células vazadas de índigo, porque os papéis das cores fazem parte da ideia. Também não aplique sombra, contorno, gradiente ou efeitos.
- **Na composição:** não separe a cabeça de leitura da fita, não acrescente células e não reorganize ou redimensione as partes do lockup.
- **No uso:** não use o símbolo grande (master) abaixo de 24 px, e não aplique sobre fundos agitados sem um contêiner liso.

## 7. Arquivos

- `presentation/`: apresentação da identidade, com aplicações em README, site, aba do navegador, ícone de app, adesivo e camiseta.
- `public/`, na raiz do projeto: `favicon.svg` (segue o tema claro/escuro do sistema), `favicon.ico`, ícones PWA e `site.webmanifest`.
