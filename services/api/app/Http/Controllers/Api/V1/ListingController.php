<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\ListingSnapshot;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ListingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $listings = $request->user()->listings()
            ->when($request->marketplace, fn($q, $m) => $q->where('marketplace', $m))
            ->orderBy('updated_at', 'desc')
            ->paginate(20);
        return response()->json($listings);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'marketplace' => 'required|string|in:Amazon,eBay,Walmart,Etsy,AliExpress,Alibaba',
            'title' => 'required|string|max:500',
            'description' => 'nullable|string',
            'price' => 'nullable|numeric|min:0',
            'currency' => 'nullable|string|max:3',
            'url' => 'nullable|url|max:2048',
            'image_url' => 'nullable|url|max:2048',
            'brand' => 'nullable|string|max:255',
            'rating' => 'nullable|numeric|min:0|max:5',
            'review_count' => 'nullable|integer|min:0',
            'attributes' => 'nullable|array',
            'bullet_points' => 'nullable|array',
        ]);

        $listing = $request->user()->listings()->create($validated);

        // Create initial snapshot
        ListingSnapshot::create([
            'listing_id' => $listing->id,
            'data' => $validated,
            'source' => $request->input('source', 'extension'),
        ]);

        return response()->json($listing, 201);
    }

    public function show(Request $request, Listing $listing): JsonResponse
    {
        $this->authorize('view', $listing);
        $listing->load(['snapshots', 'analyses', 'seoScores']);
        return response()->json($listing);
    }

    public function update(Request $request, Listing $listing): JsonResponse
    {
        $this->authorize('update', $listing);
        $listing->update($request->validated());
        return response()->json($listing);
    }

    public function destroy(Request $request, Listing $listing): JsonResponse
    {
        $this->authorize('delete', $listing);
        $listing->delete();
        return response()->json(['message' => 'Listing deleted']);
    }
}
