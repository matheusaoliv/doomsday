# Battleworld 3D: plano e especificação (Etapas 2 e 3)

> Projeto de fã, não oficial, sem venda. Visual, textos e modelos originais. Personagens só citados no texto.
> **Status: esperando o seu ok. Nenhuma linha do site foi programada ainda.**

## 1. Plano atualizado

| Etapa | O que é | Status |
|---|---|---|
| 0 | Análise, prints de "antes", 10 melhorias | feito |
| 1 | Skills, MotionSites e Blender 5.3.1 instalados e testados | feito |
| 2 | Pesquisa e `data/dominios.json` com fontes | feito |
| 3 | Direção e especificação (este arquivo) | **parado aqui** |
| 4 | Blender: 3 domínios completos e o pico da incursão primeiro, depois o resto, exportando GLB | depois do ok |
| 5 | Site: incursão, montagem e mapa numa sequência só | depois da 4 |
| 6 | Testes em 390, 768 e 1440, os 5 piores problemas, até 3 rodadas, antes e depois | depois da 5 |
| — | Trailer vertical de 15 s (odysseus, instalado só nessa hora) | no fim |

**Quem faz o quê:**
- direção: astra-animation
- modelos: procedural-blender-animation e three-d-modeling
- 3D no navegador: threejs-skills
- rolagem e linha do tempo: gsap-skills e cinematic-scroll-websites
- página, fichas e revisão por prints: motionsites-web-builder
- voo até o domínio: só a ideia do walk-in
- interface: genjutsu e emil

**As 10 melhorias e onde cada uma entra:** 1–4 no Momento 1, 5–6 no Momento 2, 7–9 no Momento 3, e 10 em todos.

## 2. Pesquisa (resumo do `data/dominios.json`)
- **Fontes:**
  - A: tabela dos locais do 3º Mundo Bélico na Wikipédia, artigo *Secret Wars*.
  - B: artigo *Secret Wars (2015 comic book)*, seções Battleworld e plot.
  - A Fandom recusou a leitura automática (erro 402), então não entrou.
- **41 ou 44?** A fonte A numera **41 entradas no mapa**, de #1 Greenland a #41 Escudo, mais sub-áreas (19A, 20A–D, 21A–D, 22A–C e 41A). As entradas de #42 a #59 aparecem como "fora do mapa" ou "não identificados". **Nenhuma fonte lida diz 44.** Por isso tratamos "44" como não confirmado.
- **O arquivo tem 64 entradas:**

  | Tipo | Quantidade |
  |---|---|
  | Domínios do mapa | 38 (#1–#41, sem os 3 de "além do Escudo") |
  | Sub-áreas | 13 |
  | Além do Escudo | 3 |
  | Fora do mapa | 10 |

  Ficaram de fora de propósito a paródia *Secret Wars Too* e os domínios sem nome.
- **Confiança:**
  - 12 domínios aparecem nas duas fontes: confiança alta.
  - Os outros aparecem em uma fonte: confiança média.
  - Os de fora do mapa têm confiança baixa.
  - Quando a fonte não informa o governante, o arquivo diz "não informado".
- **O que NÃO está nas fontes e por isso é escolha artística:**
  - a posição de cada domínio no globo, porque não existe mapa oficial com coordenadas;
  - ~~a muralha ao sul~~ (confirmada pelo mapa oficial de 2014: faixa no sul);
  - o terreno e a cor de cada peça.

  Tudo isso vem marcado como "artística" no arquivo.
- **Vizinhos:** só os que as fontes afirmam. Exemplos: Cidade Yinsen fica ao norte da Zona de Guerra; o Ferro e o Azul ficam um de cada lado da Divisa; o Escudo faz divisa com os 3 de além; Salvação fica entre Terras Mortas e Perfeição; Old Town fica perto do Domínio de Apocalipse.
- **1984, 2015 e cinema:**
  - a HQ de 1984 é o primeiro Mundo Bélico e fica fora deste arquivo;
  - todos os dados são da HQ de 2015;
  - o que vier dos filmes fica atrás de um botão de spoiler.
- **Nomes em português:** só "Tecnópolis" está confirmado como nome da Panini. Os outros nomes são traduções do site e estão marcados assim no arquivo.

## 3. Três direções visuais
Os quadros simples estão em `direcoes.png`. São rascunhos de composição e cor, não o visual final.

| | A. Vitral do Deus Destino (**recomendada**) | B. Sala de guerra tática | C. Pintura épica |
|---|---|---|---|
| Ideia | O planeta é um vitral de retalhos: cada domínio é um caco com vidro, metal e luz própria. As rachaduras brilham em verde de magia. | Holograma de mesa de estratégia: wireframe azul e vermelho, linhas de grade, HUD. | Céu de pôr do sol em chamas, crosta derretida, luz quente e névoa densa. |
| Ponto forte | Combina com o site (verde, ouro, Destino) e cada domínio fica com cor própria. | Muito leve no celular e o mapa fica fácil de ler. | O mais dramático na incursão. |
| Ponto fraco | Precisa de luz bem feita para não parecer brinquedo. | Frio, quase sem emoção, parece interface genérica. | O mapa fica marrom e é difícil ler os domínios. |

**Recomendação:** A no planeta e no mapa, com o vermelho da C só durante a incursão. O céu vermelho é pedido do brief, e o verde de magia volta quando o Battleworld se forma. A troca de cor conta a história.

## 4. Design de referência (MotionSites)
**Mossline** (`cinematic-scroll-websites/prompts/moss-island.md`). Do Mossline levamos **só** isto:
- a estrutura de uma história longa fixa na tela, dividida em etapas;
- o "voo que pousa onde está a informação";
- os pontos de interesse que aparecem no cenário;
- a névoa que limpa o fundo atrás do texto;
- o parágrafo que entra palavra por palavra.

Não usamos marca, textos, cores, fontes nem os vídeos do Mossline. A cena dele é um vídeo controlado pela rolagem; a nossa é **3D em tempo real** (Three.js), feita por nós.

## 5. Especificação

### Composição
- **Momento 1, Incursão** (fixo na tela, 400vh):
  - a câmera fica baixa, rente à nossa Terra, que aparece curvada no terço de baixo da tela;
  - a outra Terra nasce no horizonte e cresce até ocupar 70% da altura;
  - o texto fica numa coluna à esquerda (computador) ou embaixo (celular), sempre sobre névoa escura.
- **Momento 2, Montagem** (fixo, 500vh):
  - o núcleo de luz fica no centro da tela e os cacos chegam de fora do quadro;
  - a linha do tempo fica embaixo, com botões de pausar, voltar e pular;
  - o nome de cada domínio aparece numa etiqueta presa ao caco quando ele encaixa.
- **Momento 3, Mapa** (tela inteira, o planeta controlado pela pessoa):
  - computador: busca e filtros à esquerda, ficha à direita;
  - celular: ficha numa gaveta que sobe de baixo;
  - a lista acessível fica sempre disponível no botão "Lista".
- O último quadro de cada momento é o primeiro do próximo: o clarão do impacto vira o núcleo da montagem, e o planeta montado vira o mapa.

### Fontes (já carregadas no site, nada novo para baixar)
| Uso | Fonte | Tamanho |
|---|---|---|
| Títulos | Cinzel 700–900 | clamp(2.2rem, 7vw, 6.5rem); altura da linha .9 |
| Texto | Manrope 400–600 | 16–18px; altura da linha 1.55; máximo de 62 caracteres por linha |
| HUD, contagem, rótulos | JetBrains Mono 500 | 11–13px, maiúsculas, espaçamento .14em |

### Cores (tokens do site e 3 novos para a incursão)
| Token | Cor | Uso |
|---|---|---|
| `--bg` | #040605 | fundo |
| `--doom` | #2dff8a | magia, rachaduras do Battleworld, foco |
| `--gold` | #d4ae5b | muralha, títulos de ficha |
| `--blue` | #4fc3ff | domínios tecnológicos e links |
| `--red` | #ff4433 | alerta, contagem |
| novo `--sky-inc` | #3a0805 → #8a1a0c | céu da incursão (degradê) |
| novo `--crack` | #ffb26b | luz que vaza da crosta |
| novo `--ash` | #1a1412 | poeira |

Contraste: todo texto fica sobre uma placa com 70% de escuro, com contraste de pelo menos 4,5:1 contra o fundo mais claro de cada cena.

### Espaçamento
- Grade de 8px.
- Margem lateral: clamp(16px, 5vw, 72px).
- Painéis com borda de 12px de raio, linha de 1px rgba(255,255,255,.12) e fundo rgba(4,6,5,.72) com desfoque de 14px.
- Área de toque de no mínimo 44px.

### Mídia (tudo nosso)
| Item | De onde vem | Peso máximo |
|---|---|---|
| 2 Terras, placas da crosta, muralha, núcleo | Blender por script, exportado em GLB (meshopt) | 1,2 MB (versão leve 450 KB) |
| 41 peças de domínio | Blender por script, uma geometria base com variações | 900 KB (leve 350 KB) |
| Texturas | Geradas por código (ruído) na placa de vídeo, sem imagens | 0 |
| Som | Original, feito por código (zumbido grave, estalos, impacto). Começa desligado. | 150 KB |
| Three.js 0.188 | Arquivo local em `assets/vendor`, só os módulos usados | ~170 KB comprimido |

Total do carregamento inicial: o site atual tem 1,45 MB. Com a cena de incursão, a meta fica abaixo de 3,5 MB. A montagem e o mapa carregam enquanto a pessoa lê a incursão.

### Movimento (regras)
- **Entradas** desaceleram: `expo.out` ou `cubic-bezier(.23,1,.32,1)`, de 500 a 900 ms.
- **Saídas** aceleram: `power2.in`, de 200 a 350 ms.
- **Toda frase fica parada no mínimo 0,7 s** antes de sair.
- **Rolagem para trás desfaz tudo:** cada cena é uma linha do tempo do GSAP presa à rolagem (`scrub`), sem animações que só tocam uma vez.
- **Tremor de câmera:** só 1 vez, no impacto, 0,35 s, com amplitude de 1,5% da tela.
- **Clarão:** 0,12 s.
- **Movimento reduzido:** troca a sequência por 3 quadros parados (incursão, montagem, mapa) com troca suave. O mapa continua funcionando, mas sem voo.
- **Qualidade automática:**

  | Nível | Fragmentos | Resolução | Pós-efeito |
  |---|---|---|---|
  | Alto | 4.000 | 1× | glow e névoa |
  | Médio | 1.500 | 0,75× | só glow |
  | Baixo | 400 | 0,6× | nenhum |

  Começa no médio, mede os quadros por segundo nos primeiros 2 s e ajusta.

## 6. Tabela de cenas
| # | Momento | Rolagem | O que acontece | Texto (fica ≥ 0,7 s) |
|---|---|---|---|---|
| 1.1 | Incursão | 0–15% | Céu escuro; a outra Terra é um ponto no horizonte. A contagem começa (00:08:00). | "Duas Terras. Um mesmo lugar." |
| 1.2 | | 15–45% | O céu fica vermelho e a outra Terra cresce. Zumbido grave. | "Quando dois universos se tocam, os dois morrem." |
| 1.3 | | 45–70% | As crostas racham e a luz vaza pelas fendas. Fragmentos sobem. | "A isso os cientistas deram um nome: incursão." |
| 1.4 | | 70–80% | Silêncio: o som corta, a poeira para no ar, a contagem chega a 00:00:01. | (nenhum texto) |
| 1.5 | | 80–100% | Impacto: clarão de 0,12 s, tremor curto, tudo vira estilhaço que gira em volta de um ponto de luz. | "E então, nada." |
| 2.1 | Montagem | 0–10% | O ponto de luz é o núcleo e os estilhaços orbitam em volta. | "Do que sobrou, alguém fez um mundo." |
| 2.2 | | 10–85% | As 41 peças chegam uma por uma, cada uma com trajetória, encaixe e um tranco nas vizinhas. Cada uma acende com a cor e o clima do seu domínio (névoa, neon, lava, areia). A linha do tempo mostra o nome de cada uma. | Nome e origem da peça que encaixa |
| 2.3 | | 85–100% | A muralha sobe ao sul e os 3 domínios de além escurecem. A câmera recua. | "O Mundo Bélico. Cada pedaço, um universo que acabou." |
| 3.1 | Mapa | — | O planeta pronto: girar, aproximar, tocar num domínio. A câmera voa e "entra" no domínio (ideia do walk-in). Abre a ficha. | Ficha: nome, nome em português, origem, governante, resumo, vizinhos, fonte, confiança |
| 3.2 | | — | Busca, filtros (grupo, confiança, série), "Lista" acessível, link direto para cada domínio (`#d/doomstadt`). | — |

## 7. Tempos medidos e estimativas (sem placa de vídeo)
- Quadro de teste em 480×270, 24 amostras, Cycles no processador (4 núcleos neste computador): de **2 a 12 s**, conforme a cena.
- Em 1920×1080, com 16 vezes mais pixels, a estimativa é de 35 a 190 s por quadro. Um trailer de 15 s a 24 quadros por segundo tem 360 quadros, ou seja, **de 3,5 a 19 horas**, e no seu Ryzen 3 pode demorar mais.
- **Proposta:** gravar o trailer direto da cena 3D do site, em tempo real, com o navegador. Leva minutos e fica igual ao site. O Blender serve para os modelos e para alguns quadros parados de alta qualidade.
- **Nada de render longo sem o seu ok.**


## 9. O que as suas referências mudaram (dez/2026)

### O que cada referência mostra e o que aproveitamos (só ideia, ritmo e composição; nada copiado)
| Referência | O que mostra | O que entra no nosso projeto |
|---|---|---|
| Vídeo 1 (vertical, 78 s, desenho 2D) | Duas Terras → "objeto detectado" → a outra Terra vira "uma lua gigantesca" sobre a cidade → gravidade puxa o mar → crosta deforma → terremotos → clarão → rocha derretida → um planeta novo | **A ordem das etapas da incursão** e o selo de HUD "OBJETO DETECTADO". Cada etapa vira uma cena da rolagem |
| Vídeo 2 (horizontal, 64 s, realista) | Terra realista; um **anel de luz** (portal rosa e laranja) abre e a outra Terra sai dele; a outra Terra **enorme no céu** sobre lago, aurora e cidade; arcos de energia entre os dois; contato com faíscas; bola de fogo; os dois viram magma | **O visual principal da incursão:** planetas realistas, a outra Terra chegando por um portal, a vista de baixo (ela enorme no céu vermelho), arcos de energia e a fusão em magma |
| Vídeo 3 (horizontal, 300 s, desenho) | O dia comum, a segunda Terra no céu, telejornal, voos cancelados, cientistas medindo a distância, a família olhando, o silêncio, a fusão, a poeira | **A distância caindo em contagem** ("DISTÂNCIA: 274.625 km") e **um momento de silêncio e tela preta** antes do impacto |
| Vídeo 4 (vertical, 39 s, ilustrações de HQ) | Grade com os 41 reinos em cartões; mergulho num domínio; o mapa acende o domínio escolhido | **Uma ficha ilustrada por domínio** e **o domínio acende no mapa** quando é escolhido. Não usamos as artes de HQ do vídeo |
| Infográfico "41 domínios" | Planeta de retalhos com **costuras brilhantes**, cada peça com uma paisagem própria; o Escudo como muralha alta; cartões numerados ligados ao globo por linhas | **A técnica de cartões ligados por linha ao ponto no globo** e as **costuras que brilham**. Não usamos logo, título nem ilustrações dele |
| Mapa oficial (Marvel, 2014) | Planisfério com 41 números, mares entre os domínios e o Escudo como faixa no sul de leste a oeste | **Só o lugar relativo de cada número**, que é o mesmo número da Wikipédia. Desenhamos contornos, cores e terreno próprios (veja `assets/img/battleworld/mundo-cor.png`) |

### Mudanças no plano
1. **Incursão realista** (como no vídeo 2):
   - Terras com continentes, nuvens e atmosfera, tudo feito por código, sem foto;
   - a outra Terra chega por um **anel de luz**;
   - a câmera fica no chão, com a outra Terra crescendo no céu vermelho;
   - arcos de energia entre as duas;
   - rachaduras que brilham em manchas;
   - no fim, a fusão vira magma, e o magma vira o núcleo da montagem.
2. **Cenas novas na tabela da incursão:**
   - "OBJETO DETECTADO" com a distância caindo em contagem (km);
   - o mar sendo puxado, mostrado como uma onda na linha do horizonte;
   - 1 s de silêncio e tela quase preta antes do impacto.
3. **O Battleworld tem mares.** Os domínios são continentes de retalhos com costuras verdes que brilham. O Escudo é uma muralha dourada no sul, de leste a oeste, com os 3 domínios perigosos abaixo dela.
4. **Posições:** o `dominios.json` agora guarda a posição relativa de cada número no mapa oficial (aproximada, marcada assim). Antes era uma posição inventada.
5. **No mapa:** ao escolher um domínio, ele acende e uma linha liga o globo a um cartão com a ficha.

### O que não deu
- Não consegui baixar a foto "Blue Marble" da NASA, que é de domínio público. O servidor da NASA fechou a conexão e a Wikimedia limitou os pedidos. A Terra passou a ser gerada por código, o que pesa menos no site.
- Os quadros novos (`docs/direcoes-v2.png`) ainda são rascunho. A Terra realista já funciona. O globo de retalhos ainda está com a orientação e a luz cruas.


## 10. A incursão, quadro a quadro, a partir do vídeo escolhido (@clarkkalelstudios, 64 s, sem som)
Vamos recriar **cada etapa do vídeo em 3D por nós**, na mesma ordem e com o mesmo enquadramento e as mesmas cores, controlada pela rolagem. O arquivo do vídeo não vai no site (motivo na seção 11).

| Tempo no vídeo | O que acontece | Nossa cena (rolagem) | Como fazemos |
|---|---|---|---|
| 0–2 s | A Terra realista à esquerda, faixa da Via Láctea, estrelas | 1.1 · 0–6% | Terra por código, atmosfera azul, céu de estrelas e nebulosa |
| 4–10 s | Um **anel de fogo e energia rosa** abre no espaço e a outra Terra aparece dentro dele | 1.2 · 6–18% | Anel em shader (bordas de fogo, miolo rosa e roxo girando). A Terra B surge de dentro |
| 12–14 s | Vista do chão: lago e montanhas ao entardecer, a Terra B gigante no céu, pássaros | 1.3 · 18–26% | Câmera desce para a superfície; paisagem em silhueta (montanhas e água) com a Terra B no céu |
| 16 s | Cidade em ruínas, poeira, a Terra B por trás dos prédios | 1.4 · 26–31% | Silhuetas de prédios quebrados e poeira, sem imagem real |
| 18–22 s | Deserto ao pôr do sol: silos abrem e **mísseis decolam** | 1.5 · 31–38% | Trilhas de fumaça e fogo em partículas. A Terra B no alto |
| 24–26 s | De volta ao espaço: **trilhas de mísseis** fazem curva até a Terra B; um clarão no lado dela | 1.6 · 38–44% | Linhas curvas com rastro e um clarão pequeno |
| 28–30 s | Mar congelado com aurora, plataformas, mísseis saindo | 1.7 · 44–48% | Variação noturna da cena 1.5 (aurora verde: a cor do Destino) |
| 32–34 s | As Terras mais perto, **arcos de energia** entre elas, bordas começam a brilhar | 1.8 · 48–56% | Arcos elétricos animados; luz de borda no lado de contato |
| 36–38 s | Cidade com **céu rosa**, prédios se desfazendo e subindo | 1.9 · 56–62% | Prédios em silhueta se quebram em pedaços que sobem (gravidade da Terra B) |
| 40 s | As Terras quase encostando, faíscas | 1.10 · 62–68% | Contagem: distância em km caindo |
| 42–44 s | Cidade em chamas, **céu vermelho**, prédios tombando, meteoros | 1.11 · 68–74% | Fogo e brasas em partículas, céu vermelho |
| 46–50 s | **Contato**: as crostas racham e brilham em laranja, ondas de luz | 1.12 · 74–82% | Rachaduras com brilho, luz vazando, tremor curto |
| 52 s | Close na faixa de magma e destroços entre as duas | 1.13 · 82–86% | Câmera perto da faixa de fogo. **1 s de silêncio** |
| 54 s | Explosão: fogo e pedras na tela inteira | 1.14 · 86–92% | Clarão de 0,12 s e milhares de fragmentos |
| 56–58 s | As duas viram **magma**, anel de fogo ao redor | 1.15 · 92–100% | A bola de magma encolhe e vira o **núcleo de luz da montagem**: o último quadro da incursão é o primeiro da montagem |

Créditos: a sequência é inspirada no vídeo de @clarkkalelstudios (TikTok). Vamos citar o crédito na página de fontes.

## 11. Mapa oficial e vídeo: o que entra no site e o que não entra
- **Mapa oficial (Marvel, 2014):** é da **HQ** de 2015, não do filme. O mapa do Battleworld do cinema ainda não foi divulgado nas fontes que conferi. O nosso mapa segue o oficial (lugar de cada número, mares, Escudo no sul, #38–#40 abaixo dele). O desenho, as cores e o relevo são nossos (`tools/textura_mundo.py`). Não colamos a imagem da Marvel no site.
- **O vídeo:** recriamos tudo dele em 3D. Não subimos o arquivo, porque ele é de outra pessoa (@clarkkalelstudios) e tem a marca do TikTok. Se você quiser que o original apareça, o caminho certo é o **embed oficial do TikTok** com o crédito, e só se o autor permitir a incorporação. Isso fica opcional na página de fontes.

## 8. Riscos
- 41 peças com névoa e glow podem pesar no celular fraco: por isso os 3 níveis de qualidade e a "Lista".
- As posições no globo são inventadas por nós e aparecem marcadas assim. Se a Marvel ou a Panini tiverem um mapa oficial, não vamos copiá-lo, então a nossa disposição sempre vai diferir.
- A Fandom não pôde ser lida automaticamente, então a segunda fonte também é Wikipédia, um artigo diferente.
