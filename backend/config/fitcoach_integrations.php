<?php

/*
| Integrations CATALOGUE (technical definitions only — per-gym configuration lives in `gym_integrations`).
|
| Each entry:
|   name, category, description      — shown in Admin → Integrations
|   credentials: field => [label, required, pattern (regex, optional), secret (bool)]
|   settings:    field => [label, type (string|integer|boolean|select), default, options?]
|   driver:      class implementing App\Contracts\Integrations\TestsConnection used for live tests
|                (null = not implemented yet → "test connection" only validates presence/format)
|   status:      available (driver implemented) | planned (registry + contract only)
|   notes:       what is missing to make it work end-to-end
*/

return [
    'catalogue' => [
        'stripe' => [
            'name' => 'Stripe',
            'category' => 'payments',
            'description' => 'Card payments and subscriptions for memberships and marketplace programs.',
            'credentials' => [
                'secret_key' => ['label' => 'Secret key', 'required' => true, 'pattern' => '/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/', 'secret' => true],
                'publishable_key' => ['label' => 'Publishable key', 'required' => true, 'pattern' => '/^pk_(test|live)_[A-Za-z0-9]+$/', 'secret' => false],
                'webhook_secret' => ['label' => 'Webhook signing secret', 'required' => false, 'pattern' => '/^whsec_[A-Za-z0-9]+$/', 'secret' => true],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Checkout is owned by the billing module (App\\Contracts\\PaymentGateway). This entry stores the gym credentials only.',
        ],
        'firebase_fcm' => [
            'name' => 'Firebase Cloud Messaging',
            'category' => 'notifications',
            'description' => 'Mobile/web push notifications.',
            'credentials' => [
                'project_id' => ['label' => 'Project ID', 'required' => true, 'pattern' => '/^[a-z0-9-]{4,40}$/', 'secret' => false],
                'service_account_json' => ['label' => 'Service account JSON', 'required' => true, 'pattern' => '/^\s*\{.*"private_key".*\}\s*$/s', 'secret' => true],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Needs an FCM HTTP v1 sender wired into NotificationService "push" channel.',
        ],
        'smtp' => [
            'name' => 'SMTP',
            'category' => 'email',
            'description' => 'Send transactional email through your own SMTP server.',
            'credentials' => [
                'host' => ['label' => 'Host', 'required' => true, 'pattern' => '/^[A-Za-z0-9.-]+$/', 'secret' => false],
                'port' => ['label' => 'Port', 'required' => true, 'pattern' => '/^\d{2,5}$/', 'secret' => false],
                'username' => ['label' => 'Username', 'required' => false, 'secret' => false],
                'password' => ['label' => 'Password', 'required' => false, 'secret' => true],
            ],
            'settings' => [
                'encryption' => ['label' => 'Encryption', 'type' => 'select', 'options' => ['tls', 'ssl', 'none'], 'default' => 'tls'],
                'from_address' => ['label' => 'From address', 'type' => 'string', 'default' => null],
            ],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Per-gym mailer switching is not implemented; the platform mailer (config/mail.php) is used.',
        ],
        'mailgun' => [
            'name' => 'Mailgun',
            'category' => 'email',
            'description' => 'Transactional email via Mailgun.',
            'credentials' => [
                'domain' => ['label' => 'Domain', 'required' => true, 'pattern' => '/^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/', 'secret' => false],
                'secret' => ['label' => 'API key', 'required' => true, 'secret' => true],
            ],
            'settings' => [
                'endpoint' => ['label' => 'Endpoint', 'type' => 'select', 'options' => ['api.mailgun.net', 'api.eu.mailgun.net'], 'default' => 'api.mailgun.net'],
            ],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Requires symfony/mailgun-mailer and per-gym mailer resolution.',
        ],
        'ses' => [
            'name' => 'Amazon SES',
            'category' => 'email',
            'description' => 'Transactional email via Amazon SES.',
            'credentials' => [
                'key' => ['label' => 'Access key ID', 'required' => true, 'pattern' => '/^[A-Z0-9]{16,32}$/', 'secret' => false],
                'secret' => ['label' => 'Secret access key', 'required' => true, 'secret' => true],
                'region' => ['label' => 'Region', 'required' => true, 'pattern' => '/^[a-z]{2}-[a-z]+-\d$/', 'secret' => false],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Requires aws/aws-sdk-php and per-gym mailer resolution.',
        ],
        'whatsapp_cloud' => [
            'name' => 'WhatsApp Cloud API',
            'category' => 'messaging',
            'description' => 'WhatsApp template messages (reminders, check-in nudges).',
            'credentials' => [
                'phone_number_id' => ['label' => 'Phone number ID', 'required' => true, 'pattern' => '/^\d{6,20}$/', 'secret' => false],
                'business_account_id' => ['label' => 'Business account ID', 'required' => false, 'pattern' => '/^\d{6,20}$/', 'secret' => false],
                'access_token' => ['label' => 'Permanent access token', 'required' => true, 'secret' => true],
                'verify_token' => ['label' => 'Webhook verify token', 'required' => false, 'secret' => true],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Implement App\\Contracts\\Integrations\\MessagingProvider and a "whatsapp" notification channel.',
        ],
        'google_calendar' => [
            'name' => 'Google Calendar',
            'category' => 'calendar',
            'description' => 'Two-way sync of coach appointments.',
            'credentials' => [
                'client_id' => ['label' => 'OAuth client ID', 'required' => true, 'pattern' => '/\.apps\.googleusercontent\.com$/', 'secret' => false],
                'client_secret' => ['label' => 'OAuth client secret', 'required' => true, 'secret' => true],
            ],
            'settings' => [
                'redirect_uri' => ['label' => 'Redirect URI', 'type' => 'string', 'default' => null],
            ],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Needs per-coach OAuth consent flow + App\\Contracts\\Integrations\\CalendarProvider implementation.',
        ],
        'apple_health' => [
            'name' => 'Apple Health',
            'category' => 'wearables',
            'description' => 'Steps, sleep, heart rate from HealthKit.',
            'credentials' => [],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'HealthKit has no server API: data must be read on-device by a native iOS app and pushed to the API.',
        ],
        'garmin' => [
            'name' => 'Garmin Connect',
            'category' => 'wearables',
            'description' => 'Daily activity, sleep and workouts from Garmin devices.',
            'credentials' => [
                'consumer_key' => ['label' => 'Consumer key', 'required' => true, 'secret' => false],
                'consumer_secret' => ['label' => 'Consumer secret', 'required' => true, 'secret' => true],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Requires Garmin Health API partner approval; implement WearableProvider.',
        ],
        'fitbit' => [
            'name' => 'Fitbit',
            'category' => 'wearables',
            'description' => 'Steps, sleep, resting heart rate.',
            'credentials' => [
                'client_id' => ['label' => 'Client ID', 'required' => true, 'pattern' => '/^[A-Z0-9]{6}$/', 'secret' => false],
                'client_secret' => ['label' => 'Client secret', 'required' => true, 'secret' => true],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Per-player OAuth flow + WearableProvider implementation needed.',
        ],
        'whoop' => [
            'name' => 'WHOOP',
            'category' => 'wearables',
            'description' => 'Recovery, strain and sleep.',
            'credentials' => [
                'client_id' => ['label' => 'Client ID', 'required' => true, 'secret' => false],
                'client_secret' => ['label' => 'Client secret', 'required' => true, 'secret' => true],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Per-player OAuth flow + WearableProvider implementation needed.',
        ],
        'oura' => [
            'name' => 'Oura',
            'category' => 'wearables',
            'description' => 'Sleep and readiness scores.',
            'credentials' => [
                'client_id' => ['label' => 'Client ID', 'required' => true, 'secret' => false],
                'client_secret' => ['label' => 'Client secret', 'required' => true, 'secret' => true],
            ],
            'settings' => [],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Per-player OAuth flow + WearableProvider implementation needed.',
        ],
        'openai' => [
            'name' => 'OpenAI',
            'category' => 'ai',
            'description' => 'AI drafts (workouts, summaries) via OpenAI models.',
            'credentials' => [
                'api_key' => ['label' => 'API key', 'required' => true, 'pattern' => '/^sk-[A-Za-z0-9_-]{20,}$/', 'secret' => true],
            ],
            'settings' => [
                'model' => ['label' => 'Model', 'type' => 'string', 'default' => null],
            ],
            'driver' => null,
            'status' => 'planned',
            'notes' => 'Implement App\\Contracts\\AI\\AiProvider for OpenAI and register it in AiProviderFactory.',
        ],
        'anthropic' => [
            'name' => 'Anthropic (Claude)',
            'category' => 'ai',
            'description' => 'AI drafts (workouts, summaries, alternatives) via Claude models.',
            'credentials' => [
                'api_key' => ['label' => 'API key', 'required' => true, 'pattern' => '/^sk-ant-[A-Za-z0-9_-]{20,}$/', 'secret' => true],
            ],
            'settings' => [
                'model' => ['label' => 'Model', 'type' => 'string', 'default' => 'claude-sonnet-5'],
                'max_tokens' => ['label' => 'Max output tokens', 'type' => 'integer', 'default' => 16000],
            ],
            'driver' => \App\Services\AI\Providers\AnthropicAiProvider::class,
            'status' => 'available',
            'notes' => 'Uses the Messages API over HTTP. Only used when enabled with an API key.',
        ],
    ],

    // Anthropic Messages API (raw HTTP).
    'anthropic' => [
        'base_url' => env('ANTHROPIC_BASE_URL', 'https://api.anthropic.com'),
        'version' => '2023-06-01',
        'default_model' => env('ANTHROPIC_DEFAULT_MODEL', 'claude-sonnet-5'),
        'timeout' => 120,
    ],
];
