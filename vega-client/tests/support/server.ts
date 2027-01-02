import type { IncomingHttpHeaders, IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface Received {
  method?: string;
  url?: string;
  headers: IncomingHttpHeaders;
  body: string;
}

export type Answer = (received: Received, response: ServerResponse) => void;

/** Records every request of a mock server and answers it. */
export function record(received: Received[], answer: Answer) {
  return (request: IncomingMessage, response: ServerResponse) => {
    let body = '';

    request.on('data', (chunk) => { body += chunk; });
    request.on('end', () => {
      const { method, url, headers } = request;
      const entry = { method, url, headers, body };

      received.push(entry);
      answer(entry, response);
    });
  };
}

export async function listen(server: Server): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  return (server.address() as AddressInfo).port;
}

export function close(server: Server): Promise<unknown> {
  server.closeAllConnections();

  return new Promise((resolve) => server.close(resolve));
}
