<?php

namespace App\Services\Admin;

/** Technical option sets for player profile fields. */
final class PlayerRules
{
    public const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];

    public const VISIBILITIES = ['private', 'coach', 'gym'];

    public const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

    public const SOCIAL_NETWORKS = ['website', 'facebook', 'instagram', 'x', 'twitter', 'tiktok', 'youtube', 'linkedin', 'snapchat', 'whatsapp', 'telegram'];
}
