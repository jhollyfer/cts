import fastify from "fastify";
import { UserRoutes } from "./routes";

const server = fastify();

const options = {
  host: "0.0.0.0",
  port: 3333,
};

function handler(error: Error | null, adderss: string): void {
  if (error) return process.exit(1);

  console.log("Server listen on  " + adderss);
}

server.get("/", function (request, response) {
  console.log("Request ID: ", request.id);
  console.log("Request URL: ", request.url);
  console.log("Request IP: ", request.ip);
  console.log("Request Method: ", request.method);

  return response.send("Hello World!");
});

server.register(UserRoutes)

server.listen(options, handler);
