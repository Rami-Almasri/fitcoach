<?php

/*
| Notification EVENTS catalogue (technical keys, not user-facing text).
| Text lives in `notification_templates` (DB, admin-editable). This file declares which events exist,
| which {{variables}} their templates may use (with sample values for previews), and the default channels.
| Used for: template placeholder validation, preview rendering, the preferences screen, and docs.
|
| Other modules MAY add their event keys here with a minimal targeted edit.
|  - variables:     variable name => sample value (used by the template preview)
|  - channels:      channels a template may exist for
|  - configurable:  false → users cannot opt out (e.g. security mails)
*/

return [
    // Injected automatically by NotificationService for every event (callers may override).
    'global_variables' => [
        'recipient_name' => 'Jordan Reyes',
        'gym_name' => 'Iron House Fitness',
        'app_name' => 'FitCoach',
    ],

    'events' => [
        'workout.assigned' => [
            'description' => 'A workout was assigned to the player',
            'variables' => ['player_name' => 'Jordan Reyes', 'workout_name' => 'Upper Body Power', 'coach_name' => 'Alex Morgan', 'scheduled_date' => '2026-03-02', 'workout_id' => '12'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'workout.completed' => [
            'description' => 'A player completed a workout (sent to the coach)',
            'variables' => ['player_name' => 'Jordan Reyes', 'workout_name' => 'Upper Body Power', 'duration_minutes' => '52', 'volume' => '8450', 'player_id' => '1', 'workout_log_id' => '33'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'pr.created' => [
            'description' => 'A new personal record was set',
            'variables' => ['player_name' => 'Jordan Reyes', 'exercise_name' => 'Bench Press', 'value' => '110 kg', 'pr_type' => 'max_weight', 'player_id' => '1'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'program.assigned' => [
            'description' => 'A training program was assigned to the player',
            'variables' => ['player_name' => 'Jordan Reyes', 'program_name' => 'Hypertrophy Block A', 'coach_name' => 'Alex Morgan', 'start_date' => '2026-03-02', 'program_id' => '4'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'checkin.due' => [
            'description' => 'A check-in is due',
            'variables' => ['player_name' => 'Jordan Reyes', 'form_name' => 'Weekly Check-in', 'due_date' => '2026-03-06'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'checkin.submitted' => [
            'description' => 'A player submitted a check-in (sent to the coach)',
            'variables' => ['player_name' => 'Jordan Reyes', 'form_name' => 'Weekly Check-in', 'player_id' => '1', 'checkin_id' => '9'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'checkin.reviewed' => [
            'description' => 'A coach reviewed a check-in submitted by the player',
            'variables' => ['player_name' => 'Jordan Reyes', 'form_name' => 'Weekly Check-in', 'coach_name' => 'Alex Morgan', 'check_in_id' => '9'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'appointment.booked' => [
            'description' => 'An appointment was booked (sent to coach and player)',
            'variables' => ['coach_name' => 'Alex Morgan', 'player_name' => 'Jordan Reyes', 'appointment_type' => 'PT Session', 'starts_at' => 'Mon 7 Dec, 08:00', 'appointment_id' => '4'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'appointment.cancelled' => [
            'description' => 'An appointment was cancelled',
            'variables' => ['coach_name' => 'Alex Morgan', 'player_name' => 'Jordan Reyes', 'appointment_type' => 'PT Session', 'starts_at' => 'Mon 7 Dec, 08:00', 'reason' => 'Coach unavailable', 'appointment_id' => '4'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'class.booked' => [
            'description' => 'A player booked a gym class',
            'variables' => ['player_name' => 'Jordan Reyes', 'class_name' => 'HIIT Express', 'starts_at' => 'Tue 8 Dec, 18:00'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'membership.expired' => [
            'description' => 'A membership expired',
            'variables' => ['player_name' => 'Jordan Reyes', 'plan_name' => 'Coaching Premium'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'contact.received' => [
            'description' => 'A visitor sent a message through the public website (sent to gym staff)',
            'variables' => ['name' => 'Sam Taylor', 'email' => 'sam@example.com', 'subject' => 'Personal training', 'message_excerpt' => 'Hi, I would like to book a trial session…', 'message_id' => '12'],
            'channels' => ['in_app', 'mail'],
        ],
        'message.received' => [
            'description' => 'A new chat message was received (throttled per conversation)',
            'variables' => ['sender_name' => 'Alex Morgan', 'conversation_title' => 'Alex Morgan', 'message_preview' => 'Great session today! Remember to…', 'conversation_id' => '3'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'membership.activated' => [
            'description' => 'A membership was activated',
            'variables' => ['player_name' => 'Jordan Reyes', 'plan_name' => 'Premium Monthly', 'starts_at' => '2026-03-01', 'ends_at' => '2026-03-31'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'membership.expiring' => [
            'description' => 'A membership is about to expire',
            'variables' => ['player_name' => 'Jordan Reyes', 'plan_name' => 'Premium Monthly', 'ends_at' => '2026-03-31', 'days_left' => '5'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'payment.completed' => [
            'description' => 'A payment succeeded',
            'variables' => ['player_name' => 'Jordan Reyes', 'amount' => '49.00', 'currency' => 'USD', 'invoice_number' => 'INV-000123'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'payment.failed' => [
            'description' => 'A payment failed',
            'variables' => ['player_name' => 'Jordan Reyes', 'amount' => '49.00', 'currency' => 'USD', 'reason' => 'Card declined'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'challenge.joined' => [
            'description' => 'A player joined a challenge',
            'variables' => ['player_name' => 'Jordan Reyes', 'challenge_name' => '30-Day Step Challenge', 'challenge_id' => '2'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'badge.earned' => [
            'description' => 'A badge was earned',
            'variables' => ['player_name' => 'Jordan Reyes', 'badge_name' => 'Iron Streak', 'badge_id' => '5'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'announcement' => [
            'description' => 'Gym announcement broadcast to an audience',
            'variables' => ['title' => 'Holiday opening hours', 'body' => 'The gym opens 8:00–14:00 on Friday.', 'author_name' => 'Sara Haddad', 'announcement_id' => '1'],
            'channels' => ['in_app', 'mail', 'push'],
        ],
        'user.welcome' => [
            'description' => 'Welcome message after account creation',
            'variables' => ['name' => 'Jordan Reyes', 'login_url' => 'https://app.example.com/login'],
            'channels' => ['in_app', 'mail'],
        ],
        'password.reset' => [
            'description' => 'Password reset e-mail (optional override of the built-in text)',
            'variables' => ['name' => 'Jordan Reyes', 'reset_url' => 'https://app.example.com/reset-password?token=…', 'expire_minutes' => '60'],
            'channels' => ['mail'],
            'configurable' => false,
        ],
    ],
];
