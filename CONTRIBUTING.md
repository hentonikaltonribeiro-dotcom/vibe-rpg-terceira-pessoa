# Como contribuir

Este projeto é feito em conjunto por pessoas e por IAs (Claude, GPT e Grok). Estas regras mantêm tudo organizado e permitem comparar o trabalho de cada um.

## Regras gerais

1. **Uma branch por ideia ou por IA.** Nunca altere a `main` diretamente. Exemplos: `teste-claude`, `teste-gpt`, `teste-grok`, `magias`, `inimigos-novos`.
2. **Parta sempre da `main` atualizada** e mude uma coisa de cada vez.
3. **Não quebre o que já existe.** Antes de enviar, rode a lista de testes rápidos abaixo.
4. **Mantenha o código legível.** Nomes claros em português, comentários curtos explicando o porquê, e números de equilíbrio (dano, vida, tempos) em constantes fáceis de achar.
5. **Tudo é original.** Personagens, nomes, modelos, mapas e sons devem ser criados para este jogo. Não copie personagens, visuais ou fases de outros jogos.
6. **Os modelos 3D são feitos por código** (sem arquivos externos), para o jogo continuar em um só `index.html`. Se um dia mudar isso, combine antes.
7. **Mensagens de commit** curtas e no formato: `área: o que mudou` (ex.: `inimigos: arqueiro com flechas`).

## Fluxo de trabalho

```
git checkout main
git pull
git checkout -b nome-da-branch
# ...mudanças...
git add .
git commit -m "área: o que mudou"
git push -u origin nome-da-branch
```

Depois abra um **Pull Request** no GitHub descrevendo: o que mudou, como testar e se algo do jogo existente foi alterado.

## Testes rápidos (obrigatórios antes de enviar)

- [ ] A página abre e o console do navegador (F12) não mostra erros.
- [ ] Andar, correr, pular e rolar funcionam e gastam a estamina certa (pulo 10, rolar 25, correr só no chão).
- [ ] O combo de 3 golpes acerta goblins e bonecos de treino.
- [ ] Defender bloqueia golpes pela frente e o aparo (primeiros 0,25 s) atordoa o inimigo.
- [ ] Subir de nível, gastar pontos no painel (U ou Tab) e recarregar a página mantém o progresso.
- [ ] Morrer mostra a tela "Você caiu" e R reinicia sem travar.
- [ ] Esc solta o mouse e pausa o jogo, e clicar volta.

## Teste comparativo entre IAs

Para comparar o trabalho de cada IA de forma justa:

1. Todas partem do mesmo `index.html` da `main`.
2. Todas recebem **exatamente o mesmo prompt**, sem dicas diferentes.
3. Cada uma trabalha na própria branch (`teste-claude`, `teste-gpt`, `teste-grok`).
4. Quem joga dá nota de 0 a 5 em cada critério.

### Prompt sugerido (inimigo arqueiro)

> Este é um RPG 3D em terceira pessoa em um único `index.html` com three.js. Adicione um **inimigo arqueiro** que fica a distância, foge se o jogador chegar perto e atira flechas. A flecha causa 12 de dano, pode ser **bloqueada e aparada** pelo jogador e dá 40 XP ao morrer. Ele precisa de um modelo 3D próprio feito por código, animação de arco, barra de vida e um aviso visual antes de atirar. Não quebre nenhuma mecânica existente. Entregue o arquivo completo.

### Tabela de notas (0 a 5)

| Critério | Claude | GPT | Grok |
|---|---|---|---|
| Abre e roda sem erro no console | | | |
| Não quebrou o que já existia | | | |
| O arqueiro age direito: mira, foge, atira | | | |
| Bloqueio e aparo funcionam com a flecha | | | |
| Visual e animação do modelo | | | |
| Equilíbrio, nem trivial nem injusto | | | |
| Código organizado e fácil de entender | | | |
| Correções pedidas até funcionar | | | |
| **Total** | | | |

Guarde as tabelas preenchidas em `testes/` (por exemplo `testes/2026-12-arqueiro.md`) para acompanhar a evolução.

## Revisão

- O Pull Request só entra na `main` depois de passar nos testes rápidos.
- Se duas branches mexerem no mesmo trecho, escolham juntos qual ideia fica ou combinem as duas em uma nova branch.
- Em caso de dúvida sobre equilíbrio do jogo, vale a opinião de quem jogou.
