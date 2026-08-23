<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class RankObservation extends Model {
    protected $fillable = ['listing_id', 'keyword_id', 'marketplace', 'search_query', 'position', 'page', 'total_results', 'observed_at'];
    protected function casts(): array { return ['observed_at' => 'datetime']; }
    public function listing(): BelongsTo { return $this->belongsTo(Listing::class); }
    public function keyword(): BelongsTo { return $this->belongsTo(Keyword::class); }
}
