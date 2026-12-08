<?php

/*
| Permission KEYS checked by application code (technical constants).
| Roles and their permission assignments are database records managed in Admin → Roles.
| Grouped for the admin UI. Run `php artisan db:seed --class=PermissionSeeder` after changes.
*/

return [
    'portal' => [
        'portal.admin' => 'Access the admin panel',
        'portal.coach' => 'Access the coach portal',
        'portal.player' => 'Access the player portal',
    ],
    'dashboard' => [
        'dashboard.admin' => 'View admin dashboard',
        'reports.view' => 'View reports',
        'reports.export' => 'Export reports',
    ],
    'gyms' => [
        'gyms.view' => 'View gyms',
        'gyms.create' => 'Create gyms',
        'gyms.update' => 'Update gyms',
        'gyms.delete' => 'Delete gyms',
        'gyms.manage_status' => 'Suspend / activate gyms',
        'branding.manage' => 'Manage branding',
    ],
    'users' => [
        'users.view' => 'View users',
        'users.create' => 'Create users',
        'users.update' => 'Update users',
        'users.delete' => 'Delete users',
        'roles.manage' => 'Manage roles & permissions',
    ],
    'coaches' => [
        'coaches.view' => 'View coaches',
        'coaches.create' => 'Create coaches',
        'coaches.update' => 'Update coaches',
        'coaches.delete' => 'Delete coaches',
    ],
    'players' => [
        'players.view' => 'View assigned players',
        'players.view_all' => 'View all players in the gym',
        'players.create' => 'Create players',
        'players.update' => 'Update players',
        'players.delete' => 'Delete players',
        'players.assign_coach' => 'Assign / change coach',
        'players.import' => 'Import players',
        'players.export' => 'Export players',
        'notes.manage' => 'Manage private coach notes',
    ],
    'library' => [
        'exercises.view' => 'View exercises',
        'exercises.create' => 'Create exercises',
        'exercises.update' => 'Update exercises',
        'exercises.delete' => 'Delete exercises',
        'muscles.manage' => 'Manage muscle groups & body regions',
        'equipment.manage' => 'Manage equipment',
        'categories.manage' => 'Manage exercise categories',
        'lookups.manage' => 'Manage goals, levels & measurement types',
    ],
    'training' => [
        'workouts.view' => 'View workouts',
        'workouts.create' => 'Create workouts',
        'workouts.update' => 'Update workouts',
        'workouts.delete' => 'Delete workouts',
        'workouts.assign' => 'Assign workouts',
        'programs.view' => 'View programs',
        'programs.create' => 'Create programs',
        'programs.update' => 'Update programs',
        'programs.delete' => 'Delete programs',
        'programs.assign' => 'Assign programs',
        'training.log' => 'Log own workouts',
    ],
    'progress' => [
        'progress.view' => 'View player progress',
        'progress.manage' => 'Record progress for players',
        'photos.view' => 'View progress photos',
        'checkins.view' => 'View check-ins',
        'checkins.manage' => 'Manage check-in forms',
        'habits.manage' => 'Manage habits',
    ],
    'scheduling' => [
        'calendar.view' => 'View calendar',
        'appointments.manage' => 'Manage appointments',
        'classes.manage' => 'Manage gym classes',
    ],
    'communication' => [
        'messages.use' => 'Use messaging',
        'notifications.manage' => 'Manage notification templates',
        'announcements.send' => 'Send announcements',
    ],
    'nutrition' => [
        'nutrition.manage' => 'Manage nutrition plans',
        'foods.manage' => 'Manage food database',
    ],
    'billing' => [
        'memberships.view' => 'View memberships',
        'memberships.manage' => 'Manage memberships & plans',
        'payments.view' => 'View payments',
        'payments.refund' => 'Refund payments',
        'coupons.manage' => 'Manage coupons',
        'payments.record' => 'Record manual payments',
        'invoices.manage' => 'Create / edit / void invoices',
    ],
    'engagement' => [
        'gamification.manage' => 'Manage gamification',
        'challenges.manage' => 'Manage challenges',
    ],
    'content' => [
        'cms.manage' => 'Manage pages, blog & FAQ',
        'media.manage' => 'Manage media library',
    ],
    'system' => [
        'settings.manage' => 'Manage settings',
        'features.manage' => 'Manage feature flags',
        'custom_fields.manage' => 'Manage custom fields',
        'integrations.manage' => 'Manage integrations',
        'audit.view' => 'View audit logs',
        'system.health' => 'View system health',
    ],
];
