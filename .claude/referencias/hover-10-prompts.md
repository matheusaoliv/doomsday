# HOVER — rua cyberpunk em Three.js

Guia adaptado a partir da estrutura pública do material “10 prompts from toy street to cyberpunk”, de Varun Mahaan. Os prompts abaixo foram reescritos em português para uso no Claude Code, mantendo a ordem e a função de cada etapa.

## O que você precisa

- Claude Code em plano pago.
- Um modelo gratuito de carro em `.glb`, por exemplo do Sketchfab.
- Texturas gratuitas de tijolo, concreto, asfalto e ferrugem.
- Three.js.
- Rodar um prompt por vez e conferir o resultado antes de seguir.

## Setup

O guia original mostra a instalação no Mac:

```bash
curl -fsSL https://claude.ai/install.sh | bash
mkdir my-hover && cd my-hover && claude
```

No seu PC Windows, use a instalação do Claude Code que você já tem, crie uma pasta nova para o projeto, coloque nela o arquivo `.glb` do carro e abra o Claude Code dentro dessa pasta.

## Prompt-base

```text
Crie uma cena simples em Three.js com uma rua urbana plana, prédios feitos de caixas dos dois lados, uma pista no centro e o modelo GLB do carro que está nesta pasta. Use uma câmera de perseguição atrás e um pouco acima do carro. Comece com formas e cores simples, sem efeitos ainda. Deixe o projeto fácil de evoluir nos próximos prompts e me mostre como executar localmente.
```

## Os 10 prompts, nesta ordem

### 1. Instanciamento procedural

```text
Preencha a rua usando instanciamento procedural. Varie os prédios conforme a posição de cada lote, alterando altura, número de andares e detalhes repetíveis como canos, sacadas, toldos e placas. Mantenha boa performance e não quebre a câmera nem o carro.
```

### 2. Texturas PBR

```text
Aplique materiais PBR com mapas de cor, rugosidade e relevo: tijolo e concreto nos prédios, asfalto na pista e ferrugem em peças metálicas. No carro, adicione desgaste discreto, pequenos arranhões, pintura lascada e sujeira perto da parte inferior.
```

### 3. Reflexos planares

```text
Transforme trechos da pista em poças com reflexo planar da cena. O reflexo deve ficar mais forte quando a câmera olha em ângulo rasante e mais fraco olhando de cima. Preserve o asfalto ao redor das poças.
```

### 4. Neon emissivo e bloom

```text
Mude a cena para noite. Faça placas, janelas acesas, lanternas traseiras e propulsores emitirem luz em intensidade HDR. Depois adicione bloom somente nas áreas realmente brilhantes, sem lavar a imagem inteira.
```

### 5. Luz volumétrica e névoa

```text
Adicione névoa em movimento lento que capta o brilho de postes e placas. Sob cada poste, crie um cone de luz suave e translúcido. O efeito precisa dar profundidade sem esconder o carro.
```

### 6. Correção de cor cinematográfica

```text
Faça a gradação de cor da cena: curva tonal de cinema, sombras mais frias, pontos de luz levemente quentes, contraste controlado e grão bem leve. Evite saturação exagerada nos neons.
```

### 7. Chuva e ondulações

```text
Adicione chuva em linhas rápidas inclinadas pelo movimento e anéis de ondulação nas poças. As ondulações devem distorcer levemente os reflexos e desaparecer de forma natural.
```

### 8. Interiores atrás das janelas

```text
Simule ambientes atrás das janelas usando interior mapping: cada janela deve parecer uma caixa com paredes, fundo, prateleiras e, em algumas, silhuetas de pessoas. Varie luz, cor e profundidade entre os cômodos sem criar geometria completa para cada um.
```

### 9. Sombras de contato e motion blur

```text
Adicione oclusão de ambiente e sombras suaves de contato sob os carros e junto às fachadas. Aplique motion blur no cenário conforme a velocidade da câmera, mantendo o carro principal nítido.
```

### 10. Gotas na lente

```text
Finalize com algumas gotas de água lentas sobre a lente da câmera. Elas devem refratar e distorcer a imagem atrás, escorrer ocasionalmente e não cobrir o centro da tela o tempo todo.
```

## Créditos e links

- Guia original: https://mahaanhq.com/hover
- Documentação do Three.js: https://threejs.org/docs/
- O guia cita modelos do Sketchfab sob CC BY 4.0, modificados: “Cyberpunk Hover Car” e “Cyberpunk Car”, de Maktroho. Mantenha o crédito se usar esses modelos.

## Notas para este projeto (Battleworld)

- Já temos: texturas PBR (hypbr, MIT), brilho só no que emite luz, névoa, água com reflexo (harbour-water) e mapa de ambiente na cena de teste da Doomstadt.
- Ainda não temos: instâncias por lote (1), poças com reflexo na rua (3), cones de luz sob postes (5), gradação de cor com grão (6), chuva com anéis (7), interiores atrás das janelas (8), sombra de contato e motion blur (9), gotas na lente (10).
- Regras que continuam valendo: cena de teste primeiro, prints antes e depois (computador e celular), total abaixo de 5 MB, opção de reduzir clarões e tremor, nada de modelo ou arte de terceiros sem licença e crédito, não publicar sem ok.
- O link original do guia que veio com chave de acesso (mcp_token) não deve ser usado nem repetido.
