<?php

return [

    /*
    |--------------------------------------------------------------------------
    | MarketRank AI — External Service Configuration
    |--------------------------------------------------------------------------
    |
    | All API keys and secrets are loaded from .env
    | NEVER hardcode credentials here
    |
    */

    'gemini' => [
        'api_key' => env('GEMINI_API_KEY', ''),
        'model' => env('GEMINI_MODEL', 'gemini-2.5-flash'),
    ],

    'google_ads' => [
        'developer_token' => env('GOOGLE_ADS_DEVELOPER_TOKEN', ''),
        'client_id' => env('GOOGLE_ADS_CLIENT_ID', ''),
        'client_secret' => env('GOOGLE_ADS_CLIENT_SECRET', ''),
        'refresh_token' => env('GOOGLE_ADS_REFRESH_TOKEN', ''),
        'customer_id' => env('GOOGLE_ADS_CUSTOMER_ID', ''),
    ],

    'amazon' => [
        'client_id' => env('AMAZON_LWA_CLIENT_ID', ''),
        'client_secret' => env('AMAZON_LWA_CLIENT_SECRET', ''),
        'refresh_token' => env('AMAZON_REFRESH_TOKEN', ''),
        'marketplace_id' => env('AMAZON_MARKETPLACE_ID', 'ATVPDKIKX0DER'),
        'region' => env('AMAZON_REGION', 'na'),
    ],

    'ebay' => [
        'client_id' => env('EBAY_CLIENT_ID', ''),
        'client_secret' => env('EBAY_CLIENT_SECRET', ''),
        'redirect_uri' => env('EBAY_REDIRECT_URI', ''),
        'environment' => env('EBAY_ENVIRONMENT', 'production'),
    ],

    'walmart' => [
        'client_id'     => env('WALMART_CLIENT_ID', ''),
        'client_secret' => env('WALMART_CLIENT_SECRET', ''),
        'access_token'  => env('WALMART_ACCESS_TOKEN', ''),
    ],

    'etsy' => [
        'api_key'       => env('ETSY_API_KEY', ''),
        'shared_secret' => env('ETSY_SHARED_SECRET', ''),
        'access_token'  => env('ETSY_ACCESS_TOKEN', ''),
    ],

    'aliexpress' => [
        'app_key' => env('ALIEXPRESS_APP_KEY', ''),
        'app_secret' => env('ALIEXPRESS_APP_SECRET', ''),
        'access_token' => env('ALIEXPRESS_ACCESS_TOKEN', ''),
    ],

    'alibaba' => [
        'app_key'      => env('ALIBABA_APP_KEY', ''),
        'app_secret'   => env('ALIBABA_APP_SECRET', ''),
        'access_token' => env('ALIBABA_ACCESS_TOKEN', ''),
    ],

];
