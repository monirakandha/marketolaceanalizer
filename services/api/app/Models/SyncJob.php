<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class SyncJob extends Model {
    protected $fillable = ['user_id', 'store_id', 'type', 'status', 'meta', 'error_message', 'started_at', 'completed_at'];
    protected function casts(): array { return ['meta' => 'array', 'started_at' => 'datetime', 'completed_at' => 'datetime']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function store(): BelongsTo { return $this->belongsTo(Store::class); }
}
