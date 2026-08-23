<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class MarketplaceConnection extends Model
{
    protected $fillable = ['user_id', 'store_id', 'marketplace', 'status', 'scopes', 'connected_at', 'expires_at'];

    protected function casts(): array
    {
        return [
            'scopes' => 'array',
            'connected_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function store(): BelongsTo { return $this->belongsTo(Store::class); }
    public function oauthToken(): HasOne { return $this->hasOne(OauthToken::class); }
}
