<?php

namespace Database\Seeders;

use App\Models\Permission;
use Illuminate\Database\Seeder;
use Spatie\Permission\PermissionRegistrar;

/** Syncs permission keys from config/fitcoach_permissions.php (idempotent). */
class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        foreach (config('fitcoach_permissions') as $group => $permissions) {
            foreach ($permissions as $name => $description) {
                Permission::updateOrCreate(
                    ['name' => $name, 'guard_name' => 'web'],
                    ['group' => $group, 'description' => $description]
                );
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
