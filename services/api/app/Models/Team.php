<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Team extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'plan',
        'plan_expires_at',
        'owner_user_id',
        'max_members',
    ];

    protected function casts(): array
    {
        return [
            'plan_expires_at' => 'datetime',
        ];
    }

    public function owner() { return $this->belongsTo(User::class, 'owner_user_id'); }
    public function members() { return $this->hasMany(User::class); }
    public function stores() { return $this->hasMany(Store::class); }
}
