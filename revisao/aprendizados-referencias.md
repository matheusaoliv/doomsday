# O que aprendi com o material de 01/01/2027 e onde entra no Battleworld

Fontes lidas:
- os 3 PDFs: Claude no Blender, 42 skills e 5 sites;
- 7 repositórios baixados só para leitura, sem rodar nada: open-3d-skills, effekseer-vfx-skill, motion-graphics-skills, hyperframes, viral-hook-launch, rigby2d e squirrel-view;
- mais 12 repositórios dos prints, dos quais li README, licença e lista de arquivos, sem baixar o conteúdo;
- do lemo-opuscar, também os estilos `map-explainer`, `satellite-briefing` e `comic-history`.

O link da Conecta Criativos não foi aberto porque traz um token de acesso.

## Regras que passam a valer no projeto

| # | Regra | De onde veio | Etapa |
|---|---|---|---|
| 1 | Peças com estágios na montagem: cada domínio tem `stage` e um deslocamento próprio, e cada estágio começa quando o anterior chega à metade. Cada um segue um eixo claro, sem caminhos aleatórios. | open-3d-skills / exploded-view | 2 |
| 2 | A distância da câmera acompanha o quanto o mundo está aberto: perto quando montado, longe quando aberto. O ajuste para assim que a pessoa mexe. No celular, o `maxDistance` fica acima da distância calculada, senão o mundo aparece cortado. | exploded-view | 2 e 3 |
| 3 | Rolagem → tempo com pontos de parada: montado enquanto o texto de abertura é lido, depois um trecho por estágio com legenda, e uma parada com tudo no lugar. | scroll-film | 2 |
| 4 | Tudo calculado só a partir do tempo, com sementes fixas e sem `Math.random` no quadro. A página tem `window.seek(s)` e o modo `?render`, para capturas idênticas e um trailer quadro a quadro. | motion-graphics-skills / title-sequence-3d | 2 e trailer |
| 5 | Nomes dos domínios: no computador, duas colunas com linha até a peça; no celular (390 px), um nome só, do domínio tocado. | exploded-view | 3 |
| 6 | Crítico independente com nota de 0 a 3 por critério, em JSON. O veredito é "refazer" se alguma nota ficar abaixo de 2. Cada rodada aponta uma correção só, com o quadro. Quem fez não julga. | effekseer-vfx-skill / vfx-review | 4 e 5 |
| 7 | Efeitos de energia e cristal: antecipação, contato (2 a 5 quadros, o mais claro), corpo, resto e dissipação. O centro é quase branco, o corpo saturado e a borda escura. A forma se desfaz com o tempo e não só encolhe. | vfx-review | 4, item 10 |
| 8 | Teste em baixa antes de qualquer render: 12 quadros pequenos numa folha, corrigir 2 defeitos por vez, medir 1 quadro e dar a estimativa. | PDF Blender | trailer |
| 9 | Blender 5.x: `BLENDER_EEVEE` (não `_NEXT`), `media_type` antes de `file_format`, curvas via `action_get_channelbag_for_slot`. Tremor de câmera com modificador NOISE, não sorteio. No máximo 3 luzes: principal, céu fraco e apoio. | PDF Blender | 1 e trailer |
| 10 | "Parece maquete de plástico": chanfro em toda borda, rugosidade variando e câmera na altura de gente. | PDF Blender | 4, itens 7 e 8 |
| 11 | Antes de mostrar: no máximo uma animação que chama atenção por tela, texto real, todos os botões funcionando, letra legível no celular e licença de tudo anotada. | PDF 5 sites | 5 |
| 12 | Versão de biblioteca com dúvida (three r188, Blender 5.3): consultar o Context7 antes de escrever. | PDF 42 skills | todas |
| 13 | Quadros por segundo medidos no Chromium da nuvem, sem placa de vídeo, não são o número real: servem só para comparar antes e depois. Contar quadros desenhados, não ticks do rAF. Medir fora do carregamento, alternando "sem" e "com" em pelo menos 2 pares. Medir o tamanho de um ganho antes de programá-lo. | ThreeNative / PERFORMANCE-LEARNINGS | 5 |
| 14 | Mapa com uma câmera e um mundo só: do planeta inteiro ao domínio sem corte, só movimento de câmera. Relevo exagerado (cerca de ×3) com sol baixo, perto de 20°. | lemo-opuscar / map-explainer | 2 e 3 |
| 15 | Só a camada de informação brilha (rotas, fronteiras, destaque): o relevo nunca passa do limite do bloom. Linhas têm largura mínima em pixels, para continuar visíveis de longe. | map-explainer | 3 e 4 |
| 16 | Nomes numa camada 2D, posicionados a cada quadro por uma única função mundo → tela. A cor acompanha o fundo (tinta escura na terra, azul claro na água, branco quente na sombra), sem contorno nem sombra. | map-explainer | 3 |
| 17 | Sombra do sol gravada na peça, calculada andando sobre a grade de altura na direção do sol, com a penumbra abrindo com a distância. Soma-se à sombra de contato que o Blender já grava. | map-explainer | 4, itens 1 e 6 |

## Item por item

| Material | Licença | Serve? | Por quê |
|---|---|---|---|
| obra/superpowers | MIT | Já em uso | Já instalado. Planejar, testar e verificar antes de dizer pronto. |
| open-3d-skills (9 skills) | MIT | Técnica sim, instalar não | `exploded-view` e `scroll-film` viraram as regras 1 a 3. O `install.sh` baixa e copia o repositório inteiro, então não rodar. `scroll-film` usa vídeo pré-renderizado, mas a montagem é ao vivo: só a ideia dos pontos de parada entra. |
| effekseer-vfx-skill | MIT | Só o `vfx-review` | O método de crítica virou as regras 6 e 7. O resto depende do Godot e do EffekseerCore, fora do site. |
| motion-graphics-skills (15) | MIT | Técnica sim | `title-sequence-3d` deu a regra 4. As regras de revisão valem para o trailer: som não é opcional, o primeiro segundo já parece filme e a legenda é o dobro do tamanho que parece preciso. |
| hyperframes (HeyGen) | Apache 2.0 | Talvez no trailer | Faz vídeo a partir de HTML. O repositório tem 409 MB. Só depois do site pronto e com o seu ok. |
| viral-hook-launch | MIT | Depois | Vídeo de 7 s a partir de um link: serviria de teaser do site, no fim. |
| squirrel-view (filme do esquilo) | MIT | Referência | Prova do "tudo por código". Útil para o trailer, não para o site. |
| PDF Claude no Blender | — | Sim | Regras 8 a 10. O jeito 1 (script sem janela) é o que já usamos. O conector MCP precisa do Blender aberto no seu computador e não serve na nuvem. |
| PDF 42 skills | — | Pouco | A maioria já está instalada. Marketing, finanças e bots não entram no site. |
| PDF 5 sites (shadcn, 21st.dev, Animista, Phosphor, 10x) | — | Pouco | O site não usa React nem build. Vale o checklist (regra 11). Phosphor (MIT) só se precisarmos de ícones. |
| 10 extensões do Blender (Gaffer, Light Painter, BagaPie…) | várias | Não agora | Dependem da janela do Blender. Na nuvem rodamos sem janela, e o espalhamento já é feito pela ferramenta `scatter`. |
| lemo-opuscar (99 estilos de filme em código) | código MIT; textos CC BY-NC 4.0 | Sim, como referência | `map-explainer` deu as regras 14 a 17. O projeto é de fã e sem venda, então seguir os textos é permitido, citando a fonte. |
| ThreeNative | MIT | Só o arquivo de desempenho | É um motor de jogos para app nativo e não serve para o site. O `PERFORMANCE-LEARNINGS.md` deu a regra 13. |
| rigby2d | MIT/Apache | Não | Animação 2D com ossos. Personagens só aparecem citados no texto. |
| Anime-Character-AI-Guide | MIT | Não | Guia para modelar personagem de anime a partir de desenho de referência, com ajuste de rosto. Vai contra a regra de rostos e personagens. |
| copy-any-ui (poyrazavsever) | MIT | Não | Copia páginas prontas (531 blocos) para React. Vai contra "arte própria", e o site não usa React. |
| brag (latent-spaces, não "lucent") | MIT | Depois | Vídeo de lançamento de 15 a 25 s a partir do site, com HyperFrames. Faz o mesmo que o viral-hook-launch: teaser no fim. |
| video-shotcraft | Apache 2.0 | Depois | Vídeo promocional com Remotion a partir de prints reais do site, com 150 tomadas prontas. Outra opção para o teaser. |
| video-use (browser-use) | MIT | Não | Edita vídeo gravado (corta "hã", legenda). Pede chave paga da ElevenLabs. |
| OpenMontage | AGPL-3.0 | Não | Estúdio de vídeo que pede cerca de 35 chaves de serviços pagos (fal, Runway, Kling…). A licença AGPL também obrigaria a abrir o código de qualquer serviço derivado. |
| openmotion (nexu-io) | Apache 2.0 | Não | Refaz um vídeo de referência com IA paga (Seedance, Suno…). Copiar vídeo de referência vai contra a regra de arte própria. |
| rea-video | Apache 2.0 | Não agora | Desmonta um vídeo tomada por tomada. Só serviria para estudar a técnica de um vídeo, sem copiar. |
| autoclip | MIT | Não | Corta live e podcast em clipes curtos. O projeto não tem vídeo gravado. |
| ffmpeg-skill | MIT | Não precisa | O ffmpeg já resolve direto. Avisa para isolar vídeo de origem desconhecida. |
| Link da Conecta Criativos | — | Não aberto | O endereço traz um token de acesso. |
