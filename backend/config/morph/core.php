<?php

// Morph aliases for this module. Each module adds its own file in config/morph/ (merged in AppServiceProvider).
return [
    'exercise' => \App\Models\Exercise::class,
    'muscle_group' => \App\Models\MuscleGroup::class,
    'body_region' => \App\Models\BodyRegion::class,
    'equipment' => \App\Models\Equipment::class,
    'exercise_category' => \App\Models\ExerciseCategory::class,
    'movement_pattern' => \App\Models\MovementPattern::class,
    'notification_template' => \App\Models\NotificationTemplate::class,
];
