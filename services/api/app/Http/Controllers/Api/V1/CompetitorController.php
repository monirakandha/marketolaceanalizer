<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Competitor;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class CompetitorController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $competitors = $request->user()->competitors()->with('products')->paginate(20);
        return response()->json($competitors);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'listing_id' => 'nullable|exists:listings,id',
            'marketplace' => 'required|string',
            'competitor_name' => 'nullable|string|max:255',
            'competitor_url' => 'nullable|url|max:2048',
        ]);
        $competitor = $request->user()->competitors()->create($validated);
        return response()->json($competitor, 201);
    }

    public function show(Competitor $competitor): JsonResponse
    {
        $competitor->load('products');
        return response()->json($competitor);
    }

    public function destroy(Competitor $competitor): JsonResponse
    {
        $competitor->delete();
        return response()->json(['message' => 'Competitor deleted']);
    }
}
