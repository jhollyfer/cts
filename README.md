# Programação WEB

**Prova prática de TypeScript e Fastify**

Complete o CRUD de tarefas no projeto entregue pelo professor. Use o CRUD de usuários da Aula 2 como referência.

## Antes da prova

### Instale as ferramentas

| Ferramenta | Download | Tutorial |
| --- | --- | --- |
| Git | [Instalador para Windows 64 bits](https://github.com/git-for-windows/git/releases/download/v2.56.1.windows.2/Git-2.56.1.2-64-bit.exe) | [Como instalar o Git](https://www.youtube.com/watch?v=pSJz4DzvbFI) |
| Node.js | [Instalador para Windows 64 bits](https://nodejs.org/dist/v26.15.0/node-v26.15.0-x64.msi) | [Como instalar o Node.js](https://www.youtube.com/watch?v=LUnG_jKwPmA&t=168s) |
| Zed | [Instalador para Windows 64 bits](https://zed.dev/download-success?asset=Zed-x86_64.exe&version=1.32.0&channel=stable) | [Como instalar o Zed](https://youtu.be/91RzrJAuRXA?t=1) |
| Bruno | [Site do Bruno](https://www.usebruno.com/) | [Tutorial do Bruno](https://youtu.be/dtZHCxYOuQ0?t=2) |

### Estude as aulas

Estude as duas aulas e refaça os exemplos de cada uma.

1. Revise como iniciar o Fastify e conferir a resposta a uma requisição. [Aula 1 · Sua primeira rota com Fastify](https://jhollyfer.github.io/cts/lessons/001-configurando-primeiro-servidor/lesson.html)
2. Revise o CRUD de usuários, a diferença entre `body` e `params` e o uso de `safeParse`. [Aula 2 · Rotas e validação de dados com Zod](https://jhollyfer.github.io/cts/lessons/002-criando-primeiras-rotas/lesson.html)

### Prepare o projeto

No Windows, abra o Git Bash na pasta onde quer guardar o projeto. Para colar um comando, use `Shift + Insert`. Confira se Git, Node.js e npm estão disponíveis.

```bash
git --version
node --version
npm --version
```

Se o pnpm ainda não estiver instalado, rode `npm install --global pnpm`.

Na pasta onde quer guardar o projeto, remova a cópia antiga de `cts`, se houver. O comando abaixo apaga a pasta e todo o conteúdo dela. Guarde em outro lugar os arquivos que quiser manter.

```bash
rm -rf cts
```

Clone a branch `main` do repositório da prova.

```bash
git clone -b main https://github.com/jhollyfer/cts.git
```

Entre na pasta `cts` e instale as dependências.

```bash
cd cts
pnpm install
```

Abra a pasta `cts` no Zed para fazer a prova.

## O que completar no projeto

1. O `routes.ts` já contém o tipo `Todo`, o array `todos` e os schemas do Zod. Complete os cinco handlers e associe cada um ao método e ao caminho correspondentes dentro de `TodoRoutes`.
2. No `server.ts`, importe e registre `TodoRoutes` antes de chamar `listen`.

## Requisitos funcionais

| ID | Requisição | O que a API deve fazer |
| --- | --- | --- |
| RF-01 | `POST /todos` | Cadastrar uma tarefa e devolver `201` com a tarefa criada. |
| RF-02 | `GET /todos` | Devolver `200` com a lista de tarefas. Se a lista estiver vazia, devolver `[]`. |
| RF-03 | `GET /todos/:id` | Buscar a tarefa pelo ID e devolver `200` com a tarefa encontrada. |
| RF-04 | `PATCH /todos/:id` | Atualizar a tarefa do ID informado e devolver `200` com a tarefa atualizada. |
| RF-05 | `DELETE /todos/:id` | Excluir a tarefa do ID informado e devolver `204` com corpo vazio. |

### Validação e erros

Use os schemas fornecidos e o `safeParse` para validar o `body` do `POST` e do `PATCH` e os `params` das rotas com `:id`. Siga o formato da Aula 2 nas respostas de erro dos handlers. Envie `status`, `code` e `cause` com os detalhes da validação ou uma mensagem explicando a falha.

| ID | Quando acontece | Status HTTP | `code` |
| --- | --- | --- | --- |
| RF-06 | O corpo do cadastro ou da atualização é reprovado pelo schema. | `400` | `INVALID_PAYLOAD` |
| RF-07 | Os parâmetros da rota são reprovados pelo schema. | `400` | `INVALID_PARAMETER` |
| RF-08 | O ID informado passa pela validação, mas não corresponde a uma tarefa na lista. Vale para busca, atualização e exclusão. | `404` | `NOT_FOUND` |

## Regras de negócio

- `RN-01` Cada tarefa tem `id` e `title` do tipo texto e `completed` do tipo booleano.
- `RN-02` O servidor gera um UUID diferente para cada tarefa. Esse ID identifica a tarefa até a exclusão e não pode ser alterado.
- `RN-03` O cadastro exige `title`. Toda tarefa começa pendente, com `completed: false`.
- `RN-04` Na atualização, o cliente pode enviar `title`, `completed` ou ambos. Campos omitidos mantêm o valor atual.
- `RN-05` Enviar `completed: true` conclui a tarefa. Enviar `completed: false` reabre a tarefa.
- `RN-06` A atualização e a exclusão afetam apenas a tarefa do ID informado. Uma requisição rejeitada não altera a lista.
- `RN-07` As tarefas ficam no array em memória. A lista começa vazia a cada inicialização do servidor.

## Casos de uso

Execute os casos no Bruno antes de entregar. Inicie o servidor com `pnpm exec tsx --watch server.ts` e envie as requisições para `http://localhost:3333`. No `POST` e no `PATCH`, selecione JSON para enviar o corpo. Confira o status HTTP e a resposta com os requisitos de cada caso. Salvar um arquivo reinicia o servidor e limpa a lista, então refaça os cadastros se precisar continuar os testes.

### UC-01 · Listar tarefas

Consulte `GET /todos` antes de qualquer cadastro para conferir a lista vazia. Depois de executar o UC-02, repita a consulta e confira se as duas tarefas aparecem com os respectivos IDs. Use RF-02.

### UC-02 · Cadastrar tarefas

Cadastre uma tarefa com `{"title":"Estudar Fastify"}` e outra com `{"title":"Testar no Bruno"}`. Confira os campos devolvidos, confirme que os IDs são diferentes e guarde os dois para os próximos casos. Envie também `{}` e `{"title":123}`. Confira se os dois cadastros inválidos são rejeitados. Use RF-01, RF-06 e RN-01 a RN-03.

### UC-03 · Buscar uma tarefa

Use o ID da primeira tarefa em `GET /todos/:id` e confira se a resposta corresponde a ela. Repita com um ID que não está na lista para verificar o erro de tarefa inexistente. Use RF-03 e RF-08.

### UC-04 · Editar, concluir e reabrir uma tarefa

Na primeira tarefa, envie `{"completed":true}` e confira se o título foi mantido. Depois, envie `{"title":"Revisar Fastify"}` e confira se ela continua concluída. Envie `{"completed":false}` para reabri-la. Por fim, tente enviar `{"completed":"true"}` e busque a tarefa para conferir se a atualização inválida deixou os dados como estavam. Use RF-04, RF-06 e RN-04 a RN-06.

### UC-05 · Excluir uma tarefa

Exclua a primeira tarefa e confira se a listagem ainda contém a segunda. Com o ID excluído, tente buscar, atualizar com um corpo válido e excluir novamente. Confira a resposta de ID inexistente em cada tentativa. Use RF-05, RF-08 e RN-06.

## Entrega

Entregue o projeto completo em um ZIP com `server.ts`, `routes.ts`, `package.json`, `tsconfig.json` e o `pnpm-lock.yaml` gerado na instalação. A pasta `node_modules` fica fora do ZIP.
