<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class PriceObservation extends Model {
    protected $fillable = ['listing_id', 'competitor_products_id', 'price', 'currency', 'source', 'observed_at'];
    protected function casts(): array { return ['observed_at' => 'datetime']; }
    public function listing(): BelongsTo { return $this->belongsTo(Listing::class); }
}
