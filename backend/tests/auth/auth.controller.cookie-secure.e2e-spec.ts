import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAs } from './support/auth-requests.js';
import { buildAuthTestApp, type BuildAuthTestAppResult } from './support/build-auth-test-app.js';

describe('access_token cookie Secure attribute (e2e)', () => {
  let context: BuildAuthTestAppResult;
  let app: INestApplication;

  async function start(setting?: string): Promise<void> {
    const configOverrides: Record<string, string> = setting ? { VEGA_COOKIE_SECURE: setting } : {};

    context = await buildAuthTestApp({ configOverrides });
    app = context.app;
  }

  afterEach(async () => {
    await app.close();
  });

  function cookieOf(response: request.Response): string {
    return response.headers['set-cookie'][0];
  }

  async function loginCookieFor(host: string): Promise<string> {
    return cookieOf(await loginAs(app).set('X-Forwarded-Host', host).expect(201));
  }

  async function approvedPollCookie(host: string): Promise<string> {
    const created = await request(app.getHttpServer())
      .post('/auth/authorization-requests.json')
      .send({ username: 'darthjee' })
      .expect(201);
    context.authorizationRequestRepo.rows.find((row) => row.uuid === created.body.uuid)!.status = 'approved';

    const response = await request(app.getHttpServer())
      .post(`/auth/authorization-requests/${created.body.uuid}/poll.json`)
      .set('X-Forwarded-Host', host)
      .send({ pollToken: created.body.pollToken })
      .expect(201);

    return cookieOf(response);
  }

  async function logoutCookie(host: string): Promise<string> {
    const login = await loginAs(app).expect(201);
    const response = await request(app.getHttpServer())
      .delete('/auth/logoff.json')
      .set('X-Forwarded-Host', host)
      .send({ refreshToken: login.body.refreshToken })
      .expect(204);

    return cookieOf(response);
  }

  const flows: Array<[string, (host: string) => Promise<string>]> = [
    ['login', loginCookieFor],
    ['approved device-authorization poll', approvedPollCookie],
    ['logout', logoutCookie],
  ];

  describe.each(flows)('%s', (_name, cookieFor) => {
    it.each([
      ['loopback', 'localhost:3000', false],
      ['loopback', 'vega.example.com', true],
      ['false', 'vega.example.com', false],
    ])('with %s on %s sends Secure: %s', async (setting, host, secure) => {
      await start(setting);

      const cookie = await cookieFor(host);

      expect(cookie.includes('; Secure')).toBe(secure);
      expect(cookie).toContain('; HttpOnly');
      expect(cookie).toContain('; SameSite=Strict');
    });
  });

  it('keeps Secure when clearing the cookie with the variable unset', async () => {
    await start();

    const cookie = await logoutCookie('localhost:3000');

    expect(cookie).toMatch(/^access_token=;/);
    expect(cookie).toContain('; Secure');
    expect(cookie).toContain('; HttpOnly');
    expect(cookie).toContain('; SameSite=Strict');
  });
});
