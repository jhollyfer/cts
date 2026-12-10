## Setup

### Pré-requisitos

Se a máquina ainda não tiver alguma destas ferramentas, baixe e instale pelos links abaixo antes de seguir:

| Ferramenta | Para que serve | Download |
|---|---|---|
| **Git** | Baixa o projeto do GitHub (`git clone`) e controla as versões do código. Já vem com o **Git Bash** | https://git-scm.com/install/windows |
| **Node.js** | Roda JavaScript/TypeScript fora do navegador. Já vem com o `npm`, usado no passo 1 | https://nodejs.org/pt-br/download |
| **Bruno** | Cliente de API para testar as rotas do servidor (fazer requisições GET, POST etc.) | https://www.usebruno.com/ |
| **Zed** | Editor de código para abrir e editar o projeto | https://zed.dev/download |

### Git Bash: o terminal que vamos usar

As máquinas são **Windows**, e os comandos deste guia (`cd ~`, `rm -rf` etc.) são comandos de Linux. Eles **não funcionam** no Prompt de Comando (CMD) nem no PowerShell. Por isso, vamos usar o **Git Bash**, um terminal que vem junto com o Git e entende esses comandos no Windows.

**Instalando:** na instalação do Git, pode deixar as opções padrão e ir clicando em *Next*. O Git Bash é instalado junto.

**Copiar e colar no Git Bash:** o `Ctrl + C` / `Ctrl + V` normal não funciona aqui.
- Para colar, use `Shift + Insert` ou clique com o botão direito → *Paste*.
- Para copiar, selecione o texto com o mouse (ele já é copiado) ou clique com o botão direito → *Copy*.

> 💡 **Todos os comandos daqui para baixo devem ser executados no Git Bash.**

Para conferir se o Git e o Node.js foram instalados, abra um **Git Bash novo** e rode:

```bash
git --version
node --version
npm --version
```
Se cada comando mostrar um número de versão, está tudo certo. Se aparecer `command not found`, feche e abra o Git Bash de novo (ele só enxerga o que foi instalado antes de ser aberto). Se continuar dando erro, reinstale a ferramenta.

#### Executar uma linha por vez

---

### 1. Ferramentas globais

Precisa fazer só uma vez por máquina. A flag `--global` instala a ferramenta para o sistema todo, e não só para este projeto. Assim o comando funciona em qualquer pasta do terminal.

```bash
npm install --global tsx
```
Instala o **tsx**, que executa arquivos TypeScript (`.ts`) direto, sem precisar compilar para JavaScript antes.

```bash
npm install --global pnpm
```
Instala o **pnpm**, o gerenciador de pacotes usado no projeto. Ele faz o mesmo que o `npm`, só que é mais rápido e gasta menos espaço em disco.

```bash
npm install --global typescript
```
Instala o **TypeScript** e deixa disponível o comando `tsc`, que compila e checa os tipos do código.

---

### 2. Baixar o projeto

```bash
cd ~
```
Vai para a sua pasta de usuário. No Git Bash, o `~` é a pasta `C:\Users\seu-usuario` (que lá aparece como `/c/Users/seu-usuario`). É ali que o projeto vai ficar.

```bash
rm -rf ~/cts
```
Apaga uma cópia antiga do projeto, se ela existir, para você começar do zero.
- `rm` remove, `-r` entra nas subpastas e `-f` não pede confirmação.
- No Windows não se usa `sudo` no Git Bash. Se aparecer erro de permissão, feche o Zed e qualquer terminal que esteja com a pasta `cts` aberta e tente de novo.

> ⚠️ **Atenção:** esse comando apaga **tudo** que estiver em `~/cts` sem perguntar, inclusive alterações que você não enviou para o GitHub. Se tiver algo importante lá, salve antes.

```bash
git clone -b main https://github.com/jhollyfer/cts.git
```
Baixa o repositório do GitHub e cria a pasta `cts`. O `-b main` escolhe a branch `main`.

```bash
cd cts
```
Entra na pasta do projeto que acabou de ser baixada.

```bash
pnpm install
```
Instala as dependências listadas no `package.json` (o **Fastify** e as ferramentas de desenvolvimento) dentro da pasta `node_modules`. O projeto pede o `pnpm@12.26.0`, e o pnpm baixa essa versão sozinho se precisar.

---

### 3. Rodar o servidor

```bash
tsx --watch server.ts
```
Liga o servidor Fastify que está no `server.ts`.
- O `--watch` reinicia o servidor sozinho toda vez que você salva um arquivo.
- O servidor fica disponível em **http://localhost:3333**.
- Para parar o servidor, use `Ctrl + C`.
- Se o Windows perguntar sobre o **Firewall**, clique em *Permitir acesso*.
