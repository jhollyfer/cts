import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { randomUUID } from "node:crypto";
import { z } from "zod";

type Todo = {
  id: string;
  title: string;
  completed: boolean;
};

type Request = FastifyRequest;
type Response = FastifyReply;

let todos: Todo[] = [];

const CreateTodoPayloadSchema = z.object({
  title: z.string({
    error: "O campo título é obrigatório.",
  }),
});

const UpdateTodoPayloadSchema = z.object({
  title: z
    .string({
      error: "O campo título é obrigatório.",
    })
    .optional(),
  completed: z.boolean().optional(),
});

const FindTodoParamSchema = z.object({
  id: z.string(),
});

async function CreateTodoHandler(request: Request, response: Response) {}

async function FindManyTodoHandler(request: Request, response: Response) {}

async function FindTodoByIdHandler(request: Request, response: Response) {}

async function UpdateTodoHandler(request: Request, response: Response) {}

async function DeleteTodoHandler(request: Request, response: Response) {}

export async function TodoRoutes(route: FastifyInstance) {

}
