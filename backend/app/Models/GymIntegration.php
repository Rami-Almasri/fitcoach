<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;

/**
 * Per-gym integration configuration. `credentials` is encrypted at rest and hidden from
 * serialization; the API only exposes a masked summary (IntegrationRegistry::mask()).
 */
class GymIntegration extends Model
{
    use Auditable, BelongsToGym;

    public const STATUSES = ['connected', 'error', 'disabled'];

    protected $fillable = [
        'gym_id', 'key', 'is_enabled', 'credentials', 'settings', 'status', 'last_synced_at', 'last_tested_at', 'last_error',
    ];

    protected $hidden = ['credentials'];

    protected $auditExclude = ['credentials'];

    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'credentials' => 'encrypted:array',
            'settings' => 'array',
            'last_synced_at' => 'datetime',
            'last_tested_at' => 'datetime',
        ];
    }
}
