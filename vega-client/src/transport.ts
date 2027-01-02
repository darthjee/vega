import * as http from 'node:http';
import * as https from 'node:https';
import type { Configuration } from './configuration.js';
import { redact } from './redact.js';

export interface ApiRequest {
  method: 'GET' | 'POST';
  /** Path below the server URL, starting with `/`, with its query if any. */
  path: string;
  body?: unknown;
}

export interface ApiResponse {
  status: number;
  /** Body as received, with the token redacted. */
  body: string;
}

const MAX_BODY_BYTES = 10 * 1024 * 1024;

/** An answer whose body goes over the size limit. */
export class ResponseTooLargeError extends Error {
  constructor() {
    super('body over the size limit');
  }
}

/** A request that got no complete answer. Its message holds only an error code. */
export class TransportError extends Error {
  constructor(cause: unknown) {
    const code = (cause as { code?: unknown } | null)?.code;
    super(typeof code === 'string' ? `request failed (${code})` : 'request failed');
  }
}

/**
 * Sends one request with the Bearer token and nothing else of the session kind.
 *
 * `node:http` and `node:https` follow no redirect and keep no cookie. The dedicated agent has no
 * proxy, whatever the environment says, and `rejectUnauthorized` keeps TLS verification on even
 * with `NODE_TLS_REJECT_UNAUTHORIZED=0`.
 *
 * The timeout bounds the whole attempt, up to the last byte of the body.
 *
 * @param {Configuration} configuration - server URL, token and time limit
 * @param {ApiRequest} request - method, path and body
 * @param {AbortSignal} [signal] - aborts the request in flight
 * @returns {Promise<ApiResponse>} status and redacted body, whatever the status
 * @throws {TransportError} when there is no complete answer in time, or on an abort
 * @throws {ResponseTooLargeError} when the body is over 10 MiB
 */
export function send(
  configuration: Configuration,
  request: ApiRequest,
  signal?: AbortSignal,
): Promise<ApiResponse> {
  return new Promise((resolve, reject) => {
    let outgoing: http.ClientRequest | undefined;
    let timer: NodeJS.Timeout | undefined;

    const settle = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    };
    const stop = (error: Error) => {
      settle();
      reject(error);
      outgoing?.destroy();
    };
    const fail = (error: unknown) => stop(new TransportError(error));
    const abort = () => fail({ code: 'ABORT_ERR' });

    if (signal?.aborted) {
      abort();
      return;
    }

    try {
      outgoing = open(configuration, request, (response) => {
        const chunks: Buffer[] = [];
        let size = 0;

        response.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BODY_BYTES) {
            stop(new ResponseTooLargeError());
            return;
          }
          chunks.push(chunk);
        });
        response.on('error', fail);
        response.on('end', () => {
          settle();
          resolve({
            status: response.statusCode ?? 0,
            body: redact(decode(Buffer.concat(chunks)), configuration.token),
          });
        });
      });

      timer = setTimeout(() => fail({ code: 'ETIMEDOUT' }), configuration.timeoutSeconds * 1000);
      signal?.addEventListener('abort', abort);
      outgoing.on('error', fail);
      outgoing.end(request.body === undefined ? undefined : JSON.stringify(request.body));
    } catch (error) {
      // Invalid header values throw synchronously.
      fail(error);
    }
  });
}

/** Bytes which are not UTF-8 cannot be JSON: such a body is treated as an empty one. */
function decode(body: Buffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(body);
  } catch {
    return '';
  }
}

function open(
  { baseUrl, token }: Configuration,
  { method, path, body }: ApiRequest,
  onResponse: (response: http.IncomingMessage) => void,
): http.ClientRequest {
  const secure = baseUrl.protocol === 'https:';
  const headers: http.OutgoingHttpHeaders = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const options: https.RequestOptions = {
    method,
    headers,
    host: baseUrl.hostname.replace(/^\[|\]$/g, ''),
    port: baseUrl.port || (secure ? 443 : 80),
    path: `${baseUrl.pathname.replace(/\/+$/, '')}${path}`,
  };

  if (secure) {
    const agent = new https.Agent({ keepAlive: false });
    return https.request({ ...options, agent, rejectUnauthorized: true }, onResponse);
  }
  return http.request({ ...options, agent: new http.Agent({ keepAlive: false }) }, onResponse);
}
