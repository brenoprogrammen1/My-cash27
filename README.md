# Finanças 2027 💰

Aplicativo web para organizar suas finanças de 2027: ganhos e gastos mês a mês,
dashboard, comparativo entre meses, cofrinhos (reserva estilo banco), metas de
R$ 100/dia e R$ 500/mês guardados, contas fixas, cartão de crédito e parcelas,
orçamento por categoria, importação de extratos (PDF, OFX e CSV), relatório
mensal, calendário financeiro, detector de assinaturas, exportação em
Excel (.xlsx) e CSV, backup/restauração e modo privacidade.

É uma versão **standalone** (HTML + CSS + JavaScript puro), otimizada para
celular, sem servidor e sem cadastro.

## ⚠️ Onde ficam os dados

Os dados são salvos **apenas no navegador usado** (localStorage), neste
aparelho. Eles **não** vão para o GitHub nem para nenhum servidor.

- Se você trocar de celular/navegador ou limpar os dados do navegador, os
  lançamentos somem.
- Use **Mais → Baixar backup completo** com frequência e guarde o arquivo.
  Para recuperar, use **Mais → Restaurar backup** no novo aparelho.
- A exportação em XLSX e a leitura de PDF usam bibliotecas carregadas da
  internet (CDN); o restante funciona offline depois de abrir a página.

## Como subir no GitHub e publicar (GitHub Pages)

1. Entre em [github.com](https://github.com) e clique em **New repository**.
2. Dê um nome, por exemplo `financas-2027`, deixe **Public** e clique em
   **Create repository**.
3. Na página do repositório, clique em **uploading an existing file**
   (ou **Add file → Upload files**).
4. Envie os 4 arquivos desta pasta: `index.html`, `style.css`, `app.js` e
   `README.md`. **Não envie o ZIP** — envie os arquivos já descompactados,
   na raiz do repositório.
5. Clique em **Commit changes**.
6. Vá em **Settings → Pages**.
7. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
8. Em **Branch**, selecione `main` e a pasta `/ (root)`, e clique em **Save**.
9. Aguarde 1–2 minutos. O endereço do app aparece nessa mesma tela, algo como
   `https://SEU-USUARIO.github.io/financas-2027/`.

Abra esse endereço no celular e, se quiser, use **“Adicionar à tela inicial”**
no navegador para ele funcionar como um aplicativo.

## Como atualizar depois

Suba os arquivos novos por cima dos antigos no repositório
(**Add file → Upload files** → **Commit changes**). Seus dados continuam
salvos no navegador, porque eles não ficam nos arquivos do GitHub.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Estrutura das telas |
| `style.css` | Visual (otimizado para celular) |
| `app.js` | Toda a lógica e os dados (localStorage) |
| `README.md` | Este guia |
