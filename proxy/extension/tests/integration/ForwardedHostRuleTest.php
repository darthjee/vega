<?php

namespace Tent\Integration\Tests;

use PHPUnit\Framework\TestCase;
use Tent\Configuration;
use Tent\Log\Logger;
use Tent\Log\LoggerInstance;
use Tent\Tests\Support\BackendRuleLoader;
use Tent\Tests\Support\CacheFixtureBuilder;
use Tent\Tests\Support\FakeHttpClient;
use Tent\Tests\Support\RecordingLoggerInstance;
use Tent\Tests\Support\RequestFactory;

/**
 * The host headers the upstream receives through the shipped backend rules,
 * after both the extension and Tent's own header rename.
 *
 * Run via docker-compose:
 *   docker-compose run proxy_tests
 *
 * @SuppressWarnings(PHPMD.StaticAccess) The rule loader and Tent's logger are static.
 */
class ForwardedHostRuleTest extends TestCase
{
    private const UPSTREAMS = [
        BackendRuleLoader::DEV => 'backend:8080',
        BackendRuleLoader::PROD => 'upstream.test:8080',
    ];

    private const CLIENT_HEADERS = [
        'canonical Host' => ['Host' => 'pub.test'],
        'lower-case host' => ['host' => 'pub.test'],
        'lower-case host, spoofed' => ['host' => 'pub.test', 'X-Forwarded-Host' => 'localhost'],
        'spoofed in another casing' => ['Host' => 'pub.test', 'x-forwarded-host' => 'localhost'],
    ];

    private CacheFixtureBuilder $cache;

    protected function setUp(): void
    {
        $this->cache = new CacheFixtureBuilder();
        Logger::setInstance(new RecordingLoggerInstance());
    }

    protected function tearDown(): void
    {
        Logger::setInstance(new LoggerInstance());
        Configuration::reset();
        $this->cache->cleanup();
    }

    /**
     * @return array<string, array{string, array}> Every case, for every configuration.
     */
    public static function cases(): array
    {
        $cases = [];

        foreach (array_keys(self::UPSTREAMS) as $configuration) {
            foreach (self::CLIENT_HEADERS as $name => $headers) {
                $cases["$configuration: $name"] = [$configuration, $headers];
            }
        }

        return $cases;
    }

    /**
     * @dataProvider cases
     */
    public function testTheUpstreamReceivesOneTrustworthyHost(string $configuration, array $headers): void
    {
        $upstream = new FakeHttpClient();
        $rule = BackendRuleLoader::load($configuration, $this->cache->location(), $upstream, gcProbability: 0.0);

        $rule->handler()->handleRequest(
            RequestFactory::request($headers + ['X-Forwarded-Proto' => 'https'], 'GET', '/orgs.json')
        );

        $this->assertCount(1, $upstream->requests());
        $received = $upstream->requests()[0]['headers'];
        $hostHeaders = array_filter(
            $received,
            static fn(string $name): bool => in_array(strtolower($name), ['host', 'x-forwarded-host'], true),
            ARRAY_FILTER_USE_KEY
        );
        ksort($hostHeaders);

        $this->assertSame(
            ['Host' => self::UPSTREAMS[$configuration], 'X-Forwarded-Host' => 'pub.test'],
            $hostHeaders
        );
        $this->assertSame('https', $received['X-Forwarded-Proto']);
    }
}
