# Wire it into both backend rules
Add `['class' => 'Tent\\Middlewares\\ForwardedHostMiddleware']` as the first entry of `prependMiddlewares` in both rule files, keeping every existing middleware, and describe it in each file's header comment. The two files stay identical apart from the host.

Update the wiring specs for the new first entry: the configured `prependMiddlewares` (`HandlerConfigTest`) and the built order, where it comes before `RenameHeaderMiddleware` (`BuiltMiddlewaresTest`). `ParityTest` needs no change.

Add an integration spec, run for dev and prod, that loads the shipped rule with `FakeHttpClient` (through `BackendRuleLoader`, garbage collection probability `0.0`, a temporary cache folder) and asserts the headers the upstream receives for the four cases:

| Request headers | Expected upstream headers |
| --- | --- |
| `Host: pub.test` | `Host: <upstream>`, `X-Forwarded-Host: pub.test` |
| `host: pub.test` | same as above |
| `host: pub.test`, `X-Forwarded-Host: localhost` | same as above |
| `Host: pub.test`, `x-forwarded-host: localhost` | same as above |

In each case assert that no other casing of either header remains. The upstream is `http://backend:8080` in dev and `BackendRuleLoader::BACKEND_HOST` in prod. `BackendRuleLeakTestCase` is a model for the setup and teardown.

Relies on: [application.md forwarded host](../../../specs/standalone-distribution/application.md#forwarded-host)

## Files to Change
- `proxy/dev_configuration/rules/backend.php` — wire the middleware.
- `proxy/prod_configuration/rules/backend.php` — wire the middleware.
- `proxy/extension/tests/rules/backend_rule_wiring/HandlerConfigTest.php` — new expected entry.
- `proxy/extension/tests/rules/backend_rule_wiring/BuiltMiddlewaresTest.php` — new expected order.
- `proxy/extension/tests/integration/ForwardedHostRuleTest.php` — new spec.
