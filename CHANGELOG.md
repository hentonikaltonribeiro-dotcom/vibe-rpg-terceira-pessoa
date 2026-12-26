# Histórico de mudanças

Todo trabalho de qualquer IA ou pessoa entra aqui, **uma linha por mudança**, com a etiqueta de quem fez.
Etiquetas: `[claude]`, `[gpt]`, `[grok]`, `[henton]`.

| Data | Quem | Branch | O que mudou |
|---|---|---|---|
| 2026-12-27 | [claude] | teste-claude | `v0.16`: interior do castelo reformado: cristal agora sólido (bloqueia herói e inimigos), salão do trono com pedestal, trono, braseiros, tapete real, estandartes, pilares, tochas com chama animada e luz, e **mezanino (2º andar)** com duas escadas de 14 degraus, grade, mesa de banquete, barris, baús e armeiros; a laje fica transparente quando o herói passa por baixo; física com lajes de vão livre (`bot`) e grades (`rails`) |
| 2026-12-26 | [gemini] | teste-gemini | `v0.15`: novo Lobo Chefe (`models/lobo_morgana.glb`) com rig de 48 ossos articulado, alinhamento/centralização nas 4 patas, trava contra afundar no chão, mordida/mandíbula firme e rugido com estrondo/som; efeitos sonoros procedurais para ataques, skills, defesa, aparo e esquiva; correção do travamento na Noite 15 (`goblinLoin`); bloqueio de `Ctrl+W` fechando o jogo e reforço no travamento do mouse na tela |
| 2026-12-25 | [gemini] | teste-gemini | `v0.14`: melhorias em 3 níveis para todas as habilidades (efeitos especiais e recargas menores), lançamento/recarga maiores na Bola de Fogo, balestras rebalanceadas nos primeiros níveis e projétil com trajetória em arco/altura até o chão |
| 2026-12-25 | [gemini] | teste-gemini | `v0.13`: instalador Windows permanente (`nsis`) + sistema de atualização automática via `electron-updater` e GitHub Releases (botão no menu de pausa, progresso de download e reinício automático mantendo saves) |
| 2026-12-23 | [gemini] | teste-gemini | `v0.12`: progressão das noites (variantes e quantidade crescem por noite), chefes a cada 5 noites (Noite 5: Lobo Gigante, Noite 10: Aranha Articulada Gigante, Noite 15: Troll Gigante — chefe final) e tela de créditos ao zerar |
| 2026-12-23 | [gemini] | teste-gemini | `v0.11`: correção na renomeação dos slots de save (`document.querySelector` + salvamento automático ao editar nome) e novo botão `Excluir` com confirmação em 2 cliques |
| 2026-12-23 | [gemini] | teste-gemini | `v0.10`: respawn ajustado para 10s e prioridade de alvo noturna corrigida (Herói dentro do raio de aggro melee/ranged → Portão → Cristal mágico; mortos perdem foco imediatamente) |
| 2026-12-23 | [gemini] | teste-gemini | `v0.09`: novos inimigos (aranha pequena, lobo pequeno, goblins com escudo/espada longa/duas espadas, mago de fogo e mago de gelo) e árvore de habilidades (`T`) com início sem poderes/golpes especiais para aprender novos golpes de espada e magias |
| 2026-12-22 | [gpt] | teste-gpt | `v0.08`: fallback procedural reativado para manter os inimigos visíveis enquanto a clonagem dos esqueletos GLB é corrigida |
| 2026-12-22 | [gpt] | teste-gpt | `v0.07`: Puglin e Imp dos pacotes Bestiary integrados como modelos dos inimigos, com fallback procedural; GLB de Orc, Elf e biblioteca UAL2 adicionados para a próxima etapa de personagens/animações |
| 2026-12-22 | [gpt] | teste-gpt | `v0.06`: slots vazios agora oferecem `Começar novo jogo`, iniciando uma run limpa no slot escolhido |
| 2026-12-22 | [gpt] | teste-gpt | `v0.05`: cada nível concede 1 ponto de habilidade; menu `Carregar jogo` com 3 slots renomeáveis, salvamento manual e autosave do progresso da run |
| 2026-12-22 | [gpt] | teste-gpt | `v0.04`: portão aberto durante o dia, cristal mágico como objetivo da defesa, reinício da run no Dia 1 ao destruir o cristal e respawn do personagem após cooldown de 15 segundos |
| 2026-12-22 | [gemini] | teste-gemini | `v0.03`: novo ciclo de Dia/Noite com invasões noturnas de goblins e arqueiros (Lobo Chefe a cada 3 noites), vida nas muralhas e no portão, ouro e menu de upgrades do castelo (`B`) com efeito visual (muralhas, portão, torres de balestra e sub-upgrade de atirador automático) |
| 2026-12-22 | [gemini] | teste-gemini | `v0.02`: configurações de resolução (`1024×576` a `2560×1440`), modo de tela (`Janela`/`Tela cheia` via IPC Electron + fallback navegador) e opção de prender o mouse na tela (`cfg.lock`) |
| 2026-12-22 | [gemini] | teste-gemini | `v0.01`: regra de versionamento do `.exe` (`Andarilho 3D v0.01.exe` → `v0.02`...) adicionada em `package.json`, `index.html` (`id="ver"`) e `CONTRIBUTING.md` |
| 2026-12-22 | [gemini] | teste-gemini | Menu de atributos (`P`, também `U`/`Tab`) redesenhado com ícones, barras de progresso e valores reais + novo menu de Inventário (`I`) com silhueta/arquétipo do herói e slots de equipamento (`Cabeça`, `Capa`, `Peito`, `Braço`, `Bota`) |
| 2026-12-22 | [gemini] | teste-gemini | Menu de pausa ao apertar `Esc` com Continuar, Configurações (sensibilidade do mouse, inverter Y, mira central e sombras), Salvar agora (com aviso de autosave) e Sair do jogo |
| 2026-12-22 | [gemini] | teste-gemini | Animação procedural na GPU (patas em trote diagonal, pescoço/cabeça seguindo o jogador, agachamento no bote/mordida, respiração e cauda) para o Lobo Negro `.glb` estático + suporte pronto a `THREE.AnimationMixer` para futuros `.glb` com rig/animações |
| 2026-12-22 | [gemini] | teste-gemini | Integração do modelo 3D externo do Lobo Negro (`models/wolf_black_alpha.glb`, Tripo) via `GLTFLoader.js` com animação de corpo inteiro e fallback automático para o lobo procedural |
| 2026-12-22 | [gemini] | teste-gemini | Câmera sempre centrada no personagem (`cam.lookAt`), ponto discreto de mira (`#dot`) acima do herói na linha central, ataques direcionados para a câmera com virada gradual (`pl.aimYaw`) e cabeça seguindo o olhar limitado a ±90° |
| 2026-12-21 | [gemini] | teste-gemini | Estrutura Electron (`main.js`, `package.json`, `three.min.js` local, `dist/` no `.gitignore`), padronização para `index.html` e melhorias anteriores (texturas, herói arredondado, castelo com física e chefe Lobo Gigante) |
| 2026-12-21 | [claude] | teste-claude | Inimigo arqueiro: modelo 3D, fuga, linha de mira, flecha de 12 de dano bloqueável e aparável, 40 XP |
| 2026-12-20 | [claude] | main | Base do Andarilho 3D: movimento, rolagem, combo, defesa e aparo, goblin, vida e dano, nível e 6 atributos, bola de fogo |
| | [gpt] | teste-gpt | (preencher) |
| | [grok] | teste-grok | (preencher) |
