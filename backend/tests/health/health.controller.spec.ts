import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { CachePolicyInterceptor } from '../../src/core/cache-policy.interceptor.js';
import { LoggerService } from '../../src/core/logger.service.js';
import { APP_VERSION, readAppVersion } from '../../src/health/app-version.js';
import { HealthController } from '../../src/health/health.controller.js';
import { HealthService } from '../../src/health/health.service.js';

describe('HealthController', () => {
  let checkReadiness: jest.Mock;

  beforeEach(() => {
    checkReadiness = jest.fn();
  });

  const packageVersion = (JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8')) as {
    version: string;
  }).version;

  it('returns the liveness body built by the service', () => {
    const body = { status: 'ok', app: 'vega', version: '1.2.3' };
    const service = { liveness: () => body } as unknown as HealthService;

    expect(new HealthController(service).check()).toBe(body);
  });

  describe('HTTP routes', () => {
    let app: INestApplication;

    beforeAll(async () => {
      const moduleRef = await Test.createTestingModule({
        controllers: [HealthController],
        providers: [
          HealthService,
          { provide: APP_VERSION, useFactory: (): string => readAppVersion() },
          { provide: DataSource, useValue: {} },
          { provide: LoggerService, useValue: {} },
          { provide: APP_INTERCEPTOR, useClass: CachePolicyInterceptor },
        ],
      }).compile();
      app = moduleRef.createNestApplication();
      await app.init();
      jest
        .spyOn(app.get(HealthService), 'checkReadiness')
        .mockImplementation(() => checkReadiness() as ReturnType<HealthService['checkReadiness']>);
    });

    afterAll(async () => {
      await app.close();
    });

    describe('GET /health.json', () => {
      let response: request.Response;

      beforeEach(async () => {
        response = await request(app.getHttpServer()).get('/health.json').expect(200);
      });

      it('responds with the status, name and package.json version', () => {
        expect(response.body).toEqual({ status: 'ok', app: 'vega', version: packageVersion });
      });

      it('does not run the readiness checks', () => {
        expect(checkReadiness).not.toHaveBeenCalled();
      });

      it('sets X-Skip-Cache so Tent never caches the health check', () => {
        expect(response.headers['x-skip-cache']).toBe('true');
      });

      it('sets Cache-Control: no-store', () => {
        expect(response.headers['cache-control']).toBe('no-store');
      });
    });

    describe('GET /ready.json when every dependency is up', () => {
      let response: request.Response;

      beforeEach(async () => {
        checkReadiness.mockResolvedValue({ status: 'ok', checks: { database: 'up' } });
        response = await request(app.getHttpServer()).get('/ready.json');
      });

      it('responds 200', () => {
        expect(response.status).toBe(200);
      });

      it('returns the up body', () => {
        expect(response.body).toEqual({ status: 'ok', checks: { database: 'up' } });
      });

      it('sets X-Skip-Cache: true', () => {
        expect(response.headers['x-skip-cache']).toBe('true');
      });

      it('sets Cache-Control: no-store', () => {
        expect(response.headers['cache-control']).toBe('no-store');
      });
    });

    describe('GET /ready.json when the database is down', () => {
      let response: request.Response;

      beforeEach(async () => {
        checkReadiness.mockResolvedValue({ status: 'error', checks: { database: 'down' } });
        response = await request(app.getHttpServer()).get('/ready.json');
      });

      it('responds 503', () => {
        expect(response.status).toBe(503);
      });

      it('returns exactly the down body', () => {
        expect(response.body).toEqual({ status: 'error', checks: { database: 'down' } });
      });

      it('sets X-Skip-Cache: true', () => {
        expect(response.headers['x-skip-cache']).toBe('true');
      });

      it('sets Cache-Control: no-store', () => {
        expect(response.headers['cache-control']).toBe('no-store');
      });
    });
  });
});
