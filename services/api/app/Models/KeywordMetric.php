<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class KeywordMetric extends Model {
    protected $fillable = ['keyword_id', 'search_volume', 'competition', 'cpc', 'trend', 'monthly_searches', 'source', 'fetched_at'];
    protected function casts(): array { return ['monthly_searches' => 'array', 'fetched_at' => 'datetime']; }
    public function keyword(): BelongsTo { return $this->belongsTo(Keyword::class); }
}
