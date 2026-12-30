# Graph Report - vega  (2026-12-30)

## Corpus Check
- Large corpus: 985 files · ~376,690 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 4464 nodes · 11733 edges · 203 communities (156 shown, 47 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 304 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Auth Service and Refresh Tokens
- Auth Module Wiring
- Authorization Requests
- Admin User Management
- Auth Controller
- Frontend App Header
- Proxy Access Token Cache Guard
- Role-Gated Page Specs
- Proxy Test Support
- Proxy Cache Invalidation Middleware
- Frontend Routing and Owner Context
- Owner Scope and Cache Decorators
- Owner Context Guard
- Todo E2E Tests
- Cache Invalidation Test Cases
- Backend Rule Wiring Tests
- Release Scripts
- Backend Package Dependencies
- Proxy Private Entry Removal
- CORS, Cookies and Origin Guard
- Todo Backend
- Todo Pages
- Private Cache GC Tests
- Frontend Login and Session
- API Token Controller
- Authorization Request Controllers
- Organizations and Roles
- Private Cache Integration Tests
- DTO Validation
- Mail Module
- Admin E2E Tests
- API Token E2E Tests
- Todo Frontend Controllers
- Pidgey Mail Delivery
- Frontend API Errors
- Logging and Recovery Listener
- Request Logging
- Private Cache GC Middleware
- Entry Resolution and Context Storage
- Backend Rule Leak Tests
- Standalone Vault Compose
- User Entity and Status
- API Token Scopes
- Mail Templates
- AdminUserEdit.jsx
- frontend/package.json
- ownerNotFound()
- installFakeWindow()
- LoginModalController
- route-discovery.ts
- compilerOptions
- contextHash()
- ApiToken
- ApiClient.js
- jwt.guard.spec.ts
- createdAtColumn()
- fake-query-runner.ts
- app.module.ts
- LoginModalEvents.js
- smoke_test.sh
- dependencies
- cache-invalidation.coverage.spec.ts
- useApiTokens.js
- AccountEditAbuseGuardService
- strict-validation.pipe.spec.ts
- mail.config.ts
- organization.controller.e2e-test-support.ts
- jobs
- AccountEditFormController
- CreateTokenForm.jsx
- cache-policy.interceptor.ts
- OwnerScope
- test-data-source.ts
- mail-service.ts
- authorization-request.controller.e2e-test-support.ts
- isSessionExpired()
- http-exception.filter.ts
- App.jsx
- AdminUsersController
- fieldValidators.js
- Tent\Models\Response
- ForwardedHostMiddlewareTest
- run
- install.sh
- AuthCleanupService
- auth-create-api-tokens.integration-spec.ts
- AdminUsersHelper.jsx
- SetClientIpMiddleware
- AccessTokenRequestHasherTest
- yarn_project
- InvalidationPathTest
- auth-cleanup.ts
- image
- LoginModalFormsHelper.jsx
- CachePolicy()
- args
- services
- AuthorizationRequestsHelper.jsx
- .cleanup()
- buildAuthTestApp()
- build_standalone.sh
- backend_integration
- tags
- services
- supertest
- engines
- TodoItemsHelperSpec.js
- jsx-loader.mjs
- frontend/eslint.config.mjs
- AdminController
- lib/release.sh
- release-image
- environment
- scripts
- owner-context.ts
- password-reset-service.ts
- UndeclaredOrgRoleController
- deploy_frontend.sh
- release_script_helper.bash
- workers
- DomainHashTest
- deploy.sh
- render.sh
- setup.bash
- helpers.ts
- AwaitingApproval.jsx
- auth.controller.user-status.e2e-spec.ts
- image.sh
- vega_app
- TokenListHelper.jsx
- OrganizationEditController
- nest-cli.json
- CreateApiTokenDto
- standalone_tests
- standalone_tests_bash32
- vega_tests
- resolutions
- 20260903120008-auth-create-authorization-requests.ts
- UpdateTodoItemDto
- release_standalone.sh
- release_standalone_assets.sh
- release_helper.bash
- dir
- vega_prod_app
- vega_proxy
- ScopeNamesLoader
- c8
- scripts
- ProtectedTestController
- base_build
- ignored_matches
- default
- jest.integration.config.mjs
- 20261018120013-auth-drop-sessions.ts
- 20261207120017-auth-create-password-recovery-requests.ts
- release_vega.sh
- copy_proxy_configuration
- coverage-final
- upload_extension
- upload_proxy_files
- base
- base_prod_build
- circleci
- vega_mysql
- vega_navi
- vega_phpmyadmin
- vite
- GcMiddlewareCases
- PlainBodyController
- release
- hashQuery.js
- warm_navi_cache.sh
- stub_library.sh
- environment
- jasmine
- bump_version.sh
- wake_navi.sh
- eslint-plugin-complexity@^1.0.2
- @types/express@^5.0.0
- @types/node@^22.9.0
- check_backend.sh
- check_cache.sh
- check_frontend.sh
- check_infra.sh
- check_proxy.sh
- entrypoint.sh

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 128 edges
2. `User` - 91 edges
3. `typeorm` - 87 edges
4. `react` - 72 edges
5. `renderedOutput()` - 58 edges
6. `LoggerService` - 54 edges
7. `UserStatus` - 48 edges
8. `@nestjs/config` - 45 edges
9. `supertest` - 44 edges
10. `RefreshToken` - 42 edges

## Surprising Connections (you probably didn't know these)
- `AuthStatus` --references--> `UserStatus`  [EXTRACTED]
  backend/src/auth/session-status.service.ts → backend/src/auth/entities/user.entity.ts
- `RouteCase` --references--> `OrgRole`  [EXTRACTED]
  backend/tests/todo/org-roles.e2e-spec.ts → backend/src/core/org-role.ts
- `Run` --references--> `OwnerContext`  [EXTRACTED]
  backend/tests/core/cache-invalidation.interceptor.spec.ts → backend/src/core/owner-context.ts
- `search()` --indirect_call--> `adminCookie()`  [INFERRED]
  backend/tests/auth/admin.controller.search.e2e-spec.ts → backend/tests/auth/support/admin-review.ts
- `remove()` --calls--> `matchesCondition()`  [EXTRACTED]
  backend/tests/todo/support/build-todo-test-app.ts → backend/tests/auth/support/in-memory-repo.ts

## Import Cycles
- None detected.

## Communities (203 total, 47 thin omitted)

### Community 0 - "Auth Service and Refresh Tokens"
Cohesion: 0.05
Nodes (36): AuthService, TAKEN_CODES, USER_DENIED_MESSAGE, RefreshToken, RevokedReason, UserRegisteredEvent, SessionService, anonymous() (+28 more)

### Community 1 - "Auth Module Wiring"
Cohesion: 0.05
Nodes (29): AUTH_CLEANUP_CRON_OFF, FINAL_AUTHORIZATION_REQUEST_STATUSES, Pruner, AuthModule, DEFAULT_AUTHORIZATION_REQUEST_CREATE_WINDOW_MS, AccountEditLockout, HashedTokenBase, PasswordRecoveryRequest (+21 more)

### Community 2 - "Authorization Requests"
Cohesion: 0.05
Nodes (29): AuthorizationRequestAbuseGuardService, CreatedAuthorizationRequest, OpenAuthorizationRequest, PollResult, AuthorizationRequestService, transitionRequest(), TransitionSet, compareOrDummy() (+21 more)

### Community 3 - "Admin User Management"
Cohesion: 0.07
Nodes (18): AdminService, CANNOT_DENY_SELF_MESSAGE, USER_NOT_PENDING_MESSAGE, assertAnyFieldPresent(), AdminUpdateUserDto, UserFieldChangesDto, User, PasswordResetService (+10 more)

### Community 4 - "Auth Controller"
Cohesion: 0.05
Nodes (16): AuthController, accessTokenCookieOptions(), clearSessionCookie(), respondWithSession(), serializeUser(), AuthorizationRequestController, CookieSecureConfig, LoginDto (+8 more)

### Community 6 - "Frontend App Header"
Cohesion: 0.08
Nodes (39): AwaitingApprovalGate(), ContextSwitcher(), currentHash(), Header(), HeaderHelper, renderAdminLink(), renderAuthLinks(), renderLoginLink() (+31 more)

### Community 7 - "Proxy Access Token Cache Guard"
Cohesion: 0.05
Nodes (8): AccessTokenCookie, AccessTokenRequestHasher, AccessTokenCacheGuardMiddleware, BuildTest, ClockTest, AccessTokenCacheGuardMiddlewareTest, AccessTokenCookieCases, JwtTestFactory

### Community 8 - "Role-Gated Page Specs"
Cohesion: 0.05
Nodes (39): FormFieldsHelper, PERMISSION_DENIED_MESSAGE, PermissionDenied(), COPY_STATUS, copySecret(), renderBlocked(), COPY_MESSAGES, SecretPanelHelper (+31 more)

### Community 9 - "Proxy Test Support"
Cohesion: 0.05
Nodes (10): AuthorizationCacheGuardMiddleware, DetectionTest, RejectionTest, ValueHandlingTest, ForwardedHostRuleTest, AuthorizationCacheGuardMiddlewareTest, AccessTokenCookieTestCase, {closure#1}() (+2 more)

### Community 10 - "Proxy Cache Invalidation Middleware"
Cohesion: 0.07
Nodes (11): CacheFolderWalker, InvalidationTargets, CacheInvalidateHeaderMiddleware, {closure#2}(), CacheFolderWalkerTest, {closure#1}(), {closure#2}(), InvalidationTargetsTest (+3 more)

### Community 11 - "Frontend Routing and Owner Context"
Cohesion: 0.07
Nodes (28): ContextSwitcherHelper, NEUTRAL_TITLE, ORGS_ERROR_MESSAGE, renderContextItem(), renderOrganizations(), contextPath(), hashPath(), isOrganization() (+20 more)

### Community 12 - "Owner Scope and Cache Decorators"
Cohesion: 0.06
Nodes (30): reflect-metadata@^0.2.2, CacheInvalidation, InvalidatesOwner(), INVALIDATION_KEY, InvalidationPathBuilder, NoCacheInvalidation(), CACHE_INVALIDATE_HEADER, CacheInvalidationInterceptor (+22 more)

### Community 13 - "Owner Context Guard"
Cohesion: 0.06
Nodes (24): buildJwtSignOptions(), DEFAULT_ACCESS_TOKEN_TTL_MS, AdminGuard, IS_ADMIN_ONLY_KEY, readBooleanMetadata(), LazyModuleLoaderService, MIN_ORG_ROLE_KEY, ORGANIZATION_MEMBERSHIP_LOOKUP (+16 more)

### Community 14 - "Todo E2E Tests"
Cohesion: 0.10
Nodes (44): withoutTimestamp(), Method, Prepared, ROLES, RouteCase, ADMIN, ALICE, ALICE_ORG (+36 more)

### Community 15 - "Cache Invalidation Test Cases"
Cohesion: 0.08
Nodes (13): BuildTest, LoggingTest, PathValidationTest, RequestHeaderTest, ResponseContractTest, {closure#1}(), {closure#2}(), {closure#3}() (+5 more)

### Community 16 - "Backend Rule Wiring Tests"
Cohesion: 0.07
Nodes (7): BuiltMiddlewaresTest, HandlerConfigTest, MatchersTest, {closure#1}(), ParityTest, BackendRuleLoader, BackendRuleWiringTestCase

### Community 17 - "Release Scripts"
Cohesion: 0.07
Nodes (48): argument_error(), parse_args(), args.sh script, usage(), bump_and_commit(), create_release_branch(), latest_version_tag(), next_release_version() (+40 more)

### Community 18 - "Backend Package Dependencies"
Cohesion: 0.05
Nodes (55): author, description, devDependencies, eslint@^8.0.1, eslint-config-standard@^17.0.0, @eslint/js@^8.0.0, eslint-plugin-import@^2.26.0, eslint-plugin-jsdoc@^62.7.1 (+47 more)

### Community 19 - "Proxy Private Entry Removal"
Cohesion: 0.08
Nodes (8): {closure#1}(), {closure#2}(), PrivateEntryRemover, PrivateEntryRemoverTest, AlreadyGoneSafeRemover, CacheFixtureBuilder, FailingSafeRemover, RecordingSafeRemover

### Community 20 - "CORS, Cookies and Origin Guard"
Cohesion: 0.07
Nodes (32): AppModule, hasHttpsProto(), isCookieSecure(), isLoopbackHost(), LOOPBACK_HOST, browserHost(), ALLOWED_PROTOCOLS, assertBareOrigin() (+24 more)

### Community 21 - "Todo Backend"
Cohesion: 0.07
Nodes (23): TodoItem, TodoList, TodoModule, serializeTodoItem(), serializeTodoList(), serializeTodoListDetail(), serializeTodoListSummary(), TodoItemResponse (+15 more)

### Community 22 - "Todo Pages"
Cohesion: 0.10
Nodes (29): listIdFrom(), roleGate(), buildShowHandlers(), buildTodoLoadEffect(), TodoLoader, TodoListFormHelper, useTodoStatus(), TODO_STATUS (+21 more)

### Community 23 - "Private Cache GC Tests"
Cohesion: 0.10
Nodes (8): BudgetTest, ExpiryTest, LockTest, OutputTest, SafetyTest, SchedulingTest, PrivateCacheGcTestCase, ThrowingSafeRemover

### Community 24 - "Frontend Login and Session"
Cohesion: 0.11
Nodes (16): AccountsClient, PUBLIC, AuthEvents, AuthSession, memoryStorage, AuthStatus, AwaitingApprovalController, CHECK_FAILED_MESSAGE (+8 more)

### Community 25 - "API Token Controller"
Cohesion: 0.11
Nodes (14): ApiTokenController, ApiTokenBaseResponse, ApiTokenResponse, CreatedApiTokenResponse, serializeApiToken(), serializeCreatedApiToken(), CurrentOwner, MinOrgRole() (+6 more)

### Community 26 - "Authorization Request Controllers"
Cohesion: 0.08
Nodes (14): AuthorizeAuthorizationRequestDto, CreateAuthorizationRequestDto, PollAuthorizationRequestDto, OrganizationController, OrganizationResponse, serializeOrganization(), AccessTokenPayload, InvalidatesPaths() (+6 more)

### Community 27 - "Organizations and Roles"
Cohesion: 0.10
Nodes (15): Organization, MembershipRole, OrganizationMembership, MemberOrganization, MembershipWithOrganization, OrganizationService, hasMinRole(), OrgRole (+7 more)

### Community 28 - "Private Cache Integration Tests"
Cohesion: 0.08
Nodes (5): CompositionTest, DeferralAndInvalidationTest, CachePolicyHeaders, FakeHttpClient, PrivateCacheInteractionTestCase

### Community 29 - "DTO Validation"
Cohesion: 0.09
Nodes (18): API_TOKEN_LABEL_MAX_LENGTH, API_TOKEN_RESOURCE_TYPE_MAX_LENGTH, ORGANIZATION_NAME_MAX_LENGTH, OrganizationNameDto, codePointLength(), MaxCodePoints(), NO_CONTROL_CHARACTERS, trimString() (+10 more)

### Community 30 - "Mail Module"
Cohesion: 0.09
Nodes (19): MailConfig, EmailMethod, createMailTransport(), TEMPLATES_DIR, MailService, SendEmailParams, SendEmailResult, SendEmailTemplateParams (+11 more)

### Community 31 - "Admin E2E Tests"
Cohesion: 0.13
Nodes (26): expectForbiddenForPendingTarget(), registerAndLogin(), approve(), deny(), GATE_401, NOT_PENDING, post(), userId() (+18 more)

### Community 32 - "API Token E2E Tests"
Cohesion: 0.12
Nodes (28): UNIFORM_403, UNIFORM_404, CONTEXTS, ALICE, ALICE_ORG, API_TOKEN_SETUP_TIMEOUT_MS, ApiTokenTestContext, BOB (+20 more)

### Community 33 - "Todo Frontend Controllers"
Cohesion: 0.09
Nodes (16): TodoClient, todoPath(), navigate(), dispatchTodoError(), fieldErrorsFromDetails(), LIST_HAS_ITEMS_MESSAGE, outcomeFor(), STATUS_OUTCOMES (+8 more)

### Community 34 - "Pidgey Mail Delivery"
Cohesion: 0.09
Nodes (25): pidgey-client@0.4.0, EmailMethodMessage, EmailMethodResult, MailTransporter, MailModule, PidgeyConfig, PidgeyEmailMethod, PidgeySendPayload (+17 more)

### Community 35 - "Frontend API Errors"
Cohesion: 0.13
Nodes (20): ApiError, CONTEXTS, CONTEXTS, FIELDS, CONTEXTS, TOKEN, ORG, ORG (+12 more)

### Community 36 - "Logging and Recovery Listener"
Cohesion: 0.09
Nodes (6): PasswordRecoveryRequestedEvent, PasswordRecoveryRequestedListener, LogContext, LoggerService, ThrowawayConsumer, ProbeController

### Community 37 - "Request Logging"
Cohesion: 0.09
Nodes (14): CONSOLE_WRITERS, LEVEL_RANK, LogLevel, LoggingModule, RequestContextMiddleware, RequestContext, RequestContextService, clearConsoleSpies() (+6 more)

### Community 38 - "Private Cache GC Middleware"
Cohesion: 0.08
Nodes (6): GcRunBudget, {closure#4}(), PrivateCacheGcMiddleware, GcRunBudgetTest, BuildTest, VanishingGcMiddleware

### Community 39 - "Entry Resolution and Context Storage"
Cohesion: 0.09
Nodes (17): ContextSwitcherController, forgetStaleContext(), buildOwnerContextValue(), OwnerContextProvider(), resolveRole(), buildContextStorage(), ContextStorage, isContextAwarePage() (+9 more)

### Community 40 - "Backend Rule Leak Tests"
Cohesion: 0.17
Nodes (4): AuthorizationBypassTest, CacheOptInTest, CallerIsolationTest, BackendRuleLeakTestCase

### Community 41 - "Standalone Vault Compose"
Cohesion: 0.06
Nodes (37): depends_on, environment, image, logging, restart, mysql, interval, retries (+29 more)

### Community 42 - "User Entity and Status"
Cohesion: 0.12
Nodes (12): SearchUsersDto, UserStatus, CATEGORY_CODES, ErrorCodes, hashToken(), sessionUuidOf(), INVALID, login() (+4 more)

### Community 43 - "API Token Scopes"
Cohesion: 0.10
Nodes (14): AdminOnly(), AllowApiToken(), CurrentApiToken, getCurrentApiToken(), RequestApiToken, express, Request, AdminGadgetsTestController (+6 more)

### Community 44 - "Mail Templates"
Cohesion: 0.10
Nodes (21): escapeHtml(), HTML_ESCAPES, interpolate(), RenderedTemplate, renderTemplate(), buildTemplateRegistry(), RawTemplate, readTemplateDir() (+13 more)

### Community 45 - "AdminUserEdit.jsx"
Cohesion: 0.14
Nodes (20): AccountEditFormHelper, PASSWORD_FIELDS, PROFILE_FIELDS, useAccountEditForm(), LEADING_PASSWORD_FIELDS, MyAccountHelper, INITIAL_FIELDS, MyAccount() (+12 more)

### Community 46 - "frontend/package.json"
Cohesion: 0.08
Nodes (32): author, description, devDependencies, babel-plugin-react-compiler@^1.0.0, @babel/preset-react@^7.28.5, c8@11.0.0, eslint@^9.39.1, @eslint/js@^9.39.2 (+24 more)

### Community 47 - "ownerNotFound()"
Cohesion: 0.11
Nodes (14): listAndOrganizationPaths(), organizationCreateInvalidation(), organizationMembershipInvalidation(), organizationRenameInvalidation(), ApiTokenGuard, MAX_ID, ownerNotFound(), MAX_ORG_ID (+6 more)

### Community 48 - "installFakeWindow()"
Cohesion: 0.17
Nodes (12): PermissionEvents, buildAuthEffect(), useAuthEffect(), buildForbiddenRefreshEffect(), unauthorized, installFakeWindow(), uninstallFakeWindow(), expectSessionExpired() (+4 more)

### Community 49 - "LoginModalController"
Cohesion: 0.13
Nodes (8): LoginModalController, AuthorizationRequestPoller, buildPollTick(), dispatchPollResult(), handlePollError(), buildPoller(), buildTick(), flushMicrotasks()

### Community 50 - "route-discovery.ts"
Cohesion: 0.13
Nodes (23): ALLOW_API_TOKEN_KEY, IS_PUBLIC_KEY, describeRoute(), invalidRoleDeclarations(), ROLES, undeclaredOwnerScopedWrites(), describeRoute(), FixtureDto (+15 more)

### Community 51 - "compilerOptions"
Cohesion: 0.06
Nodes (29): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, baseUrl (+21 more)

### Community 52 - "contextHash()"
Cohesion: 0.10
Nodes (25): renderBody(), renderNewButton(), renderTable(), renderActionError(), renderBody(), renderDeleteListButton(), renderList(), renderRenameLink() (+17 more)

### Community 53 - "ApiToken"
Cohesion: 0.10
Nodes (10): ApiTokenAuthService, API_TOKEN_PREFIX, CreatedApiToken, NewApiToken, ApiToken, API_TOKEN_LOOKUP, ApiTokenLookup, AuthenticatedApiToken (+2 more)

### Community 54 - "ApiClient.js"
Cohesion: 0.12
Nodes (16): ApiClient, buildApiError(), handleUnauthorized(), parseBody(), parseJson(), request(), sendJson(), sessionExpired() (+8 more)

### Community 55 - "jwt.guard.spec.ts"
Cohesion: 0.11
Nodes (13): JwtGuard, base64url(), buildGuard(), claims(), contextFor(), INVALID, LookupDouble, MISSING (+5 more)

### Community 56 - "createdAtColumn()"
Cohesion: 0.13
Nodes (10): AuthCreateUsers20260824120001, AuthCreateRefreshTokens20260824120002, AuthCreateSessions20260824120003, AuthCreatePasswordResetTokens20260901120005, AuthCreateAccountEditLockouts20260914120010, TodoCreateListsAndItems20261125120016, createdAtColumn(), idColumn() (+2 more)

### Community 57 - "fake-query-runner.ts"
Cohesion: 0.12
Nodes (11): AuthAddRefreshTokensRevokedReason20261018120012, AuthAddUsersStatus20261019120014, AuthCreateOrganizations20261107120015, AuthCreateApiTokens20261225120018, CHECKS, createdTable(), createdTables(), asQueryRunner() (+3 more)

### Community 58 - "app.module.ts"
Cohesion: 0.15
Nodes (8): APP_VERSION, readAppVersion(), HealthController, CheckState, HealthService, LivenessResult, ReadinessChecks, ReadinessResult

### Community 59 - "LoginModalEvents.js"
Cohesion: 0.18
Nodes (14): LoginModalEvents, buildDeviceCountdownEffect(), useDeviceCountdown(), buildLoginModalEffect(), useLoginModal(), INITIAL_FIELDS, LoginModal(), ModalRedirect() (+6 more)

### Community 60 - "smoke_test.sh"
Cohesion: 0.19
Nodes (26): boot_checks(), check_compose_up_args(), check_env_file(), check_env_files(), check_env_reference(), check_frontend(), check_offline_isolation(), check_secrets() (+18 more)

### Community 61 - "dependencies"
Cohesion: 0.08
Nodes (26): dependencies, bcryptjs@^2.4.3, class-transformer@^0.5.1, class-validator@^0.14.1, cookie-parser@^1.4.7, cron@4.4.0, deku-swarm@1.14.0, dotenv@^16.4.5 (+18 more)

### Community 62 - "cache-invalidation.coverage.spec.ts"
Cohesion: 0.12
Nodes (11): BareOwnerScopedController, DeclaredController, describeRoute(), isMembershipRoute(), MembershipController, misdeclaredMembershipWrites(), OwnerScopedMembersController, PlainWriteController (+3 more)

### Community 63 - "useApiTokens.js"
Cohesion: 0.15
Nodes (10): ApiTokensClient, API_TOKENS_STATUS, dispatchApiTokenError(), STATUS_OUTCOMES, ApiTokensLoader, recordCreatedToken(), RevocationController, revokeConfirmMessage() (+2 more)

### Community 64 - "AccountEditAbuseGuardService"
Cohesion: 0.14
Nodes (3): AccountEditAbuseGuardService, AccountService, UpdateAccountDto

### Community 65 - "strict-validation.pipe.spec.ts"
Cohesion: 0.10
Nodes (7): RequestBody, StrictValidationPipe, FilteredTestAppModule, NameDto, StrictController, UnvalidatedParentDto, ValidatedParentDto

### Community 66 - "mail.config.ts"
Cohesion: 0.16
Nodes (20): buildMailConfig(), buildTransportOptions(), collectInvalid(), collectMethodInvalid(), isKnownMethod(), isPositiveFinite(), parseOptionalNumber(), readTrimmed() (+12 more)

### Community 67 - "organization.controller.e2e-test-support.ts"
Cohesion: 0.23
Nodes (15): createOrganization(), MALFORMED_ORG_IDS, ORGANIZATION_KEYS, registerAndLogin(), renameOrganization(), SETUP_TIMEOUT_MS, showOrganization(), useOrganizationTestApp() (+7 more)

### Community 68 - "jobs"
Cohesion: 0.11
Nodes (24): jobs, release-standalone, release-standalone-assets, release-vega, standalone_tests, standalone_tests_bash32, image, machine (+16 more)

### Community 69 - "AccountEditFormController"
Cohesion: 0.14
Nodes (3): AccountEditFormController, MyAccountController, AdminUserEditController

### Community 70 - "CreateTokenForm.jsx"
Cohesion: 0.13
Nodes (10): CreateTokenController, CreateTokenForm(), EMPTY_FIELDS, CreateTokenSection(), CreateTokenFormHelper, CONTEXTS, render(), HANDLERS (+2 more)

### Community 71 - "cache-policy.interceptor.ts"
Cohesion: 0.16
Nodes (13): CACHE_ALLOW_HEADER, CacheClass, Never, Public, UserScoped, PUBLIC_MAX_AGE_SECONDS, SKIP_CACHE_HEADER, CACHE_CLASS_KEY (+5 more)

### Community 72 - "OwnerScope"
Cohesion: 0.18
Nodes (4): ApiTokenService, OwnerScope, ownerWhere(), TodoService

### Community 73 - "test-data-source.ts"
Cohesion: 0.11
Nodes (11): AppDataSource, dataSourceOptions, AuthAddUsersIsAdmin20260903120006, AuthAddAuthorizeLockoutColumns20260909120009, AuthAddRefreshTokensSession20261018120011, CONNECT_TIMEOUT_MS, ENTITIES, MigrationClass (+3 more)

### Community 74 - "mail-service.ts"
Cohesion: 0.17
Nodes (13): NativeEmailMethod, createMailMethods(), validMessage, buildMailService(), BuiltMailService, disabledConfig, enabledConfig, EntryPoint (+5 more)

### Community 75 - "authorization-request.controller.e2e-test-support.ts"
Cohesion: 0.16
Nodes (12): buildTestApp(), createAuthorizationRequest(), expectUniformCreateResponse(), fillCreateLimit(), login(), postMine(), TestAppContext, useTestApp() (+4 more)

### Community 76 - "isSessionExpired()"
Cohesion: 0.16
Nodes (9): isSessionExpired(), AuthorizationRequestsController, buildLoadEffect(), currentOptions(), IDLE, LOADING, loadResourceOptions(), useResourceOptions() (+1 more)

### Community 77 - "http-exception.filter.ts"
Cohesion: 0.13
Nodes (11): categoryCodeFor(), INTERNAL_ERROR_MESSAGE, clientErrorStatusOf(), ErrorPayload, ErrorResponseBody, HttpExceptionFilter, HttpExceptionResponse, StatusCarryingError (+3 more)

### Community 78 - "App.jsx"
Cohesion: 0.13
Nodes (14): App(), INITIAL_ROUTE, AppController, container, createAppElement(), renderApplication(), dependencies, bootstrap@^5.3.0 (+6 more)

### Community 79 - "AdminUsersController"
Cohesion: 0.16
Nodes (4): AdminClient, pickDefined(), AdminUsersController, DENY_CONFIRM_MESSAGE

### Community 80 - "fieldValidators.js"
Cohesion: 0.20
Nodes (16): EMAIL_PATTERN, MAX_ORGANIZATION_NAME_LENGTH, MAX_TEXT_LENGTH, MIN_PASSWORD_LENGTH, validateEmail(), validateOrganizationName(), validatePasswordConfirmation(), validatePasswordLength() (+8 more)

### Community 81 - "Tent\Models\Response"
Cohesion: 0.20
Nodes (4): CacheControlMiddleware, TestHeaderMiddleware, CacheControlMiddlewareTest, TestHeaderMiddlewareTest

### Community 83 - "run"
Cohesion: 0.12
Nodes (20): at, steps, paths, root, steps, steps, steps, command (+12 more)

### Community 84 - "install.sh"
Cohesion: 0.26
Nodes (18): check_dir(), check_installed_vault(), check_os(), check_path(), check_tools(), check_version(), download(), ensure_vault() (+10 more)

### Community 86 - "auth-create-api-tokens.integration-spec.ts"
Cohesion: 0.32
Nodes (9): ISSUED_AT, ColumnInfo, columnInfo(), indexNames(), insertUser(), tableNames(), createTestDataSource(), resetDatabase() (+1 more)

### Community 87 - "AdminUsersHelper.jsx"
Cohesion: 0.18
Nodes (9): AdminUsers(), INITIAL_ROW_RESULTS, INITIAL_USERS, AdminUsersHelper, renderRow(), renderRowResult(), renderUsersTable(), ApproveUserButton() (+1 more)

### Community 90 - "yarn_project"
Cohesion: 0.11
Nodes (18): yarn_project, script, step_name, upload_coverage, type, default, type, default (+10 more)

### Community 91 - "InvalidationPathTest"
Cohesion: 0.14
Nodes (3): InvalidationPath, InvalidationPathTest, CacheInvalidationPathCases

### Community 92 - "auth-cleanup.ts"
Cohesion: 0.21
Nodes (13): AUTH_CLEANUP_JOB_NAME, ago(), AuthCleanupHarness, buildAuthCleanupHarness(), DAY_MS, DeleteCall, DeleteRepoMock, deleteRepoMock() (+5 more)

### Community 93 - "image"
Cohesion: 0.12
Nodes (17): path, image, proxy_extension_tests, proxy_lint, upload_fe_files, docker, filters, steps (+9 more)

### Community 94 - "LoginModalFormsHelper.jsx"
Cohesion: 0.17
Nodes (11): DEVICE_PANEL_MESSAGES, FIELDS_BY_MODE, formatCountdown(), LoginModalFormsHelper, MODE_TABS, renderDevicePanel(), renderResultPanel(), SUBMIT_LABELS (+3 more)

### Community 95 - "CachePolicy()"
Cohesion: 0.20
Nodes (4): CachePolicy(), BareTestController, PolicyTestController, PublicOverrideController

### Community 96 - "args"
Cohesion: 0.16
Nodes (16): BASH_IMAGE, BATS_IMAGE, DOCKER_CLI_IMAGE, build, build, args, context, dockerfile (+8 more)

### Community 97 - "services"
Cohesion: 0.12
Nodes (15): services, vega_app, vega_fe, vega_mysql, vega_navi, vega_phpmyadmin, vega_prod_app, vega_proxy (+7 more)

### Community 98 - "AuthorizationRequestsHelper.jsx"
Cohesion: 0.23
Nodes (11): AuthorizationRequests(), buildLoadEffect(), INITIAL_REQUESTS, INITIAL_ROW_STATE, AuthorizationRequestsHelper, formatAge(), renderActions(), renderAuthorizeForm() (+3 more)

### Community 100 - "buildAuthTestApp()"
Cohesion: 0.17
Nodes (11): approvedPollCookie(), cookieOf(), loginCookieFor(), logoutCookie(), start(), ACCOUNT_CHANGE, CREDENTIALS, CROSS_SITE (+3 more)

### Community 101 - "build_standalone.sh"
Cohesion: 0.26
Nodes (12): backend_version(), base_version(), build_app_image(), build_standalone_target(), host_arch(), main(), read_entry(), save_tarballs() (+4 more)

### Community 102 - "backend_integration"
Cohesion: 0.13
Nodes (15): docker, environment, filters, requires, environment, MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD (+7 more)

### Community 103 - "tags"
Cohesion: 0.21
Nodes (15): filters, machine, requires, steps, filters, branches, tags, build-and-release (+7 more)

### Community 104 - "services"
Cohesion: 0.13
Nodes (14): env_file, image, links, command, image, volumes, command, image (+6 more)

### Community 105 - "supertest"
Cohesion: 0.33
Nodes (9): recover(), recover(), flushDeferred(), captureRecoveryToken(), requestRecovery(), resetPassword(), setUserStatus(), @nestjs/event-emitter (+1 more)

### Community 106 - "engines"
Cohesion: 0.14
Nodes (13): engines, eslint, eslint-8, eslint-9, lizard, markdownlint, pmd, exclude_paths (+5 more)

### Community 107 - "TodoItemsHelperSpec.js"
Cohesion: 0.21
Nodes (11): renderDeleteButton(), renderDescription(), renderDone(), renderEditButton(), renderEditor(), renderItem(), TodoItemsHelper, ALL (+3 more)

### Community 108 - "jsx-loader.mjs"
Cohesion: 0.24
Nodes (8): @babel/core@^7.28.5, FRONTEND_ROOT, IMAGE_EXTENSIONS, load(), loadJsx(), readSource(), shimImportMetaEnv(), @babel/core

### Community 109 - "frontend/eslint.config.mjs"
Cohesion: 0.19
Nodes (7): codacyRuleStubs, eslint-plugin-jasmine@^4.1.3, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.0.1, eslint-plugin-jasmine, eslint-plugin-react, eslint-plugin-react-hooks

### Community 111 - "lib/release.sh"
Cohesion: 0.22
Nodes (8): check_release_tag(), existing_digest(), is_digest(), pushed_digest(), read_digest(), release.sh script, stamped_version(), write_digest()

### Community 112 - "release-image"
Cohesion: 0.15
Nodes (13): type, release-image, parameters, image, suffix, filters, machine, matrix (+5 more)

### Community 113 - "environment"
Cohesion: 0.22
Nodes (13): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, PMA_HOST, PMA_PORT, vega_mysql_test, environment (+5 more)

### Community 114 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, coverage, lint, lint_fix, migration:revert, migration:run, server (+4 more)

### Community 115 - "owner-context.ts"
Cohesion: 0.26
Nodes (7): getCurrentOwner(), ownerRole(), OwnerSqlWhere, ownerSqlWhere(), OwnerWhere, ORGANIZATION, PERSONAL

### Community 116 - "password-reset-service.ts"
Cohesion: 0.44
Nodes (7): deniedUserRow(), pendingUserRow(), userRow(), buildPasswordResetService(), defaultMocks(), fakeConfigService(), PasswordResetServiceHarness

### Community 118 - "deploy_frontend.sh"
Cohesion: 0.42
Nodes (10): remote_temp_dir(), run_build(), run_copy_files(), run_generate_folder(), run_generate_ssh_key_file(), run_link(), run_release(), run_upload() (+2 more)

### Community 119 - "release_script_helper.bash"
Cohesion: 0.20
Nodes (3): release_script_helper.bash script, setup(), write_repository()

### Community 120 - "workers"
Cohesion: 0.18
Nodes (10): failure, threshold, include, web, port, workers, max-retries, quantity (+2 more)

### Community 122 - "deploy.sh"
Cohesion: 0.36
Nodes (8): check_deployment_status(), checkLastVersion(), force_deploy(), run_deploy(), deploy.sh script, update_deploy_branch(), watch_deployment(), watch_last_deployment()

### Community 123 - "render.sh"
Cohesion: 0.31
Nodes (9): deploy(), deployment(), deployment_status(), get_env_vars(), last_deployment(), request(), service_id(), services() (+1 more)

### Community 124 - "setup.bash"
Cohesion: 0.22
Nodes (4): assert_calls(), setup.bash script, refute_calls(), stub_calls()

### Community 125 - "helpers.ts"
Cohesion: 0.29
Nodes (3): AuthSeedDemoUser20260824120004, AuthPromoteDemoUserAdmin20260903120007, skipInProduction()

### Community 126 - "AwaitingApproval.jsx"
Cohesion: 0.38
Nodes (4): AwaitingApproval(), AwaitingApprovalHelper, buildWindowFocusEffect(), useWindowFocusRecheck()

### Community 127 - "auth.controller.user-status.e2e-spec.ts"
Cohesion: 0.31
Nodes (6): cookieOf(), expiredCookie(), INVALID, USER_KEYS, userRow(), winningPoll()

### Community 128 - "image.sh"
Cohesion: 0.53
Nodes (8): build(), build_args(), image_version(), push(), setup_qemu(), image.sh script, skip_if_not_tag(), skip_if_unchanged()

### Community 129 - "vega_app"
Cohesion: 0.22
Nodes (9): vega_app, command, container_name, depends_on, env_file, environment, image, links (+1 more)

### Community 130 - "TokenListHelper.jsx"
Cohesion: 0.36
Nodes (6): scopeText(), formatDate(), renderRevoke(), renderTable(), REGISTRY, TOKEN

### Community 132 - "nest-cli.json"
Cohesion: 0.25
Nodes (7): collection, compilerOptions, assets, deleteOutDir, tsConfigPath, $schema, sourceRoot

### Community 134 - "standalone_tests"
Cohesion: 0.25
Nodes (8): standalone_tests, command, entrypoint, init, network_mode, profiles, volumes, working_dir

### Community 135 - "standalone_tests_bash32"
Cohesion: 0.25
Nodes (8): standalone_tests_bash32, command, entrypoint, init, network_mode, profiles, volumes, working_dir

### Community 136 - "vega_tests"
Cohesion: 0.25
Nodes (8): vega_tests, container_name, depends_on, env_file, environment, image, links, volumes

### Community 137 - "resolutions"
Cohesion: 0.29
Nodes (7): resolutions, body-parser, file-type, lodash, multer, qs, uuid

### Community 138 - "20260903120008-auth-create-authorization-requests.ts"
Cohesion: 0.33
Nodes (4): AuthCreateAuthorizationRequests20260903120008, COLUMNS, createIndexes(), STATUS_ENUM

### Community 140 - "release_standalone.sh"
Cohesion: 0.52
Nodes (6): main(), move_floating_tags(), push_standalone(), save_release_tarballs(), release_standalone.sh script, smoke_test_release()

### Community 141 - "release_standalone_assets.sh"
Cohesion: 0.48
Nodes (5): ensure_release(), main(), release_standalone_assets.sh script, stage_assets(), stamp_digest()

### Community 142 - "release_helper.bash"
Cohesion: 0.38
Nodes (4): release_helper.bash script, refute_publish(), refute_tag_created(), stub_calls()

### Community 144 - "dir"
Cohesion: 0.29
Nodes (7): commands, setup_project, enum, type, dir, parameters, steps

### Community 145 - "vega_prod_app"
Cohesion: 0.29
Nodes (7): vega_prod_app, container_name, depends_on, env_file, environment, image, links

### Community 146 - "vega_proxy"
Cohesion: 0.29
Nodes (7): vega_proxy, container_name, depends_on, env_file, image, links, volumes

### Community 147 - "ScopeNamesLoader"
Cohesion: 0.38
Nodes (3): ScopeNamesLoader, CONTEXTS, TOKENS

### Community 148 - "c8"
Cohesion: 0.29
Nodes (7): c8, all, check-coverage, exclude, extension, include, reporter

### Community 149 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, coverage, lint, lint_fix, server, test

### Community 151 - "base_build"
Cohesion: 0.33
Nodes (6): command, env_file, image, links, volumes, base_build

### Community 152 - "ignored_matches"
Cohesion: 0.33
Nodes (5): match, name, secret, ignored_matches, version

### Community 153 - "default"
Cohesion: 0.33
Nodes (5): clients, default, base_url, timeout, namespace

### Community 157 - "release_vega.sh"
Cohesion: 0.60
Nodes (3): main(), push_arch(), release_vega.sh script

### Community 158 - "copy_proxy_configuration"
Cohesion: 0.40
Nodes (5): docker, requires, steps, working_directory, copy_proxy_configuration

### Community 159 - "coverage-final"
Cohesion: 0.40
Nodes (5): docker, filters, requires, steps, coverage-final

### Community 160 - "upload_extension"
Cohesion: 0.40
Nodes (5): upload_extension, docker, requires, steps, working_directory

### Community 161 - "upload_proxy_files"
Cohesion: 0.40
Nodes (5): upload_proxy_files, docker, requires, steps, working_directory

### Community 162 - "base"
Cohesion: 0.40
Nodes (5): env_file, image, links, volumes, base

### Community 163 - "base_prod_build"
Cohesion: 0.40
Nodes (5): command, env_file, image, links, base_prod_build

### Community 164 - "circleci"
Cohesion: 0.40
Nodes (5): entrypoint, image, volumes, working_dir, circleci

### Community 165 - "vega_mysql"
Cohesion: 0.40
Nodes (5): vega_mysql, container_name, env_file, image, volumes

### Community 166 - "vega_navi"
Cohesion: 0.40
Nodes (5): vega_navi, command, environment, image, volumes

### Community 167 - "vega_phpmyadmin"
Cohesion: 0.40
Nodes (5): vega_phpmyadmin, container_name, depends_on, image, links

### Community 168 - "vite"
Cohesion: 0.40
Nodes (4): vite@^7.3.2, @vitejs/plugin-react@^5.1.1, vite, @vitejs/plugin-react

### Community 171 - "release"
Cohesion: 0.50
Nodes (4): release, docker, requires, steps

### Community 173 - "warm_navi_cache.sh"
Cohesion: 0.83
Nodes (3): push_config(), warm_navi_cache.sh script, start_engine()

### Community 176 - "environment"
Cohesion: 0.67
Nodes (3): GH_SHA256, GH_VERSION, environment

### Community 177 - "jasmine"
Cohesion: 0.67
Nodes (3): jasmine, spec_dir, spec_files

## Knowledge Gaps
- **4 isolated node(s):** `Public`, `UserScoped`, `Never`, `../widget/widget.module.js`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1176 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **47 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Frontend App Header` to `Role-Gated Page Specs`, `Frontend Routing and Owner Context`, `Todo Pages`, `Entry Resolution and Context Storage`, `AdminUserEdit.jsx`, `frontend/package.json`, `installFakeWindow()`, `LoginModalEvents.js`, `useApiTokens.js`, `CreateTokenForm.jsx`, `isSessionExpired()`, `App.jsx`, `AdminUsersHelper.jsx`, `LoginModalFormsHelper.jsx`, `AuthorizationRequestsHelper.jsx`, `TodoItemsHelperSpec.js`, `AwaitingApproval.jsx`?**
  _High betweenness centrality (0.190) - this node is a cross-community bridge._
- **What connects `Public`, `UserScoped`, `Never` to the rest of the system?**
  _4 weakly-connected nodes found - possible missing edges._
- **Should `Auth Service and Refresh Tokens` be split into smaller, more focused modules?**
  _Cohesion score 0.05103324348607367 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/common` connect `Admin User Management` to `Auth Service and Refresh Tokens`, `Auth Module Wiring`, `Authorization Requests`, `Auth Controller`, `Owner Scope and Cache Decorators`, `Owner Context Guard`, `Todo E2E Tests`, `Backend Package Dependencies`, `CORS, Cookies and Origin Guard`, `Todo Backend`, `API Token Controller`, `Authorization Request Controllers`, `Organizations and Roles`, `Mail Module`, `Admin E2E Tests`, `API Token E2E Tests`, `Pidgey Mail Delivery`, `Logging and Recovery Listener`, `Request Logging`, `API Token Scopes`, `ownerNotFound()`, `route-discovery.ts`, `ApiToken`, `jwt.guard.spec.ts`, `app.module.ts`, `dependencies`, `cache-invalidation.coverage.spec.ts`, `strict-validation.pipe.spec.ts`, `organization.controller.e2e-test-support.ts`, `cache-policy.interceptor.ts`, `authorization-request.controller.e2e-test-support.ts`, `http-exception.filter.ts`, `buildAuthTestApp()`, `supertest`, `owner-context.ts`, `password-reset-service.ts`?**
  _High betweenness centrality (0.158) - this node is a cross-community bridge._
- **Should `Auth Module Wiring` be split into smaller, more focused modules?**
  _Cohesion score 0.050156739811912224 - nodes in this community are weakly interconnected._
- **Why does `eslint-plugin-import` connect `Backend Package Dependencies` to `frontend/eslint.config.mjs`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Should `Authorization Requests` be split into smaller, more focused modules?**
  _Cohesion score 0.049521203830369356 - nodes in this community are weakly interconnected._