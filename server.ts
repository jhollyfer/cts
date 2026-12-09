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
