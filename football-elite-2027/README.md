# ⚽ FOOTBALL ELITE 2027

Jogo de futebol 3D para navegador (computador, Android e tablets), com identidade
visual própria, partidas completas, IA tática, Modo Carreira, Modo Jogador e Campeonatos.
Todos os clubes, escudos, atletas, estádios e patrocinadores são **fictícios**.

![Menu principal](docs/menu.jpg)

| Partida (câmera de transmissão) | Seleção de times | Celular (controles de toque) |
|---|---|---|
| ![Partida](docs/partida.jpg) | ![Seleção](docs/selecao-times.jpg) | ![Celular](docs/celular.jpg) |

## Como jogar

O jogo é 100% estático (HTML + JavaScript em módulos ES). Sirva a pasta por HTTP:

```bash
cd football-elite-2027
python3 -m http.server 8080
# abra http://localhost:8080
```

Também funciona em qualquer hospedagem estática (GitHub Pages, Netlify, Vercel...).
Abrir o `index.html` direto do disco (`file://`) não funciona porque o navegador bloqueia
módulos ES e o carregamento do modelo 3D fora de HTTP.

Requisitos: navegador com WebGL 2 (Chrome, Edge, Firefox, Safari 16.4+, Chrome Android).

Build de produção (opcional, gera `dist/` com um único JS minificado e o modelo embutido):

```bash
npm install && npm run build
```

## Modos

| Menu | O que faz |
|---|---|
| **JOGAR** | Jogo instantâneo (time favorito x rival sorteado) e atalhos para continuar carreira, modo jogador e campeonato |
| **PARTIDA RÁPIDA** | Escolha mandante/visitante (liga, clube, uniforme titular/reserva), quem você controla, estádio, horário (tarde, pôr do sol, noite), dificuldade e duração |
| **MODO CARREIRA** | Técnico/gestor: elenco, escalação e formação (6 esquemas), estilo de jogo, mercado de transferências com negociação de valor e salário, venda de jogadores, renovação de contratos, finanças (bilheteria, TV, salários, premiação), liga + copa nacional + Copa Continental, calendário, estatísticas, objetivos da diretoria, títulos, evolução/aposentadoria de atletas e temporadas sucessivas |
| **MODO JOGADOR** | Crie seu atleta (nome, nacionalidade, posição, número, altura, físico, pele, cabelo e cor, chuteiras, pé preferido) com prévia 3D; escolha o clube; em campo você controla só ele e pede a bola; ganhe XP pela nota da partida, evolua atributos, receba propostas e mude de clube |
| **CAMPEONATOS** | 3 ligas nacionais (turno único ou turno e returno), 3 copas nacionais (mata-mata com pênaltis) e a Copa Continental Elite (4 grupos + quartas, semi e final). Tabelas, chaveamento, artilharia, assistências, calendário e premiação (campeão, artilheiro, assistências e melhor jogador) |
| **PERSONALIZAÇÃO** | Editor de uniformes (cores, 8 padrões de camisa, calção, meião) com prévia 3D, escolha da bola e do time favorito |
| **CONFIGURAÇÕES** | Gráficos, áudio, controles (remapeamento de teclas, sensibilidade, zona morta, tamanho/opacidade/posição dos botões de toque), câmera, regras e idioma (PT, EN, ES) |

## Partida

- Física independente da bola: gravidade, arrasto aerodinâmico, efeito (curva), quique,
  rolagem na grama, colisão com traves/travessão e rede que estufa.
- Regras: laterais, escanteios, tiro de meta, faltas, cartões amarelo/vermelho (expulsão),
  impedimento (opcional), pênaltis, acréscimos, intervalo, apito final e disputa de pênaltis
  em mata-mata.
- IA: forma tática por formação, linha defensiva que acompanha a bola, marcação individual,
  pressão e cobertura, apoio ao portador, corridas em profundidade respeitando o impedimento,
  decisão de passe/lançamento/cruzamento/chute/drible por valor e risco, cabeceios.
- Goleiros: posicionamento no ângulo, saída do gol, abafa no 1x1, agarra cruzamentos,
  reação à trajetória prevista, mergulhos (baixo/alto), espalmadas e reposição (mão ou pé).
- 5 dificuldades: Amador, Semiprofissional, Profissional, Classe Mundial e Lendário.
- Câmeras: Transmissão, Lateral, Próxima e Personalizada (tecla **C**).

## Controles

### Celular e tablet (toque)

```
 ┌──────────────────────────────────────────────────────────────┐
 │ placar                     radar                         ⏸  │
 │                                          LANÇAMENTO          │
 │                                                     DRIBLE   │
 │                          CRUZAMENTO       ( CHUTAR )         │
 │  ( analógico )                                               │
 │                CARRINHO        PASSE                 CORRER  │
 └──────────────────────────────────────────────────────────────┘
```

- **Analógico** no canto inferior esquerdo, 360° e com intensidade (empurrar pouco = andar).
  Se o dedo tocar longe dele, a base vai até o dedo e volta ao soltar.
- **Botões** circulares, escuros e translúcidos com ícones brancos. **Chutar** é o maior;
  **Correr** fica no canto inferior direito. Tudo se ajusta ao tamanho da tela (celular → tablet)
  sem sobreposição, e pode ser reposicionado/redimensionado em *Configurações → Controles*.
- **Multitoque**: dá para mover, correr e passar/chutar ao mesmo tempo.
- Os botões mudam conforme a situação:

| Botão | Com a bola (ataque) | Sem a bola (defesa) |
|---|---|---|
| Chutar (maior) | Chute — segure para mais força | Desarme (longe: investe no portador) |
| Passe | Passe pela mira | Trocar jogador |
| Lançamento | Bola em profundidade pela mira | Pressão de um companheiro (segurar) |
| Cruzamento | Passe longo / cruzamento pela mira | Marcação / contenção (segurar) |
| Drible | Drible com arrancada | — |
| Carrinho | — (bola dividida) | Carrinho |
| Correr | Corrida (segurar) | Corrida (segurar) |

### Passe pela mira

![Mira e controles de toque](docs/controles-mira.jpg)

A direção do analógico é a mira (seta verde sob o jogador). Ao apertar Passe, Lançamento
ou Cruzamento:

1. o jogo procura os companheiros **dentro do cone da mira** (posição prevista deles);
2. escolhe o **mais alinhado** com a direção — a distância só desempata, e o mais próximo
   em outra direção **nunca** é escolhido;
3. ajusta força e trajetória (rasteira, em profundidade ou pelo alto) para a bola chegar
   onde o companheiro vai estar;
4. se ninguém estiver na mira, a bola vai **livre na direção escolhida**;
5. o receptor (anel azul enquanto você mira) vai ao encontro da bola e a domina; o controle
   passa para ele automaticamente.

Sem tocar no analógico, a mira é a direção para onde o jogador está virado.

### Teclado e controle

| Ação | Teclado | Controle (Xbox / PS) |
|---|---|---|
| Mover / mirar | W A S D / setas | Analógico esquerdo |
| Corrida | Shift | RT / R2 |
| Passe curto · Desarme | J | A / ✕ |
| Chute (segure p/ força) · Carrinho | K | B / ○ |
| Lançamento · Pressão | I | Y / △ |
| Passe longo · Cruzamento · Marcação | L | X / □ |
| Chute colocado | O | RB / R1 |
| Chute forte | Espaço | LT / L2 |
| Drible | E | Analógico direito / R3 |
| Trocar jogador | Q | LB / L1 |
| Pausa | Esc / P | Start |

Bolas paradas mostram as instruções na tela (mira com a direção).

## Tecnologia e otimização

- **Three.js r187** (WebGL 2), empacotado localmente em `vendor/three.min.js` — sem CDN.
- **Blender 5.3** (módulo Python `bpy`) gera o jogador: `tools/blender/build_player.py`
  constrói a malha (modificador Skin + Subdivision, cabeça, rosto e 7 estilos de cabelo),
  o esqueleto de 25 ossos, os pesos de skinning, as zonas do uniforme (cor de vértice) e
  **22 animações por keyframes** (parado, caminhada, trote, corrida, condução, marcação,
  chute, passe, carrinho, desarme, cabeceio, duas comemorações, queda, pedalada,
  arremesso, goleiro pronto, 4 mergulhos e encaixe). Exporta `assets/models/player.glb`
  com uma malha completa (~5,5 mil triângulos) e um **LOD** decimado (~1,7 mil) para celular.
  O Mixamo não foi usado: ele exige login interativo em conta Adobe, então todas as
  animações foram criadas por código no próprio Blender.
- Uniformes pintados por shader (cores e padrões por zona): 1 draw call por jogador.
- Estádio, gramado, rede, placas de LED, torcida e céu são procedurais (texturas em canvas).
  A torcida (até 16 mil torcedores) é instanciada e animada na GPU.
- Qualidade Baixa/Média/Alta/Automática (celulares usam Baixa: materiais Lambert, LOD,
  sem sombras dinâmicas, menos torcida); **resolução dinâmica** mantém o FPS acima de ~45.
- Áudio 100% sintetizado em tempo real (Web Audio): trilha do menu, torcida com cantos,
  apito, chutes, trave, rede, interface; narração pela voz sintetizada do sistema.
- Saves no `localStorage` (carreira, modo jogador, campeonato, configurações, uniformes).

Para regenerar o modelo 3D: `pip install bpy` (Python 3.13) e
`python3 tools/blender/build_player.py`.

## Estrutura

```
index.html, css/, assets/ (modelo glb, fontes Barlow)
js/core      configurações, entrada (teclado/controle/toque), áudio, idioma, armazenamento
js/data      ligas, clubes, estádios e geração de elencos fictícios
js/render    renderizador, estádio, jogador (shader de uniforme + animação), bola, efeitos
js/game      física da bola, jogador, ações, IA, partida/regras, câmera, HUD, controle humano
js/modes     simulação, competições, temporada, carreira, modo jogador
js/ui        telas (menu 3D, partida, seleção, carreira, jogador, campeonatos, personalização, configurações)
tools/       script do Blender e páginas de teste do modelo/estádio
```

## Licenças de terceiros

- three.js — MIT (`vendor/THREE_LICENSE.txt`)
- Fontes Barlow e Barlow Condensed — SIL Open Font License 1.1 (Google Fonts)
