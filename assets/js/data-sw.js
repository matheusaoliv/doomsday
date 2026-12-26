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


  /* ------------------------------------------- Guerras Secretas: o arquivo completo */
  (function (S) {
    S.comics[0].br = "Abril: minissérie “Secret Wars (Guerras Secretas)” em 12 edições (1986). Panini: “Guerras Secretas – Edição Especial Encadernada” (2008) e a caixa “Coleção Histórica Marvel: Guerras Secretas” (2016).";
    S.comics[5].br = "Panini: 9 edições (jul a nov/2016), depois encadernado (2019) e “Marvel Essenciais: Guerras Secretas”. Na tradução, o Battleworld virou “Mundo Bélico” e o Deus Imperador, “Deus Destino”.";
    S.toons[1].note = "Os 26 episódios da 4ª temporada (2017–2018) adaptam Guerras Secretas: uma nova Cabala espalha os Vingadores pelo tempo e pelo espaço, o Pantera Negra monta uma equipe nova para achá-los, e o Beyonder cria com Loki um Mundo Bélico. Títulos em inglês; os títulos em português não foram confirmados.";
    S.toons[1].eps = [["1", "...Assemble"], ["2", "Avengers No More"], ["3", "Avengers No More, Part 2"], ["4", "The Sleeper Awakens"], ["5", "Prison Break"], ["6", "The Incredible Herc"], ["7", "Show Your Work"], ["8", "Sneakers"], ["9", "Why I Hate Halloween"], ["10", "The Once and Future Kang"], ["11", "Dimension Z"], ["12", "The Most Dangerous Hunt"], ["13", "Under the Spell of the Enchantress"], ["14", "The Return"], ["15", "New Year's Resolution"], ["16", "The Eye of Agamotto"], ["17", "The Eye of Agamotto, Part 2"], ["18", "Beyond"], ["19", "Underworld"], ["20", "The Immortal Weapon"], ["21", "The Vibranium Coast"], ["22", "Weirdworld"], ["23", "Westland"], ["24", "The Citadel"], ["25", "The Wastelands"], ["26", "All Things Must End"]];
    S.toons[1].year = "2017–2018 · 26 episódios";

    S.issues = [
      { n: "#0", d: "Dia do Quadrinho Grátis 2015", t: "O prólogo", x: "Um resumo de tudo o que leva ao fim, contado pela Fundação Futuro." },
      { n: "#1", d: "mai/2015", t: "O Fim dos Tempos", x: "A Terra-616 e a Terra Ultimate (1610) colidem na última incursão. Só o bote de Reed escapa; Sue, Ben e quase toda a Fundação Futuro se perdem." },
      { n: "#2", d: "mai/2015", t: "Destino Messias", x: "Surge o Mundo Bélico: Deus Destino, a Tropa Thor e os barões. Um barão é exilado para além do Escudo. A Cabala sai do bote Ultimate." },
      { n: "#3", d: "jun/2015", t: "O Olho de Destino", x: "O Xerife Estranho esconde Miles Morales. Os sobreviventes da 616 acordam na Ilha de Agamotto depois de 8 anos." },
      { n: "#4", d: "jul/2015", t: "Todos os anjos cantam…", x: "Batalha em Utopolis. Destino quebra o pescoço do Ciclope-Fênix e mata o Doutor Estranho." },
      { n: "#5", d: "ago/2015", t: "Owen Reece morreu por nós", x: "A revelação: a bomba do Homem Molecular matou os Beyonders e deu o poder a Destino. Os heróis se espalham pelos domínios; Thanos chega ao Escudo." },
      { n: "#6", d: "out/2015", t: "Nós os erguemos…", x: "O “Profeta” lidera uma revolta. Namor e T'Challa conseguem a Manopla do Infinito. O Escudo cai." },
      { n: "#7", d: "nov/2015", t: "Rei dos Mortos", x: "O Profeta é Maximus. A Tropa Thor se rebela. O Pantera Negra, como Rei dos Mortos, ergue o exército de zumbis." },
      { n: "#8", d: "dez/2015", t: "Cerco", x: "Franklin e Galactus derrubam o Coisa gigante. Destino arranca o esqueleto de Thanos. Groot vira a nova Árvore do Mundo." },
      { n: "#9", d: "jan/2016", t: "Além", x: "O Homem Molecular passa o poder a Reed. O Mundo Bélico acaba, a 616 volta (com Miles nela) e Destino tem o rosto curado." }
    ];

    S.institutions = [
      { t: "Deus Destino", x: "Governa do trono na Árvore do Mundo, no Castelo Destino, com o poder dos Beyonders." },
      { t: "Xerife Estranho", x: "O braço direito de Destino; comanda a Tropa Thor, a polícia do Mundo Bélico." },
      { t: "A Tropa Thor", x: "Dezenas de Thors de outras realidades que mantêm a ordem entre os domínios." },
      { t: "Os barões", x: "Cada domínio tem um barão, que governa com a permissão de Destino." },
      { t: "O Escudo", x: "Uma muralha gigante, e também um Ben Grimm gigante e consciente, que separa os domínios do que há de pior. Quem desobedece é exilado para o outro lado." },
      { t: "A Fundação", x: "A Fundação Futuro de Valéria, a divisão de justiça do império." },
      { t: "Sol e lua", x: "O Tocha Humana é o sol do Mundo Bélico. Lugarnenhum (Knowhere) é a lua." },
      { t: "Terra-15513", x: "O número que essa realidade ganhou depois." }
    ];

    S.domains = [
      ["Doomstadt", "A capital, de Deus Destino", "Série principal"], ["Doomgard", "Lar da Tropa Thor", "Thors"], ["Gamamundo (Greenland)", "Antes governado pelo Rei Vermelho", "Planeta Hulk"],
      ["Distopia", "Do Maestro", "Future Imperfect"], ["Domínio de Apocalipse", "Apocalipse", "Era de Apocalipse"], ["Egípcia", "Khonshu e Bast", "Secret Wars Journal"],
      ["Tecnópolis", "Um vírus obriga todos a usar armadura", "Armor Wars"], ["Vale de Destino", "Faroeste do governador Roxxon", "1872"], ["Ilha-Aranha", "Peter Parker", "Spider-Island"],
      ["A Regência", "O casamento de Peter e MJ", "Renovando os votos"], ["Inglaterra do Rei James", "Era elizabetana", "1602: Angela"], ["Mundo Estranho", "Morgana le Fay", "Weirdworld"],
      ["K'un-L'un", "Imperador Shang-Chi", "Mestre do Kung Fu"], ["Utopolis", "Hyperion", "Esquadrão Sinistro"], ["Alta Avalon", "Os Braddock", "Série principal"],
      ["Aracnia", "Todos os aranhas", "Spider-Verse"], ["Marville", "Versões mirins", "Little Marvel: AvX"], ["Ilha de Agamotto", "O esconderijo secreto de Estranho", "Série principal"],
      ["Reino de Manhattan / Nova Attilan", "Raio Negro", "Inumanos · Ultimate End"], ["Metrópole Monstro", "Sra. Deadpool", "Mrs. Deadpool"], ["Zona de Guerra", "Ferro contra Azul", "Guerra Civil"],
      ["Cidade Yinsen", "Capitão Britânia", "Mighty Defenders"], ["Império Hidra", "A Hidra venceu", "Salve a Hidra"], ["2099", "Miguel Stone", "Secret Wars 2099"],
      ["Campo de Hala", "Tropa Carol", "Capitã Marvel"], ["Monarquia de M", "Rei Magnus", "Dinastia M"], ["Territórios Sentinela", "Futuro dos mutantes caçados", "Tempos de um futuro esquecido"],
      ["Terras Devastadas", "Logan velho", "O Velho Logan"], ["Mutopia", "Extinção", "E Is for Extinction"], ["Westchester", "X-Men dos anos 90", "X-Men '92"],
      ["Killville", "M.O.D.O.K.", "M.O.D.O.K. Assassin"], ["Arcádia", "Mulher-Hulk", "A-Force"], ["Bar Sinistro", "Senhor Sinistro", "Série principal"],
      ["Limbo", "Madelyne Pryor", "Inferno"], ["Nova Quack City", "Howard", "Howard the Human"], ["Extremo Oriente e Vale das Chamas", "Dinossauros e monstros", "Where Monsters Dwell"],
      ["X-Topia", "Mutantes", "X-Tinction Agenda"], ["Old Town", "Domínio noir", "Secret Wars Journal"], ["Atrás do Escudo", "Terras Mortas (zumbis), Perfeição (Ultron) e Nova Xandar", "Zumbis Marvel · Ultron"],
      ["Salvação", "Refúgio entre Ultron e zumbis", "Era de Ultron vs. Zumbis"], ["Lugarnenhum", "A lua do Mundo Bélico", "Guardians of Knowhere"]
    ];

    S.cast84 = {
      herois: "Capitão América, Capitã Marvel (Monica Rambeau), Gavião Arqueiro, Homem de Ferro (Rhodey), Mulher-Hulk, Thor, Vespa, Hulk, Tocha Humana, Senhor Fantástico, Coisa, Homem-Aranha, Colossus, Ciclope, Noturno, Professor X, Vampira, Tempestade, Wolverine e Lockheed. Magneto começa do lado dos heróis.",
      viloes: "Homem Absorvente, Doutor Destino, Doutor Octopus, Encantor, Kang, Garra Sônica (Klaw), Lagarto, Homem Molecular, Titânia, Ultron, Vulcana e a Gangue da Demolição. Galactus fica neutro.",
      outros: "O Beyonder, que cria o Mundo Bélico; Zsaji, a curandeira que morre salvando os heróis; Julia Carpenter, a nova Mulher-Aranha. O uniforme preto do Homem-Aranha estreia aqui (#8) e depois vira o Venom."
    };
    S.cast15 = [
      ["Doutor Destino", "Deus Imperador com o poder dos Beyonders."], ["Homem Molecular (Owen Reece)", "A fonte do poder de Destino; no fim, passa o poder para Reed."],
      ["Os Beyonders", "Criadores de realidades que viraram destruidores."], ["Doutor Estranho", "O Xerife do Mundo Bélico, morto por Destino."],
      ["Reed Richards e o Criador", "Os dois Reeds (616 e Ultimate). O Criador trai Reed e é morto pelo Homem Molecular."], ["Pantera Negra e Namor", "Usam a Manopla do Infinito e lideram o exército dos mortos."],
      ["A Cabala", "Thanos, Proxima Meia-Noite, Corvus Glaive e Cisne Negro, com o Criador."], ["Thanos", "Liberta o Escudo; Destino arranca o esqueleto dele."],
      ["Miles Morales", "Clandestino que termina morando na Terra principal."], ["Maximus", "O misterioso “Profeta”."],
      ["Jane Foster (Thor)", "Vira a Tropa Thor contra Destino."], ["Valéria e Franklin", "Ela lidera a Fundação; ele controla Galactus."],
      ["Sue Storm", "Vive como a “esposa” de Destino."], ["Ciclope", "Hospedeiro da Fênix."], ["Senhor das Estrelas", "Planta Groot, a nova Árvore do Mundo."], ["Senhor Sinistro", "Barão do Bar Sinistro."]
    ];
    S.tieins = [
      { t: "Mundo Bélico (Battleworld)", x: "Era de Ultron vs. Zumbis Marvel, Ghost Racers, Inumanos: O Despertar de Attilan, Zumbis Marvel, Mestre do Kung Fu, Caveira Vermelha, Runaways, Secret Wars Journal (#1–5), Secret Wars: Battleworld (#1–4), Secret Love, O Cerco, Senhor das Estrelas & Kitty Pryde, Thors, Ultimate End" },
      { t: "Zonas de Guerra (Warzones!)", x: "1602: Angela, 1872, A-Force, Era de Apocalipse, Homem-Aranha: Renovando os Votos, Armor Wars, Capitão Britânia, Capitã Marvel e a Tropa Carol, Guerra Civil, Deadpool's Secret Secret Wars, E Is for Extinction, Future Imperfect, Little Marvel: AvX, Guardiões de Lugarnenhum, Salve a Hidra, Hank Johnson, Dinastia M, Howard the Human, Inferno, Manopla do Infinito, A Saga de Korvac, M.O.D.O.K. Assassin, Sra. Deadpool, O Velho Logan, Planeta Hulk, Secret Wars 2099, Agents of Atlas, Ilha-Aranha, Aranhaverso, Esquadrão Sinistro, Mundo Estranho, Where Monsters Dwell, X-Men '92, X-Tinction Agenda, Tempos de um Futuro Esquecido" },
      { t: "Últimos Dias (Last Days)", x: "Homem-Formiga, Viúva Negra, Capitão América e os Poderosos Vingadores, Loki, Magneto, Ms. Marvel, Justiceiro, Seda, Surfista Prateado e Mulher-Aranha" },
      { t: "Extras", x: "Guia Oficial do Multiverso Marvel e Secret Wars Too (paródia)" },
      { t: "No Brasil (Panini, 2016)", x: "Guerras Secretas: X-Men (Dinastia M, Tempos de um futuro esquecido), Os Vingadores (Tecnópolis, Salve a Hidra), Homem-Aranha (Renovando os votos), Guardiões da Galáxia, Inumanos, Esquadrão Sinistro, A Era de Ultron vs. Zumbis Marvel, O Cerco & Caveira Vermelha, Planeta Hulk, Capitã Marvel, Mestre do Kung Fu e O Velho Logan" }
    ];
    S.glossary = [
      ["Incursão", "Quando duas Terras se tocam; se nada for feito, as duas morrem."], ["Mundo Bélico", "Battleworld: o planeta feito de pedaços de realidades."],
      ["Beyonder", "Ser de fora do multiverso. Em 1984 é um; em 2015 são uma raça inteira."], ["Homem Molecular", "Owen Reece, o vilão capaz de mexer em qualquer molécula: a chave de tudo."],
      ["Illuminati", "O grupo secreto de gênios (Reed, Tony, Estranho, Pantera…) que tenta deter as incursões."], ["Cabala", "Os vilões que fazem o trabalho sujo de destruir mundos."],
      ["Escudo", "A muralha (e o Coisa gigante) que separa os domínios do perigo."], ["Tropa Thor", "A polícia do Mundo Bélico."],
      ["Botes salva-vidas", "As naves que salvam sobreviventes da 616 e da Ultimate."], ["Deus Destino", "O título de Destino como deus do Mundo Bélico."],
      ["Terra-616", "O universo principal da Marvel (e o do MCU)."], ["Terra-1610", "O universo Ultimate dos quadrinhos."]
    ];
    S.prod = [
      ["jul/2022", "Na SDCC, a Marvel anuncia “Dinastia Kang” e “Guerras Secretas”."], ["out/2022", "Michael Waldron é contratado como roteirista."],
      ["jun/2023", "Os filmes são adiados, em parte pela greve dos roteiristas."], ["dez/2023", "Jonathan Majors (Kang) é demitido; os roteiros são refeitos sem ele."],
      ["jul/2024", "SDCC: os Irmãos Russo voltam, o filme vira “Doomsday” e Robert Downey Jr. é revelado como Destino."], ["mai/2025", "Guerras Secretas é adiado para 17/12/2027."],
      ["dez/2026", "Doomsday estreia e termina com o Mundo Bélico de Deus Destino."], ["jan–abr/2027", "Filmagens previstas em Pinewood (Inglaterra) e Almería (Espanha)."]
    ];
    S.media = [
      { t: "Brinquedos (Mattel, 1984–85)", x: "A HQ de 1984 nasceu junto da linha de bonecos. Cada boneco vinha com um “Escudo Secreto” lenticular. Na 1ª série: Capitão América, Doutor Destino, Doutor Octopus, Homem de Ferro, Kang, Magneto, Homem-Aranha e Wolverine. Também havia a fortaleza Torre de Destino." },
      { t: "Games", x: "O Mundo Bélico aparece em Marvel Contest of Champions e Marvel Realm of Champions. Em Marvel Future Revolution há uma versão chamada “Terra Primária”." },
      { t: "Outras HQs", x: "Guerras Secretas II (1985), “Guerras Secretas III” (Quarteto Fantástico #318–319, 1988), Beyond! (2006), What If? Secret Wars (2009), Spider-Man & the Secret Wars (2010) e Secret Wars: Battleworld (2023, no Brasil “Guerras Secretas: Mundo Bélico”, Lendas Marvel)." },
      { t: "Curiosidades", x: "O nome “Secret Wars” saiu de pesquisas da Mattel com crianças. Uma página original do uniforme preto do Homem-Aranha foi vendida por mais de US$ 3 milhões em leilão (2022). Existe um romance de Alex Irvine (2016)." }
    ];
  })(D.sw);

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
