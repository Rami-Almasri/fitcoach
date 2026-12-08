<?php

namespace Database\Seeders\Modules;

use App\Models\Announcement;
use App\Models\Conversation;
use App\Models\ConversationParticipant;
use App\Models\Gym;
use App\Models\Message;
use App\Models\NotificationTemplate;
use App\Models\User;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;

/**
 * M08 Communication.
 *  - Always: platform notification templates (en + ar) for message.received, announcement, user.welcome
 *    and password.reset (membership/payment templates belong to billing; training events to M04).
 *  - Demo (non-production): Alex ↔ Jordan and Alex ↔ Maya conversations, a staff group, one sent announcement.
 * Idempotent.
 */
class M08CommunicationSeeder extends Seeder
{
    public function run(TenantContext $tenant): void
    {
        $this->templates();

        if (app()->isProduction()) {
            return;
        }
        $gym = Gym::where('slug', 'iron-house')->first();
        if (! $gym) {
            return;
        }
        $tenant->runAs($gym->id, fn () => $this->demo($gym));
    }

    private function templates(): void
    {
        $templates = [
            ['message.received', 'in_app', '/messages/{{conversation_id}}',
                ['en' => 'New message from {{sender_name}}', 'ar' => 'رسالة جديدة من {{sender_name}}'],
                ['en' => '{{message_preview}}', 'ar' => '{{message_preview}}']],
            ['message.received', 'push', '/messages/{{conversation_id}}',
                ['en' => '{{sender_name}}', 'ar' => '{{sender_name}}'],
                ['en' => '{{message_preview}}', 'ar' => '{{message_preview}}']],
            ['announcement', 'in_app', '/notifications',
                ['en' => '{{title}}', 'ar' => '{{title}}'],
                ['en' => '{{body}}', 'ar' => '{{body}}']],
            ['announcement', 'mail', '/notifications',
                ['en' => '{{gym_name}}: {{title}}', 'ar' => '{{gym_name}}: {{title}}'],
                ['en' => "{{body}}\n\n— {{author_name}}", 'ar' => "{{body}}\n\n— {{author_name}}"]],
            ['announcement', 'push', '/notifications',
                ['en' => '{{title}}', 'ar' => '{{title}}'],
                ['en' => '{{body}}', 'ar' => '{{body}}']],
            ['user.welcome', 'in_app', '/',
                ['en' => 'Welcome to {{gym_name}}, {{name}}!', 'ar' => 'أهلاً بك في {{gym_name}} يا {{name}}!'],
                ['en' => 'Your account is ready. Complete your profile so your coach can tailor your plan.', 'ar' => 'حسابك جاهز. أكمل ملفك الشخصي ليتمكن مدربك من تخصيص خطتك.']],
            ['user.welcome', 'mail', null,
                ['en' => 'Welcome to {{gym_name}}', 'ar' => 'مرحباً بك في {{gym_name}}'],
                ['en' => "Hi {{name}},\n\nYour {{gym_name}} account has been created. Sign in to set up your profile, view your training plan and message your coach.\n\nSign in: {{login_url}}",
                    'ar' => "مرحباً {{name}}،\n\nتم إنشاء حسابك في {{gym_name}}. سجّل الدخول لإعداد ملفك الشخصي ومشاهدة خطتك التدريبية ومراسلة مدربك.\n\nتسجيل الدخول: {{login_url}}"]],
            ['password.reset', 'mail', null,
                ['en' => 'Reset your {{app_name}} password', 'ar' => 'إعادة تعيين كلمة المرور في {{app_name}}'],
                ['en' => "Hi {{name}},\n\nWe received a request to reset your password. Use the button below to choose a new one. This link expires in {{expire_minutes}} minutes.\n\nIf you did not request this, you can ignore this e-mail.",
                    'ar' => "مرحباً {{name}}،\n\nتلقينا طلباً لإعادة تعيين كلمة المرور. استخدم الزر أدناه لاختيار كلمة مرور جديدة. تنتهي صلاحية الرابط خلال {{expire_minutes}} دقيقة.\n\nإذا لم تطلب ذلك يمكنك تجاهل هذه الرسالة."]],
        ];

        $events = config('fitcoach_notification_events.events', []);
        $globals = array_keys(config('fitcoach_notification_events.global_variables', []));
        foreach ($templates as [$event, $channel, $url, $title, $body]) {
            $t = NotificationTemplate::withoutGymScope()->firstOrNew(['gym_id' => null, 'event' => $event, 'channel' => $channel]);
            $t->gym_id = null;
            $t->fill([
                'title' => $title,
                'body' => $body,
                'action_url' => $url,
                'variables' => array_merge($globals, array_keys($events[$event]['variables'] ?? [])),
                'is_active' => $t->exists ? $t->is_active : true,
            ])->save();
        }
    }

    private function demo(Gym $gym): void
    {
        $users = User::whereIn('email', [
            'coach@ironhouse.test', 'player@ironhouse.test', 'maya@ironhouse.test', 'layla@ironhouse.test', 'owner@ironhouse.test',
        ])->get()->keyBy('email');
        $alex = $users->get('coach@ironhouse.test');
        $jordan = $users->get('player@ironhouse.test');
        $maya = $users->get('maya@ironhouse.test');
        if (! $alex || ! $jordan) {
            return;
        }

        $this->direct($alex, $jordan, [
            [3, 9 * 60, $alex, "Morning Jordan! I've updated your hypertrophy block — week 3 adds a fourth set on bench and rows."],
            [3, 9 * 60 + 14, $jordan, 'Nice, thanks coach. Should I keep the same weight for the extra set?'],
            [3, 9 * 60 + 20, $alex, 'Keep it at 80 kg for all four sets. If the last set is RPE 8 or lower, go up 2.5 kg next session.'],
            [2, 18 * 60 + 5, $jordan, 'Bench felt strong today, 4x8 at 80 kg. Last set was maybe RPE 8.'],
            [2, 18 * 60 + 30, $alex, "That's great progress. Bump to 82.5 kg on Thursday. How is the shoulder feeling?"],
            [2, 18 * 60 + 42, $jordan, 'No pain at all, the extra warm-up sets help a lot.'],
            [1, 12 * 60, $alex, 'Also — I set your targets at 2,800 kcal and 180 g protein. Try to log your meals this week so we can check.'],
            [1, 12 * 60 + 9, $jordan, 'Will do. Is it ok to have dates and labneh as a pre-workout snack?'],
            [0, 8 * 60 + 15, $alex, 'Yes, perfect — 3–4 dates plus labneh about an hour before training works well.'],
        ], 1);

        if ($maya) {
            $this->direct($alex, $maya, [
                [4, 10 * 60, $alex, 'Hi Maya, welcome aboard! Your first program starts Monday — three full-body sessions a week.'],
                [4, 11 * 60, $maya, 'Thank you! I am a bit nervous about the squats, I have never done them with a barbell.'],
                [4, 11 * 60 + 20, $alex, "Totally normal. We'll start with goblet squats and I'll check your form in person on Wednesday."],
                [1, 19 * 60, $maya, 'Finished session 2! Legs are sore but I feel great.'],
                [1, 19 * 60 + 25, $alex, 'Well done! Soreness is normal in the first weeks. Keep your water intake up and get some sleep.'],
            ], 0);
        }

        if ($owner = $users->get('owner@ironhouse.test')) {
            Announcement::updateOrCreate(['gym_id' => $gym->id, 'title' => 'New opening hours from next month'], [
                'author_id' => $owner->id,
                'body' => "From the 1st, Iron House opens at 5:30 am on weekdays and stays open until 11 pm.\nWeekend hours are unchanged.",
                'audience' => 'all',
                'status' => Announcement::STATUS_SENT,
                'sent_at' => now()->subDays(2),
                'recipients_count' => User::where('gym_id', $gym->id)->count(),
            ]);
            Announcement::updateOrCreate(['gym_id' => $gym->id, 'title' => 'Summer transformation challenge'], [
                'author_id' => $owner->id,
                'body' => 'Our 8-week summer challenge kicks off soon. Ask your coach how to sign up!',
                'audience' => 'players',
                'status' => Announcement::STATUS_DRAFT,
            ]);
        }
    }

    /** @param array<int, array{0:int,1:int,2:User,3:string}> $script [daysAgo, minuteOfDay, sender, body] */
    private function direct(User $a, User $b, array $script, int $unreadForB): void
    {
        $conversation = Conversation::firstOrCreate(
            ['type' => Conversation::TYPE_DIRECT, 'direct_key' => Conversation::directKey($a->id, $b->id)],
            ['created_by' => $a->id]
        );
        foreach ([$a, $b] as $u) {
            ConversationParticipant::firstOrCreate(
                ['conversation_id' => $conversation->id, 'user_id' => $u->id],
                ['role' => 'member', 'joined_at' => now()->subDays(5)]
            );
        }
        if (Message::where('conversation_id', $conversation->id)->exists()) {
            return; // already seeded
        }

        $ids = [];
        foreach ($script as [$daysAgo, $minute, $sender, $body]) {
            $at = now()->startOfDay()->subDays($daysAgo)->addMinutes($minute);
            $m = new Message(['conversation_id' => $conversation->id, 'sender_id' => $sender->id, 'body' => $body, 'type' => 'text']);
            $m->created_at = $at;
            $m->updated_at = $at;
            $m->save();
            $ids[] = [$m->id, $sender->id];
            $conversation->last_message_at = $at;
        }
        $conversation->save();

        $lastId = end($ids)[0];
        // a has read everything; b has the last $unreadForB message(s) unread.
        ConversationParticipant::where('conversation_id', $conversation->id)->where("user_id", $a->id)
            ->update(['last_read_message_id' => $lastId, 'last_read_at' => now()]);
        $readUpTo = $unreadForB > 0 ? $ids[max(0, count($ids) - 1 - $unreadForB)][0] : $lastId;
        ConversationParticipant::where('conversation_id', $conversation->id)->where("user_id", $b->id)
            ->update(['last_read_message_id' => $readUpTo, 'last_read_at' => now()]);
    }
}
