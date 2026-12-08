<?php

namespace Tests\Feature\Comms;

use App\Models\FoodItem;
use App\Models\NotificationTemplate;
use Database\Seeders\Modules\M08CommunicationSeeder;
use Database\Seeders\Modules\M09NutritionSeeder;
use Tests\TestCase;

class CommsSeederTest extends TestCase
{
    public function test_catalogue_seeders_are_idempotent(): void
    {
        $this->seed([M08CommunicationSeeder::class, M09NutritionSeeder::class]);
        $this->seed([M08CommunicationSeeder::class, M09NutritionSeeder::class]);

        $this->assertGreaterThanOrEqual(80, FoodItem::withoutGymScope()->whereNull('gym_id')->count());
        $this->assertSame(1, NotificationTemplate::withoutGymScope()->whereNull('gym_id')
            ->where('event', 'message.received')->where('channel', 'in_app')->count());
        $welcome = NotificationTemplate::withoutGymScope()->where('event', 'user.welcome')->where('channel', 'mail')->first();
        $this->assertNotEmpty($welcome->getTranslation('body', 'ar', false));
    }
}
