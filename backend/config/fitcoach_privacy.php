<?php

/*
| Personal-data REGISTRY used by data export and account deletion.
| Every table is optional: entries whose table/column does not exist are skipped (Schema::hasTable/hasColumn).
| Modules may add their own tables here.
|
| Entry keys:
|   owner     'user' (column holds users.id) | 'player' (column holds players.id)
|   column    owner column (default user_id / player_id)
|   through   ['table' => parent, 'foreign_key' => column on this table pointing to parent.id] for child rows
|             (e.g. workout_set_logs → workout_exercise_logs → workout_logs). The parent must itself be a
|             registry entry; ownership is resolved recursively through it.
|   morph     extra equality constraints (e.g. notifiable_type = user)
|   export    false → not included in exports (still processed on deletion)
|   exclude   columns never exported
|   delete    'always'  → rows deleted on account deletion
|             'history' → training history: kept (anonymized, owner link preserved for aggregates) when
|                         privacy.anonymize_workout_history_on_delete = true, deleted otherwise
|             'never'   → kept (legal/accounting records, e.g. payments, consents)
|   pii       columns nulled when the row is kept
|   files     columns holding public-disk paths that are deleted with the row
*/

return [
    'tables' => [
        // Core
        'players' => ['owner' => 'user', 'delete' => 'never', 'pii' => ['date_of_birth', 'notes', 'emergency_contact_name', 'emergency_contact_phone', 'tags', 'preferences']],
        'player_goals' => ['owner' => 'player', 'delete' => 'history'],
        'consents' => ['owner' => 'user', 'delete' => 'never'],
        'notifications' => ['owner' => 'user', 'column' => 'notifiable_id', 'morph' => ['notifiable_type' => 'user'], 'delete' => 'always'],
        'notification_preferences' => ['owner' => 'user', 'delete' => 'always'],
        'push_subscriptions' => ['owner' => 'user', 'delete' => 'always', 'exclude' => ['endpoint', 'p256dh', 'auth', 'token']],
        'personal_access_tokens' => ['owner' => 'user', 'column' => 'tokenable_id', 'morph' => ['tokenable_type' => 'user'], 'delete' => 'always', 'export' => false],

        // Training
        'program_assignments' => ['owner' => 'player', 'delete' => 'history'],
        'scheduled_workouts' => ['owner' => 'player', 'delete' => 'history'],
        'workout_logs' => ['owner' => 'player', 'delete' => 'history', 'pii' => ['notes']],
        'workout_exercise_logs' => ['owner' => 'player', 'through' => ['table' => 'workout_logs', 'foreign_key' => 'workout_log_id'], 'delete' => 'history'],
        'workout_set_logs' => ['owner' => 'player', 'through' => ['table' => 'workout_exercise_logs', 'foreign_key' => 'workout_exercise_log_id'], 'delete' => 'history'],
        'personal_records' => ['owner' => 'player', 'delete' => 'history'],

        // Progress & coaching
        'player_measurements' => ['owner' => 'player', 'delete' => 'history'],
        'progress_photos' => ['owner' => 'player', 'delete' => 'always', 'media' => true],
        'check_ins' => ['owner' => 'player', 'delete' => 'always'],
        'check_in_answers' => ['owner' => 'player', 'through' => ['table' => 'check_ins', 'foreign_key' => 'check_in_id'], 'delete' => 'always'],
        'habit_assignments' => ['owner' => 'player', 'delete' => 'history'],
        'habit_logs' => ['owner' => 'player', 'delete' => 'history'],
        'recovery_logs' => ['owner' => 'player', 'delete' => 'always'],
        'daily_metrics' => ['owner' => 'player', 'delete' => 'always'],
        'user_daily_activity' => ['owner' => 'user', 'delete' => 'history'],
        'appointments' => ['owner' => 'player', 'delete' => 'history', 'pii' => ['notes']],
        'class_bookings' => ['owner' => 'player', 'delete' => 'history'],
        'coach_notes' => ['owner' => 'player', 'delete' => 'always', 'export' => false], // private coach notes are not the player's data to export

        // Nutrition
        'nutrition_targets' => ['owner' => 'player', 'delete' => 'always'],
        'meal_plan_assignments' => ['owner' => 'player', 'delete' => 'always'],
        'nutrition_logs' => ['owner' => 'player', 'delete' => 'always'],
        'water_logs' => ['owner' => 'player', 'delete' => 'always'],

        // Messaging
        'messages' => ['owner' => 'user', 'column' => 'sender_id', 'delete' => 'history', 'pii' => ['body']],

        // Billing (legal retention)
        'memberships' => ['owner' => 'player', 'delete' => 'never'],
        'payments' => ['owner' => 'player', 'delete' => 'never', 'exclude' => ['meta', 'idempotency_key']],
        'invoices' => ['owner' => 'player', 'delete' => 'never'],

        // Gamification
        'points_transactions' => ['owner' => 'player', 'delete' => 'history'],
        'player_badges' => ['owner' => 'player', 'delete' => 'history'],
        'challenge_participants' => ['owner' => 'player', 'delete' => 'history'],

        // This module
        'program_purchases' => ['owner' => 'user', 'delete' => 'never'],
        'program_reviews' => ['owner' => 'user', 'delete' => 'always'],
        'ai_drafts' => ['owner' => 'user', 'delete' => 'always'],
        'data_exports' => ['owner' => 'user', 'delete' => 'never', 'export' => false],
    ],

    // Columns never exported from the users row.
    'user_exclude' => ['password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes'],

    // Default consent document versions (gyms bump these when legal pages change).
    'consent_versions' => [
        'terms' => '1.0',
        'privacy' => '1.0',
        'health_data' => '1.0',
        'marketing' => '1.0',
        'photos' => '1.0',
    ],

    // Days an export file is kept on disk (signed links themselves expire after 24h).
    'export_retention_days' => 7,

    // Private disk for export files.
    'export_disk' => 'local',

    // Max rows exported per table (safety cap).
    'export_row_limit' => 50000,

    // Anonymized email domain (RFC 2606 reserved — never deliverable).
    'anonymized_email_domain' => 'anonymized.invalid',
];
