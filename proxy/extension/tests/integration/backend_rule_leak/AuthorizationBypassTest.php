<?php

namespace Tent\Integration\Tests\BackendRuleLeak;

use Tent\Tests\Support\BackendRuleLeakTestCase;
use Tent\Tests\Support\BackendRuleLoader;

/**
 * Runs each shipped backend rule against a fake backend, to prove that a request
 * with an `Authorization` header neither reads nor writes the cache, while write
 * invalidation still happens.
 *
 * Run via docker-compose:
 *   docker-compose run proxy_tests
 *
 * @SuppressWarnings(PHPMD.StaticAccess) The rule loader is static.
 */
class AuthorizationBypassTest extends BackendRuleLeakTestCase
{
    private const SECRET = 'vga_do_not_log_this_secret';

    private const AUTHORIZATION = ['Authorization' => 'Bearer ' . self::SECRET];

    protected function tearDown(): void
    {
        foreach ($this->logger->messages() as $message) {
            $this->assertStringNotContainsString(self::SECRET, $message);
        }

        parent::tearDown();
    }

    /**
     * @return array<string, array{string, bool}> Every configuration, with and without a valid cookie.
     */
    public static function callerProvider(): array
    {
        $cases = [];

        foreach (BackendRuleLoader::configurations() as $name => [$configuration]) {
            $cases["$name, no cookie"] = [$configuration, false];
            $cases["$name, valid cookie"] = [$configuration, true];
        }

        return $cases;
    }

    /**
     * @dataProvider callerProvider
     */
    public function testASeededEntryIsNeitherReadNorChanged(string $configuration, bool $withCookie): void
    {
        $this->useConfiguration($configuration);
        $token = self::token(1);
        $cookie = $withCookie ? self::cookie($token) : [];
        $key = $withCookie ? self::privateKey($token) : self::sharedKey();

        $this->handle($cookie);
        $this->cache->addFile("orgs.json/GET/$key.body.dat", 'cached');
        $before = $this->cache->files();

        // The seeded entry is one the rule reads without the header.
        $this->assertSame('cached', $this->handle($cookie)->body());

        $headers = $cookie + self::AUTHORIZATION;

        foreach ([$this->handle($headers), $this->handle($headers)] as $response) {
            $this->assertSame(self::bodyFor($headers), $response->body());
        }

        $this->assertUpstreamRequests(3);
        $this->assertSame($before, $this->cache->files());
    }

    /**
     * @dataProvider callerProvider
     */
    public function testAnEmptyCacheIsNotWritten(string $configuration, bool $withCookie): void
    {
        $this->useConfiguration($configuration);
        $headers = ($withCookie ? self::cookie(self::token(1)) : []) + self::AUTHORIZATION;

        $this->handle($headers);
        $this->handle($headers);

        $this->assertUpstreamRequests(2);
        $this->assertSame([], $this->cache->files());
    }

    /**
     * @dataProvider callerProvider
     */
    public function testTheSameRequestWithoutTheHeaderIsStillCached(string $configuration, bool $withCookie): void
    {
        $this->useConfiguration($configuration);
        $token = self::token(1);
        $cookie = $withCookie ? self::cookie($token) : [];

        $this->handle($cookie);
        $this->handle($cookie);

        $this->assertUpstreamRequests(1);
        $this->assertCachedFiles(
            self::entryFiles($withCookie ? self::privateKey($token) : self::sharedKey())
        );
    }

    /**
     * `/orgs/1.json` is cleared by the cleanup of the write path, and `/todo.json`
     * only by the backend's `X-Cache-Invalidate`.
     *
     * @dataProvider callerProvider
     */
    public function testAWriteWithTheHeaderStillInvalidates(string $configuration, bool $withCookie): void
    {
        $this->useConfiguration($configuration);
        $cookie = $withCookie ? self::cookie(self::token(1)) : [];

        foreach (['/orgs/1.json', '/todo.json'] as $path) {
            $this->handle($cookie, 'GET', $path);
        }

        $this->assertNotSame([], $this->cache->files());

        $this->upstreamHeaders = ['X-Skip-Cache: true', 'X-Cache-Invalidate: /todo.json'];
        $response = $this->handle($cookie + self::AUTHORIZATION, 'PATCH', '/orgs/1.json');

        $this->assertSame(['X-Skip-Cache: true'], $response->headers());
        $this->assertSame([], $this->cache->files());
    }

    private function useConfiguration(string $configuration): void
    {
        $this->handler = $this->loadHandler($configuration);
    }
}
