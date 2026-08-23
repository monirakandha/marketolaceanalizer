<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class ProviderConnection extends Model {
    protected $fillable = ['user_id', 'provider', 'status', 'api_key_encrypted', 'config', 'verified_at'];
    protected $hidden = ['api_key_encrypted'];
    protected function casts(): array { return [
        'config' => 'array',
        'verified_at' => 'datetime',
        'api_key_encrypted' => 'encrypted',
    ]; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
