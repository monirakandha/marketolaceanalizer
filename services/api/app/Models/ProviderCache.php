<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ProviderCache extends Model {
    protected $table = 'provider_cache';
    protected $fillable = ['provider', 'cache_key', 'cache_value', 'expires_at'];
    protected function casts(): array { return ['expires_at' => 'datetime']; }
}
