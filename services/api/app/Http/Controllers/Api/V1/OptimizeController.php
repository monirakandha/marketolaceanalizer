<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\Gemini\GeminiService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class OptimizeController extends Controller
{
    public function optimize(Request $request, GeminiService $gemini): JsonResponse
    {
        $validated = $request->validate([
            'listing' => 'required|array',
            'listing.title' => 'required|string',
            'listing.description' => 'nullable|string',
            'listing.price' => 'nullable|numeric',
            'listing.brand' => 'nullable|string',
            'marketplace' => 'required|string',
        ]);

        if (!$gemini->isAvailable() && !$request->hasHeader('X-Gemini-Api-Key')) {
            return response()->json(['error' => 'AI service not configured. Set GEMINI_API_KEY in backend .env or provide X-Gemini-Api-Key header.'], 503);
        }

        $byok = $request->header('X-Gemini-Api-Key');
        $result = $gemini->optimizeListing($validated['listing'], $validated['marketplace'], $byok);
        return response()->json($result);
    }

    public function generateTitle(Request $request, GeminiService $gemini): JsonResponse
    {
        $validated = $request->validate([
            'listing' => 'required|array',
            'marketplace' => 'required|string',
            'keywords' => 'nullable|array',
        ]);
        
        $byok = $request->header('X-Gemini-Api-Key');
        
        $title = $gemini->generateTitle($validated['listing'], $validated['marketplace'], $validated['keywords'] ?? [], $byok);
        return response()->json(['title' => $title]);
    }

    public function generateDescription(Request $request, GeminiService $gemini): JsonResponse
    {
        $validated = $request->validate([
            'listing' => 'required|array',
            'marketplace' => 'required|string',
            'keywords' => 'nullable|array',
        ]);
        
        $byok = $request->header('X-Gemini-Api-Key');
        
        $desc = $gemini->generateDescription($validated['listing'], $validated['marketplace'], $validated['keywords'] ?? [], $byok);
        return response()->json(['description' => $desc]);
    }
}
