<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Child of CheckIn (tenant enforced through the check-in). */
class CheckInAnswer extends Model
{
    protected $fillable = ['check_in_id', 'question_id', 'value', 'media_id'];

    protected function casts(): array
    {
        return ['value' => 'json'];
    }

    public function checkIn(): BelongsTo
    {
        return $this->belongsTo(CheckIn::class);
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(CheckInQuestion::class, 'question_id');
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }
}
