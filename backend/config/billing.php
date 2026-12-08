<?php

/*
| Billing module technical configuration (secrets come from the environment; business values such as
| prices, tax, provider choice per gym live in DB settings: payments.*, membership.*).
*/

return [
    'stripe' => [
        'secret' => env('STRIPE_SECRET'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        'api_base' => env('STRIPE_API_BASE', 'https://api.stripe.com/v1'),
        'webhook_tolerance' => (int) env('STRIPE_WEBHOOK_TOLERANCE', 300), // seconds
        'timeout' => 20,
    ],

    // Where hosted checkouts send the player back to (SPA routes).
    'checkout_success_path' => '/player/membership?checkout=success',
    'checkout_cancel_path' => '/player/membership?checkout=cancelled',

    // Webhook payload keys never persisted (scrubbed before storing).
    'webhook_scrub_keys' => ['card', 'payment_method_details', 'billing_details', 'email', 'phone', 'address', 'customer_details', 'source'],
];
