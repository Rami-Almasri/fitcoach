<?php

/*
| Push notification transport. 'log' (default) never sends, it only logs.
| 'fcm' uses App\Services\Push\FcmPushProvider (skeleton — see its docblock).
| Gyms switch push on/off with the setting `notifications.push_enabled`.
*/

return [
    'driver' => env('FITCOACH_PUSH_DRIVER', 'log'),

    // Public VAPID key handed to browsers for Web Push subscriptions (optional).
    'vapid_public_key' => env('VAPID_PUBLIC_KEY'),

    'fcm' => [
        'project_id' => env('FCM_PROJECT_ID'),
        'credentials' => env('FCM_CREDENTIALS'),
    ],
];
