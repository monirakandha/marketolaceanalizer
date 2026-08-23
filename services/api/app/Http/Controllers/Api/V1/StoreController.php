<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class StoreController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $stores = $request->user()->stores()->with('marketplaceConnection')->get();
        return response()->json($stores);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'marketplace' => 'required|string|in:amazon,ebay,walmart,etsy,aliexpress,alibaba',
            'store_identifier' => 'nullable|string|max:255',
            'region' => 'nullable|string|max:10',
        ]);
        $store = $request->user()->stores()->create($validated);
        return response()->json($store, 201);
    }

    public function show(Store $store): JsonResponse
    {
        $store->load(['listings', 'marketplaceConnection']);
        return response()->json($store);
    }

    public function destroy(Store $store): JsonResponse
    {
        $store->delete();
        return response()->json(['message' => 'Store deleted']);
    }
}
