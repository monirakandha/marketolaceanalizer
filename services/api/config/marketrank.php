<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Snapshot Retention
    |--------------------------------------------------------------------------
    | How many days of listing price/rank history snapshots to retain.
    | Older rows are deleted by storage:cleanup.
    | Recommended: 90 days for cPanel shared hosting.
    */
    'snapshot_retention_days' => (int) env('SNAPSHOT_RETENTION_DAYS', 90),

    /*
    |--------------------------------------------------------------------------
    | Audit Log Retention
    |--------------------------------------------------------------------------
    */
    'audit_log_retention_days' => (int) env('AUDIT_LOG_RETENTION_DAYS', 90),

    /*
    |--------------------------------------------------------------------------
    | Log Retention
    |--------------------------------------------------------------------------
    | Log files older than this many days are removed by storage:cleanup.
    | Log files exceeding 10MB are truncated to their last 500 lines.
    */
    'log_retention_days' => (int) env('LOG_MAX_DAYS', 7),

    /*
    |--------------------------------------------------------------------------
    | Provider Cache TTLs
    |--------------------------------------------------------------------------
    | Controls how long provider API responses are cached (in seconds).
    | Shorter = fresher data but more API calls.
    | Longer = saves API quota and cPanel resources.
    */
    'cache_ttl' => [
        'provider' => (int) env('CACHE_TTL_PROVIDER', 14400), // 4 hours
        'search'   => (int) env('CACHE_TTL_SEARCH', 3600),    // 1 hour
        'product'  => (int) env('CACHE_TTL_PRODUCT', 21600),  // 6 hours
    ],

    /*
    |--------------------------------------------------------------------------
    | Pagination Defaults
    |--------------------------------------------------------------------------
    | Default page sizes for DB queries to avoid massive payloads on shared hosting.
    */
    'pagination' => [
        'default'     => 25,
        'max'         => 100,
        'snapshots'   => 50,
        'audit_logs'  => 50,
    ],

    /*
    |--------------------------------------------------------------------------
    | Single-Owner Mode
    |--------------------------------------------------------------------------
    | true  = only 1 user account allowed (private deployment)
    | false = multi-user SaaS mode
    */
    'single_owner_mode' => (bool) env('SINGLE_OWNER_MODE', true),

    /*
    |--------------------------------------------------------------------------
    | Free Development Mode
    |--------------------------------------------------------------------------
    | When enabled, MarketRank runs strictly on free-tier, local, or
    | seller-authorized APIs without requiring paid external SEO/Scraping tools.
    */
    'free_development_mode' => (bool) env('FREE_DEVELOPMENT_MODE', true),

];
