<?php

namespace Tent\Middlewares;

use Tent\Models\ProcessingRequest;

/**
 * Keeps requests carrying an `Authorization` header out of the cache.
 *
 * The cache key covers the `access_token` cookie only, and a cache hit skips the
 * backend, so a response served from the cache would ignore the credential and
 * outlive its revocation. Such a request is flagged with
 * {@see ProcessingRequest::skipCache()}: no cache read, write nor refresh. There
 * is deliberately no per-credential cache key.
 *
 * Only the presence of the header counts, whatever its name's casing: any
 * scheme, an empty value and merged duplicates all skip the cache. The value is
 * never read and nothing is ever logged. No header is added, removed or
 * rewritten, so the backend still receives the credential. Write invalidation is
 * not affected.
 *
 * Requires Tent 1.3.0 or later (`skipCache()`).
 *
 * It must be wired in `prependMiddlewares`, so that it runs before
 * `FileCacheMiddleware` reads the cache.
 *
 * ## Usage in configuration
 *
 * ```php
 * 'prependMiddlewares' => [
 *     ['class' => 'Tent\\Middlewares\\AuthorizationCacheGuardMiddleware']
 * ]
 * ```
 */
class AuthorizationCacheGuardMiddleware extends Middleware
{
    private const HEADER = 'authorization';

    /**
     * Builds the middleware from its configuration.
     *
     * @param array $attributes None is supported.
     * @return self The constructed middleware.
     */
    public static function build(array $attributes): self
    {
        return new self();
    }

    /**
     * Skips the cache when the request has an `Authorization` header.
     *
     * @param ProcessingRequest $request The incoming request.
     * @return ProcessingRequest The same request, headers untouched.
     */
    public function processRequest(ProcessingRequest $request): ProcessingRequest
    {
        if (array_key_exists(self::HEADER, array_change_key_case($request->headers(), CASE_LOWER))) {
            $request->skipCache();
        }

        return $request;
    }
}
