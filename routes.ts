import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { randomUUID } from "node:crypto";
import { z } from "zod";

type User = {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "CLIENT" | "MANAGER";
};

type Request = FastifyRequest;
type Response = FastifyReply;

let users: User[] = [];

const CreateUserPayloadSchema = z.object({
  name: z.string({
    error: "O campo nome é obrigatório.",
  }),
  email: z.email({
    error: "O campo e-mail é obrigatório",
  }),
  role: z.enum(["CLIENT", "OWNER", "MANAGER"]),
});

async function CreateUserHandler(request: Request, response: Response) {
  const payload = CreateUserPayloadSchema.safeParse(request.body);

  if (!payload.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PAYLOAD",
      cause: payload.error.issues,
    });

  const id = randomUUID();
  const created: User = { ...payload.data, id };

  users.push(created);

  return response.status(201).send(created);
}

async function FindManyUserHandler(request: Request, response: Response) {
  return response.send(users);
}

const FindUserParamSchema = z.object({
  id: z.string(),
});

async function FindUserByIdHandler(request: Request, response: Response) {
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

  return response.status(200).send(exist);
}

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
  const params = FindUserParamSchema.safeParse(request.params);
  const payload = UpdateUserPayloadSchema.safeParse(request.body);

  if (!params.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PARAMETER",
      cause: params.error.issues,
    });

  if (!payload.success)
    return response.status(400).send({
      status: 400,
      code: "INVALID_PAYLOAD",
      cause: payload.error.issues,
    });

  const exist = users.find((u) => u.id === params.data.id);

  if (!exist)
    return response.status(404).send({
      status: 404,
      code: "NOT_FOUND",
      cause: "User not found",
    });

  const updated: User = {
    ...exist,
    name: payload.data.name ?? exist.name,
    email: payload.data.email ?? exist.email,
    role: payload.data.role ?? exist.role,
  };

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

  users = users.filter((u) => u.id !== params.data.id);

  return response.status(204).send();
}

export async function UserRoutes(route: FastifyInstance) {
  route.post("/users", CreateUserHandler);
  route.get("/users", FindManyUserHandler);
  route.get("/users/:id", FindUserByIdHandler);
  route.patch("/users/:id", UpdateUserHandler);
  route.delete("/users/:id", DeleteUserHandler);
}
