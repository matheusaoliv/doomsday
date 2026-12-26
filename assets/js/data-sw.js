/* ==========================================================================
   Pós-estreia de Vingadores: Doutor Destino + guia de Vingadores: Guerras Secretas.
   Pesquisa fechada em 26/12/2026. Fontes principais: Wikipedia (páginas dos dois
   filmes e das HQs), EW, USA Today, Den of Geek, Marvel.com, JustWatch BR.
   ========================================================================== */
(function (D) {
  D.updated = "26 de dezembro de 2026";
  D.movie = "Vingadores: Guerras Secretas";
  D.calTitle = "Estreia de Vingadores: Guerras Secretas";
  D.calFile = "vingadores-guerras-secretas";

  /* a contagem agora aponta para Guerras Secretas */
  D.releases = [
    { id: "br", label: "Brasil", date: "2027-12-17T00:00:00-03:00", human: "17 de dezembro de 2027 (data mundial; o dia exato no Brasil ainda não saiu)", short: "17/12/2027*", flag: "BR" },
    { id: "us", label: "EUA", date: "2027-12-17T00:00:00-05:00", human: "17 de dezembro de 2027", short: "17/12/2027", flag: "EUA" }
  ];
  D.announced = "2026-12-16T00:00:00-03:00"; // estreia de Doomsday no Brasil

  D.facts = D.facts.map(function (f) {
    if (f.k === "Pré-venda BR") return { k: "Estreia BR", v: "16/12/2026 (EUA: 18/12). Duração: 2h30" };
    if (f.k === "Roteiro") return { k: "Roteiro", v: "Stephen McFeely e Michael Waldron" };
    return f;
  });

  /* ------------------------------------------------------------ O FILME */
  D.film = {
    lead: "Estreou no Brasil em 16 de dezembro e já passou de US$ 1,2 bilhão no mundo. A crítica se dividiu, e a maior parte das reclamações vem de quem entrou sem saber que é a primeira metade de uma história em duas partes. Aqui está o que você precisa saber antes, e, atrás da trava, o final explicado.",
    stats: [
      { k: "Duração", v: "2h30", s: "150 minutos" },
      { k: "Bilheteria mundial", v: "US$ 1,28 bi", s: "até 25/12/2026 · US$ 1 bi em 6 dias" },
      { k: "Estreia nos EUA", v: "US$ 365 mi", s: "maior abertura da história no país" },
      { k: "Abertura global", v: "US$ 977 mi", s: "2ª maior de todos os tempos" },
      { k: "América Latina", v: "US$ 123 mi", s: "recorde de abertura na região" },
      { k: "Crítica", v: "39% · B", s: "Rotten Tomatoes (380 críticas) · CinemaScore do público" }
    ],
    know: [
      { t: "É a parte 1 de 2", x: "Assim como Guerra Infinita, o filme termina com os vilões vencendo. A conclusão vem em Vingadores: Guerras Secretas (17/12/2027). Se você esperar um final fechado, vai sair frustrado; essa é a reclamação mais comum." },
      { t: "Incursões: o motor da história", x: "Quando dois universos se tocam, um precisa ser destruído para o outro sobreviver. O filme abre com uma incursão que já está em andamento. Doutor Estranho em Multiverso da Loucura e a 2ª temporada de Loki explicam a ideia." },
      { t: "Três Terras em jogo", x: "Terra-616 (os Vingadores do MCU), Terra-828 (o Quarteto Fantástico de Primeiros Passos) e Terra-10005 (os X-Men dos filmes da Fox). Quem é de qual universo muda tudo nas alianças." },
      { t: "Destino tem o rosto de Downey por um motivo", x: "Não é só escolha de elenco: o filme brinca com isso o tempo todo. Repare em como os heróis reagem ao rosto dele. A explicação está no final (veja a zona de spoilers)." },
      { t: "Steve e Peggy importam", x: "O Capitão que devolveu as Joias em Ultimato voltou. O que aconteceu com ele depois de Ultimato é a origem do ódio de Destino. Rever o final de Ultimato ajuda muito." },
      { t: "Loki e a AVT", x: "Loki virou o guardião da Árvore do Mundo no fim da série Loki. O que acontece com ele e com a AVT é peça-chave do plano de Destino." },
      { t: "Muito personagem, pouco tempo", x: "São mais de 30 heróis. Quem ganhou mais tempo de tela foram Destino, Thor, Steve, Reed e os X-Men. Muitos fazem só uma participação: entre preparado para isso." },
      { t: "Fique até o fim dos créditos", x: "Há uma homenagem no meio dos créditos e uma cena depois de tudo. A cena final passou primeiro só nas salas Infinity Vision e foi liberada para todas as salas por volta de 21/12." }
    ],
    ending: [
      { t: "O plano de Destino", x: "A esposa e o filho de Victor morreram num acidente causado pela chegada de Steve e Peggy à Terra-828. Por vingança, Destino provocou o colapso do multiverso e preparou um ritual para reescrever a realidade." },
      { t: "Loki morto e a AVT destruída", x: "Thor e Steve encontram Loki, que tinha virado a Yggdrasil, morto e sem o seu “Coração do Mundo”, arrancado por Destino. A AVT também foi destruída." },
      { t: "Os canhões", x: "Scott Lang morre destruindo o canhão de plasma da Terra-828. Destino vira o canhão da Terra-10005 contra o próprio mundo dos X-Men: Ciclope se sacrifica, Noturno morre dos ferimentos e Destino quebra o pescoço do Fera." },
      { t: "Thor hesita", x: "Com a Força Odin, Thor está prestes a vencer, mas tira a máscara de Destino e vê o rosto de Tony Stark. Destino o empala: “Você conheceu um Stark. Destino já enterrou milhares.” O Destino deste filme é uma variante de Stark." },
      { t: "Steve não consegue erguer o Mjolnir", x: "Capturado, Steve vê Destino usar o Coração do Mundo e sacrificar James, o filho de Steve e Peggy, para fundir os dois últimos universos num só." },
      { t: "Nasce o Mundo Bélico", x: "O novo mundo (o Battleworld das HQs) tem Destino como “Deus Imperador”. Os prisioneiros ganham vidas e memórias novas, um Quarteto Fantástico sombrio o serve e Steve é obrigado a lutar como gladiador." },
      { t: "O último quadro", x: "Uma cápsula da Stark Solutions cai no Mundo Bélico trazendo outro Tony Stark, da Terra-1438, também vivido por Downey. É a carta na manga para Guerras Secretas." }
    ],
    credits: [
      { k: "No meio dos créditos", t: "Homenagem a Patrick Stewart", x: "Não há cena cômica: os créditos param para homenagear Patrick Stewart, que morreu dois meses antes da estreia. “Nosso professor. Nosso capitão. Nosso amigo.”" },
      { k: "Depois dos créditos", t: "Guerreiros sobre dinossauros", x: "Guerreiros vermelhos, parecidos com o Hulk, montam dinossauros liderados pelo que parece ser o Dinossauro Demônio, numa região do Mundo Bélico que lembra a Terra Selvagem. A Den of Geek lê o líder como o “Rei Vermelho” (de Planeta Hulk), não como o Hulk Vermelho." },
      { k: "Cartela final", t: "“O Deus Imperador Destino voltará”", x: "A última tela confirma: “God Emperor Doom will return in Avengers: Secret Wars”. Ou seja, Guerras Secretas começa dentro do Mundo Bélico." }
    ]
  };

  /* --------------------------------------------------- GUERRAS SECRETAS */
  D.sw = {
    dateHuman: "17 · 12 · 2027",
    lead: "O último filme da Saga do Multiverso começa onde Doomsday termina: no Mundo Bélico, um planeta costurado com pedaços de universos mortos, governado por Destino como um deus. Os quadrinhos já contaram duas versões dessa história. Saber como elas terminam é o melhor jeito de entender para onde o filme vai.",
    facts: [
      { k: "Estreia", v: "17/12/2027", s: "com janela exclusiva em IMAX nos EUA" },
      { k: "Direção", v: "Irmãos Russo", s: "os mesmos de Guerra Infinita, Ultimato e Doomsday" },
      { k: "Roteiro", v: "Waldron, McFeely, McKenna e Sommers" },
      { k: "Filmagens", v: "jan–abr/2027", s: "Pinewood (Inglaterra) e Almería (Espanha)" },
      { k: "Já confirmados", v: "Downey, Evans, Pascal, Kirby, Holland, Cumberbatch", s: "e também Sadie Sink (Jean Grey), Paul Bettany e Samuel L. Jackson" },
      { k: "Trailer", v: "Ainda não saiu", s: "todo “teaser” no YouTube até agora é feito por fãs ou por IA" }
    ],
    primer: [
      { t: "Existem duas Guerras Secretas", x: "A de 1984, de Jim Shooter, é a aventura clássica no Mundo Bélico (e a origem do uniforme preto do Homem-Aranha). A de 2015, de Jonathan Hickman, é a que o MCU está adaptando: incursões, fim do multiverso e Destino como deus." },
      { t: "1984: o Beyonder", x: "Um ser onipotente, o Beyonder, leva heróis e vilões para um planeta montado por ele e manda: “Destruam seus inimigos e tudo o que desejarem será seu!” Destino rouba o poder do Beyonder, mas acaba perdendo-o de volta." },
      { t: "2015: o fim de tudo", x: "Depois de anos de incursões, a última, entre a Terra-616 e a Terra Ultimate, acaba com o multiverso. Destino, Doutor Estranho e o Homem Molecular matam os Beyonders e Destino fica com o poder deles." },
      { t: "O Mundo Bélico", x: "Destino junta os pedaços que sobraram num planeta só: dezenas de domínios governados por barões, vigiados pela Tropa Thor, com o Escudo, uma muralha gigante, separando o pior de tudo. Destino toma até a família de Reed Richards para si." },
      { t: "Os botes salva-vidas", x: "Dois grupos de sobreviventes acordam oito anos depois e não aceitam o novo mundo. Destino mata Estranho. É a guerra pelo trono do Mundo Bélico." },
      { t: "O final da HQ", x: "Reed pergunta a Destino se ele teria feito melhor, e Destino admite que sim. O Homem Molecular passa o poder para Reed, o Mundo Bélico acaba, a Terra-616 volta e os Richards começam a reconstruir o multiverso. Destino tira a máscara e vê o rosto curado." }
    ],
    bridge: [
      { t: "Onde Doomsday para", x: "Destino fundiu os dois últimos universos com o Coração do Mundo e virou Deus Imperador. Exatamente como na HQ de 2015, já começamos dentro do Mundo Bélico." },
      { t: "Os heróis não lembram quem são", x: "Os prisioneiros ganharam vidas novas. Na HQ, quem não lembra do mundo antigo vive feliz; quem lembra vira ameaça. O conflito do filme deve vir de quem acordar." },
      { t: "Steve, o gladiador “Nômade”", x: "Chris Evans volta lutando como o gladiador Nômade no reino de Hélios. Steve, que não conseguiu erguer o Mjolnir, precisa voltar a ser digno." },
      { t: "O Quarteto sombrio", x: "Reed vira o arauto de Destino; Sue aparece de preto (como a “Malícia” das HQs); o Coisa, feito de rocha negra; e Johnny com um “fogo sombrio”. Na HQ de 2015, é Reed quem derruba Destino no fim." },
      { t: "A carta Stark", x: "O Tony Stark da Terra-1438 caiu no Mundo Bélico. É um Stark contra um Destino-Stark: o espelho que o filme vem armando desde o rosto de Downey." },
      { t: "Thor e Loki", x: "Depois da estreia, as contas da Marvel no Instagram mudaram de local para “Battleworld”, mas as de Thor e Loki para “Valhalla”. Pode ser só marketing, mas é uma pista." }
    ],
    comics: [
      { tier: "essencial", year: "1984–85", t: "Guerras Secretas (a original)", orig: "Marvel Super Heroes Secret Wars #1–12", by: "Jim Shooter, Mike Zeck e Bob Layton", why: "A primeira ida ao Mundo Bélico e o primeiro Destino-deus. É curta, fácil de ler e explica o título.", br: "Panini: “Guerras Secretas – Edição Especial Encadernada” (2008). Também saiu pela Abril nos anos 80.", read: [["Ler sobre a saga", "https://pt.wikipedia.org/wiki/Guerras_Secretas"], ["Procurar na Amazon", "https://www.amazon.com.br/s?k=guerras+secretas+panini"]] },
      { tier: "bonus", year: "1985–86", t: "Guerras Secretas II", orig: "Secret Wars II #1–9", by: "Jim Shooter e Al Milgrom", why: "O Beyonder vem para a Terra. Opcional: ajuda a entender o personagem, mas não é base do filme.", br: "Saiu em formatinho pela Abril; hoje só em sebos.", read: [["Ler sobre a saga", "https://en.wikipedia.org/wiki/Secret_Wars_II"]] },
      { tier: "essencial", year: "2012–13", t: "Os Vingadores e os Novos Vingadores de Hickman", orig: "Avengers vol. 5 #1–23 · New Avengers vol. 3 #1–12", by: "Jonathan Hickman e vários artistas", why: "Começam as incursões e os Illuminati decidem, em segredo, destruir mundos para salvar o deles. É a base de tudo.", br: "Panini: coleção “Os Vingadores por Jonathan Hickman” em capa dura (vários volumes).", read: [["Procurar na Amazon", "https://www.amazon.com.br/s?k=vingadores+jonathan+hickman+panini"]] },
      { tier: "importante", year: "2013", t: "Infinito", orig: "Infinity #1–6", by: "Jonathan Hickman, Jim Cheung e Jerome Opeña", why: "Thanos ataca a Terra enquanto os Vingadores estão no espaço. Fecha a primeira fase de Hickman.", br: "Panini: “Infinito”, encadernado.", read: [["Procurar na Amazon", "https://www.amazon.com.br/s?k=infinito+hickman+panini"]] },
      { tier: "essencial", year: "2014–15", t: "O Tempo Se Esgota", orig: "Avengers #35–44 · New Avengers #24–33", by: "Jonathan Hickman", why: "Oito meses depois, as incursões fogem do controle, Destino entra no jogo e o multiverso morre. É o “Doomsday” das HQs.", br: "Panini: volumes finais da coleção de Hickman.", read: [["Procurar na Amazon", "https://www.amazon.com.br/s?k=o+tempo+se+esgota+vingadores"]] },
      { tier: "essencial", year: "2015–16", t: "Guerras Secretas (2015)", orig: "Secret Wars #0–9", by: "Jonathan Hickman e Esad Ribić", why: "O Mundo Bélico de Destino, a guerra pelo trono e o renascimento do multiverso. É o mapa mais provável do filme de 2027.", br: "Panini: “Guerras Secretas” encadernado e em Nova Marvel Deluxe (capa dura).", read: [["Ver na Comix", "https://www.comix.com.br/guerras-secretas-encadernada.html"], ["Ler sobre a saga", "https://en.wikipedia.org/wiki/Secret_Wars_(2015_comic_book)"]] }
    ],
    toons: [
      { year: "1997 · 3 episódios", show: "Spider-Man: A Série Animada — arco “Guerras Secretas”", note: "O Beyonder e Madame Teia escolhem o Homem-Aranha para liderar o Quarteto Fantástico, o Homem de Ferro, o Capitão América e a Tempestade contra os vilões, com o Doutor Destino no final. É a versão animada mais fiel à HQ de 1984.", eps: [["T5E9", "Capítulo I: A Chegada"], ["T5E10", "Capítulo II: O Desafio do Caveira Vermelha"], ["T5E11", "Capítulo III: Destino"]], whereTxt: "Disney+ (no Brasil aparece como “Spider-Man: O Homem-Aranha”). Títulos dos episódios traduzidos livremente.", where: [["Ver no JustWatch", "https://www.justwatch.com/br/serie/homem-aranha"]] },
      { year: "2017 · 4ª temporada", show: "Os Vingadores Unidos: Guerras Secretas", note: "A temporada inteira de Os Vingadores Unidos da Marvel é a adaptação de Guerras Secretas: o Beyonder leva heróis para o Mundo Bélico e a equipe é refeita. Boa para quem prefere desenho a quadrinho.", eps: [["T4", "Temporada completa “Secret Wars”"]], whereTxt: "Disney+ (como “Os Vingadores Unidos da Marvel”).", where: [["Ver no JustWatch", "https://www.justwatch.com/br/serie/marvels-avengers-assemble"]] }
    ],
    videos: [
      { id: "XB2gWVPiW2U", t: "REVIEW VINGADORES DOOMSDAY [sem spoilers]", ch: "Ei Nerd", dur: "16:39" },
      { id: "ntOtyJwxcsM", t: "Vingadores: Doutor Destino · Special Look dublado", ch: "Marvel Brasil", dur: "2:11" },
      { id: "d2Z3H7tBY3k", t: "Vingadores Doomsday: final explicado e cena pós-créditos", ch: "Nerd Land", dur: "18:55", sp: 1 },
      { id: "FWlca2WMqos", t: "Vingadores: Doutor Destino · cena pós-créditos explicada", ch: "Omelete", dur: "18:37", sp: 1 },
      { id: "9-NRsubKNvg", t: "Eu avisei! Cena pós-créditos explicada", ch: "Miguel Lokia", dur: "10:53", sp: 1 },
      { id: "dghGD3bsbdE", t: "Análise com spoilers · Vingadores: Doomsday", ch: "Ei Nerd", dur: "1:02:24", sp: 1 },
      { id: "yRtUTO1cj_o", t: "O primeiro “teaser” de Guerras Secretas (análise das pistas no Instagram)", ch: "Nerd Club", dur: "17:48", sp: 1 },
      { id: "C97TejAVlJo", t: "Como Thor vai voltar dos mortos depois de Doomsday?", ch: "Nerd Club", dur: "16:13", sp: 1 },
      { id: "iQOxeNvVhYk", t: "Tudo que acontece nas Guerras Secretas", ch: "O Vício", dur: "12:26" },
      { id: "ERSJRO2YzGw", t: "Guerras Secretas (2015) · história completa", ch: "Nerd All Stars", dur: "20:54" },
      { id: "19U-vWlilHE", t: "Mundo Bélico explicado: todos os reinos", ch: "Gustavo Cunha", dur: "21:01" },
      { id: "Bs7NngUxJ_A", t: "Guerras Secretas (2015) · história completa, versão longa", ch: "Nerd All Stars", dur: "57:46" }
    ],
    note: "Atualizado em 26/12/2026. O Marvel Unlimited foi encerrado em dezembro de 2026 e trocado pelo app “Marvel Comics” (com o WEBTOON), em inglês e sem preço confirmado para o Brasil. Em português, os caminhos legais são as edições da Panini, as livrarias, os sebos e as bibliotecas."
  };


  /* FAQ refeito para depois da estreia */
  D.faq = [
    { q: "Doomsday ainda está nos cinemas?", a: "Sim. Estreou no Brasil em 16/12/2026 (nos EUA, em 18/12). Tem 2h30." },
    { q: "Tem cena pós-créditos?", a: "Tem duas paradas: uma homenagem a Patrick Stewart no meio dos créditos e uma cena depois de tudo, que prepara Guerras Secretas. A cena final passou primeiro só nas salas Infinity Vision e depois foi liberada para todas." },
    { q: "Por que tanta gente achou o filme ruim?", a: "É a primeira metade de uma história, termina com o vilão vencendo e tem muito personagem para pouco tempo. A crítica ficou em 39% no Rotten Tomatoes, mas o público deu “B” no CinemaScore. Quem entra sabendo que é a parte 1 costuma gostar bem mais." },
    { q: "Preciso ver todos os filmes da Marvel antes?", a: "Não. A coleção oficial do Disney+ tem 15 títulos, mas a seção “O que assistir” tem uma versão com 6 para quem está sem tempo." },
    { q: "Robert Downey Jr. é o Tony Stark? (spoiler leve)", a: "Ele é Victor Von Doom, mas o filme revela que esse Destino é uma variante de Stark. E Downey também faz um outro Tony, da Terra-1438, que aparece no final." },
    { q: "Quais X-Men são esses?", a: "Os da Terra-10005, o universo dos filmes da Fox, com Patrick Stewart, Ian McKellen, James Marsden, Rebecca Romijn e Alan Cumming." },
    { q: "Quando sai Guerras Secretas?", a: "17 de dezembro de 2027, com os Irmãos Russo na direção. A data exata no Brasil ainda não foi anunciada." },
    { q: "Onde ler Guerras Secretas de graça e legalmente?", a: "Em bibliotecas públicas e no empréstimo entre amigos. A Marvel costuma liberar amostras grátis no app oficial. Neste site não há nem haverá link para cópia pirata." }
  ];
})(window.DOOM);
