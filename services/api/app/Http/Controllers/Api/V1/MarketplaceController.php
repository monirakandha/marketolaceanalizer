<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\Marketplaces\Amazon\AmazonService;
use App\Services\Marketplaces\Ebay\EbayService;
use App\Services\Marketplaces\Walmart\WalmartService;
use App\Services\Marketplaces\Etsy\EtsyService;
use App\Services\Marketplaces\AliExpress\AliExpressService;
use App\Services\Marketplaces\Alibaba\AlibabaService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class MarketplaceController extends Controller
{
    private array $services;

    public function __construct()
    {
        $this->services = [
            'amazon' => new AmazonService(),
            'ebay' => new EbayService(),
            'walmart' => new WalmartService(),
            'etsy' => new EtsyService(),
            'aliexpress' => new AliExpressService(),
            'alibaba' => new AlibabaService(),
        ];
    }

    public function info(string $marketplace): JsonResponse
    {
        $service = $this->services[$marketplace] ?? null;
        if (!$service) return response()->json(['error' => 'Unknown marketplace'], 404);

        return response()->json([
            'marketplace' => $service->getMarketplace(),
            'display_name' => $service->getDisplayName(),
            'requires_oauth' => $service->requiresOAuth(),
        ]);
    }

    public function fetchListing(Request $request, string $marketplace): JsonResponse
    {
        $service = $this->services[$marketplace] ?? null;
        if (!$service) return response()->json(['error' => 'Unknown marketplace'], 404);

        $validated = $request->validate(['listing_id' => 'required|string']);
        $result = $service->fetchListing($validated['listing_id']);
        return response()->json($result);
    }

    public function search(Request $request, string $marketplace): JsonResponse
    {
        $service = $this->services[$marketplace] ?? null;
        if (!$service) return response()->json(['error' => 'Unknown marketplace'], 404);

        $validated = $request->validate(['query' => 'required|string|max:500']);
        $results = $service->searchProducts($validated['query']);
        return response()->json($results);
    }

    public function oauthRedirect(Request $request, string $marketplace): JsonResponse
    {
        $service = $this->services[$marketplace] ?? null;
        if (!$service || !$service->requiresOAuth()) return response()->json(['error' => 'OAuth not supported'], 400);

        $url = $service->getOAuthUrl(config('app.url') . "/api/v1/marketplaces/{$marketplace}/callback");
        return response()->json(['oauth_url' => $url]);
    }

    public function oauthCallback(Request $request, string $marketplace)
    {
        $service = $this->services[$marketplace] ?? null;
        if (!$service || !$service->requiresOAuth()) return response()->json(['error' => 'OAuth not supported'], 400);

        $code = $request->query('code');
        if (!$code) {
            return response()->json(['error' => 'Missing authorization code'], 400);
        }

        $redirectUri = config('app.url') . "/api/v1/marketplaces/{$marketplace}/callback";
        
        try {
            $result = $service->exchangeOAuthCode($code, $redirectUri);
            
            // Note: In a production SPA environment, instead of returning JSON directly,
            // we typically redirect back to the frontend with a success flag or token,
            // or return a self-closing HTML window that posts a message to the opener.
            return response()->json([
                'success' => !isset($result['error']),
                'marketplace' => $marketplace,
                'data' => $result
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'OAuth exchange failed: ' . $e->getMessage()], 500);
        }
    }
}
