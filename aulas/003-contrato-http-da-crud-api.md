# Aula 3 · O contrato HTTP da CRUD API

Use os schemas Zod do cadastro de usuários para validar requisições, conferir respostas e gerar a documentação interativa.

## Mapa da requisição

`Cliente` → `Rota Fastify` → `Schema Zod` → `Handler` → `Resposta HTTP`

`Schema Zod` → `OpenAPI` → `Scalar`

## 1. Marcos quer testar o cadastro

Marcos abre a documentação da CRUD API, escolhe `POST /users` e envia nome, e-mail e perfil. A tela precisa mostrar os campos aceitos e os resultados possíveis. O servidor precisa aplicar essas mesmas regras quando o pedido chega.

## 2. Validação e documentação podem divergir

Na aula 2, cada handler chama `safeParse`. Imagine que o servidor passe a exigir um e-mail válido enquanto o exemplo da documentação ainda mostra `"email": "marcos"`. Marcos copia o exemplo, recebe `400` e precisa conferir no código qual regra vale.

O mesmo problema aparece na saída. Se o documento promete um `id` em `201` e o handler esquece de enviá-lo, o cliente recebe uma resposta fora do formato combinado.

## 3. A rota precisa conhecer a entrada e a saída

A regra para o nome e o e-mail só precisa estar escrita no schema. Ao associar o schema à rota, você diz ao Fastify quais dados conferir e em que situações usá-lo. O TypeScript também consegue derivar os tipos, e o gerador de documentação consegue ler as mesmas definições.

## 4. Esse acordo é o contrato HTTP

O **contrato HTTP** descreve a operação, o que entra nela e o que pode sair, por código de resposta. Nesta aula, os schemas Zod dão forma aos dados. O provedor conecta esses schemas ao Fastify. O Swagger publica o contrato em OpenAPI, e o Scalar exibe esse documento e permite enviar requisições.

| Peça | Onde atua |
| --- | --- |
| `validatorCompiler` | Valida o corpo e os parâmetros antes de rodar o handler. |
| `FastifyPluginAsyncZod` | Aplica o provedor de tipos ao plugin das rotas. |
| `serializerCompiler` | Confere e converte a resposta de acordo com o schema do status. |
| `@fastify/swagger` | Gera o documento OpenAPI 3.1 a partir das rotas e dos schemas convertidos. |
| `@scalar/fastify-api-reference` | Exibe o documento e permite interagir com a API pelo navegador. |

## 5. Conecte o schema à rota e teste o contrato

Em `routes.ts`, `UserSchema` declara o usuário completo. Use `omit` para tirar o ID do cadastro, `partial` para deixar opcionais os campos do `PATCH` e `pick` para reutilizar a regra do ID no parâmetro de caminho:

```ts
const CreateUserPayloadSchema = UserSchema.omit({ id: true });
const UpdateUserPayloadSchema = CreateUserPayloadSchema.partial();
const FindUserParamSchema = UserSchema.pick({ id: true });

type CreateUserPayload = z.infer<typeof CreateUserPayloadSchema>;
```

Os handlers são declarados separadamente. Por isso `CreateUserHandler` recebe `Request<{ Body: CreateUserPayload }>`. O tipo vem do schema, e o compilador de validação garante que o pedido passou pelas regras quando o handler lê `request.body`.

```ts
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
```

Você já pode testar o efeito de um único erro. Envie `email: "marcos"` e espere `400 INVALID_PAYLOAD`, com `/email` na resposta. Em seguida envie `email: "marcos@example.com"`. O handler será executado e a API devolverá `201` com o ID gerado. O `GET /users` deve trazer apenas o cadastro aceito.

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

## Laboratório da aula 3

A implementação está na [branch `aula-3`](https://github.com/jhollyfer/cts/tree/aula-3). Em um clone do repositório, execute:

```bash
git fetch origin aula-3
git switch --track origin/aula-3
pnpm install --frozen-lockfile
pnpm typecheck
pnpm dev
```

Se a branch local já existe, use `git switch aula-3`. Depois de iniciar a API, abra [Scalar](http://localhost:3333/docs), [OpenAPI JSON](http://localhost:3333/docs/openapi.json) ou [OpenAPI YAML](http://localhost:3333/docs/openapi.yaml).

### 1. Ligue o Fastify ao Zod

O projeto usa `@fastify/type-provider-zod`, `@fastify/swagger`, `@scalar/fastify-api-reference` e Zod 4. O pacote `openapi-types` fica nas dependências de desenvolvimento. Em `server.ts`, `setValidatorCompiler(validatorCompiler)` habilita a validação e `setSerializerCompiler(serializerCompiler)` habilita a serialização por schema. A documentação do Fastify mostra `withTypeProvider<ZodTypeProvider>()` para habilitar a inferência onde a rota é declarada. Com o handler escrito dentro da declaração, o tipo de `request.query.search` é inferido diretamente do schema.

```ts
import type { ZodTypeProvider } from "@fastify/type-provider-zod";

server.withTypeProvider<ZodTypeProvider>().get("/exemplo", {
  schema: { querystring: z.object({ search: z.string() }) },
}, function (request, reply) {
  return reply.send({ search: request.query.search });
});
```

Esse trecho é um exemplo isolado. O type provider vale no escopo onde é aplicado. Na CRUD API, `UserRoutes` usa `FastifyPluginAsyncZod`, o tipo de plugin documentado pelo provedor. Os handlers declarados em separado recebem a anotação explícita com o tipo derivado do schema.

### 2. Gere o OpenAPI e abra o Scalar

Registre `@fastify/swagger` em modo OpenAPI 3.1 **antes** das rotas. `jsonSchemaTransform` converte os schemas Zod em JSON Schema. `jsonSchemaTransformObject` leva os schemas registrados para `components.schemas`. O `UserSchema` tem `.meta({ id: "User", ... })` para que as respostas apontem para o componente `User` com `$ref`.

O Scalar é um módulo ESM. A documentação mostra o uso de `import()` e aceita o `import` no topo de projetos ESM, como o nosso. O trecho abaixo registra o plugin no prefixo escolhido para a CRUD API.

```ts
import scalar from "@scalar/fastify-api-reference";

await server.register(scalar, {
  routePrefix: "/docs",
  configuration: { title: apiTitle, theme: "purple", layout: "modern" },
});
```

O Scalar detecta o Swagger registrado no servidor e serve a interface em `/docs` e os documentos em `/docs/openapi.json` e `/docs/openapi.yaml`. No JSON, abra `paths["/users"].post` e localize `requestBody` e a resposta `201`. Os exemplos do e-mail e do perfil vêm de `.meta({ examples: [...] })`.

| Campo no `schema` da rota | O que descreve |
| --- | --- |
| `tags`, `summary` e `description` | Grupo, título e descrição da operação. |
| `operationId` | Identificador único da operação no documento. |
| `body`, `params`, `querystring` e `headers` | Dados de entrada por parte da requisição. |
| `response` | Formato de resposta por status HTTP. |
| `security`, `deprecated` e `hide` | Requisitos de autenticação, indicação de descontinuação e controle de visibilidade, respectivamente. |

### 3. Compare o cadastro válido com o inválido

```bash
curl -i -X POST http://localhost:3333/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Marcos Rodrigues","email":"marcos@example.com","role":"CLIENT"}'

curl -i -X POST http://localhost:3333/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Marcos Rodrigues","email":"marcos","role":"CLIENT"}'
```

O primeiro pedido responde `201` com um UUID novo. O segundo responde `400` com o problema no e-mail.

```json
{
  "status": 400,
  "code": "INVALID_PAYLOAD",
  "cause": [
    { "path": "/email", "message": "Informe um e-mail válido." }
  ]
}
```

No `setErrorHandler`, `hasZodFastifySchemaValidationErrors` identifica as falhas de entrada. O contexto corresponde à parte da requisição que falhou. Por exemplo, um UUID inválido retorna `INVALID_PARAMETER`. O predicado `isResponseSerializationError` identifica uma resposta incompatível com o schema. Nesse caso o servidor registra o erro internamente e devolve `500`.

### 4. Use o ID gerado para completar o CRUD

Substitua `<id>` pelo UUID devolvido no cadastro.

| Operação | Resultado esperado |
| --- | --- |
| `GET /users` | `200` e a lista de usuários. |
| `GET /users/<id>` | `200` e o usuário encontrado. |
| `PATCH /users/<id>` com `{"role":"MANAGER"}` | `200` com o novo perfil e os demais campos preservados. |
| `DELETE /users/<id>` | `204` e corpo vazio. |
| `GET /users/<id>` depois da remoção | `404 NOT_FOUND`. |
| `GET /users/id-invalido` | `400 INVALID_PARAMETER`. |

Os usuários ficam em memória e a lista recomeça vazia quando o servidor reinicia.

### 5. Exercício de extensão

Adicione `querystring` ao `GET /users` para receber `page` e `perPage`. Comece com `z.coerce.number().int().positive().default(1)` para `page` e limite `perPage` a 100. Confira se `?page=2` chega ao handler como número, se `?page=0` devolve `400` e se o Scalar exibe os dois parâmetros. Inclua o schema de erro `400` na rota ao fazer essa alteração.

[Versão HTML](../lessons/003-contrato-http-da-crud-api/lesson.html) · [Aula 1](001-configurando-primeiro-servidor.md) · [Aula 2](002-criando-primeiras-rotas.md)
