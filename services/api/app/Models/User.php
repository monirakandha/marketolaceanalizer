<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'plan',
        'plan_expires_at',
        'team_id',
        'is_owner',
        'timezone',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'plan_expires_at'   => 'datetime',
            'password'          => 'hashed',
            'is_owner'          => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Role Helpers
    |--------------------------------------------------------------------------
    */
    public function isOwner(): bool { return (bool) $this->is_owner; }
    public function isAdmin(): bool { return in_array($this->role, ['owner', 'admin']); }
    public function can(string $ability): bool
    {
        return match ($ability) {
            'manage-users'  => in_array($this->role, ['owner', 'admin']),
            'manage-billing'=> $this->role === 'owner',
            'read-analytics'=> true,
            default         => true,
        };
    }

    /*
    |--------------------------------------------------------------------------
    | Plan Helpers (V1: All features open, billing deferred)
    |--------------------------------------------------------------------------
    */
    public function isPro(): bool { return in_array($this->plan, ['pro', 'enterprise']); }
    public function isEnterprise(): bool { return $this->plan === 'enterprise'; }
    public function planIsActive(): bool
    {
        // If no expiry set, plan is active (V1: single-owner, no expiry)
        if (!$this->plan_expires_at) return true;
        return $this->plan_expires_at->isFuture();
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */
    public function team() { return $this->belongsTo(Team::class); }
    public function stores() { return $this->hasMany(Store::class); }
    public function listings() { return $this->hasMany(Listing::class); }
    public function products() { return $this->hasMany(Product::class); }
    public function marketplaceConnections() { return $this->hasMany(MarketplaceConnection::class); }
    public function providerConnections() { return $this->hasMany(ProviderConnection::class); }
    public function keywords() { return $this->hasMany(Keyword::class); }
    public function competitors() { return $this->hasMany(Competitor::class); }
    public function settings() { return $this->hasMany(Setting::class); }
}
