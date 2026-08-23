<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // ─── Keywords ───
        Schema::create('keywords', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('keyword');
            $table->string('marketplace')->nullable();
            $table->string('language', 5)->default('en');
            $table->string('country', 2)->default('US');
            $table->timestamps();
            $table->unique(['user_id', 'keyword', 'marketplace']);
        });

        Schema::create('keyword_metrics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('keyword_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('search_volume')->nullable();
            $table->decimal('competition', 5, 4)->nullable(); // 0.0000 - 1.0000
            $table->decimal('cpc', 8, 2)->nullable();
            $table->string('trend')->nullable(); // rising, stable, declining
            $table->json('monthly_searches')->nullable(); // [{month, volume}, ...]
            $table->string('source')->default('google_ads'); // google_ads, estimated
            $table->timestamp('fetched_at')->nullable();
            $table->timestamps();
            $table->index(['keyword_id', 'fetched_at']);
        });

        Schema::create('keyword_sources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('keyword_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->nullable()->constrained()->nullOnDelete();
            $table->string('source_type'); // listing_title, listing_description, competitor, google_ads, manual
            $table->string('source_detail')->nullable();
            $table->timestamps();
        });

        // ─── Competitors ───
        Schema::create('competitors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->nullable()->constrained()->nullOnDelete(); // our listing
            $table->string('marketplace');
            $table->string('competitor_name')->nullable();
            $table->string('competitor_url', 2048)->nullable();
            $table->boolean('is_tracked')->default(true);
            $table->timestamps();
        });

        Schema::create('competitor_products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('competitor_id')->constrained()->cascadeOnDelete();
            $table->string('marketplace_listing_id')->nullable();
            $table->string('title');
            $table->text('description')->nullable();
            $table->decimal('price', 12, 2)->nullable();
            $table->string('currency', 3)->default('USD');
            $table->string('url', 2048)->nullable();
            $table->string('brand')->nullable();
            $table->decimal('rating', 3, 2)->nullable();
            $table->unsignedInteger('review_count')->nullable();
            $table->json('keywords')->nullable();
            $table->json('attributes')->nullable();
            $table->timestamps();
        });

        // ─── Pricing & Rank ───
        Schema::create('price_observations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('competitor_products_id')->nullable()->constrained('competitor_products')->nullOnDelete();
            $table->decimal('price', 12, 2);
            $table->string('currency', 3)->default('USD');
            $table->string('source')->default('scrape');
            $table->timestamp('observed_at');
            $table->timestamps();
            $table->index(['listing_id', 'observed_at']);
        });

        Schema::create('rank_observations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();
            $table->foreignId('keyword_id')->nullable()->constrained()->nullOnDelete();
            $table->string('marketplace');
            $table->string('search_query');
            $table->unsignedInteger('position')->nullable();
            $table->unsignedInteger('page')->nullable();
            $table->unsignedInteger('total_results')->nullable();
            $table->timestamp('observed_at');
            $table->timestamps();
            $table->index(['listing_id', 'observed_at']);
        });

        // ─── Projects ───
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // ─── Provider Cache & Usage ───
        Schema::create('provider_cache', function (Blueprint $table) {
            $table->id();
            $table->string('provider');
            $table->string('cache_key')->unique();
            $table->longText('cache_value');
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->index(['provider', 'cache_key']);
        });

        Schema::create('provider_usage', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('provider');
            $table->string('endpoint')->nullable();
            $table->unsignedInteger('tokens_used')->default(0);
            $table->decimal('cost', 10, 6)->default(0);
            $table->timestamps();
            $table->index(['user_id', 'provider', 'created_at']);
        });

        // ─── Sync Jobs ───
        Schema::create('sync_jobs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('store_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type'); // full_sync, listing_sync, keyword_sync, competitor_sync
            $table->string('status')->default('pending'); // pending, running, completed, failed
            $table->json('meta')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });

        // ─── Audit & Settings ───
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action');
            $table->string('entity_type')->nullable();
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('key');
            $table->text('value')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('sync_jobs');
        Schema::dropIfExists('provider_usage');
        Schema::dropIfExists('provider_cache');
        Schema::dropIfExists('projects');
        Schema::dropIfExists('rank_observations');
        Schema::dropIfExists('price_observations');
        Schema::dropIfExists('competitor_products');
        Schema::dropIfExists('competitors');
        Schema::dropIfExists('keyword_sources');
        Schema::dropIfExists('keyword_metrics');
        Schema::dropIfExists('keywords');
    }
};
