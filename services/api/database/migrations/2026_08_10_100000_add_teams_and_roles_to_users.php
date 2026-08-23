<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        /*
        |----------------------------------------------------------------------
        | Teams Table (future SaaS multi-tenant)
        |----------------------------------------------------------------------
        */
        Schema::create('teams', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('plan')->default('free'); // free, pro, enterprise
            $table->timestamp('plan_expires_at')->nullable();
            $table->unsignedBigInteger('owner_user_id')->nullable();
            $table->unsignedSmallInteger('max_members')->default(1);
            $table->timestamps();
        });

        /*
        |----------------------------------------------------------------------
        | Extend Users Table
        |----------------------------------------------------------------------
        | V1: single-owner mode.
        | Future: team_id, role, plan per user.
        */
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('owner')->after('name');
            // null = no team (V1 single-owner mode)
            $table->foreignId('team_id')->nullable()->constrained('teams')->nullOnDelete()->after('role');
            $table->boolean('is_owner')->default(true)->after('team_id');
            $table->string('plan')->default('free')->change();
            $table->timestamp('plan_expires_at')->nullable()->after('plan');
            $table->string('timezone')->default('UTC')->after('plan_expires_at');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('team_id');
            $table->dropColumn(['role', 'is_owner', 'plan_expires_at', 'timezone']);
        });

        Schema::dropIfExists('teams');
    }
};
