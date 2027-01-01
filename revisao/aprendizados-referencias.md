# O que aprendi com o material de 01/01/2027 e onde entra no Battleworld

Fontes lidas:
- os 3 PDFs: Claude no Blender, 42 skills e 5 sites;
- 7 repositórios baixados só para leitura, sem rodar nada: open-3d-skills, effekseer-vfx-skill, motion-graphics-skills, hyperframes, viral-hook-launch, rigby2d e squirrel-view;
- os prints do Instagram.

O resto dos prints foi avaliado só pela descrição. O link da Conecta Criativos não foi aberto porque traz um token de acesso.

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
| rigby2d | MIT/Apache | Não | Animação 2D com ossos. Personagens só aparecem citados no texto. |
| Anime-Character-AI-Guide | — | Não | Rosto e personagem contrariam a regra de direitos. |
| copy-any-ui | — | Não | Copiar a interface de outro site contraria "arte própria". |
| ThreeNative | — | Não | É para app nativo, e o site é web estático. |
| 10 extensões do Blender (Gaffer, Light Painter, BagaPie…) | várias | Não agora | Dependem da janela do Blender. Na nuvem rodamos sem janela, e o espalhamento já é feito pela ferramenta `scatter`. |
| Lista de repositórios de vídeo (OpenMontage, video-use, autoclip…) | várias | Não agora | Editam vídeo gravado. O projeto não tem vídeo gravado. |
| Link da Conecta Criativos | — | Não aberto | O endereço traz um token de acesso. |
