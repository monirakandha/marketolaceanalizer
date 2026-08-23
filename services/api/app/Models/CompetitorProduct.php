<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class CompetitorProduct extends Model {
    protected $fillable = ['competitor_id', 'marketplace_listing_id', 'title', 'description', 'price', 'currency', 'url', 'brand', 'rating', 'review_count', 'keywords', 'attributes'];
    protected function casts(): array { return ['keywords' => 'array', 'attributes' => 'array']; }
    public function competitor(): BelongsTo { return $this->belongsTo(Competitor::class); }
}
