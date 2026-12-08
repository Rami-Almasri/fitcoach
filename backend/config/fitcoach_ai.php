<?php

/*
| AI draft generation — technical prompt scaffolding per draft type.
| Drafts are suggestions for a coach to review; they are never applied to a player automatically.
| Prompts ask for strict JSON so the builder UI can load the output.
*/

return [
    // Provider preference order (first enabled integration with credentials wins).
    'providers' => ['anthropic', 'openai'],

    'system_prompt' => 'You are an assistant for certified fitness coaches. You produce DRAFT suggestions that a coach will review and edit before anything reaches a client. '
        .'You are not a medical professional: never diagnose, never prescribe treatment, and flag anything that needs a doctor or physiotherapist. '
        .'Respond with a single JSON object only, matching the requested schema. No prose outside JSON.',

    'types' => [
        'workout_draft' => [
            'instruction' => 'Draft one workout session for the client profile and constraints in "input". Use only common exercise names.',
            'schema' => '{"name": string, "goal": string, "estimated_minutes": int, "warmup": [string], "exercises": [{"name": string, "sets": int, "reps": string, "rest_seconds": int, "notes": string}], "cooldown": [string], "coach_notes": string}',
        ],
        'progress_summary' => [
            'instruction' => 'Summarize the client progress data in "input" for the coach: trends, wins, concerns, suggested talking points.',
            'schema' => '{"summary": string, "wins": [string], "concerns": [string], "talking_points": [string]}',
        ],
        'exercise_alternatives' => [
            'instruction' => 'Suggest alternative exercises for the exercise in "input" respecting the reason and available equipment.',
            'schema' => '{"alternatives": [{"name": string, "why": string, "equipment": [string], "difficulty": string}]}',
        ],
        'player_insight' => [
            'instruction' => 'Give the coach observations about adherence, recovery and progression from the anonymized client data in "input".',
            'schema' => '{"insights": [{"title": string, "detail": string, "priority": "low"|"medium"|"high"}], "suggested_actions": [string]}',
        ],
    ],
];
