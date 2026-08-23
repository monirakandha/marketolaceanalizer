<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

/**
 * Add comprehensive indexes for query performance on cPanel/shared MySQL.
 * Also adds missing columns:
 *   - listings.gtin          (GTIN-13/EAN for cross-marketplace matching)
 *   - listings.sku           (seller SKU separate from product-level SKU)
 *   - keywords.keyword_normalized (lowercase, trimmed for consistent matching)
 *
 * Index strategy:
 *   - Add only indexes that serve real query patterns in the application
 *   - Avoid over-indexing (MySQL write overhead on shared hosting)
 *   - Composite indexes ordered by selectivity (high → low)
 */
return new class extends Migration
{
    public function up(): void
    {
        // ─── listings ─────────────────────────────────────────────────────
        Schema::table('listings', function (Blueprint $table) {
            // GTIN (EAN/UPC-13) for cross-marketplace canonical matching
            if (!Schema::hasColumn('listings', 'gtin')) {
                $table->string('gtin', 14)->nullable()->after('brand');
            }
            // Seller-specific SKU on the listing (distinct from product.sku)
            if (!Schema::hasColumn('listings', 'listing_sku')) {
                $table->string('listing_sku')->nullable()->after('gtin');
            }
        });

        Schema::table('listings', function (Blueprint $table) {
            // store_id lookup — dashboard: "show all listings for this store"
            $table->index('store_id', 'listings_store_id_idx');

            // status filter — "show only active listings"
            $table->index('status', 'listings_status_idx');

            // GTIN for cross-marketplace dedup and matching
            $table->index('gtin', 'listings_gtin_idx');

            // Listing SKU lookup
            $table->index('listing_sku', 'listings_listing_sku_idx');
        });

        // ─── keywords ─────────────────────────────────────────────────────
        Schema::table('keywords', function (Blueprint $table) {
            // Normalized keyword for case-insensitive dedup + search
            if (!Schema::hasColumn('keywords', 'keyword_normalized')) {
                $table->string('keyword_normalized')->nullable()->after('keyword');
            }
        });

        Schema::table('keywords', function (Blueprint $table) {
            // Normalized keyword lookup (used by KeywordBrainService dedup)
            $table->index(['user_id', 'keyword_normalized', 'marketplace'], 'keywords_norm_idx');
            // Marketplace filter — "show all keywords for amazon"
            $table->index('marketplace', 'keywords_marketplace_idx');
        });

        // ─── rank_observations ────────────────────────────────────────────
        Schema::table('rank_observations', function (Blueprint $table) {
            // Compound: rank history for a listing on a specific marketplace over time
            $table->index(['listing_id', 'marketplace', 'observed_at'], 'rank_obs_listing_mp_time_idx');

            // Keyword-based rank tracking
            $table->index(['keyword_id', 'observed_at'], 'rank_obs_keyword_time_idx');
        });

        // ─── price_observations ───────────────────────────────────────────
        // (listing_id, observed_at) already exists — add competitor_products lookup
        Schema::table('price_observations', function (Blueprint $table) {
            $table->index(['competitor_products_id', 'observed_at'], 'price_obs_comp_time_idx');
        });

        // ─── provider_cache ───────────────────────────────────────────────
        Schema::table('provider_cache', function (Blueprint $table) {
            // StorageCleanupCommand prunes by expires_at — needs this index
            $table->index(['provider', 'expires_at'], 'provider_cache_expiry_idx');
        });

        // ─── sync_jobs ────────────────────────────────────────────────────
        Schema::table('sync_jobs', function (Blueprint $table) {
            // ProcessSyncJobs command queries pending jobs ordered by created_at
            $table->index(['status', 'created_at'], 'sync_jobs_status_created_idx');

            // Dedup guard: "is there already a pending job for this store?"
            $table->index(['store_id', 'status'], 'sync_jobs_store_status_idx');
        });

        // ─── products ─────────────────────────────────────────────────────
        Schema::table('products', function (Blueprint $table) {
            // UPC / EAN lookups for Product Master dedup
            $table->index('upc', 'products_upc_idx');
            $table->index('ean', 'products_ean_idx');
        });

        // ─── audit_logs ───────────────────────────────────────────────────
        Schema::table('audit_logs', function (Blueprint $table) {
            // Entity-level audit trail: "what happened to listing #123?"
            $table->index(['entity_type', 'entity_id'], 'audit_logs_entity_idx');
        });

        // ─── competitors ──────────────────────────────────────────────────
        Schema::table('competitors', function (Blueprint $table) {
            // "Show all competitors tracked for this marketplace"
            $table->index(['user_id', 'marketplace'], 'competitors_user_mp_idx');
        });

        // ─── provider_usage ───────────────────────────────────────────────
        Schema::table('provider_usage', function (Blueprint $table) {
            // Provider-level billing roll-up queries
            $table->index('provider', 'provider_usage_provider_idx');
        });

        // ─── Backfill keyword_normalized for existing rows ─────────────────
        // Safe to run on a small dataset; large datasets handled by chunked cron
        if (Schema::hasColumn('keywords', 'keyword_normalized')) {
            DB::table('keywords')
                ->whereNull('keyword_normalized')
                ->orderBy('id')
                ->chunkById(500, function ($rows) {
                    foreach ($rows as $row) {
                        DB::table('keywords')
                            ->where('id', $row->id)
                            ->update([
                                'keyword_normalized' => mb_strtolower(trim($row->keyword)),
                            ]);
                    }
                });
        }
    }

    public function down(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->dropIndex('listings_store_id_idx');
            $table->dropIndex('listings_status_idx');
            $table->dropIndex('listings_gtin_idx');
            $table->dropIndex('listings_listing_sku_idx');
            if (Schema::hasColumn('listings', 'gtin')) $table->dropColumn('gtin');
            if (Schema::hasColumn('listings', 'listing_sku')) $table->dropColumn('listing_sku');
        });

        Schema::table('keywords', function (Blueprint $table) {
            $table->dropIndex('keywords_norm_idx');
            $table->dropIndex('keywords_marketplace_idx');
            if (Schema::hasColumn('keywords', 'keyword_normalized')) $table->dropColumn('keyword_normalized');
        });

        Schema::table('rank_observations', function (Blueprint $table) {
            $table->dropIndex('rank_obs_listing_mp_time_idx');
            $table->dropIndex('rank_obs_keyword_time_idx');
        });

        Schema::table('price_observations', function (Blueprint $table) {
            $table->dropIndex('price_obs_comp_time_idx');
        });

        Schema::table('provider_cache', function (Blueprint $table) {
            $table->dropIndex('provider_cache_expiry_idx');
        });

        Schema::table('sync_jobs', function (Blueprint $table) {
            $table->dropIndex('sync_jobs_status_created_idx');
            $table->dropIndex('sync_jobs_store_status_idx');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('products_upc_idx');
            $table->dropIndex('products_ean_idx');
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropIndex('audit_logs_entity_idx');
        });

        Schema::table('competitors', function (Blueprint $table) {
            $table->dropIndex('competitors_user_mp_idx');
        });

        Schema::table('provider_usage', function (Blueprint $table) {
            $table->dropIndex('provider_usage_provider_idx');
        });
    }
};
