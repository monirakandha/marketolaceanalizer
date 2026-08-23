<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class SeoRecommendation extends Model {
    protected $fillable = ['listing_id', 'analysis_id', 'priority', 'category', 'issue', 'why_it_matters', 'evidence', 'recommended_action', 'location', 'confidence', 'is_resolved'];
    protected function casts(): array { return ['is_resolved' => 'boolean']; }
    public function listing(): BelongsTo { return $this->belongsTo(Listing::class); }
    public function analysis(): BelongsTo { return $this->belongsTo(Analysis::class); }
}
