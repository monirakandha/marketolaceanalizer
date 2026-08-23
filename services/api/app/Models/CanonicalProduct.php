<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class CanonicalProduct extends Model {
    protected $fillable = ['product_id', 'canonical_title', 'canonical_description', 'canonical_keywords', 'canonical_attributes'];
    protected function casts(): array { return ['canonical_keywords' => 'array', 'canonical_attributes' => 'array']; }
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
}
