<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Keyword extends Model {
    protected $fillable = ['user_id', 'keyword', 'marketplace', 'language', 'country'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function metrics(): HasOne { return $this->hasOne(KeywordMetric::class); }
    public function sources(): HasMany { return $this->hasMany(KeywordSource::class); }
}
