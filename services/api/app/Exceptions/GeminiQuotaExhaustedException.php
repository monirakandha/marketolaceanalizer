<?php
namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

class GeminiQuotaExhaustedException extends Exception
{
    /**
     * Render the exception into an HTTP response.
     */
    public function render($request): JsonResponse
    {
        return response()->json([
            'provider' => 'gemini',
            'status' => 'UNAVAILABLE',
            'reason' => 'quota_exhausted',
            'message' => 'Gemini API free-tier quota exhausted.',
            'fallback' => 'LOCAL_MODE'
        ], 429);
    }
}
