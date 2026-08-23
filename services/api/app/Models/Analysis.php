<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Analysis extends Model {
    protected $table = 'analyses';
    protected $fillable = ['listing_id', 'user_id', 'marketplace', 'overall_score', 'scores', 'findings', 'ai_recommendations', 'status'];
    protected function casts(): array { return ['scores' => 'array', 'findings' => 'array', 'ai_recommendations' => 'array']; }
    public function listing(): BelongsTo { return $this->belongsTo(Listing::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function recommendations(): HasMany { return $this->hasMany(SeoRecommendation::class); }
}
