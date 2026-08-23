<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Store extends Model
{
    protected $fillable = ['user_id', 'name', 'marketplace', 'store_identifier', 'region', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function listings(): HasMany { return $this->hasMany(Listing::class); }
    public function marketplaceConnection() { return $this->hasOne(MarketplaceConnection::class); }
}
