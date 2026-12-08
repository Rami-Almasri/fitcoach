<?php

namespace Tests\Feature\Comms;

use App\Models\NotificationTemplate;

trait CommsHelpers
{
    protected function platformTemplate(string $event, string $channel = 'in_app', array $attrs = []): NotificationTemplate
    {
        $t = new NotificationTemplate(array_merge([
            'event' => $event,
            'channel' => $channel,
            'title' => ['en' => 'T: {{recipient_name}}', 'ar' => 'ع'],
            'body' => ['en' => 'B: '.$event, 'ar' => 'نص'],
            'action_url' => null,
            'is_active' => true,
        ], $attrs));
        $t->gym_id = null;
        $t->save();

        return $t;
    }
}
