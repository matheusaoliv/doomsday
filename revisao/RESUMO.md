# Resumo para revisão: Battleworld em 3D (site de fã "Vingadores: Doutor Destino")

Situação em 26/12/2026. Tudo está só na branch local `claude/battleworld-3d`, sem push e sem nada publicado.

---

## 1. O que já existia e o que mudou

**O que já existia (e está no ar)**
- Um site estático em português, sem etapa de build.
  - Arquivos: `index.html`, `assets/css/main.css` e `assets/js/main.js`, `data.js`, `data-sw.js`, `hero-gl.js`, `comic.js`, `reader.js`, `hq.js`.
  - Bibliotecas locais: GSAP e Lenis.
- Conteúdo: abertura estilo trailer, contagem regressiva, Doutor Destino, heróis, HQs, vídeos e o arquivo completo de Guerras Secretas (edições, 41 domínios com busca, glossário e outros).

**O que mudou nesta sessão**

| Arquivo | O que é |
|---|---|
| `battleworld.html` | Página nova com a incursão em 3D |
| `assets/js/incursao.js` | A cena 3D: 15 cenas controladas pela rolagem |
| `assets/css/battleworld.css` | O visual da página nova |
| `assets/models/terra-2048.glb`, `terra-1024.glb` | A Terra da NASA, comprimida de 12,9 MB para 264 KB (computador) e 138 KB (celular) |
| `assets/vendor/three/` | Three.js 0.188, minificado localmente, mais o carregador de modelos (licença MIT, arquivo LICENSE incluído) |
| `index.html` | Só um botão novo, "Ver a Incursão em 3D", na seção de Guerras Secretas |
| `data/dominios.json` + `tools/dominios.py` | Os 64 verbetes (41 domínios numerados mais sub-áreas e domínios fora do mapa), com fonte, nível de confirmação e posição aproximada no mapa oficial de 2014 |
| `tools/textura_mundo.py` | Gera o mapa próprio do Battleworld (`assets/img/battleworld/mundo-cor.png`) e o mapa de números (`mundo-id.png`) |
| `tools/blender/quadros.py` | Gera por script os quadros de direção no Blender |
| `docs/battleworld-spec.md` | O plano: direções, cores, fontes, tabela de cenas, análise das referências e roteiro da incursão (seções 9 a 11) |

Commits na branch local: `a5f5e18`, `96c56ac`, `a3400c9` e `c41c6f4`.

---

## 2. Skills

**Instaladas** (em `~/.claude/skills`)
- 18 skills `threejs-*`.
- As skills de Blender: `procedural-blender-animation` e `three-d-*` (modeling, lookdev, staging e outras).
- As de animação do Emil Kowalski e a `astra-animation`.
- As 3 do MotionSites, copiadas do repositório: `cinematic-scroll-websites`, `motionsites-web-builder` e `walk-in`.
- O Blender 5.3.1 também foi instalado, com o código de verificação conferido com o oficial.

**Usadas de verdade**
- `procedural-blender-animation`: rodei o script de checagem. O render no processador funcionou; o render na placa de vídeo falhou, o que era esperado porque não há placa.
- `cinematic-scroll-websites`: usei a referência "Mossline", só a estrutura (história presa na tela, dividida em cenas).
- `design-motion-lab`: usada como guia de movimento.
- Ferramentas de apoio: `prompt-sharpener`, `ponytail` e `graphify`.

**Instaladas, mas ainda não usadas**
- As `threejs-*`: o código da incursão foi escrito sem abrir essas skills.
- `motionsites-web-builder`: fica para as fichas dos domínios.
- `walk-in`: fica para o efeito de "entrar" num domínio.
- As `three-d-*` de rigging e personagens: não se aplicam a este projeto.

**O que falhou ou não foi instalado**
- **MotionSites:** a instalação pelo comando `/plugin` não chega ao ambiente na nuvem. Contornei clonando o repositório e copiando as skills.
- **Não instaladas de propósito:**
  - odysseus: 2 GB e 7 hooks; fica para o trailer, com permissão.
  - instalador completo do artem: baixa navegador e modelos de voz.
  - Anyone3D: não é necessária.
- **Downloads que falharam:**
  - foto "Blue Marble" da NASA: o servidor fechou a conexão;
  - Wikimedia: limitou os pedidos (erro 429);
  - Fandom: bloqueado (erro 402).
- Uma tentativa de ler a Fandom por linha de comando foi barrada pela checagem de segurança. Não tentei de novo.

---

## 3. Os três momentos

| Momento | Situação | Detalhe |
|---|---|---|
| **1. Incursão** | **Parcial (funciona de ponta a ponta)** | As 15 cenas seguem o vídeo escolhido. A Terra é o modelo da NASA. A versão de celular empilha as Terras. Há versão com menos movimento e versão só com texto quando não há 3D. As cenas no chão (lago, cidade, deserto, gelo) ainda são desenhos simples feitos por código. Não tem som. |
| **2. Montagem do Battleworld** | **Não começada no site** | Existem só quadros de rascunho do Blender (`docs/direcoes.png` e `docs/direcoes-v2.png`). A incursão já termina na bola de magma, que vira o núcleo da montagem. |
| **3. Mapa interativo** | **Não começado no site** | Os dados estão prontos (`dominios.json`, com posições). Existe a textura própria do mapa (mares, costuras verdes, Escudo no sul) e o mapa de números que vai servir para saber qual domínio a pessoa tocou. Ainda não há página, busca nem ficha. |

---

## 4. Erros, avisos e o que não foi testado

**Testado**
- Navegador Chromium a 1440x900, 768x1024 e 390x844, com as 15 cenas capturadas.
- Nenhum erro no console. O único aviso, `THREE.Clock` obsoleto, foi corrigido.

**Problemas corrigidos**
- O portal cobria a tela inteira.
- Fragmentos da explosão voavam na direção da câmera.
- As ruínas eram caixas lisas.
- Os botões do topo quebravam em duas linhas no celular.
- O portal tinha uma emenda reta.
- As montanhas viravam um "V" gigante no celular.

**Medido**
- Peso da página: 1,37 MB no total (o limite combinado era 5 MB).
- A Terra ficou pronta em menos de 1 segundo, mas o teste foi local, sem internet no meio.

**Não testado**
- **Os 60 fps no computador e 30 no celular:** este ambiente não tem placa de vídeo. As capturas foram feitas com 3D por software, então velocidade não dá para medir aqui. Precisa de teste num celular e num PC reais.
- **Celular de verdade:** o toque e a rolagem com o dedo só foram testados em emulação.
- **Safari e Firefox:** não foram testados.
- **A versão com menos movimento:** o código existe, mas não foi aberta com essa opção ligada.
- **Primeira tela em até 3 segundos numa internet real:** não medido.
- **Leitor de tela:** não testado (as legendas estão no HTML, mas ninguém ouviu).

**Pontos de atenção**
- **Mapa oficial de 2014:** é da HQ, não do filme. Usamos só a posição de cada número; o desenho é nosso. Ainda não foi divulgado um mapa do filme.
- **Vídeo de referência (@clarkkalelstudios):** foi recriado em 3D, não copiado. O crédito está no rodapé.
- **NASA:** o material pode ser usado com crédito, sem logo e sem sugerir apoio da NASA. O crédito está no rodapé.

---

## 5. O que está esperando decisão

**A. Publicar a incursão agora ou melhorar antes?**
- Opção 1: melhorar as cenas no chão (lago, cidade, deserto, gelo) para chegar mais perto do vídeo e depois publicar.
- Opção 2: publicar já como está.
- **Recomendação: opção 1.** As cenas no espaço estão fortes, mas as do chão destoam e são a primeira impressão de metade da rolagem.

**B. Como publicar, quando for a hora**
- A branch `claude/battleworld-3d` não foi enviada para o GitHub.
- Publicar significa juntar esse trabalho na branch do PR e atualizar o `gh-pages`.
- Preciso do seu ok explícito para isso.

**C. Próximo momento a construir**
- Opção 1: montagem (os pedaços voando e se encaixando em volta do núcleo).
- Opção 2: mapa primeiro (mais útil para quem quer consultar os domínios).
- **Recomendação: montagem primeiro.** Ela continua direto do último quadro da incursão, e o mapa nasce do último quadro da montagem.

**D. Som**
- Opção 1: sem som por enquanto.
- Opção 2: som original feito para o site (sempre desligado no início).
- **Recomendação: sem som até a montagem ficar pronta.**

**E. Ainda pendente de antes**
- Aprovar a arte da HQ de fã "DESTINO #2" (personagens com a mesma aparência).

---

## Prints (pasta `revisao/`)
- `1-incursao-computador-*.png` e `1-incursao-celular-*.png`: capturas reais da página. Cenas 2 (portal), 3 (chão, lago), 12 (contato) e 15 (magma).
- `1-incursao-computador-todas-as-15-cenas.jpg`: as 15 cenas numa imagem só.
- `2-montagem-RASCUNHO-*.png`: só rascunhos do Blender. A montagem ainda não existe no site, por isso não há print de celular.
- `3-mapa-RASCUNHO-textura-propria.png`: só a textura do mapa. O mapa interativo ainda não existe no site, por isso não há print de celular.
