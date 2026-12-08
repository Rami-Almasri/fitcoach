<?php

/*
| CMS / public website technical configuration (not business content).
| Public URLs: the gym's own `website` (if set) is used as the base; otherwise FRONTEND_URL and every
| URL gets `?gym={slug}` so the shared SPA can resolve the tenant.
*/

return [
    // Public SPA route patterns used for canonical URLs and the sitemap. {slug} is replaced.
    'paths' => [
        'home' => '/',
        'page' => '/{slug}',
        'blog' => '/blog',
        'post' => '/blog/{slug}',
        'coaches' => '/coaches',
        'coach' => '/coaches/{slug}',
        'programs' => '/programs',
        'program' => '/programs/{slug}',
        'exercise' => '/exercises/{slug}',
        'faq' => '/faq',
        'contact' => '/contact',
    ],

    // Paths blocked for crawlers in robots.txt (portals are private).
    'robots_disallow' => ['/admin', '/coach', '/player', '/login', '/register', '/reset-password'],

    // Max sections per page.
    'max_sections' => 40,

    // Preview token lifetime.
    'preview_ttl_hours' => 24,

    // Max items in a sitemap (per entity type).
    'sitemap_limit' => 5000,

    // Contact form throttle: attempts per minute per IP.
    'contact_throttle_per_minute' => 5,
];
