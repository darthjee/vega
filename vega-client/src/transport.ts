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
 * The timeout and the size limit of the configuration are enforced by the channel operations.
 *
 * @param {Configuration} configuration - server URL and token
 * @param {ApiRequest} request - method, path and body
 * @returns {Promise<ApiResponse>} status and redacted body, whatever the status
 * @throws {TransportError} when there is no complete answer
 */
export function send(configuration: Configuration, request: ApiRequest): Promise<ApiResponse> {
  return new Promise((resolve, reject) => {
    const fail = (error: unknown) => reject(new TransportError(error));

    try {
      const outgoing = open(configuration, request, (response) => {
        const chunks: Buffer[] = [];

        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('error', fail);
        response.on('end', () => resolve({
          status: response.statusCode ?? 0,
          body: redact(Buffer.concat(chunks).toString('utf8'), configuration.token),
        }));
      });

      outgoing.on('error', fail);
      outgoing.end(request.body === undefined ? undefined : JSON.stringify(request.body));
    } catch (error) {
      // Invalid header values throw synchronously.
      fail(error);
    }
  });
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
