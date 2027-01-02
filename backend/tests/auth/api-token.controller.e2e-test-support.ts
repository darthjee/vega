import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createOrganization, registerAndLogin } from './organization.controller.e2e-test-support.js';
import { loginCookie } from './support/auth-requests.js';
import {
  buildAuthTestApp,
  type BuildAuthTestAppOptions,
  type BuildAuthTestAppResult,
} from './support/build-auth-test-app.js';
import { createInMemoryRepo } from './support/in-memory-repo.js';
import { ApiToken } from '../../src/auth/entities/api-token.entity.js';
import { OrgRole } from '../../src/core/org-role.js';

// Users logged in once per app. ALICE is the harness's default user; VADER is a global admin who is
// a member of no organization. The `org_*` users are members of ALICE_ORG with that role.
export const ALICE = 'darthjee';
export const BOB = 'bob';
export const VADER = 'vader';
export const ORG_OWNER = 'org_owner';
export const ORG_ADMIN = 'org_admin';
export const ORG_USER = 'org_user';

// Organizations created while building the app, in this order (in-memory ids start at 1).
export const ALICE_ORG = 1;
export const BOB_ORG = 2;

// One-time setup registers and logs in several users (bcrypt-heavy).
export const API_TOKEN_SETUP_TIMEOUT_MS = 90_000;

export const NEW_TOKEN = { label: 'agent', resourceType: 'channel', resourceId: 7 };

type Method = 'get' | 'post' | 'patch' | 'delete';

export interface ApiTokenTestContext {
  readonly app: INestApplication;
  readonly auth: BuildAuthTestAppResult;
  readonly tokens: ReturnType<typeof createInMemoryRepo<ApiToken>>;
  userId: (username: string) => number;
  send: (method: Method, path: string, username: string, body?: object) => request.Test;
}

/**
 * The collection URL of an owner context.
 * @param {number | null} orgId - The organization id, or `null` for the personal context.
 * @returns {string} `/api-tokens.json` or `/orgs/<orgId>/api-tokens.json`.
 */
export function collection(orgId: number | null): string {
  return `${orgId === null ? '' : `/orgs/${orgId}`}/api-tokens.json`;
}

/**
 * The URL of one token in an owner context.
 * @param {number | null} orgId - The organization id, or `null` for the personal context.
 * @param {number | string} id - The token id.
 * @returns {string} `/api-tokens/<id>.json`, prefixed by the organization when there is one.
 */
export function member(orgId: number | null, id: number | string): string {
  return `${orgId === null ? '' : `/orgs/${orgId}`}/api-tokens/${id}.json`;
}

/**
 * Registers the API token e2e lifecycle: one app per spec file (auth harness with the admin and
 * owner-context guards, over an in-memory token repo), with its users and organizations. Token rows
 * are cleared before each test. Must be called synchronously inside a `describe` body.
 * @param {BuildAuthTestAppOptions} options - Extra harness options (e.g. test-only controllers).
 * @returns {ApiTokenTestContext} The app, its repos and a logged-in request helper.
 */
export function useApiTokenTestApp(options: BuildAuthTestAppOptions = {}): ApiTokenTestContext {
  const tokens = createInMemoryRepo<ApiToken>();
  const cookies = new Map<string, string>();
  let auth: BuildAuthTestAppResult;

  const userId = (username: string): number => auth.userRepo.rows.find((user) => user.username === username)!.id;

  const send = (method: Method, path: string, username: string, body?: object): request.Test => {
    const test = request(auth.app.getHttpServer())[method](path).set('Cookie', [cookies.get(username)!]);

    return body === undefined ? test : test.send(body);
  };

  beforeAll(async () => {
    auth = await buildAuthTestApp({
      adminGuard: true,
      ownerContextGuard: true,
      ...options,
      repoOverrides: [[ApiToken, tokens], ...(options.repoOverrides ?? [])],
    });
    cookies.set(ALICE, await loginCookie(auth.app));

    for (const username of [BOB, VADER, ORG_OWNER, ORG_ADMIN, ORG_USER]) {
      cookies.set(username, await registerAndLogin(auth.app, username));
    }

    auth.userRepo.rows.find((user) => user.username === VADER)!.isAdmin = true;
    await createOrganization(auth.app, cookies.get(ALICE)!, { name: 'Alice Org' }).expect(201);
    await createOrganization(auth.app, cookies.get(BOB)!, { name: 'Bob Org' }).expect(201);

    ([[ORG_OWNER, OrgRole.OWNER], [ORG_ADMIN, OrgRole.ADMIN], [ORG_USER, OrgRole.USER]] as const).forEach(
      ([username, role], index) => {
        auth.membershipRepo.rows.push(
          auth.membershipRepo.create({ id: index + 100, organizationId: ALICE_ORG, userId: userId(username), role }),
        );
      },
    );
  }, API_TOKEN_SETUP_TIMEOUT_MS);

  beforeEach(() => {
    tokens.rows.splice(0, tokens.rows.length);
  });

  afterAll(async () => {
    await auth.app.close();
  });

  return {
    get app() {
      return auth.app;
    },
    get auth() {
      return auth;
    },
    tokens,
    userId,
    send,
  };
}
