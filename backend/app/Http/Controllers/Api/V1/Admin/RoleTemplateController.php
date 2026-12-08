<?php

namespace App\Http\Controllers\Api\V1\Admin;

/** Platform role templates (gym_id NULL) — super admins only; cloned into every new gym. */
class RoleTemplateController extends RoleController
{
    protected function scopeGymId(): ?int
    {
        return null;
    }
}
