<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Core platform data always; demo data only outside production.
     * Module seeders live in database/seeders/Modules and are run in filename order
     * (prefix them: M03ExerciseLibrarySeeder, M04WorkoutSeeder, ...). Each must be idempotent
     * and must not create demo-only data when app()->isProduction().
     */
    public function run(): void
    {
        app(\App\Services\Audit\AuditLogger::class)->disable();

        $this->call([PlatformSeeder::class, PermissionSeeder::class, RoleTemplateSeeder::class]);

        if (! app()->isProduction()) {
            $this->call(DemoTenantSeeder::class);
        }

        $modules = glob(__DIR__.'/Modules/*Seeder.php') ?: [];
        sort($modules);
        foreach ($modules as $file) {
            $this->call('Database\\Seeders\\Modules\\'.basename($file, '.php'));
        }

        app(\App\Services\Audit\AuditLogger::class)->enable();
    }
}
