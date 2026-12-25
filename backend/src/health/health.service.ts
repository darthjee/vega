import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { APP_VERSION } from './app-version.js';
import { LoggerService } from '../core/logger.service.js';

/** State of one readiness dependency check. */
export type CheckState = 'up' | 'down';

/** Per-dependency readiness checks, keyed by dependency name. */
export interface ReadinessChecks {
  database: CheckState;
}

/**
 * Outcome of {@link HealthService.checkReadiness}: `status` is `'ok'` only
 * when every entry of `checks` is `'up'`. Never carries error details —
 * failures are logged instead.
 */
export interface ReadinessResult {
  status: 'ok' | 'error';
  checks: ReadinessChecks;
}

/** Body of the liveness probe. */
export interface LivenessResult {
  status: 'ok';
  app: 'vega';
  version: string;
}

/**
 * Logic behind `GET /health.json` and `GET /ready.json`, kept out of
 * `HealthController` so the controller stays thin. Liveness touches no
 * dependency. For readiness only the database is checked; SMTP is
 * deliberately not (a readiness probe must not flap on third-party
 * outages).
 */
@Injectable()
export class HealthService {
  private readonly dataSource: DataSource;
  private readonly logger: LoggerService;
  private readonly version: string;

  /**
   * @param {DataSource} dataSource - The TypeORM connection to probe.
   * @param {LoggerService} logger - The injected Core logger, used to record
   *   check failures without exposing them to the caller.
   * @param {string} version - The application version, read once at boot.
   */
  constructor(dataSource: DataSource, logger: LoggerService, @Inject(APP_VERSION) version: string) {
    this.dataSource = dataSource;
    this.logger = logger;
    this.version = version;
  }

  /**
   * Builds the liveness body.
   * @returns {LivenessResult} The status, application name and version.
   */
  liveness(): LivenessResult {
    return { status: 'ok', app: 'vega', version: this.version };
  }

  /**
   * Runs every readiness check and aggregates the overall status.
   * @returns {Promise<ReadinessResult>} `{ status: 'ok' }` when every check
   *   is up, `{ status: 'error' }` otherwise, alongside the per-check map.
   */
  async checkReadiness(): Promise<ReadinessResult> {
    const checks: ReadinessChecks = {
      database: await this.#checkDatabase(),
    };
    const allUp = Object.values(checks).every((state) => state === 'up');

    return { status: allUp ? 'ok' : 'error', checks };
  }

  async #checkDatabase(): Promise<CheckState> {
    try {
      await this.dataSource.query('SELECT 1');
      return 'up';
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      this.logger.error('readiness check failed', {
        context: 'HealthService',
        check: 'database',
        reason,
      });
      return 'down';
    }
  }
}
