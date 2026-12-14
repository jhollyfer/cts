import fastify from "fastify";

const server = fastify();

const options = {
  host: "0.0.0.0",
  port: 3333,
};

function handler(error: Error | null, adderss: string): void {
  if (error) return process.exit(1);

  console.log("Server listen on  " + adderss);
}

server.listen(options, handler);
