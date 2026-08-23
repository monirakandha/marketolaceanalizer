<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class OauthToken extends Model {
    protected $fillable = ['marketplace_connection_id', 'access_token', 'refresh_token', 'token_type', 'expires_in', 'expires_at'];
    protected $hidden = ['access_token', 'refresh_token'];
    protected function casts(): array { return [
        'expires_at' => 'datetime',
        'access_token' => 'encrypted',
        'refresh_token' => 'encrypted',
    ]; }
    public function marketplaceConnection(): BelongsTo { return $this->belongsTo(MarketplaceConnection::class); }
}
