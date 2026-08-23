<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\PriceObservation;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class PricingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $observations = PriceObservation::whereHas('listing', fn($q) => $q->where('user_id', $request->user()->id))
            ->orderBy('observed_at', 'desc')
            ->paginate(50);
        return response()->json($observations);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'listing_id' => 'required|exists:listings,id',
            'price' => 'required|numeric|min:0',
            'currency' => 'nullable|string|max:3',
            'source' => 'nullable|string',
        ]);
        $validated['observed_at'] = now();
        $obs = PriceObservation::create($validated);
        return response()->json($obs, 201);
    }
}
