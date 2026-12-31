import type { IncomingMessage, ServerResponse } from "node:http";

type Answer = (request: Request) => Response | Promise<Response>;

export async function answerNodeRequest(
  incoming: IncomingMessage,
  outgoing: ServerResponse,
  appUrl: string,
  answer: Answer,
) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers))
    if (value !== undefined) headers.set(name, String(value));
  const chunks: Uint8Array[] = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const { method = "GET", url = "/" } = incoming;
  const hasBody = method !== "GET" && method !== "HEAD";
  const response = await answer(
    new Request(new URL(url, appUrl), {
      method,
      headers,
      ...(hasBody && { body: Buffer.concat(chunks) }),
    }),
  );
  for (const [name, value] of response.headers)
    if (name !== "set-cookie") outgoing.setHeader(name, value);
  outgoing.setHeader("set-cookie", response.headers.getSetCookie());
  outgoing.writeHead(response.status);
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}
