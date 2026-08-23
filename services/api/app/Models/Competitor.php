<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Competitor extends Model {
    protected $fillable = ['user_id', 'listing_id', 'marketplace', 'competitor_name', 'competitor_url', 'is_tracked'];
    protected function casts(): array { return ['is_tracked' => 'boolean']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function listing(): BelongsTo { return $this->belongsTo(Listing::class); }
    public function products(): HasMany { return $this->hasMany(CompetitorProduct::class); }
}
