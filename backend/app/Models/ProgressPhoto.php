<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgressPhoto extends Model
{
    use BelongsToGym;

    public const POSES = ['front', 'back', 'left', 'right', 'custom'];

    public const VISIBILITIES = ['private', 'coach', 'gym'];

    protected $fillable = [
        'gym_id', 'player_id', 'media_id', 'pose', 'custom_label', 'taken_on', 'weight_kg', 'notes', 'visibility', 'uploaded_by',
    ];

    protected function casts(): array
    {
        return ['taken_on' => 'date', 'weight_kg' => 'float'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by')->withTrashed();
    }
}
