<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * SecurityHeadersMiddleware
 *
 * Adds HTTP security headers to every response.
 * Designed to work safely with:
 *  - The React SPA (same domain or sub-domain)
 *  - The browser extension (chrome-extension:// / moz-extension://)
 *  - Sanctum cookie-based authentication
 *  - cPanel shared hosting (Apache with .htaccess)
 *
 * Do NOT set headers that would break extension OAuth callbacks.
 */
class SecurityHeadersMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        // ─── Content-Security-Policy ───────────────────────────────────────
        // API-only backend: block all document-loading directives.
        // The SPA and extension do NOT render through this backend.
        // 'none' for everything except self for scripts (Sanctum cookie endpoint).
        $response->headers->set(
            'Content-Security-Policy',
            "default-src 'none'; script-src 'none'; object-src 'none'; frame-ancestors 'none'"
        );

        // ─── X-Content-Type-Options ────────────────────────────────────────
        // Prevent MIME-type sniffing on API JSON responses.
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        // ─── X-Frame-Options ──────────────────────────────────────────────
        // API responses should never be embedded in frames.
        $response->headers->set('X-Frame-Options', 'DENY');

        // ─── Referrer-Policy ──────────────────────────────────────────────
        // Do not leak the API URL in Referer headers to third-party services.
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');

        // ─── Permissions-Policy ───────────────────────────────────────────
        // Deny access to browser features the API backend never uses.
        $response->headers->set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

        // ─── Strict-Transport-Security (HSTS) ─────────────────────────────
        // Only set HSTS on production HTTPS environments.
        // Never set on HTTP or local dev (would break future HTTP access).
        if ($this->isHttps($request)) {
            $response->headers->set(
                'Strict-Transport-Security',
                'max-age=31536000; includeSubDomains'
            );
        }

        // ─── Remove server fingerprinting headers ─────────────────────────
        // Apache may already strip these, but belt-and-suspenders.
        $response->headers->remove('X-Powered-By');
        $response->headers->remove('Server');

        return $response;
    }

    /**
     * Detect whether the current request is over HTTPS.
     * Handles cPanel reverse-proxy setups where X-Forwarded-Proto is set.
     */
    private function isHttps(Request $request): bool
    {
        if ($request->isSecure()) {
            return true;
        }

        // cPanel / proxy forwarded HTTPS detection
        if ($request->header('X-Forwarded-Proto') === 'https') {
            return true;
        }

        return app()->environment('production') && str_starts_with(config('app.url', ''), 'https://');
    }
}
