<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
class Product extends Model {
    protected $fillable = ['user_id', 'name', 'description', 'brand', 'category', 'sku', 'upc', 'ean', 'attributes', 'images'];
    protected function casts(): array { return ['attributes' => 'array', 'images' => 'array']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function listings(): HasMany { return $this->hasMany(Listing::class); }
    public function canonicalProduct(): HasOne { return $this->hasOne(CanonicalProduct::class); }
}
