<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class ProviderUsage extends Model {
    protected $fillable = ['user_id', 'provider', 'endpoint', 'tokens_used', 'cost'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
