<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Store;
use App\Models\SyncJob;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class SyncController extends Controller
{
    /**
     * Get the status of recent sync jobs.
     */
    public function index(Request $request): JsonResponse
    {
        $jobs = SyncJob::where('user_id', $request->user()->id)
            ->with('store')
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json($jobs);
    }

    /**
     * Trigger a manual sync for a specific store.
     */
    public function syncStore(Request $request, Store $store): JsonResponse
    {
        $this->authorize('update', $store);

        $validated = $request->validate([
            'type' => 'nullable|string|in:full_sync,listing_sync,keyword_sync,competitor_sync',
        ]);

        $type = $validated['type'] ?? 'full_sync';

        // Check if there is already a pending or running job for this store to prevent quota abuse
        $existingJob = SyncJob::where('store_id', $store->id)
            ->whereIn('status', ['pending', 'running'])
            ->first();

        if ($existingJob) {
            return response()->json([
                'message' => "A sync is already {$existingJob->status} for this store.",
                'job' => $existingJob
            ], 429);
        }

        $job = SyncJob::create([
            'user_id' => $request->user()->id,
            'store_id' => $store->id,
            'type' => $type,
            'status' => 'pending',
            'meta' => ['triggered_by' => 'manual'],
        ]);

        return response()->json([
            'message' => "Sync job queued successfully. It will be processed by the background scheduler.",
            'job' => $job
        ], 202);
    }

    /**
     * Schedule a recurring sync configuration (stub for saving to settings).
     */
    public function scheduleSync(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_id' => 'required|exists:stores,id',
            'frequency' => 'required|string|in:daily,weekly,monthly',
        ]);

        // Save schedule config to settings
        $request->user()->settings()->updateOrCreate(
            ['key' => "sync_schedule_{$validated['store_id']}"],
            ['value' => $validated['frequency']]
        );

        return response()->json(['message' => 'Sync schedule updated.']);
    }
}
