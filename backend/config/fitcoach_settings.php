<?php

/*
| Typed setting definitions. These define the *schema* (key, type, validation, default)
| of configurable settings. Actual values live in the `settings` table (platform row with
| gym_id NULL, overridden per gym) and are edited from Admin → Settings.
| Types: string, text, integer, float, boolean, json, select (with 'options').
*/

return [
    // General
    'general.app_name' => ['group' => 'general', 'type' => 'string', 'default' => 'FitCoach', 'rules' => ['max:80']],
    'general.support_email' => ['group' => 'general', 'type' => 'string', 'default' => null, 'rules' => ['nullable', 'email']],
    'general.registration_enabled' => ['group' => 'general', 'type' => 'boolean', 'default' => true],
    'general.default_player_role' => ['group' => 'general', 'type' => 'string', 'default' => 'Player'],
    'general.default_coach_role' => ['group' => 'general', 'type' => 'string', 'default' => 'Coach'],
    'general.owner_role' => ['group' => 'general', 'type' => 'string', 'default' => 'Gym Owner'],

    // Localization & units
    'localization.default_locale' => ['group' => 'localization', 'type' => 'string', 'default' => 'en'],
    'localization.date_format' => ['group' => 'localization', 'type' => 'select', 'options' => ['medium', 'short', 'long'], 'default' => 'medium'],
    'localization.first_day_of_week' => ['group' => 'localization', 'type' => 'integer', 'default' => 1, 'rules' => ['between:0,6']],
    'units.weight' => ['group' => 'localization', 'type' => 'select', 'options' => ['kg', 'lb'], 'default' => 'kg'],
    'units.height' => ['group' => 'localization', 'type' => 'select', 'options' => ['cm', 'ft_in'], 'default' => 'cm'],
    'units.distance' => ['group' => 'localization', 'type' => 'select', 'options' => ['km', 'mi'], 'default' => 'km'],
    'units.water' => ['group' => 'localization', 'type' => 'select', 'options' => ['l', 'oz'], 'default' => 'l'],

    // Security
    'security.password_min_length' => ['group' => 'security', 'type' => 'integer', 'default' => 8, 'rules' => ['between:6,64']],
    'security.login_max_attempts' => ['group' => 'security', 'type' => 'integer', 'default' => 5, 'rules' => ['between:3,50']],
    'security.token_ttl_days' => ['group' => 'security', 'type' => 'integer', 'default' => 30, 'rules' => ['between:1,365']],
    'security.require_email_verification' => ['group' => 'security', 'type' => 'boolean', 'default' => false],

    // Workout
    'workout.default_rest_seconds' => ['group' => 'workout', 'type' => 'integer', 'default' => 90, 'rules' => ['between:0,900']],
    'workout.rest_timer_step_seconds' => ['group' => 'workout', 'type' => 'integer', 'default' => 15, 'rules' => ['between:5,120']],
    'workout.rest_timer_sound' => ['group' => 'workout', 'type' => 'boolean', 'default' => true],
    'workout.allow_player_rest_override' => ['group' => 'workout', 'type' => 'boolean', 'default' => true],
    'workout.allow_player_substitution' => ['group' => 'workout', 'type' => 'boolean', 'default' => false],
    'workout.pr_types' => ['group' => 'workout', 'type' => 'json', 'default' => ['max_weight', 'max_reps', 'estimated_1rm', 'max_volume']],
    'workout.one_rm_formula' => ['group' => 'workout', 'type' => 'select', 'options' => ['epley', 'brzycki'], 'default' => 'epley'],
    'workout.progression_enabled' => ['group' => 'workout', 'type' => 'boolean', 'default' => true],
    'workout.muscle_recovery_hours' => ['group' => 'workout', 'type' => 'integer', 'default' => 72, 'rules' => ['between:12,240']],
    'workout.secondary_muscle_volume_factor' => ['group' => 'workout', 'type' => 'float', 'default' => 0.5, 'rules' => ['between:0,1']],

    // Compliance & alerts
    'compliance.formula' => ['group' => 'compliance', 'type' => 'select', 'options' => ['completed_over_assigned', 'completed_or_partial_over_assigned'], 'default' => 'completed_over_assigned'],
    'compliance.partial_weight' => ['group' => 'compliance', 'type' => 'float', 'default' => 0.5, 'rules' => ['between:0,1']],
    'alerts.inactive_days' => ['group' => 'compliance', 'type' => 'integer', 'default' => 5, 'rules' => ['between:1,90']],
    'alerts.low_compliance_percent' => ['group' => 'compliance', 'type' => 'integer', 'default' => 60, 'rules' => ['between:1,100']],
    'alerts.membership_expiring_days' => ['group' => 'compliance', 'type' => 'integer', 'default' => 7, 'rules' => ['between:1,60']],
    'alerts.weight_change_percent' => ['group' => 'compliance', 'type' => 'float', 'default' => 3.0, 'rules' => ['between:0.5,50']],

    // Recovery (estimates, not medical)
    'recovery.readiness_weights' => ['group' => 'recovery', 'type' => 'json', 'default' => ['sleep' => 0.35, 'soreness' => 0.25, 'fatigue' => 0.2, 'stress' => 0.2]],

    // Calendar & appointments (progress / coach tools module)
    'calendar.player_booking_enabled' => ['group' => 'calendar', 'type' => 'boolean', 'default' => true],
    'calendar.player_cancel_cutoff_hours' => ['group' => 'calendar', 'type' => 'integer', 'default' => 2, 'rules' => ['between:0,168']],
    'checkins.lead_days' => ['group' => 'calendar', 'type' => 'integer', 'default' => 2, 'rules' => ['between:0,14']],
    'checkins.missed_after_days' => ['group' => 'calendar', 'type' => 'integer', 'default' => 7, 'rules' => ['between:1,60']],

    // Nutrition
    'nutrition.default_water_target_ml' => ['group' => 'nutrition', 'type' => 'integer', 'default' => 2500, 'rules' => ['between:0,10000']],
    'nutrition.default_steps_target' => ['group' => 'nutrition', 'type' => 'integer', 'default' => 8000, 'rules' => ['between:0,100000']],
    'nutrition.adherence_tolerance_percent' => ['group' => 'nutrition', 'type' => 'integer', 'default' => 10, 'rules' => ['between:1,50']],

    // Gamification
    'gamification.points_per_workout' => ['group' => 'gamification', 'type' => 'integer', 'default' => 10],
    'gamification.points_per_pr' => ['group' => 'gamification', 'type' => 'integer', 'default' => 25],
    'gamification.points_per_checkin' => ['group' => 'gamification', 'type' => 'integer', 'default' => 5],
    'gamification.xp_per_level' => ['group' => 'gamification', 'type' => 'integer', 'default' => 500],
    'gamification.leaderboard_opt_in_default' => ['group' => 'gamification', 'type' => 'boolean', 'default' => false],
    'gamification.points_per_habit' => ['group' => 'gamification', 'type' => 'integer', 'default' => 2],
    'gamification.points_per_challenge' => ['group' => 'gamification', 'type' => 'integer', 'default' => 50],
    'gamification.points_daily_login' => ['group' => 'gamification', 'type' => 'integer', 'default' => 1],

    // Privacy & retention
    'privacy.progress_photo_default_visibility' => ['group' => 'privacy', 'type' => 'select', 'options' => ['private', 'coach', 'gym'], 'default' => 'coach'],
    'privacy.retention_days_after_deletion' => ['group' => 'privacy', 'type' => 'integer', 'default' => 30, 'rules' => ['between:0,3650']],
    'privacy.anonymize_workout_history_on_delete' => ['group' => 'privacy', 'type' => 'boolean', 'default' => true],

    // Notifications & email
    'notifications.email_enabled' => ['group' => 'notifications', 'type' => 'boolean', 'default' => true],
    'notifications.push_enabled' => ['group' => 'notifications', 'type' => 'boolean', 'default' => false],
    'notifications.checkin_reminder_hour' => ['group' => 'notifications', 'type' => 'integer', 'default' => 9, 'rules' => ['between:0,23']],
    'email.sender_name' => ['group' => 'email', 'type' => 'string', 'default' => null, 'rules' => ['nullable', 'max:80']],

    // Payments / membership
    'payments.provider' => ['group' => 'payments', 'type' => 'select', 'options' => ['manual', 'stripe'], 'default' => 'manual'],
    'payments.tax_percent' => ['group' => 'payments', 'type' => 'float', 'default' => 0, 'rules' => ['between:0,100']],
    'payments.invoice_prefix' => ['group' => 'payments', 'type' => 'string', 'default' => 'INV-', 'rules' => ['max:12']],
    'membership.grace_days' => ['group' => 'membership', 'type' => 'integer', 'default' => 3, 'rules' => ['between:0,60']],
    'payments.manual_instructions' => ['group' => 'payments', 'type' => 'text', 'default' => null],

    // SEO (CMS module)
    'seo.default_title' => ['group' => 'seo', 'type' => 'string', 'default' => null, 'rules' => ['nullable', 'max:70']],
    'seo.default_description' => ['group' => 'seo', 'type' => 'string', 'default' => null, 'rules' => ['nullable', 'max:320']],
    'seo.og_image' => ['group' => 'seo', 'type' => 'string', 'default' => null, 'rules' => ['nullable', 'max:500']],
    'seo.google_site_verification' => ['group' => 'seo', 'type' => 'string', 'default' => null, 'rules' => ['nullable', 'max:120']],
    'seo.indexing_enabled' => ['group' => 'seo', 'type' => 'boolean', 'default' => true],

    // Marketplace (CMS module)
    'marketplace.platform_fee_percent' => ['group' => 'marketplace', 'type' => 'float', 'default' => 15, 'rules' => ['between:0,100']],
    'marketplace.manual_payment_instructions' => ['group' => 'marketplace', 'type' => 'text', 'default' => null],
];
