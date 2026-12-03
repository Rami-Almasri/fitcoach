<?php

namespace App\Models;

use Spatie\Permission\Models\Role as SpatieRole;

class Role extends SpatieRole
{
    protected $fillable = ['name', 'guard_name', 'gym_id', 'description', 'is_locked', 'sort_order'];

    protected function casts(): array
    {
        return ['is_locked' => 'boolean'];
    }
}
