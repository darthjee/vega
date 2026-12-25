<?php

namespace Tent\Middlewares\Tests;

use PHPUnit\Framework\TestCase;
use Tent\Log\Logger;
use Tent\Log\LoggerInstance;
use Tent\Middlewares\AuthorizationCacheGuardMiddleware;
use Tent\Models\ProcessingRequest;
use Tent\Tests\Support\RecordingLoggerInstance;
use Tent\Tests\Support\RequestFactory;

/**
 * Unit tests for AuthorizationCacheGuardMiddleware.
 *
 * Run via docker-compose:
 *   docker-compose run proxy_tests
 *
 * @SuppressWarnings(PHPMD.StaticAccess) build() is the factory contract used by
 *     Tent configurations.
 */
class AuthorizationCacheGuardMiddlewareTest extends TestCase
{
    private RecordingLoggerInstance $logger;

    protected function setUp(): void
    {
        $this->logger = new RecordingLoggerInstance();
        Logger::setInstance($this->logger);
    }

    protected function tearDown(): void
    {
        $this->assertSame([], $this->logger->messages(), 'the guard must never log');
        Logger::setInstance(new LoggerInstance());
    }

    /**
     * Runs the request side and asserts that no header changed.
     */
    private function process(array $headers): ProcessingRequest
    {
        $request = RequestFactory::request($headers);

        $result = AuthorizationCacheGuardMiddleware::build([])->processRequest($request);

        $this->assertSame($request, $result);
        $this->assertSame($headers, $result->headers());

        return $result;
    }

    public static function authorizedProvider(): array
    {
        return [
            'Bearer' => [['Authorization' => 'Bearer vga_secret']],
            'Basic' => [['Authorization' => 'Basic dXNlcjpwYXNz']],
            'lower case name' => [['authorization' => 'Bearer vga_secret']],
            'upper case name' => [['AUTHORIZATION' => 'Bearer vga_secret']],
            'mixed case name' => [['aUtHoRiZaTiOn' => 'Bearer vga_secret']],
            'empty value' => [['Authorization' => '']],
            'merged duplicates' => [['Authorization' => 'a, b']],
            'next to a cookie' => [['Cookie' => 'theme=dark', 'Authorization' => 'Bearer vga_secret']],
        ];
    }

    /**
     * @dataProvider authorizedProvider
     */
    public function testSkipsTheCacheForAnAuthorizationHeader(array $headers): void
    {
        $this->assertTrue($this->process($headers)->cacheSkipped());
    }

    public static function unauthorizedProvider(): array
    {
        return [
            'no header' => [[]],
            'cookie only' => [['Cookie' => 'access_token=anything']],
            'another proxy header' => [['Proxy-Authorization' => 'Basic dXNlcjpwYXNz']],
            'name in a value' => [['X-Note' => 'Authorization']],
        ];
    }

    /**
     * @dataProvider unauthorizedProvider
     */
    public function testLeavesTheCacheEnabledWithoutIt(array $headers): void
    {
        $this->assertFalse($this->process($headers)->cacheSkipped());
    }
}
