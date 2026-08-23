<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class KeywordSource extends Model {
    protected $fillable = ['keyword_id', 'listing_id', 'source_type', 'source_detail'];
    public function keyword(): BelongsTo { return $this->belongsTo(Keyword::class); }
    public function listing(): BelongsTo { return $this->belongsTo(Listing::class); }
}
