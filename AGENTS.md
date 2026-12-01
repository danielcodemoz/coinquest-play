# AGENTS.md — repositório de SITE NOVO (*.danielpro.dev)

Este repositório foi criado a partir de `danielcodemoz/site-template`. É um **site novo e estático**.
O Daniel autoriza-te a construir e **publicar** este site do início ao fim, sem pedir aprovação.

## Como se publica (não tens acesso ao servidor e não precisas)
1. Em `danielpro-site.json` põe o subdomínio: `{"subdominio": "<nome>"}` → `https://<nome>.danielpro.dev`.
   - Regra do nome: `^[a-z][a-z0-9-]{1,30}$`, sem hífen no fim. `mudar-isto` é ignorado.
   - Não podes usar nomes de sites que já existem (ex.: www, api, admin, willow, educare, simlab, portfolio, test...).
     Se o nome for recusado, o site não aparece: escolhe outro nome num novo PR.
   - Depois de publicado, **não mudes o subdomínio** (mudar não cria um segundo site).
2. Site estático (HTML/CSS/JS). `index.html` na raiz **ou** faz o build e faz commit de `dist/` com `dist/index.html`
   (se existir `dist/index.html`, é `dist/` que vai para o ar). Sem PHP, sem servidor, sem base de dados.
3. Abre o PR num ramo `codex/...` para `main`. O workflow `auto-merge-codex` faz squash-merge sozinho
   (também se o PR estiver em rascunho). Não alteres nem apagues esse workflow.
4. O servidor detecta o repo e publica: o **primeiro** site aparece em ~2–5 minutos (cria HTTPS), as actualizações em ~1–3 minutos.
5. Verifica: `curl -sI https://<nome>.danielpro.dev` e `curl -s https://<nome>.danielpro.dev | head`.
   Se ainda mostrar "em breve" ou não resolver, espera 2 minutos e volta a verificar (até ~10 minutos).

## Regras
- O repo tem de continuar **público** (o servidor só lê repos públicos).
- Não ponhas no git: `.exe`, `.zip`, `.msi`, `.apk`, vídeos, ficheiros grandes, `.env`, chaves, palavras-passe ou tokens.
- Downloads grandes: links para ficheiros públicos (ex.: assets de uma GitHub Release de um repo público). Não tens acesso ao servidor.
- Links relativos ou absolutos ao próprio site; sem links partidos; funciona no telemóvel e no computador.
- Não mexas em nenhum outro repositório nem em nenhum outro site. Não faças force push.
- Língua por defeito: português de Moçambique.

## Sites estáticos que já existem (fora deste template)
- Sites antigos de fora do template (ex.: speeddisc, folderx, youtubedownloader) publicam-se com `sudo -n dots-static-register` no servidor (só o Dots, via `ssh contabo-codex`): regista-se uma vez (`dots-static-register <nome> --repo danielcodemoz/<repo> --target /var/www/<pasta> [--subdir <pasta>] --preserve download/ --dry-run`, depois sem `--dry-run`) e a seguir cada merge em `main` vai para o ar em ~2 min; manual: `sudo -n dots-deploy <nome> [commit]` / `sudo -n dots-rollback <nome>`. Recusa sites de produção. **Não é preciso para repos criados a partir deste template.**

## Reportar no fim
Link do site, último commit publicado (`git rev-parse --short HEAD` em main), URL do PR, páginas/secções,
o que verificaste (saída do curl) e o que ficou por fazer.

## Handoff — Coin Quest Play (estado actual)
- Site estático (sem build) com 5 mini-jogos canvas: `games/1..5-*.html`, home em `index.html`. Subdomínio `coinquest-play` (não mudar).
- Código: `js/i18n.js` (PT/EN) · `js/logic.js` (lógica pura, testável) · `js/levels.js` (níveis em texto) · `js/engine.js` (loop 60 Hz, teclado/toque, WebAudio, arte em código) · `js/world.js` (mundo partilhado) · `js/game1..5.js` (regras de cada nível) · `js/ui.js` (tema claro/escuro + cartão de controlos) · `js/home.js`.
- Testes: `npm test` (corre `test/logic.test.js` e `test/engine.test.js`, sem dependências; o segundo simula o browser com `vm`).
- Teclas do jogo só actuam com o foco no canvas/página (não em botões, sliders, links). Game over e bandeira no mesmo frame: game over ganha (um só resultado).
- Idioma: **PT-MZ por defeito** (`<html lang="pt-MZ">`), botão PT/EN (`#lang`) que guarda a escolha em `localStorage` (`cq-lang`). Cada texto das páginas existe duas vezes (`data-l="pt"` / `data-l="en"`; o CSS mostra só um conforme o `lang`); textos desenhados por JS (canvas, estado, botão de som) estão em `js/i18n.js` (`CQI18N.t('chave')`). Ao acrescentar texto, escreve **as duas línguas** (o `npm test` verifica pares e chaves). Painel "O que estás a aprender" / "What you are learning" em cada `games/*.html`; progresso (estrelas) só em `localStorage`.
- Toque e áudio: botões de toque seguem um dedo por botão e soltam-se ao perder o foco/esconder o separador; o áudio nunca lança erros (sem `AudioContext`, bloqueado ou a falhar → jogo continua mudo; botão mostra "Som: indisponível").
- Ramo `claude/coinquest-minigames`, PR aberto para `main`; **não fazer merge** — o Daniel revê (merge em `main` publica o site). Ramos `claude/...` não accionam o auto-merge `codex/...`.
- Por fazer / ideias: confirmar em telemóveis reais (toque e áudio), mais níveis, ligar aos links das lições GDevelop.

## Estado / Próximos passos
- **Feito (ramo `claude/pt-and-touch`):** português de Moçambique por defeito em home, controlos, painel de aprendizagem, textos do canvas e mensagens; alternância PT/EN simples (guardada em `localStorage`); `lang` actualizado; conteúdo das lições e regras dos jogos inalterados. Toque a 390 px verificado (botões 68/88 px, sem scroll horizontal); teclas do jogo continuam a ignorar botões/sliders/links; áudio falha com graça. `npm test` cobre `i18n`, páginas (pares PT/EN), áudio e toque.
- **Por rever pelo Daniel:** revisão do PT-MZ (termos do GDevelop mantidos em inglês entre parênteses/aspas quando são nomes de acções); merge do PR (publica o site).
- **Próximos passos:** testar em telemóveis reais (toque multi-dedo, áudio no iOS/Android); ligar às lições GDevelop; mais níveis.
