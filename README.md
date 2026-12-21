# Andarilho 3D

RPG de ação em terceira pessoa que roda direto no navegador, feito com three.js.
Todos os modelos 3D são montados por código (corpo articulado e animado), sem arquivos externos.

## Como jogar

Abra o `index.html` no navegador (precisa de internet para carregar o three.js) ou use o GitHub Pages do repositório.

| Ação | Controle |
|---|---|
| Mover | WASD |
| Correr | Shift (gasta estamina no chão) |
| Pular | Espaço (10 de estamina) |
| Rolar | Ctrl ou Q (invencível durante a rolagem) |
| Atacar (combo de 3) | Botão esquerdo ou J |
| Defender (segurar) | Botão direito ou K |
| Bola de fogo | E |
| Atributos | U ou Tab |
| Câmera | Mouse (Esc solta o mouse e pausa) |
| Zoom | Roda do mouse |

## Mecânicas

- **Movimento:** corrida, pulo com coyote time e buffer, rolagem com quadros de invencibilidade, colisão com árvores e plataformas.
- **Combate:** combo de 3 golpes, crítico, defesa com bloqueio e aparo (janela de 0,25 s), guarda quebrada sem estamina.
- **Inimigo (goblin):** persegue, faz golpe de clava (15 de dano) e investida (20 de dano), avisa o ataque com brilho laranja e fica cansado depois de atacar.
- **Progressão:** XP por inimigo derrotado, 3 pontos por nível em Vida, Dano físico, Dano mágico, Stamina, Velocidade de ataque e Velocidade de corrida. O progresso fica salvo no navegador.

## Como gerar o executável (.exe)

Com o Node.js instalado (e o arquivo `three.min.js` local na mesma pasta do `index.html`), rode:

```powershell
npm install
npm start       # testa em janela própria (Electron)
npm run build   # gera o .exe portátil na pasta dist/
```

## Estrutura

```
index.html     o jogo inteiro (HTML, CSS e JavaScript em um arquivo)
three.min.js   biblioteca Three.js r128 local (para rodar offline)
main.js        janela do Electron
package.json   configuração de execução e build do .exe
README.md      este arquivo
```

## Ideias para os próximos passos

- Mais magias (cura, raio) e barra de mana
- Novos inimigos e chefes
- Separar o código em módulos (personagem, inimigos, UI)
- Carregar o three.js localmente em vez de usar a CDN
