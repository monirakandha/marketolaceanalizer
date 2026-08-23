<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ProviderConnection;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ProviderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $providers = $request->user()->providerConnections()->get()->map(function ($p) {
            return [
                'id' => $p->id,
                'provider' => $p->provider,
                'status' => $p->status,
                'verified_at' => $p->verified_at,
                'has_key' => !empty($p->api_key_encrypted),
            ];
        });
        return response()->json($providers);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'provider' => 'required|string|in:gemini,google_ads',
            'api_key' => 'required|string',
            'config' => 'nullable|array',
        ]);

        $connection = $request->user()->providerConnections()->updateOrCreate(
            ['provider' => $validated['provider']],
            [
                'api_key_encrypted' => $validated['api_key'],
                'config' => $validated['config'] ?? null,
                'status' => 'active',
                'verified_at' => now(),
            ]
        );

        return response()->json(['id' => $connection->id, 'provider' => $connection->provider, 'status' => 'active'], 201);
    }

    public function destroy(ProviderConnection $provider): JsonResponse
    {
        $provider->delete();
        return response()->json(['message' => 'Provider disconnected']);
    }
}
