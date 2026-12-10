import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

type Role = "OWNER" | "CLIENT" | "MANAGER";

type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type Request = FastifyRequest;
type Response = FastifyReply;

const USERS: User[] = [];

async function FindManyUserHandler(request: Request, response: Response) {
  return response.send(USERS);
}

export async function UserRoutes(route: FastifyInstance) {
  route.get("/users", FindManyUserHandler);
}
