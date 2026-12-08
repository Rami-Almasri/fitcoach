<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Spatie\Permission\PermissionRegistrar;

/**
 * Initial role TEMPLATES (gym_id NULL). Each new gym receives editable copies via
 * GymProvisioningService. This is seed data only — admins manage roles in Admin → Roles.
 */
class RoleTemplateSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->setPermissionsTeamId(null);
        $all = Permission::pluck('name');
        // Platform-only permissions never granted to gym roles.
        $platformOnly = ['gyms.create', 'gyms.delete', 'gyms.manage_status', 'features.manage', 'system.health'];

        $templates = [
            'Gym Owner' => [
                'description' => 'Full control of the gym',
                'locked' => true,
                'permissions' => $all->reject(fn ($p) => in_array($p, $platformOnly, true) || in_array($p, ['training.log', 'portal.player'], true))->values()->all(),
            ],
            'Gym Manager' => [
                'description' => 'Runs day-to-day operations',
                'permissions' => $all->reject(fn ($p) => in_array($p, $platformOnly, true)
                    || in_array($p, ['roles.manage', 'settings.manage', 'integrations.manage', 'payments.refund', 'training.log', 'portal.player'], true))->values()->all(),
            ],
            'Coach' => [
                'description' => 'Coaches assigned players',
                'locked' => true,
                'permissions' => [
                    'portal.coach', 'players.view', 'players.create', 'players.update', 'notes.manage',
                    'exercises.view', 'exercises.create', 'workouts.view', 'workouts.create', 'workouts.update',
                    'workouts.delete', 'workouts.assign', 'programs.view', 'programs.create', 'programs.update',
                    'programs.delete', 'programs.assign', 'progress.view', 'progress.manage', 'photos.view',
                    'checkins.view', 'checkins.manage', 'habits.manage', 'calendar.view', 'appointments.manage',
                    'messages.use', 'nutrition.manage', 'challenges.manage', 'memberships.view', 'reports.view',
                ],
            ],
            'Assistant Coach' => [
                'description' => 'Supports coaches with limited editing rights',
                'permissions' => [
                    'portal.coach', 'players.view', 'exercises.view', 'workouts.view', 'workouts.create',
                    'programs.view', 'progress.view', 'checkins.view', 'calendar.view', 'messages.use',
                ],
            ],
            'Nutritionist' => [
                'description' => 'Manages nutrition plans',
                'permissions' => [
                    'portal.coach', 'players.view', 'progress.view', 'checkins.view', 'nutrition.manage',
                    'foods.manage', 'messages.use', 'calendar.view', 'appointments.manage',
                ],
            ],
            'Receptionist' => [
                'description' => 'Front desk: members, bookings, payments',
                'permissions' => [
                    'portal.admin', 'players.view', 'players.view_all', 'players.create', 'players.update',
                    'coaches.view', 'memberships.view', 'memberships.manage', 'payments.view', 'calendar.view',
                    'appointments.manage', 'classes.manage', 'payments.record', 'invoices.manage',
                ],
            ],
            'Player' => [
                'description' => 'Gym member / coaching client',
                'locked' => true,
                'permissions' => ['portal.player', 'training.log', 'exercises.view', 'messages.use'],
            ],
        ];

        $order = 0;
        foreach ($templates as $name => $def) {
            $role = Role::updateOrCreate(
                ['name' => $name, 'guard_name' => 'web', 'gym_id' => null],
                ['description' => $def['description'], 'is_locked' => $def['locked'] ?? false, 'sort_order' => $order++]
            );
            $role->syncPermissions($def['permissions']);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
