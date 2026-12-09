# Aula 2 · Rotas e validação de dados com Zod

Use as primeiras rotas para criar, consultar, atualizar e remover usuários e decida o que a API deve aceitar em cada pedido.

## Mapa da requisição

`Cliente` → `POST /users` → `Handler` → `Validação com safeParse` → `Lista em memória`

## 1. Alguém quer cadastrar Marcos

O cliente envia `name`, `email` e `role` para `POST /users`. O servidor gera um UUID e guarda o registro em uma lista. O mesmo ID serve para consultar o cadastro, mudar o perfil ou remover o usuário.

## 2. Um JSON válido pode carregar dados inválidos

Veja o que chegaria ao handler se Marcos preenchesse mal o e-mail:

```json
{"name":"Marcos","email":"sem-arroba","role":"CLIENT"}
```

O JSON está bem formado. Se você inserir o objeto na lista assim que ele chegar, a próxima consulta devolve um usuário com um e-mail inválido.

## 3. A entrada precisa ser conferida na chegada

As anotações TypeScript ajudam durante a edição e a checagem de tipos. O cliente envia dados por HTTP, e eles podem vir de um formulário, de outro programa ou de um `curl`. A API precisa conferir o valor recebido antes de gerar um ID e salvar o usuário.

## 4. Essa regra se chama schema de validação

O **schema** declara o formato aceito. Na aula 2, o handler chama `safeParse` para saber se os dados atendem ao schema e decide entre continuar com `data` ou responder com os problemas de `error.issues`.

## 5. Valide primeiro e só então escreva na lista

O cadastro usa um objeto com os três campos aceitos. A checagem acontece antes de `randomUUID()` e `users.push(...)`:

```ts
const CreateUserPayloadSchema = z.object({
  name: z.string(),
  email: z.email(),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"]),
});

const payload = CreateUserPayloadSchema.safeParse(request.body);
if (!payload.success) {
  return response.status(400).send({
    status: 400,
    code: "INVALID_PAYLOAD",
    cause: payload.error.issues,
  });
}

const created = { ...payload.data, id: randomUUID() };
users.push(created);
return response.status(201).send(created);
```

| Método e caminho | O que conferir | Resultado esperado |
| --- | --- | --- |
| `POST /users` | Nome, e-mail e perfil no corpo | `201` e o usuário criado |
| `GET /users` | Nenhum dado obrigatório | `200` e a lista |
| `GET /users/:id` | ID no caminho | `200` ou `404` |
| `PATCH /users/:id` | ID no caminho e campos opcionais no corpo | `200` ou `404` |
| `DELETE /users/:id` | ID no caminho | `204` sem corpo ou `404` |

Use o ID devolvido no `POST` para testar as três rotas que recebem `:id`. Os registros duram até o servidor reiniciar.

## Termos

| Termo | O que é |
| --- | --- |
| Corpo da requisição | Parte do pedido que carrega dados, como o JSON de cadastro. |
| Parâmetro de caminho | Valor extraído de um trecho da URL, como `:id`. |
| Schema | Definição do formato e das regras que um dado precisa atender. Evite “tipo TypeScript” quando falar da checagem em execução. |
| `safeParse` | Método do Zod que devolve sucesso com dados validados ou falha com os problemas. |
| CRUD | Conjunto de operações de criar, consultar, atualizar e remover. |
| UUID | Identificador gerado para localizar um registro nas rotas de consulta e alteração. |

## Confira se você entendeu

**1. Uma requisição de cadastro vem com role igual a ADMIN. Em que ponto ela para?**

- Na geração do UUID.
- Na validação com safeParse.
- Na consulta da lista.

<details>
<summary>Ver resposta</summary>

O schema aceita CLIENT, OWNER ou MANAGER. O handler responde 400 antes de guardar o registro.

</details>

**2. Você quer mudar só o perfil de Marcos. Qual pedido preserva nome e e-mail?**

- PATCH /users/&lt;id&gt; com {"role":"MANAGER"}.
- POST /users com {"role":"MANAGER"}.
- GET /users/&lt;id&gt;.

<details>
<summary>Ver resposta</summary>

O PATCH usa o ID do usuário e aceita enviar só os campos que devem ser atualizados.

</details>

**3. A API respondeu 204 depois da exclusão. Onde está o JSON do usuário removido?**

- No corpo da resposta.
- Dentro de cause.
- A resposta vem com corpo vazio.

<details>
<summary>Ver resposta</summary>

204 significa que a operação foi concluída e a resposta não carrega conteúdo.

</details>

## Fontes

- Próxima leitura. [Zod · Basic usage](https://zod.dev/basics)
- [Fastify · Routes](https://fastify.dev/docs/latest/Reference/Routes/)

## Laboratório da aula 2

O laboratório acompanha o código e as respostas que você tinha ao final da aula 2. A aula 3 muda o ponto onde a validação roda e o formato dos erros. [Veja a implementação original no GitHub](https://github.com/jhollyfer/cts/tree/9956f7fe9e4e5023d563965386b931564cc0c91d).

Para testar as rotas já montadas, use a branch `completo` e rode:

```bash
pnpm install --frozen-lockfile
pnpm exec tsx server.ts
```

### 1. Criar o arquivo de rotas

```bash
# cria o arquivo routes.ts, onde vão ficar as rotas da aplicação
# separar as rotas do server.ts deixa o projeto mais organizado:
# o server.ts só sobe o servidor e o routes.ts cuida das rotas
touch routes.ts
```

### 2. Instalar o Zod

```bash
# instala o Zod, biblioteca de validação de dados
# usado para validar o que chega nas rotas (body, params, query)
# e garantir que os dados têm o formato e o tipo certos
# sem o -D porque a validação roda junto com o servidor em produção
pnpm install zod
```

### 3. Ajustar o tsconfig.json

O `tsconfig.json` gerado pelo `tsc --init` vem com opções bem rígidas e exige extensão `.js` nos imports. Substitua o conteúdo dele por uma configuração mínima:

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ESNext"],
    "types": ["node"],
    "rootDir": "./",
    "outDir": "./dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

O que cada opção faz:

- `target`: versão do JavaScript gerado. `ESNext` usa a mais recente.
- `module`: formato dos módulos. `ESNext` usa `import`/`export`.
- `moduleResolution`: como o TypeScript encontra os arquivos importados. O `bundler` permite importar sem extensão (`"./routes"`), que é o que o `tsx` e o `tsup` esperam.
- `lib`: recursos do JavaScript disponíveis para o código.
- `types`: carrega as tipagens do Node (instaladas com o `@types/node`).
- `rootDir`: onde fica o código-fonte.
- `outDir`: para onde vai o código compilado.
- `strict`: liga as checagens de tipo mais importantes.
- `esModuleInterop`: facilita importar bibliotecas feitas no formato antigo (CommonJS).
- `skipLibCheck`: não checa os tipos dentro do `node_modules`, o que deixa a checagem mais rápida.

### 4. Imports, tipos e "banco de dados"

Início do `routes.ts`:

```ts
// importa só os tipos do Fastify (não precisa importar a função fastify aqui)
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

// gera IDs únicos (UUID) usando o módulo nativo do Node
import { randomUUID } from "node:crypto";

// biblioteca de validação
import { z } from "zod";

// formato de um usuário
type User = {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "CLIENT" | "MANAGER"; // só aceita um desses três valores
};

// apelidos mais curtos para os tipos de requisição e resposta
type Request = FastifyRequest;
type Response = FastifyReply;

// "banco de dados" em memória: uma lista de usuários
// os dados somem toda vez que o servidor reinicia
let users: User[] = [];
```

### 5. Criar usuário (POST /users)

```ts
// regras de validação do corpo da requisição de criação
const CreateUserPayloadSchema = z.object({
  name: z.string({
    error: "O campo nome é obrigatório.", // mensagem se não vier ou não for texto
  }),
  email: z.email({
    error: "O campo e-mail é obrigatório", // mensagem se não vier ou não for e-mail válido
  }),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"]), // só aceita esses valores
});

async function CreateUserHandler(request: Request, response: Response) {
  // valida o body sem lançar erro: retorna { success, data } ou { success, error }
  const payload = CreateUserPayloadSchema.safeParse(request.body);

  // se a validação falhou, responde com os erros encontrados
  if (!payload.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PAYLOAD",
      cause: payload.error.issues, // lista com cada campo que deu erro
    });

  // gera um id e monta o usuário com os dados validados
  const id = randomUUID();
  const created: User = { ...payload.data, id };

  // salva na lista
  users.push(created);

  // 201 = criado com sucesso, devolve o usuário criado
  return response.status(201).send(created);
}
```

### 6. Listar usuários (GET /users)

```ts
async function FindManyUserHandler(request: Request, response: Response) {
  // devolve a lista inteira (status 200 é o padrão)
  return response.send(users);
}
```

### 7. Buscar usuário por id (GET /users/:id)

```ts
// regras de validação dos parâmetros da URL (o :id)
const FindUserParamSchema = z.object({
  id: z.string(),
});

async function FindUserByIdHandler(request: Request, response: Response) {
  // valida os parâmetros da URL
  const params = FindUserParamSchema.safeParse(request.params);

  if (!params.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PARAMETER",
      cause: params.error.issues,
    });

  // procura o usuário pelo id
  const exist = users.find((u) => u.id === params.data.id);

  // se não achou, responde 404
  if (!exist)
    return response.status(404).send({
      status: 404,
      code: "NOT_FOUND",
      cause: "User not found",
    });

  // achou, devolve o usuário
  return response.status(200).send(exist);
}
```

### 8. Atualizar usuário (PATCH /users/:id)

```ts
// mesmas regras do create, mas todos os campos são opcionais
// (no PATCH o cliente manda só o que quer alterar)
const UpdateUserPayloadSchema = z.object({
  name: z
    .string({
      error: "O campo nome é obrigatório.",
    })
    .optional(),
  email: z
    .email({
      error: "O campo e-mail é obrigatório",
    })
    .optional(),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"]).optional(),
});

async function UpdateUserHandler(request: Request, response: Response) {
  // valida o id da URL e o body ao mesmo tempo
  const params = FindUserParamSchema.safeParse(request.params);
  const payload = UpdateUserPayloadSchema.safeParse(request.body);

  // se o id da URL for inválido, responde com erro de parâmetro
  if (!params.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PARAMETER",
      cause: params.error.issues,
    });

  // se o body for inválido, responde com erro de payload
  if (!payload.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PAYLOAD",
      cause: payload.error.issues,
    });

  // procura o usuário pelo id
  const exist = users.find((u) => u.id === params.data.id);

  if (!exist)
    return response.status(404).send({
      status: 404,
      code: "NOT_FOUND",
      cause: "User not found",
    });

  // monta o usuário atualizado campo a campo:
  // se o campo veio no body usa o novo, se não veio (??) mantém o antigo
  const updated: User = {
    ...exist,
    name: payload.data.name ?? exist.name,
    email: payload.data.email ?? exist.email,
    role: payload.data.role ?? exist.role,
  };

  // recria a lista trocando só o usuário atualizado
  users = users.map((u) => (u.id === updated.id ? updated : u));

  return response.status(200).send(updated);
}
```

### 9. Deletar usuário (DELETE /users/:id)

```ts
async function DeleteUserHandler(request: Request, response: Response) {
  const params = FindUserParamSchema.safeParse(request.params);

  if (!params.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PARAMETER",
      cause: params.error.issues,
    });

  const exist = users.find((u) => u.id === params.data.id);

  if (!exist)
    return response.status(404).send({
      status: 404,
      code: "NOT_FOUND",
      cause: "User not found",
    });

  // recria a lista sem o usuário removido
  users = users.filter((u) => u.id !== params.data.id);

  // 204 = deu certo e não tem conteúdo para devolver
  return response.status(204).send();
}
```

### 10. Agrupar as rotas

```ts
// função que registra todas as rotas de usuário no servidor
// o Fastify chama ela passando a instância do servidor
export async function UserRoutes(route: FastifyInstance) {
  route.post("/users", CreateUserHandler); // criar
  route.get("/users", FindManyUserHandler); // listar
  route.get("/users/:id", FindUserByIdHandler); // buscar por id
  route.patch("/users/:id", UpdateUserHandler); // atualizar
  route.delete("/users/:id", DeleteUserHandler); // deletar
}
```

### 11. Registrar as rotas no server.ts

No `server.ts`, importe as rotas e registre **antes** do `server.listen(...)`:

```ts
// importa o grupo de rotas de usuário
import { UserRoutes } from "./routes";

// registra as rotas no servidor
server.register(UserRoutes);
```

### 12. Testar: criar usuário

```bash
curl -X POST http://localhost:3333/users \
  -H "Content-Type: application/json" \
  -d '{"name": "Maria", "email": "maria@email.com", "role": "CLIENT"}'
```

Sucesso (status `201`):

```json
{
  "name": "Maria",
  "email": "maria@email.com",
  "role": "CLIENT",
  "id": "e7f20e26-9211-497b-ab45-894e302e8019"
}
```

O `id` é gerado na hora, então cada usuário criado recebe um diferente.

Erro: body vazio (status `400`):

```bash
curl -X POST http://localhost:3333/users \
  -H "Content-Type: application/json" \
  -d '{}'
```

```json
{
  "status": 400,
  "code": "INVALID_PAYLOAD",
  "cause": [
    {
      "expected": "string",
      "code": "invalid_type",
      "path": ["name"],
      "message": "O campo nome é obrigatório."
    },
    {
      "expected": "string",
      "code": "invalid_type",
      "path": ["email"],
      "message": "O campo e-mail é obrigatório"
    },
    {
      "code": "invalid_value",
      "values": ["CLIENT", "OWNER", "MANAGER"],
      "path": ["role"],
      "message": "Invalid option: expected one of \"CLIENT\"|\"OWNER\"|\"MANAGER\""
    }
  ]
}
```

Cada item do `cause` é um campo com problema: o `path` diz qual campo e o `message` diz o motivo. O `role` sai com a mensagem padrão do Zod, em inglês, porque não tem `error` personalizado no schema.

### 13. Testar: atualizar usuário

Use o `id` retornado na criação:

```bash
curl -X PATCH http://localhost:3333/users/e7f20e26-9211-497b-ab45-894e302e8019 \
  -H "Content-Type: application/json" \
  -d '{"name": "Maria Souza", "role": "MANAGER"}'
```

Sucesso (status `200`):

```json
{
  "name": "Maria Souza",
  "email": "maria@email.com",
  "role": "MANAGER",
  "id": "e7f20e26-9211-497b-ab45-894e302e8019"
}
```

Só o `name` e o `role` mudaram. O `email` continua o mesmo porque não foi enviado.

Erro: e-mail inválido (status `400`):

```bash
curl -X PATCH http://localhost:3333/users/e7f20e26-9211-497b-ab45-894e302e8019 \
  -H "Content-Type: application/json" \
  -d '{"email": "maria"}'
```

```json
{
  "status": 400,
  "code": "INVALID_PAYLOAD",
  "cause": [
    {
      "origin": "string",
      "code": "invalid_format",
      "format": "email",
      "pattern": "/^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$/",
      "path": ["email"],
      "message": "O campo e-mail é obrigatório"
    }
  ]
}
```

O `pattern` é a regex que o Zod usa para validar e-mail.

Erro: usuário não existe (status `404`):

```bash
curl -X PATCH http://localhost:3333/users/id-que-nao-existe \
  -H "Content-Type: application/json" \
  -d '{"name": "Maria"}'
```

```json
{
  "status": 404,
  "code": "NOT_FOUND",
  "cause": "User not found"
}
```

### 14. routes.ts completo

```ts
// importa só os tipos do Fastify (não precisa importar a função fastify aqui)
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

// gera IDs únicos (UUID) usando o módulo nativo do Node
import { randomUUID } from "node:crypto";

// biblioteca de validação
import { z } from "zod";

// formato de um usuário
type User = {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "CLIENT" | "MANAGER"; // só aceita um desses três valores
};

// apelidos mais curtos para os tipos de requisição e resposta
type Request = FastifyRequest;
type Response = FastifyReply;

// "banco de dados" em memória: uma lista de usuários
// os dados somem toda vez que o servidor reinicia
let users: User[] = [];

// regras de validação do corpo da requisição de criação
const CreateUserPayloadSchema = z.object({
  name: z.string({
    error: "O campo nome é obrigatório.", // mensagem se não vier ou não for texto
  }),
  email: z.email({
    error: "O campo e-mail é obrigatório", // mensagem se não vier ou não for e-mail válido
  }),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"]), // só aceita esses valores
});

async function CreateUserHandler(request: Request, response: Response) {
  // valida o body sem lançar erro: retorna { success, data } ou { success, error }
  const payload = CreateUserPayloadSchema.safeParse(request.body);

  // se a validação falhou, responde com os erros encontrados
  if (!payload.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PAYLOAD",
      cause: payload.error.issues, // lista com cada campo que deu erro
    });

  // gera um id e monta o usuário com os dados validados
  const id = randomUUID();
  const created: User = { ...payload.data, id };

  // salva na lista
  users.push(created);

  // 201 = criado com sucesso, devolve o usuário criado
  return response.status(201).send(created);
}

async function FindManyUserHandler(request: Request, response: Response) {
  // devolve a lista inteira (status 200 é o padrão)
  return response.send(users);
}

// regras de validação dos parâmetros da URL (o :id)
const FindUserParamSchema = z.object({
  id: z.string(),
});

async function FindUserByIdHandler(request: Request, response: Response) {
  // valida os parâmetros da URL
  const params = FindUserParamSchema.safeParse(request.params);

  if (!params.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PARAMETER",
      cause: params.error.issues,
    });

  // procura o usuário pelo id
  const exist = users.find((u) => u.id === params.data.id);

  // se não achou, responde 404
  if (!exist)
    return response.status(404).send({
      status: 404,
      code: "NOT_FOUND",
      cause: "User not found",
    });

  // achou, devolve o usuário
  return response.status(200).send(exist);
}

// mesmas regras do create, mas todos os campos são opcionais
// (no PATCH o cliente manda só o que quer alterar)
const UpdateUserPayloadSchema = z.object({
  name: z
    .string({
      error: "O campo nome é obrigatório.",
    })
    .optional(),
  email: z
    .email({
      error: "O campo e-mail é obrigatório",
    })
    .optional(),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"]).optional(),
});

async function UpdateUserHandler(request: Request, response: Response) {
  // valida o id da URL e o body ao mesmo tempo
  const params = FindUserParamSchema.safeParse(request.params);
  const payload = UpdateUserPayloadSchema.safeParse(request.body);

  // se o id da URL for inválido, responde com erro de parâmetro
  if (!params.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PARAMETER",
      cause: params.error.issues,
    });

  // se o body for inválido, responde com erro de payload
  if (!payload.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PAYLOAD",
      cause: payload.error.issues,
    });

  // procura o usuário pelo id
  const exist = users.find((u) => u.id === params.data.id);

  if (!exist)
    return response.status(404).send({
      status: 404,
      code: "NOT_FOUND",
      cause: "User not found",
    });

  // monta o usuário atualizado campo a campo:
  // se o campo veio no body usa o novo, se não veio (??) mantém o antigo
  const updated: User = {
    ...exist,
    name: payload.data.name ?? exist.name,
    email: payload.data.email ?? exist.email,
    role: payload.data.role ?? exist.role,
  };

  // recria a lista trocando só o usuário atualizado
  users = users.map((u) => (u.id === updated.id ? updated : u));

  return response.status(200).send(updated);
}

async function DeleteUserHandler(request: Request, response: Response) {
  const params = FindUserParamSchema.safeParse(request.params);

  if (!params.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PARAMETER",
      cause: params.error.issues,
    });

  const exist = users.find((u) => u.id === params.data.id);

  if (!exist)
    return response.status(404).send({
      status: 404,
      code: "NOT_FOUND",
      cause: "User not found",
    });

  // recria a lista sem o usuário removido
  users = users.filter((u) => u.id !== params.data.id);

  // 204 = deu certo e não tem conteúdo para devolver
  return response.status(204).send();
}

// função que registra todas as rotas de usuário no servidor
// o Fastify chama ela passando a instância do servidor
export async function UserRoutes(route: FastifyInstance) {
  route.post("/users", CreateUserHandler); // criar
  route.get("/users", FindManyUserHandler); // listar
  route.get("/users/:id", FindUserByIdHandler); // buscar por id
  route.patch("/users/:id", UpdateUserHandler); // atualizar
  route.delete("/users/:id", DeleteUserHandler); // deletar
}
```

### 15. server.ts completo

```ts
// importa a função que cria a instância do Fastify
import fastify from "fastify";

// importa o grupo de rotas de usuário
import { UserRoutes } from "./routes";

// cria o servidor
const server = fastify();

// configurações de onde o servidor vai escutar
const options = {
  host: "0.0.0.0", // aceita conexões de qualquer IP (não só localhost)
  port: 3333, // porta do servidor
};

// função chamada quando o servidor termina de subir (ou falha)
function handler(error: Error | null, address: string): void {
  // se deu erro ao subir, encerra o processo com código de falha
  if (error) return process.exit(1);

  // se subiu certo, mostra o endereço no terminal
  console.log("Server listen on " + address);
}

// primeira rota: responde requisições GET na raiz "/"
server.get("/", function (request, response) {
  // mostra no terminal algumas informações da requisição
  console.log("Request ID: ", request.id); // identificador único da requisição
  console.log("Request IP: ", request.ip); // IP de quem fez a requisição
  console.log("Request Method: ", request.method); // método HTTP (GET, POST...)

  // envia a resposta para o cliente
  return response.send("Hello World!");
});

// registra as rotas de usuário
server.register(UserRoutes);

// inicia o servidor com as opções e a função de retorno
// (as rotas precisam ser registradas antes dessa linha)
server.listen(options, handler);
```

[Versão HTML](../lessons/002-criando-primeiras-rotas/lesson.html) · [Aula 1](001-configurando-primeiro-servidor.md) · [Aula 3](003-contrato-http-da-crud-api.md)
