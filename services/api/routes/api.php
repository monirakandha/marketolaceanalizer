<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\StoreController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\ListingController;
use App\Http\Controllers\Api\V1\AnalysisController;
use App\Http\Controllers\Api\V1\KeywordController;
use App\Http\Controllers\Api\V1\CompetitorController;
use App\Http\Controllers\Api\V1\PricingController;
use App\Http\Controllers\Api\V1\OptimizeController;
use App\Http\Controllers\Api\V1\ProviderController;
use App\Http\Controllers\Api\V1\HistoryController;
use App\Http\Controllers\Api\V1\MarketplaceController;
use App\Http\Controllers\Api\V1\SyncController;
use App\Http\Controllers\Api\V1\JobController;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Http\Request;
use Illuminate\Cache\RateLimiting\Limit;

/*
|--------------------------------------------------------------------------
| API Rate Limiters
|--------------------------------------------------------------------------
*/
RateLimiter::for('auth', function (Request $request) {
    return Limit::perMinute(5)->by($request->ip());
});

RateLimiter::for('ai', function (Request $request) {
    return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
});

RateLimiter::for('sync', function (Request $request) {
    return Limit::perMinute(5)->by($request->user()?->id ?: $request->ip());
});

RateLimiter::for('standard', function (Request $request) {
    return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
});

RateLimiter::for('oauth', function (Request $request) {
    return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
});

/*
|--------------------------------------------------------------------------
| MarketRank AI — Versioned REST API Routes
|--------------------------------------------------------------------------
|
| All routes are prefixed with /api/v1
| Authentication via Laravel Sanctum (Bearer token)
|
*/

// ─── Public Auth Routes ───
Route::prefix('v1/auth')->middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// ─── Protected Routes (Sanctum) ───
Route::prefix('v1')->middleware(['auth:sanctum', 'throttle:standard'])->group(function () {

    // Auth
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/user', [AuthController::class, 'user']);

    // Stores
    Route::apiResource('stores', StoreController::class);

    // Products (Product Master)
    Route::apiResource('products', ProductController::class);

    // Listings
    Route::apiResource('listings', ListingController::class);

    // Analysis
    Route::apiResource('analysis', AnalysisController::class)->only(['index', 'show', 'store']);

    // Keywords
    Route::apiResource('keywords', KeywordController::class)->only(['index', 'store', 'destroy']);
    Route::post('/keywords/bulk', [KeywordController::class, 'bulkStore']);
    Route::post('/keywords/research', [KeywordController::class, 'research']);

    // Competitors
    Route::apiResource('competitors', CompetitorController::class)->only(['index', 'store', 'show', 'destroy']);

    // Pricing
    Route::get('/pricing', [PricingController::class, 'index']);
    Route::post('/pricing', [PricingController::class, 'store']);

    // AI Optimization (Secure — Gemini key never leaves backend)
    Route::middleware('throttle:ai')->group(function () {
        Route::post('/optimize', [OptimizeController::class, 'optimize']);
        Route::post('/optimize/title', [OptimizeController::class, 'generateTitle']);
        Route::post('/optimize/description', [OptimizeController::class, 'generateDescription']);
    });

    // Provider Connections (Gemini, Google Ads, etc.)
    Route::apiResource('providers', ProviderController::class)->only(['index', 'store', 'destroy']);

    // History / Audit
    Route::get('/history', [HistoryController::class, 'index']);

    // Synchronization & Jobs (Polling)
    Route::middleware('throttle:sync')->group(function () {
        Route::get('/sync', [SyncController::class, 'index']);
        Route::post('/sync/store/{store}', [SyncController::class, 'syncStore']);
        Route::post('/sync/schedule', [SyncController::class, 'scheduleSync']);
    });
    Route::get('/jobs/{jobId}', [JobController::class, 'show']);

    // ─── Per-Marketplace Authenticated Routes ───
    Route::prefix('marketplaces/{marketplace}')->where(['marketplace' => 'amazon|ebay|walmart|etsy|aliexpress|alibaba'])->group(function () {
        Route::get('/', [MarketplaceController::class, 'info']);
        Route::post('/listings', [MarketplaceController::class, 'fetchListing']);
        Route::get('/search', [MarketplaceController::class, 'search']);
        
        Route::middleware('throttle:oauth')->group(function () {
            Route::get('/oauth', [MarketplaceController::class, 'oauthRedirect']);
        });
    });
});

// ─── Public OAuth Callbacks (No CSRF/Auth Required) ───
Route::prefix('v1/marketplaces/{marketplace}')->where(['marketplace' => 'amazon|ebay|walmart|etsy|aliexpress|alibaba'])->group(function () {
    Route::get('/callback', [MarketplaceController::class, 'oauthCallback'])->name('oauth.callback');
});
