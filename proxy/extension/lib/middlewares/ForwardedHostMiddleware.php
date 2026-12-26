<?php

namespace Tent\Middlewares;

use Tent\Models\ProcessingRequest;

/**
 * Normalizes `Host` and `X-Forwarded-Host` before Tent's `default_proxy` renames
 * one into the other, so the backend receives one trustworthy browser-facing
 * host.
 *
 * Tent renames only the exact `Host` name to `X-Forwarded-Host`: a `host` header
 * in another casing would reach the backend unrenamed, and a client's own
 * `X-Forwarded-Host` could get through beside, or instead of, Tent's value.
 *
 * Names are compared case-insensitively:
 *
 * - every `X-Forwarded-Host` header is removed, whoever sent it (a proxy in
 *   front of Tent included);
 * - every casing of `Host` is collapsed into a single header named `Host`, with
 *   the value of the exact `Host` if present, otherwise of the first casing
 *   found. A request without any gets none.
 *
 * Every other header, `X-Forwarded-Proto` and `X_Forwarded_Host` included, is
 * left as received. Nothing is logged.
 *
 * It must be wired in `prependMiddlewares`, so that it runs before the header
 * rename.
 *
 * ## Usage in configuration
 *
 * ```php
 * 'prependMiddlewares' => [
 *     ['class' => 'Tent\\Middlewares\\ForwardedHostMiddleware']
 * ]
 * ```
 */
class ForwardedHostMiddleware extends Middleware
{
    private const HOST = 'Host';

    private const FORWARDED_HOST = 'x-forwarded-host';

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
     * Removes any client `X-Forwarded-Host` and leaves at most one `Host`.
     *
     * @param ProcessingRequest $request The incoming request.
     * @return ProcessingRequest The same request, with normalized headers.
     */
    public function processRequest(ProcessingRequest $request): ProcessingRequest
    {
        $headers = $request->headers();
        $hosts = [];

        foreach ($headers as $name => $value) {
            // PHP turns numeric header names into integer keys.
            $name = (string) $name;

            if (strcasecmp($name, self::FORWARDED_HOST) === 0) {
                $request->removeHeader($name);
            } elseif (strcasecmp($name, self::HOST) === 0) {
                $hosts[$name] = $value;
            }
        }

        if ($hosts === []) {
            return $request;
        }

        $host = $hosts[self::HOST] ?? reset($hosts);

        foreach (array_keys($hosts) as $name) {
            if ($name !== self::HOST) {
                $request->removeHeader($name);
            }
        }

        $request->setHeader(self::HOST, $host);

        return $request;
    }
}
