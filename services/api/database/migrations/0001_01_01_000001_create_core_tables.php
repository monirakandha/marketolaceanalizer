<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // ─── Stores & Connections ───
        Schema::create('stores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('marketplace'); // amazon, ebay, walmart, etsy, aliexpress, alibaba
            $table->string('store_identifier')->nullable(); // marketplace-specific store/seller ID
            $table->string('region')->default('US');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['user_id', 'marketplace']);
        });

        Schema::create('marketplace_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('store_id')->nullable()->constrained()->nullOnDelete();
            $table->string('marketplace');
            $table->string('status')->default('pending'); // pending, active, expired, revoked
            $table->json('scopes')->nullable();
            $table->timestamp('connected_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'marketplace']);
        });

        Schema::create('oauth_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('marketplace_connection_id')->constrained()->cascadeOnDelete();
            $table->text('access_token');
            $table->text('refresh_token')->nullable();
            $table->string('token_type')->default('Bearer');
            $table->integer('expires_in')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::create('provider_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('provider'); // gemini, google_ads, etc.
            $table->string('status')->default('pending');
            $table->text('api_key_encrypted')->nullable();
            $table->json('config')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'provider']);
        });

        // ─── Products & Listings ───
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('brand')->nullable();
            $table->string('category')->nullable();
            $table->string('sku')->nullable();
            $table->string('upc')->nullable();
            $table->string('ean')->nullable();
            $table->json('attributes')->nullable();
            $table->json('images')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'sku']);
        });

        Schema::create('canonical_products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('canonical_title');
            $table->text('canonical_description')->nullable();
            $table->json('canonical_keywords')->nullable();
            $table->json('canonical_attributes')->nullable();
            $table->timestamps();
        });

        Schema::create('listings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('store_id')->nullable()->constrained()->nullOnDelete();
            $table->string('marketplace');
            $table->string('marketplace_listing_id')->nullable();
            $table->string('title');
            $table->text('description')->nullable();
            $table->decimal('price', 12, 2)->nullable();
            $table->string('currency', 3)->default('USD');
            $table->string('url', 2048)->nullable();
            $table->string('image_url', 2048)->nullable();
            $table->json('images')->nullable();
            $table->string('brand')->nullable();
            $table->string('category')->nullable();
            $table->decimal('rating', 3, 2)->nullable();
            $table->unsignedInteger('review_count')->nullable();
            $table->string('availability')->nullable();
            $table->json('attributes')->nullable();
            $table->json('bullet_points')->nullable();
            $table->string('status')->default('active');
            $table->timestamps();
            $table->index(['user_id', 'marketplace']);
            $table->index(['marketplace', 'marketplace_listing_id']);
        });

        Schema::create('listing_snapshots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();
            $table->json('data'); // full snapshot of listing at point in time
            $table->string('source')->default('extension'); // extension, api, manual
            $table->timestamps();
            $table->index(['listing_id', 'created_at']);
        });

        // ─── Analysis & SEO ───
        Schema::create('analyses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('marketplace');
            $table->unsignedInteger('overall_score')->nullable();
            $table->json('scores'); // { title: 85, description: 72, keywords: 65, ... }
            $table->json('findings'); // ActionableFinding[]
            $table->json('ai_recommendations')->nullable();
            $table->string('status')->default('completed');
            $table->timestamps();
            $table->index(['listing_id', 'created_at']);
        });

        Schema::create('seo_scores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();
            $table->string('marketplace');
            $table->unsignedInteger('title_score')->default(0);
            $table->unsignedInteger('description_score')->default(0);
            $table->unsignedInteger('keyword_score')->default(0);
            $table->unsignedInteger('image_score')->default(0);
            $table->unsignedInteger('attribute_score')->default(0);
            $table->unsignedInteger('overall_score')->default(0);
            $table->timestamps();
            $table->index(['listing_id', 'created_at']);
        });

        Schema::create('seo_recommendations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();
            $table->foreignId('analysis_id')->nullable()->constrained('analyses')->nullOnDelete();
            $table->string('priority'); // critical, high, medium, low
            $table->string('category'); // title, description, keywords, images, attributes
            $table->text('issue');
            $table->text('why_it_matters');
            $table->text('evidence')->nullable();
            $table->text('recommended_action');
            $table->string('location')->nullable();
            $table->unsignedInteger('confidence')->default(50);
            $table->boolean('is_resolved')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seo_recommendations');
        Schema::dropIfExists('seo_scores');
        Schema::dropIfExists('analyses');
        Schema::dropIfExists('listing_snapshots');
        Schema::dropIfExists('listings');
        Schema::dropIfExists('canonical_products');
        Schema::dropIfExists('products');
        Schema::dropIfExists('provider_connections');
        Schema::dropIfExists('oauth_tokens');
        Schema::dropIfExists('marketplace_connections');
        Schema::dropIfExists('stores');
    }
};
