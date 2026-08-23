<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Listing extends Model {
    protected $fillable = ['user_id', 'product_id', 'store_id', 'marketplace', 'marketplace_listing_id', 'title', 'description', 'price', 'currency', 'url', 'image_url', 'images', 'brand', 'category', 'rating', 'review_count', 'availability', 'attributes', 'bullet_points', 'status'];
    protected function casts(): array { return ['price' => 'decimal:2', 'rating' => 'decimal:2', 'images' => 'array', 'attributes' => 'array', 'bullet_points' => 'array']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function store(): BelongsTo { return $this->belongsTo(Store::class); }
    public function snapshots(): HasMany { return $this->hasMany(ListingSnapshot::class); }
    public function analyses(): HasMany { return $this->hasMany(Analysis::class); }
    public function seoScores(): HasMany { return $this->hasMany(SeoScore::class); }
}
