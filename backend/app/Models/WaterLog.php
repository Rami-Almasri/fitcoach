<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WaterLog extends Model
{
    use BelongsToGym;

    protected $fillable = ['gym_id', 'player_id', 'log_date', 'amount_ml', 'logged_at'];

    protected function casts(): array
    {
        return ['log_date' => 'date', 'amount_ml' => 'integer', 'logged_at' => 'datetime'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }
}
