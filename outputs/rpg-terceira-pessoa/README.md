# Vibe RPG — protótipo de terceira pessoa

Protótipo inicial focado em movimentação e sensação de jogo.

## Como executar

Abra `index.html` em um navegador com internet. O Three.js é carregado por CDN.

## Controles

- `WASD`: mover
- `Shift`: correr
- `Espaço`: pular
- Clique esquerdo: ataque com espada
- Clique no jogo: trava o mouse no centro e ativa o controle da câmera
- Movimento do mouse: girar a câmera
- `Esc`: liberar o mouse
- `Ctrl`: esquiva com breve invulnerabilidade
- Botão direito do mouse: defesa, reduzindo/negando ataques no momento do impacto

## Combate

- O inimigo Sentinela persegue o jogador quando entra no campo de visão.
- Em curta distância, ele executa ataques com a arma e reduz a vida do herói.
- Clique esquerdo executa o golpe da espada e reduz a vida do inimigo quando há alcance.
- Os golpes alternam entre corte horizontal e corte vertical quando clicados em sequência.
- As barras de vida aparecem no canto inferior esquerdo.
- A Sentinela também mostra uma barra de vida sobre a cabeça.
- Números flutuantes indicam o dano causado e recebido.
- Efeitos sonoros procedurais indicam ataque, defesa, esquiva, dano causado e dano recebido.
- Ao ser derrotada, a Sentinela retorna automaticamente após alguns segundos em uma nova posição.

## Próxima evolução

O personagem atual é um modelo low-poly procedural com animações de caminhada, idle e ataque. A espada é uma arma 3D presa à mão direita, com lâmina, fuller, guarda, empunhadura e pomo. O combo alterna cortes horizontal e vertical com antecipação, impacto, arco visual e retorno. A movimentação tem aceleração, desaceleração e rotação interpolada — inclusive na corrida — para evitar viradas robóticas. A estrutura está pronta para trocar esse modelo por um `.glb` animado e conectar as próximas mecânicas: stamina, lock-on, inventário e NPCs.
