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
