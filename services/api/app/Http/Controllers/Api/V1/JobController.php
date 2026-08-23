<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SyncJob;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class JobController extends Controller
{
    /**
     * Polling endpoint for long-running background operations.
     * Replaces the need for real-time WebSockets.
     */
    public function show(Request $request, $jobId): JsonResponse
    {
        $job = SyncJob::where('user_id', $request->user()->id)
            ->findOrFail($jobId);

        return response()->json([
            'jobId' => $job->id,
            'status' => strtoupper($job->status), // PENDING, RUNNING, COMPLETED, FAILED
            'type' => $job->type,
            'result' => $job->status === 'completed' ? ($job->meta['result'] ?? null) : null,
            'error' => $job->status === 'failed' ? $job->error_message : null,
            'created_at' => $job->created_at,
            'completed_at' => $job->completed_at,
        ]);
    }
}
