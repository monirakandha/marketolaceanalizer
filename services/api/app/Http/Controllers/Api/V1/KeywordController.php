<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Keyword;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class KeywordController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $keywords = $request->user()->keywords()
            ->with('metrics')
            ->when($request->marketplace, fn($q, $m) => $q->where('marketplace', $m))
            ->orderBy('created_at', 'desc')
            ->paginate(50);
        return response()->json($keywords);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'keyword' => 'required|string|max:500',
            'marketplace' => 'nullable|string',
            'language' => 'nullable|string|max:5',
            'country' => 'nullable|string|max:2',
        ]);
        $keyword = $request->user()->keywords()->firstOrCreate(
            ['keyword' => $validated['keyword'], 'marketplace' => $validated['marketplace'] ?? null],
            $validated
        );
        return response()->json($keyword, 201);
    }

    public function bulkStore(Request $request): JsonResponse
    {
        $validated = $request->validate(['keywords' => 'required|array|max:100', 'keywords.*' => 'string|max:500', 'marketplace' => 'nullable|string']);
        $created = [];
        foreach ($validated['keywords'] as $kw) {
            $created[] = $request->user()->keywords()->firstOrCreate(
                ['keyword' => $kw, 'marketplace' => $validated['marketplace'] ?? null],
                ['keyword' => $kw, 'marketplace' => $validated['marketplace'] ?? null]
            );
        }
        return response()->json(['created' => count($created), 'keywords' => $created], 201);
    }

    /**
     * Proxies keyword research to Google Ads Server-Side.
     * Keeps Developer Tokens completely hidden from the extension.
     */
    public function research(Request $request, \App\Services\GoogleAds\GoogleAdsService $googleAds): JsonResponse
    {
        $validated = $request->validate([
            'keyword' => 'required|string|max:200'
        ]);

        if (!$googleAds->isConfigured()) {
            return response()->json(['error' => 'Google Ads integration is not configured on the server.'], 503);
        }

        try {
            $ideas = $googleAds->getKeywordIdeas($validated['keyword']);
            return response()->json(['keyword' => $validated['keyword'], 'ideas' => $ideas]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function destroy(Keyword $keyword): JsonResponse
    {
        $keyword->delete();
        return response()->json(['message' => 'Keyword deleted']);
    }
}
