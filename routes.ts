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

const FindUserParamSchema = z.object({
  id: z.string(),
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

async function FindUserByIdHandler(request: Request, response: Response) {}

async function UpdateUserHandler(request: Request, response: Response) {}

async function DeleteUserHandler(request: Request, response: Response) {}

export async function UserRoutes(route: FastifyInstance) {
  route.post("/users", CreateUserHandler);
  route.get("/users", FindManyUserHandler);
}
