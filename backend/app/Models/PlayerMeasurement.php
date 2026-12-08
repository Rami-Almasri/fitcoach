<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerMeasurement extends Model
{
    use BelongsToGym;

    protected $fillable = ['gym_id', 'player_id', 'measurement_type_id', 'value', 'unit', 'measured_at', 'note', 'recorded_by'];

    protected function casts(): array
    {
        return ['value' => 'float', 'measured_at' => 'date'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function type(): BelongsTo
    {
        return $this->belongsTo(MeasurementType::class, 'measurement_type_id')->withTrashed();
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by')->withTrashed();
    }
}
