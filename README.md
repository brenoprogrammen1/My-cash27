# Minhas Finanças 💰

Aplicativo web para organizar suas finanças em **qualquer ano e mês**:
ganhos e gastos mês a mês, dashboard, comparativo entre meses, cofrinhos
(reserva estilo banco), metas de R$ 100/dia e R$ 500/mês guardados, contas
fixas, cartão de crédito e parcelas, orçamento por categoria, importação de
extratos (PDF, OFX e CSV) **com opção de desfazer a importação**, relatório
mensal, calendário financeiro, detector de assinaturas, exportação em
Excel (.xlsx) e CSV, backup/restauração, modo privacidade e
**tema claro/escuro**.

Ao importar um extrato, o ano e o mês de cada movimentação vêm das datas do
próprio extrato — não há limitação de ano. Use os seletores de mês/ano nas
telas para navegar entre períodos.

É uma versão **standalone** (HTML + CSS + JavaScript puro), otimizada para
celular, sem servidor.

## 🔐 Login

Ao abrir, o app pede login. As credenciais padrão são:

- **Usuário:** `admin1`
- **Senha:** `Senhaforte1`

> ⚠️ **Importante:** esse login é apenas uma **trava visual de tela**
> (front-end). Como o repositório é público, as credenciais ficam visíveis
> no código (`app.js`) para qualquer pessoa. Ele **não** protege os dados
> de verdade — não reutilize essa senha em nenhum outro serviço. A sessão
> fica lembrada no navegador; use o botão 🚪 no topo para sair.

## 🌙 Tema claro/escuro

Use o botão 🌙/☀️ no topo (ou na tela de login) para alternar o tema.
A preferência fica salva no navegador; na primeira visita, o app segue o
tema do aparelho (`prefers-color-scheme`).

## ↩️ Desfazer importação de extrato

Na aba **Extratos**, o **Histórico de importações** lista cada extrato
importado com o botão **Desfazer**. Desfazer remove apenas os lançamentos
criados por aquela importação, sem tocar nos demais. Importações feitas
antes dessa função aparecem agrupadas como "Importações anteriores".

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
2. Dê um nome, deixe **Public** e clique em **Create repository**.
3. Na página do repositório, clique em **uploading an existing file**
   (ou **Add file → Upload files**).
4. Envie os 4 arquivos desta pasta: `index.html`, `style.css`, `app.js` e
   `README.md`, na raiz do repositório.
5. Clique em **Commit changes**.
6. Vá em **Settings → Pages**.
7. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
8. Em **Branch**, selecione `main` e a pasta `/ (root)`, e clique em **Save**.
9. Aguarde 1–2 minutos. O endereço do app aparece nessa mesma tela, algo como
   `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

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
| `style.css` | Visual claro/escuro (otimizado para celular) |
| `app.js` | Toda a lógica e os dados (localStorage) |
| `README.md` | Este guia |
