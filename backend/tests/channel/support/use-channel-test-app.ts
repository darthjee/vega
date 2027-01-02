import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import request from 'supertest';
import { ChannelModule } from '../../../src/channel/channel.module.js';
import { ChannelMessage } from '../../../src/channel/entities/channel-message.entity.js';
import { Channel } from '../../../src/channel/entities/channel.entity.js';
import { RequestContextMiddleware } from '../../../src/core/request-context.middleware.js';
import {
  type ApiTokenTestContext,
  collection,
  useApiTokenTestApp,
} from '../../auth/api-token.controller.e2e-test-support.js';
import { createInMemoryRepo } from '../../auth/support/in-memory-repo.js';

export { ALICE, ALICE_ORG, BOB, ORG_OWNER, VADER, member } from '../../auth/api-token.controller.e2e-test-support.js';

type Method = 'get' | 'post' | 'patch';

// Applies the global access log as `AppModule` does, so log capture covers it.
@Module({})
class AccessLogTestModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('{*splat}');
  }
}

export interface ChannelTestContext extends ApiTokenTestContext {
  readonly channels: ReturnType<typeof createInMemoryRepo<Channel>>;
  readonly messages: ReturnType<typeof createInMemoryRepo<ChannelMessage>>;
  post: (id: number | string, token: string, body?: object) => request.Test;
  anonymous: (method: Method, path: string, body?: object) => request.Test;
  bearer: (method: Method, path: string, token: string, body?: object) => request.Test;
  createChannel: (username: string, name?: string) => Promise<number>;
  issueToken: (
    username: string,
    resourceId: number,
    options?: { orgId?: number; resourceType?: string },
  ) => Promise<{ id: number; token: string }>;
}

/**
 * The URL of one channel.
 * @param {number | string} id - The channel id.
 * @returns {string} `/channels/<id>.json`.
 */
export function channelPath(id: number | string): string {
  return `/channels/${id}.json`;
}

/**
 * The URL of a channel's messages.
 * @param {number | string} id - The channel id.
 * @returns {string} `/channels/<id>/messages.json`.
 */
export function messagesPath(id: number | string): string {
  return `/channels/${id}/messages.json`;
}

// The two repos of the module, with a `transaction` handing out both (and the `Repository` methods
// that sequence allocation needs). Not a real transaction: see the MySQL integration spec.
function createChannelRepos(): Pick<ChannelTestContext, 'channels' | 'messages'> {
  const channels = createInMemoryRepo<Channel>();
  const messages = createInMemoryRepo<ChannelMessage>();
  const channelRepo = {
    ...channels,
    increment: async ({ id }: { id: number }, field: 'lastSequence', by: number): Promise<void> => {
      channels.rows.filter((row) => row.id === id).forEach((row) => {
        row[field] += by;
      });
    },
    findOneByOrFail: async (where: Partial<Channel>): Promise<Channel> => (await channels.findOneBy(where)) as Channel,
  };

  messages.manager.transaction = async <R>(
    callback: (manager: { getRepository: (entity?: unknown) => unknown }) => Promise<R>,
  ): Promise<R> => callback({ getRepository: (entity) => (entity === Channel ? channelRepo : messages) });

  return { channels, messages };
}

/**
 * A response body without its `timestamp`, to compare error answers.
 * @param {request.Response} response - The error response.
 * @returns {object} The remaining body.
 */
export function withoutTimestamp(response: request.Response): object {
  const { timestamp, ...rest } = response.body as { timestamp: string };

  expect(timestamp).toEqual(expect.any(String));
  return rest;
}

/**
 * The API-token e2e app (users, organizations, token routes) plus `ApiTokenGuard`, the access log
 * and `ChannelModule` over in-memory repos. Channels and tokens are cleared before each test. Must
 * be called synchronously inside a `describe` body.
 * @returns {ChannelTestContext} The app and its request helpers.
 */
export function useChannelTestApp(): ChannelTestContext {
  const { channels, messages } = createChannelRepos();
  const ctx = useApiTokenTestApp({
    apiTokenGuard: true,
    imports: [ChannelModule, AccessLogTestModule],
    repoOverrides: [
      [Channel, channels],
      [ChannelMessage, messages],
    ],
  });

  beforeEach(() => {
    channels.rows.splice(0, channels.rows.length);
    messages.rows.splice(0, messages.rows.length);
  });

  const withBody = (test: request.Test, body?: object): request.Test => (body === undefined ? test : test.send(body));

  const anonymous = (method: Method, path: string, body?: object): request.Test =>
    withBody(request(ctx.app.getHttpServer())[method](path), body);

  const bearer = (method: Method, path: string, token: string, body?: object): request.Test =>
    anonymous(method, path, body).set('Authorization', `Bearer ${token}`);

  const post: ChannelTestContext['post'] = (id, token, body = { author: 'agent', content: 'hello' }) =>
    bearer('post', messagesPath(id), token, body);

  const createChannel = async (username: string, name = 'deploys'): Promise<number> => {
    const response = await ctx.send('post', '/channels.json', username, { name }).expect(201);

    return (response.body as { id: number }).id;
  };

  const issueToken: ChannelTestContext['issueToken'] = async (username, resourceId, options = {}) => {
    const { orgId = null, resourceType = 'channel' } = options;
    const response = await ctx
      .send('post', collection(orgId), username, { label: 'agent', resourceType, resourceId })
      .expect(201);

    return response.body as { id: number; token: string };
  };

  return Object.defineProperties(
    { channels, messages, post, anonymous, bearer, createChannel, issueToken },
    Object.getOwnPropertyDescriptors({
      get app() {
        return ctx.app;
      },
      get auth() {
        return ctx.auth;
      },
      tokens: ctx.tokens,
      userId: ctx.userId,
      send: ctx.send,
    }),
  ) as unknown as ChannelTestContext;
}
