<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class SeoScore extends Model {
    protected $fillable = ['listing_id', 'marketplace', 'title_score', 'description_score', 'keyword_score', 'image_score', 'attribute_score', 'overall_score'];
    public function listing(): BelongsTo { return $this->belongsTo(Listing::class); }
}
