import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountEditAbuseGuardService } from './account-edit-abuse-guard.service.js';
import { AccountService } from './account.service.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { ApiTokenAuthService } from './api-token-auth.service.js';
import { ApiTokenController } from './api-token.controller.js';
import { ApiTokenService } from './api-token.service.js';
import { AuthCleanupService } from './auth-cleanup.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthorizationRequestAbuseGuardService } from './authorization-request-abuse-guard.service.js';
import { AuthorizationRequestController } from './authorization-request.controller.js';
import { AuthorizationRequestService } from './authorization-request.service.js';
import { CookieSecureConfig } from './cookie-secure.config.js';
import { MailModule } from '../mail/mail.module.js';
import { AccountEditLockout } from './entities/account-edit-lockout.entity.js';
import { ApiToken } from './entities/api-token.entity.js';
import { AuthorizationRequest } from './entities/authorization-request.entity.js';
import { OrganizationMembership } from './entities/organization-membership.entity.js';
import { Organization } from './entities/organization.entity.js';
import { PasswordRecoveryRequest } from './entities/password-recovery-request.entity.js';
import { PasswordResetToken } from './entities/password-reset-token.entity.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { User } from './entities/user.entity.js';
import { PasswordRecoveryRequestedListener } from './events/password-recovery-requested.listener.js';
import { OrganizationController } from './organization.controller.js';
import { OrganizationService } from './organization.service.js';
import { PasswordRecoveryAbuseGuardService } from './password-recovery-abuse-guard.service.js';
import { PasswordResetService } from './password-reset.service.js';
import { SessionStatusService } from './session-status.service.js';
import { SessionService } from './session.service.js';
import { TokenService } from './token.service.js';
import { UserApprovalConfig } from './user-approval.config.js';
import { UserUpdateService } from './user-update.service.js';
import { API_TOKEN_LOOKUP } from '../core/api-token-lookup.js';
import { ORGANIZATION_MEMBERSHIP_LOOKUP } from '../core/organization-membership-lookup.js';
import { SESSION_LOOKUP } from '../core/session-lookup.js';

/**
 * The Auth module — always-on (imported directly into `AppModule`, not
 * lazy-loaded), per the issue's module classification. Exports `AuthService`
 * for other modules' direct-DI reads, per the hybrid inter-module
 * communication pattern (a module never writes to another module's tables;
 * reads happen only through the exported service). Also provides Core's
 * `SESSION_LOOKUP` port (implemented by `SessionService`, which itself stays
 * unexported) so the global `JwtGuard` can check every access token's
 * session without `core/` importing `auth/`. Likewise provides Core's
 * `API_TOKEN_LOOKUP` port (implemented by the unexported `ApiTokenAuthService`)
 * for the global `ApiTokenGuard`.
 *
 * Owns organizations: exports `OrganizationService` (the only way other
 * modules read memberships) and provides Core's
 * `ORGANIZATION_MEMBERSHIP_LOOKUP` port with it, so the global
 * `OwnerContextGuard` resolves the member's role without `core/` importing `auth/`.
 *
 * Provides the unexported `AuthCleanupService`, a cron job pruning stale auth rows. It needs
 * the global `SchedulerRegistry`, so `ScheduleModule.forRoot()` must be registered next to
 * this module (as `AppModule` does).
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      RefreshToken,
      PasswordResetToken,
      PasswordRecoveryRequest,
      AuthorizationRequest,
      AccountEditLockout,
      Organization,
      OrganizationMembership,
      ApiToken,
    ]),
    MailModule,
  ],
  controllers: [
    AuthController,
    AdminController,
    AuthorizationRequestController,
    OrganizationController,
    ApiTokenController,
  ],
  providers: [
    AuthService,
    AccountService,
    AccountEditAbuseGuardService,
    AdminService,
    ApiTokenService,
    ApiTokenAuthService,
    { provide: API_TOKEN_LOOKUP, useExisting: ApiTokenAuthService },
    AuthCleanupService,
    PasswordResetService,
    PasswordRecoveryAbuseGuardService,
    TokenService,
    UserUpdateService,
    AuthorizationRequestService,
    AuthorizationRequestAbuseGuardService,
    PasswordRecoveryRequestedListener,
    SessionService,
    SessionStatusService,
    { provide: SESSION_LOOKUP, useExisting: SessionService },
    OrganizationService,
    { provide: ORGANIZATION_MEMBERSHIP_LOOKUP, useExisting: OrganizationService },
    {
      provide: UserApprovalConfig,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): UserApprovalConfig =>
        UserApprovalConfig.fromConfigService(configService),
    },
    {
      provide: CookieSecureConfig,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): CookieSecureConfig =>
        CookieSecureConfig.fromConfigService(configService),
    },
  ],
  exports: [AuthService, SESSION_LOOKUP, API_TOKEN_LOOKUP, OrganizationService, ORGANIZATION_MEMBERSHIP_LOOKUP],
})
// NestJS module classes are intentionally empty; all behavior lives in @Module().
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class AuthModule {}
