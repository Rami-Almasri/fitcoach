<?php

namespace Database\Seeders\Modules;

use App\Models\CustomField;
use App\Models\Gym;
use Illuminate\Database\Seeder;

/**
 * Admin / people module. Demo only: example custom player fields for Iron House Fitness.
 * Idempotent (updateOrCreate). No catalogue data is needed (permissions already exist).
 */
class M02AdminSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            return;
        }

        $gym = Gym::where('slug', 'iron-house')->first();
        if (! $gym) {
            return;
        }

        $fields = [
            [
                'key' => 'favorite_training_time',
                'label' => ['en' => 'Favorite training time', 'ar' => 'وقت التدريب المفضل'],
                'type' => 'select',
                'options' => [
                    ['value' => 'morning', 'label' => ['en' => 'Morning', 'ar' => 'صباحاً']],
                    ['value' => 'afternoon', 'label' => ['en' => 'Afternoon', 'ar' => 'ظهراً']],
                    ['value' => 'evening', 'label' => ['en' => 'Evening', 'ar' => 'مساءً']],
                ],
                'sort_order' => 1,
            ],
            [
                'key' => 'preferred_equipment',
                'label' => ['en' => 'Preferred equipment', 'ar' => 'المعدات المفضلة'],
                'type' => 'multiselect',
                'options' => [
                    ['value' => 'barbell', 'label' => ['en' => 'Barbell', 'ar' => 'بار حديد']],
                    ['value' => 'dumbbells', 'label' => ['en' => 'Dumbbells', 'ar' => 'دمبل']],
                    ['value' => 'kettlebells', 'label' => ['en' => 'Kettlebells', 'ar' => 'كيتل بل']],
                    ['value' => 'machines', 'label' => ['en' => 'Machines', 'ar' => 'أجهزة']],
                    ['value' => 'bodyweight', 'label' => ['en' => 'Bodyweight', 'ar' => 'وزن الجسم']],
                ],
                'sort_order' => 2,
            ],
        ];

        foreach ($fields as $field) {
            CustomField::withoutGymScope()->updateOrCreate(
                ['gym_id' => $gym->id, 'entity_type' => 'player', 'key' => $field['key']],
                $field + ['is_required' => false, 'is_active' => true, 'visible_to_player' => true]
            );
        }
    }
}
