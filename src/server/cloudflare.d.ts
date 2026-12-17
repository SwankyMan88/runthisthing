// Cloudflare's full types clash with the browser ones, so this is only what we use
declare module "cloudflare:workers" {
  export const env: { DB: import("@cloudflare/workers-types").D1Database };
}

declare module "cloudflare:node" {
  export function httpServerHandler(options: { port: number }): unknown;
}
