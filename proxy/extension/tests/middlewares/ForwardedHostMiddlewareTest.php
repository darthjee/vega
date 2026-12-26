<?php

namespace Tent\Middlewares\Tests;

use PHPUnit\Framework\TestCase;
use Tent\Middlewares\ForwardedHostMiddleware;
use Tent\Tests\Support\RequestFactory;

/**
 * Unit tests for ForwardedHostMiddleware.
 *
 * Run via docker-compose:
 *   docker-compose run proxy_tests
 */
class ForwardedHostMiddlewareTest extends TestCase
{
    /**
     * @return array<string, array{string}> Casings of `X-Forwarded-Host`.
     */
    public static function forwardedHostNames(): array
    {
        return [
            'lower' => ['x-forwarded-host'],
            'upper' => ['X-FORWARDED-HOST'],
            'canonical' => ['X-Forwarded-Host'],
            'mixed' => ['x-FoRwArDeD-hOsT'],
        ];
    }

    /**
     * @return array<string, array{string}> Casings of `Host`.
     */
    public static function hostNames(): array
    {
        return [
            'lower' => ['host'],
            'upper' => ['HOST'],
            'canonical' => ['Host'],
            'mixed' => ['hOsT'],
        ];
    }

    /**
     * @dataProvider forwardedHostNames
     */
    public function testRemovesAClientForwardedHost(string $name): void
    {
        $this->assertSame(
            ['Host' => 'pub.test'],
            $this->process(['Host' => 'pub.test', $name => 'localhost'])
        );
    }

    public function testRemovesSeveralCasingsOfForwardedHost(): void
    {
        $this->assertSame(
            ['Host' => 'pub.test'],
            $this->process([
                'x-forwarded-host' => 'one.test',
                'Host' => 'pub.test',
                'X-Forwarded-Host' => 'two.test',
                'X-FORWARDED-HOST' => 'three.test',
            ])
        );
    }

    /**
     * @dataProvider hostNames
     */
    public function testNamesTheHostHeaderCanonically(string $name): void
    {
        $this->assertSame(['Host' => 'pub.test'], $this->process([$name => 'pub.test']));
    }

    public function testKeepsTheExactHostWhenItComesFirst(): void
    {
        $this->assertSame(
            ['Host' => 'exact.test'],
            $this->process(['Host' => 'exact.test', 'host' => 'lower.test', 'HOST' => 'upper.test'])
        );
    }

    public function testKeepsTheExactHostWhenItComesLast(): void
    {
        $this->assertSame(
            ['Host' => 'exact.test'],
            $this->process(['host' => 'lower.test', 'HOST' => 'upper.test', 'Host' => 'exact.test'])
        );
    }

    public function testKeepsTheFirstCasingWithoutAnExactHost(): void
    {
        $this->assertSame(
            ['Host' => 'lower.test'],
            $this->process(['host' => 'lower.test', 'HOST' => 'upper.test'])
        );
        $this->assertSame(
            ['Host' => 'upper.test'],
            $this->process(['HOST' => 'upper.test', 'host' => 'lower.test'])
        );
    }

    public function testAddsNoHostWhenThereIsNone(): void
    {
        $this->assertSame(
            ['Accept' => '*/*'],
            $this->process(['Accept' => '*/*', 'x-forwarded-host' => 'localhost'])
        );
    }

    public function testKeepsAnEmptyHost(): void
    {
        $this->assertSame(['Host' => ''], $this->process(['host' => '']));
    }

    public function testLeavesEveryOtherHeaderUntouched(): void
    {
        $headers = [
            'Host' => 'pub.test',
            'X-Forwarded-Proto' => 'https',
            'x-forwarded-proto' => 'http',
            'X_Forwarded_Host' => 'localhost',
            'X-Forwarded-Host-Extra' => 'localhost',
            'X-Forwarded-For' => '203.0.113.7',
            'Cookie' => 'access_token=abc',
            '123' => 'numeric',
        ];

        $this->assertSame($headers, $this->process($headers));
    }

    /**
     * @SuppressWarnings(PHPMD.StaticAccess) build() is the static factory
     *     contract mandated by the Tent middleware framework.
     */
    public function testBuildReturnsUsableInstance(): void
    {
        $middleware = ForwardedHostMiddleware::build([]);

        $result = $middleware->processRequest(RequestFactory::request(['host' => 'pub.test']));

        $this->assertSame(['Host' => 'pub.test'], $result->headers());
    }

    private function process(array $headers): array
    {
        return (new ForwardedHostMiddleware())
            ->processRequest(RequestFactory::request($headers))
            ->headers();
    }
}
