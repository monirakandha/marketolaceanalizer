<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Analysis;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AnalysisController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $analyses = Analysis::where('user_id', $request->user()->id)
            ->with('listing:id,title,marketplace')
            ->orderBy('created_at', 'desc')
            ->paginate(20);
        return response()->json($analyses);
    }

    public function show(Analysis $analysis): JsonResponse
    {
        $analysis->load(['listing', 'recommendations']);
        return response()->json($analysis);
    }

    public function store(Request $request, \App\Services\Seo\SeoEngineService $seoEngine): JsonResponse
    {
        $validated = $request->validate([
            'listing_id' => 'required|exists:listings,id',
            'marketplace' => 'required|string',
            // Data to be analyzed
            'listing_data' => 'required|array', 
        ]);

        $listing = Listing::findOrFail($validated['listing_id']);
        
        $this->authorize('view', $listing); // ensure user owns listing

        // Run the fast, synchronous SEO engine
        $result = $seoEngine->analyzeListing($listing, $validated['listing_data']);

        // Persist analysis record
        $analysis = Analysis::create([
            'listing_id' => $listing->id,
            'user_id' => $request->user()->id,
            'marketplace' => $validated['marketplace'],
            'overall_score' => $result['overall_score'],
            'scores' => $result['scores'],
            'findings' => $result['findings'],
            'status' => 'completed',
        ]);

        return response()->json([
            'message' => 'Analysis completed successfully',
            'analysis' => $analysis
        ], 201);
    }
}

