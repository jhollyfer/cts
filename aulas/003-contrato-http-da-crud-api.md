# Aula 3 · Validando e documentando as rotas com Zod

Continue o CRUD de usuários da aula 2. Os schemas de `routes.ts` vão validar as requisições, conferir as respostas e gerar o OpenAPI que o Scalar exibe.

## Mapa da requisição

`Cliente` → `Rota Fastify` → `Schema Zod` → `Handler` → `Resposta HTTP`

`Schema Zod` → `OpenAPI` → `Scalar`

Na aula 2, o handler chama `safeParse` para recusar um e-mail inválido. Se a regra do código mudar e o exemplo da documentação ficar para trás, a pessoa que copiar o exemplo recebe `400` sem entender o motivo. O **contrato HTTP** reúne o que a rota aceita e o que devolve. Nesta aula, a própria rota usa os schemas Zod para aplicar e publicar esse contrato.

## 1. Instalar as dependências

No projeto da aula 2, instale o provedor Zod, o gerador OpenAPI e a interface do Scalar.

```console
pnpm add zod@4 @fastify/type-provider-zod @fastify/swagger @scalar/fastify-api-reference
pnpm add -D openapi-types
```

Para rodar a versão já montada, use a [branch `aula-3`](https://github.com/jhollyfer/cts/tree/aula-3). Se ela estiver selecionada, basta instalar pelo lockfile.

```console
pnpm install --frozen-lockfile
```

## 2. Configurar os compiladores em server.ts

Depois de criar o servidor, passe os dois compiladores do provedor ao Fastify.

```ts
import fastify from "fastify";
import { serializerCompiler, validatorCompiler } from "@fastify/type-provider-zod";

const server = fastify();

server.setValidatorCompiler(validatorCompiler);
server.setSerializerCompiler(serializerCompiler);
```

- `validatorCompiler` executa a validação de entradas como `body` e `params` antes do handler.
- `serializerCompiler` confere e serializa o valor de saída conforme o schema do status HTTP.
- `withTypeProvider<ZodTypeProvider>()` habilita a inferência do TypeScript no escopo em que foi aplicado. Em `UserRoutes`, o tipo `FastifyPluginAsyncZod` já aplica o provedor ao plugin.

A documentação do Fastify mostra `withTypeProvider` com o handler escrito na própria rota. Nesse caso, `request.query.search` é inferido a partir de `z.string()`. Este é um exemplo isolado do recurso.

```ts
import type { ZodTypeProvider } from "@fastify/type-provider-zod";
import { z } from "zod/v4";

server.withTypeProvider<ZodTypeProvider>().get("/exemplo", {
  schema: { querystring: z.object({ search: z.string() }) },
}, function (request, reply) {
  return reply.send({ search: request.query.search });
});
```

## 3. Configurar o OpenAPI

Registre `@fastify/swagger` antes das rotas que devem aparecer no documento.

```ts
import swagger from "@fastify/swagger";
import { jsonSchemaTransform, jsonSchemaTransformObject } from "@fastify/type-provider-zod";

const apiTitle = "CRUD API";

await server.register(swagger, {
  openapi: {
    openapi: "3.1.0",
    info: {
      title: apiTitle,
      description: "API do curso para operações de cadastro. O recurso desta aula é usuários.",
      version: "1.0.0",
    },
    servers: [{ url: "/" }],
    tags: [{ name: "Users", description: "Gerenciamento de usuários" }],
  },
  transform: jsonSchemaTransform,
  transformObject: jsonSchemaTransformObject,
});
```

`jsonSchemaTransform` converte os schemas Zod das rotas. `jsonSchemaTransformObject` inclui os schemas registrados por ID no documento final. Quando um schema vira componente, as operações podem apontar para ele com `$ref`.

## 4. Registrar o Scalar

Use o `import` no topo de `server.ts`, pois o projeto usa módulos ESM. Registre o Scalar depois do Swagger para que ele encontre a especificação gerada.

```ts
import scalar from "@scalar/fastify-api-reference";

await server.register(scalar, {
  routePrefix: "/docs",
  configuration: {
    title: apiTitle,
    theme: "purple",
    layout: "modern",
  },
});
```

Com a API rodando, abra a [interface Scalar](http://localhost:3333/docs), o [OpenAPI em JSON](http://localhost:3333/docs/openapi.json) ou o [OpenAPI em YAML](http://localhost:3333/docs/openapi.yaml).

## 5. Criar o schema de usuário em routes.ts

Defina o usuário completo primeiro. Os schemas de entrada reutilizam os campos desse objeto.

```ts
import { z } from "zod/v4";

const UserSchema = z.object({
  id: z.uuid().meta({ description: "Identificador do usuário" }),
  name: z.string({ error: "O campo nome é obrigatório." }).trim()
    .min(1, { error: "O nome não pode estar vazio." })
    .meta({ description: "Nome do usuário", examples: ["Marcos Rodrigues"] }),
  email: z.email({ error: "Informe um e-mail válido." })
    .meta({ description: "E-mail do usuário", examples: ["marcos@example.com"] }),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"])
    .meta({ description: "Perfil do usuário", examples: ["CLIENT"] }),
}).meta({ id: "User", description: "Dados do usuário" });

const CreateUserPayloadSchema = UserSchema.omit({ id: true });
const UpdateUserPayloadSchema = CreateUserPayloadSchema.partial();
const FindUserParamSchema = UserSchema.pick({ id: true });
const FindManyUserResponseSchema = z.array(UserSchema).describe("Lista de usuários");
```

- `omit` deixa o ID fora do cadastro, pois o servidor o gera.
- `partial` torna os campos opcionais no `PATCH`. Assim é possível alterar só o perfil.
- `pick` reaproveita a regra de UUID em `params.id`.
- `meta` guarda a descrição, os exemplos e o ID `User` que o OpenAPI usa no componente reutilizável.

## 6. Tipar os handlers separados

Na aula 2, `FastifyRequest` sem o tipo do corpo deixava `request.body` como `unknown`. Para manter os handlers separados das rotas, derive o tipo com `z.infer` e passe-o ao request.

```ts
type User = z.infer<typeof UserSchema>;
type CreateUserPayload = z.infer<typeof CreateUserPayloadSchema>;
type UpdateUserPayload = z.infer<typeof UpdateUserPayloadSchema>;
type FindUserParam = z.infer<typeof FindUserParamSchema>;

type Request<T extends RouteGenericInterface = RouteGenericInterface> = FastifyRequest<T>;
type Response = FastifyReply;

let users: User[] = [];

async function CreateUserHandler(request: Request<{ Body: CreateUserPayload }>, response: Response) {
  const created = { ...request.body, id: randomUUID() };
  users.push(created);

  return response.status(201).send(created);
}
```

Com `CreateUserPayloadSchema` ligado à rota, o Fastify já validou o corpo quando chama `CreateUserHandler`. A busca e a remoção recebem `Params: FindUserParam`. A atualização recebe `Params: FindUserParam` e `Body: UpdateUserPayload`.

## 7. Registrar as cinco rotas com seus schemas

No plugin `UserRoutes`, declare o contrato HTTP junto do método e do caminho. No cadastro, `body` descreve a entrada, `201` descreve o usuário criado e `400` descreve o erro de validação.

```ts
import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";

export const UserRoutes: FastifyPluginAsyncZod = async function (route) {
  route.post("/users", {
    schema: {
      tags: ["Users"],
      summary: "Criar usuário",
      description: "Cadastra um usuário e gera seu ID.",
      operationId: "createUser",
      body: CreateUserPayloadSchema,
      response: { 201: UserSchema, 400: ValidationErrorSchema },
    },
  }, CreateUserHandler);

  // Registre as outras quatro rotas conforme o routes.ts completo.
};
```

| Rota | Entrada no schema | Respostas |
| --- | --- | --- |
| `POST /users` | `body` | `201`, `400` |
| `GET /users` | Nenhum campo obrigatório | `200` |
| `GET /users/:id` | `params` | `200`, `400`, `404` |
| `PATCH /users/:id` | `params` e `body` | `200`, `400`, `404` |
| `DELETE /users/:id` | `params` | `204` sem corpo, `400`, `404` |

`tags` agrupa as rotas no Scalar. `summary` e `description` descrevem a operação e `operationId` dá a ela um identificador único. Se uma rota precisar de parâmetros de consulta ou cabeçalhos, use `querystring` ou `headers`. `security` descreve requisitos de autenticação no documento, `deprecated` sinaliza descontinuação e `hide` tira a rota da documentação. Na CRUD API, a rota `GET /` está oculta para o Scalar exibir apenas as operações de usuários.

## 8. Centralizar os erros de validação

Adicione `setErrorHandler` em `server.ts` antes de registrar `UserRoutes`. O provedor identifica separadamente falhas de entrada e de serialização.

- `hasZodFastifySchemaValidationErrors(error)` identifica uma requisição fora do schema. A API usa `validationContext` para escolher o código, como `INVALID_PAYLOAD` para o corpo ou `INVALID_PARAMETER` para a URL. `issue.instancePath` mostra o campo que falhou.
- `isResponseSerializationError(error)` indica que o valor devolvido pelo handler não bate com o schema de resposta. A API registra os detalhes no terminal e devolve `500`.
- Um UUID bem formado que não existe na lista passa pela validação. O handler devolve `404 NOT_FOUND` ao fazer a busca.

## 9. Rodar a API e testar o cadastro

Com a implementação da aula 3, rode o servidor no terminal.

```console
tsx server.ts
```

Envie um cadastro válido.

```console
curl -i -X POST http://localhost:3333/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Marcos Rodrigues","email":"marcos@example.com","role":"CLIENT"}'
```

A API responde `201 Created` com o UUID gerado. Guarde o ID recebido para testar a busca, o `PATCH` e a remoção.

Envie o mesmo cadastro com um e-mail inválido.

```console
curl -i -X POST http://localhost:3333/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Marcos Rodrigues","email":"marcos","role":"CLIENT"}'
```

A API responde `400 Bad Request` antes de chamar o handler.

```json
{
  "status": 400,
  "code": "INVALID_PAYLOAD",
  "cause": [
    { "path": "/email", "message": "Informe um e-mail válido." }
  ]
}
```

## 10. Testar as outras rotas e conferir o Scalar

Substitua o valor de `USER_ID` pelo ID que recebeu no `POST`.

```console
USER_ID='cole-o-uuid-aqui'

curl -i http://localhost:3333/users
curl -i "http://localhost:3333/users/$USER_ID"
curl -i -X PATCH "http://localhost:3333/users/$USER_ID" \
  -H 'Content-Type: application/json' \
  -d '{"role":"MANAGER"}'
curl -i -X DELETE "http://localhost:3333/users/$USER_ID"
curl -i "http://localhost:3333/users/$USER_ID"
curl -i http://localhost:3333/users/id-invalido
```

A listagem e a busca devolvem `200`. O `PATCH` muda o perfil e preserva o nome e o e-mail. O `DELETE` devolve `204` com corpo vazio. A tentativa de buscar o usuário removido responde `404`, e o ID malformado responde `400 INVALID_PARAMETER`.

No [Scalar](http://localhost:3333/docs), abra `POST /users` e compare o exemplo de cadastro com o schema. No [OpenAPI JSON](http://localhost:3333/docs/openapi.json), confira `paths["/users"].post`, o componente `User` e a referência usada pela resposta `201`. Os registros ficam em memória até o servidor reiniciar.

## 11. Exercício com querystring

Adicione `querystring` ao `GET /users` para receber `page` e `perPage`. Comece com `z.coerce.number().int().positive().default(1)` para `page` e limite `perPage` a 100. Confira se `?page=2` chega ao handler como número, se `?page=0` devolve `400` e se o Scalar exibe os dois parâmetros. Inclua o schema de erro `400` na rota ao fazer essa alteração.

## 12. routes.ts completo

```ts
import { randomUUID } from "node:crypto";
import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import type { FastifyReply, FastifyRequest, RouteGenericInterface } from "fastify";
import { z } from "zod/v4";

const UserSchema = z.object({
  id: z.uuid().meta({ description: "Identificador do usuário" }),
  name: z.string({ error: "O campo nome é obrigatório." }).trim()
    .min(1, { error: "O nome não pode estar vazio." })
    .meta({ description: "Nome do usuário", examples: ["Marcos Rodrigues"] }),
  email: z.email({ error: "Informe um e-mail válido." })
    .meta({ description: "E-mail do usuário", examples: ["marcos@example.com"] }),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"])
    .meta({ description: "Perfil do usuário", examples: ["CLIENT"] }),
}).meta({ id: "User", description: "Dados do usuário" });

const CreateUserPayloadSchema = UserSchema.omit({ id: true });
const UpdateUserPayloadSchema = CreateUserPayloadSchema.partial();
const FindUserParamSchema = UserSchema.pick({ id: true });
const FindManyUserResponseSchema = z.array(UserSchema).describe("Lista de usuários");

const NotFoundErrorSchema = z.object({
  status: z.literal(404),
  code: z.literal("NOT_FOUND"),
  cause: z.string(),
}).describe("Usuário não encontrado");

const ValidationErrorCodes = {
  body: "INVALID_PAYLOAD",
  params: "INVALID_PARAMETER",
  querystring: "INVALID_QUERY",
  headers: "INVALID_HEADERS",
  fallback: "VALIDATION_ERROR",
} as const;

const ValidationErrorSchema = z.object({
  status: z.literal(400),
  code: z.enum(ValidationErrorCodes),
  cause: z.array(z.object({
    path: z.string(),
    message: z.string(),
  })),
}).describe("Requisição inválida");

export { ValidationErrorCodes };

type User = z.infer<typeof UserSchema>;
type CreateUserPayload = z.infer<typeof CreateUserPayloadSchema>;
type UpdateUserPayload = z.infer<typeof UpdateUserPayloadSchema>;
type FindUserParam = z.infer<typeof FindUserParamSchema>;

type Request<T extends RouteGenericInterface = RouteGenericInterface> = FastifyRequest<T>;
type Response = FastifyReply;

const userNotFound = {
  status: 404,
  code: "NOT_FOUND",
  cause: "User not found",
} satisfies z.infer<typeof NotFoundErrorSchema>;

let users: User[] = [];

async function CreateUserHandler(request: Request<{ Body: CreateUserPayload }>, response: Response) {
  const created = { ...request.body, id: randomUUID() };
  users.push(created);

  return response.status(201).send(created);
}

async function FindManyUserHandler(_request: Request, response: Response) {
  return response.status(200).send(users);
}

async function FindUserByIdHandler(request: Request<{ Params: FindUserParam }>, response: Response) {
  const user = users.find((user) => user.id === request.params.id);
  if (!user) return response.status(404).send(userNotFound);

  return response.status(200).send(user);
}

async function UpdateUserHandler(
  request: Request<{ Params: FindUserParam; Body: UpdateUserPayload }>,
  response: Response,
) {
  const user = users.find((user) => user.id === request.params.id);
  if (!user) return response.status(404).send(userNotFound);

  const { name, email, role } = request.body;
  user.name = name ?? user.name;
  user.email = email ?? user.email;
  user.role = role ?? user.role;

  return response.status(200).send(user);
}

async function DeleteUserHandler(request: Request<{ Params: FindUserParam }>, response: Response) {
  const remainingUsers = users.filter((user) => user.id !== request.params.id);
  if (remainingUsers.length === users.length) return response.status(404).send(userNotFound);

  users = remainingUsers;

  return response.status(204).send();
}

export const UserRoutes: FastifyPluginAsyncZod = async function (route) {
  route.post("/users", {
    schema: {
      tags: ["Users"],
      summary: "Criar usuário",
      description: "Cadastra um usuário e gera seu ID.",
      operationId: "createUser",
      body: CreateUserPayloadSchema,
      response: { 201: UserSchema, 400: ValidationErrorSchema },
    },
  }, CreateUserHandler);

  route.get("/users", {
    schema: {
      tags: ["Users"],
      summary: "Listar usuários",
      description: "Retorna os usuários cadastrados em memória.",
      operationId: "listUsers",
      response: { 200: FindManyUserResponseSchema },
    },
  }, FindManyUserHandler);

  route.get("/users/:id", {
    schema: {
      tags: ["Users"],
      summary: "Buscar usuário",
      description: "Localiza um usuário pelo seu UUID.",
      operationId: "findUser",
      params: FindUserParamSchema,
      response: { 200: UserSchema, 400: ValidationErrorSchema, 404: NotFoundErrorSchema },
    },
  }, FindUserByIdHandler);

  route.patch("/users/:id", {
    schema: {
      tags: ["Users"],
      summary: "Atualizar usuário",
      description: "Atualiza os campos enviados e preserva os demais.",
      operationId: "updateUser",
      params: FindUserParamSchema,
      body: UpdateUserPayloadSchema,
      response: { 200: UserSchema, 400: ValidationErrorSchema, 404: NotFoundErrorSchema },
    },
  }, UpdateUserHandler);

  route.delete("/users/:id", {
    schema: {
      tags: ["Users"],
      summary: "Remover usuário",
      description: "Exclui o usuário e encerra a resposta sem corpo.",
      operationId: "deleteUser",
      params: FindUserParamSchema,
      response: {
        204: z.null().describe("Usuário removido, sem conteúdo"),
        400: ValidationErrorSchema,
        404: NotFoundErrorSchema,
      },
    },
  }, DeleteUserHandler);
};
```

## 13. server.ts completo

```ts
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
  jsonSchemaTransform,
  jsonSchemaTransformObject,
  serializerCompiler,
  validatorCompiler,
} from "@fastify/type-provider-zod";
import swagger from "@fastify/swagger";
import scalar from "@scalar/fastify-api-reference";
import fastify from "fastify";
import { z } from "zod/v4";
import { UserRoutes, ValidationErrorCodes } from "./routes";

const server = fastify();
const apiTitle = "CRUD API";

server.setValidatorCompiler(validatorCompiler);
server.setSerializerCompiler(serializerCompiler);

server.setErrorHandler(function (error, _request, response) {
  if (hasZodFastifySchemaValidationErrors(error)) {
    const { validationContext, validation } = error;
    const code = ValidationErrorCodes[validationContext ?? "fallback"];

    return response.status(400).send({
      status: 400,
      code,
      cause: validation.map((issue) => ({
        path: issue.instancePath,
        message: issue.message ?? "Valor inválido.",
      })),
    });
  }

  if (isResponseSerializationError(error)) {
    console.error(error);

    return response.status(500).send({
      status: 500,
      code: "RESPONSE_SERIALIZATION_ERROR",
      cause: "Erro interno ao serializar a resposta.",
    });
  }

  if (error instanceof Error && "statusCode" in error && error.statusCode === 400) {
    return response.status(400).send({
      status: 400,
      code: ValidationErrorCodes.body,
      cause: [{ path: "", message: error.message }],
    });
  }

  return response.send(error);
});

await server.register(swagger, {
  openapi: {
    openapi: "3.1.0",
    info: {
      title: apiTitle,
      description: "API do curso para operações de cadastro. O recurso desta aula é usuários.",
      version: "1.0.0",
    },
    servers: [{ url: "/" }],
    tags: [{ name: "Users", description: "Gerenciamento de usuários" }],
  },
  transform: jsonSchemaTransform,
  transformObject: jsonSchemaTransformObject,
});

await server.register(scalar, {
  routePrefix: "/docs",
  configuration: {
    title: apiTitle,
    theme: "purple",
    layout: "modern",
  },
});

server.get("/", {
  schema: { hide: true, response: { 200: z.string() } },
}, function (request, response) {
  console.log("Request ID:", request.id);
  console.log("Request IP:", request.ip);
  console.log("Request Method:", request.method);

  return response.send("Hello World!");
});

server.register(UserRoutes);

server.listen({ host: "0.0.0.0", port: 3333 }, function (error, address) {
  if (error) {
    console.error(error);
    process.exit(1);
  }

  console.log("Server listening on:", address);
  console.log("Documentation:", `${address}/docs`);
});
```

## Termos

| Termo | O que é |
| --- | --- |
| Contrato HTTP | Descrição da operação, dos dados de entrada e das respostas possíveis. |
| Schema Zod | Definição executável das regras que uma entrada ou saída deve atender. |
| Type provider | Integração que permite ao Fastify associar schemas a tipos TypeScript. |
| Inferência | Derivação de um tipo a partir de uma definição, como `z.infer<typeof UserSchema>`. |
| Validação | Checagem dos dados recebidos antes de executar o handler. |
| Serialização | Conversão do valor devolvido pelo handler para o formato enviado ao cliente. |
| OpenAPI | Especificação que descreve as operações de uma API HTTP em um documento. Evite “tela do Swagger”. |
| Scalar | Referência interativa que lê o OpenAPI e pode enviar pedidos à API. |
| JSON Pointer | Caminho para indicar um valor dentro do JSON, como `/email`. |
| `$ref` | Referência usada no OpenAPI para apontar para uma definição reutilizável. |

## Confira se você entendeu

**1. POST /users recebeu e-mail inválido. Qual parte impede que ele seja cadastrado?**

- A interface do Scalar.
- O serializerCompiler.
- O validatorCompiler antes de chamar o handler.

<details>
<summary>Ver resposta</summary>

O compilador de validação usa o schema do body e a API devolve 400 INVALID_PAYLOAD.

</details>

**2. A criação devolveu 201 sem o ID exigido pelo schema. Que erro se espera?**

- 500 na serialização da resposta.
- 400 de parâmetro.
- 404 de usuário.

<details>
<summary>Ver resposta</summary>

O contrato da saída exige o ID. O tratamento global devolve 500 se a resposta não passa pela serialização.

</details>

**3. Você mudou o exemplo de e-mail em .meta(). Onde o novo exemplo deve aparecer?**

- Apenas no log do handler.
- No OpenAPI gerado e na interface do Scalar.
- No nome da rota POST /users.

<details>
<summary>Ver resposta</summary>

O Swagger gera o documento usando os metadados do schema, e o Scalar lê esse documento.

</details>

**4. Uma busca recebeu um UUID bem formado que não existe na lista. Qual resposta faz sentido?**

- 400 INVALID_PARAMETER.
- 404 NOT_FOUND.
- 204 sem conteúdo.

<details>
<summary>Ver resposta</summary>

O parâmetro passa pela validação. A busca executa e devolve 404 porque não encontrou o cadastro.

</details>

**5. Você criou um plugin para novas rotas. Onde aplicar o type provider para obter inferência nesse plugin?**

- No escopo do próprio plugin.
- Na configuração do Scalar.
- No schema da resposta 500.

<details>
<summary>Ver resposta</summary>

Os tipos do provedor ficam no escopo em que ele foi aplicado. FastifyPluginAsyncZod já tipa o plugin com Zod.

</details>

## Fontes

- Próxima leitura. [Fastify · Type Providers, seção Zod](https://fastify.dev/docs/latest/Reference/Type-Providers/#zod)
- [Fastify · Provedor Zod e integração com Swagger](https://github.com/fastify/fastify-type-provider-zod)
- [Scalar · Fastify integration](https://scalar.com/products/api-references/integrations/fastify)

[Versão HTML](../lessons/003-contrato-http-da-crud-api/lesson.html) · [Aula 1](001-configurando-primeiro-servidor.md) · [Aula 2](002-criando-primeiras-rotas.md) · [Índice](../index.html)
