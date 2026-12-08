<?php

namespace Database\Seeders\Modules;

use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Models\BlogTag;
use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Models\Coach;
use App\Models\Faq;
use App\Models\FaqCategory;
use App\Models\Gym;
use App\Models\MarketplaceListing;
use App\Models\NotificationTemplate;
use App\Models\ProgramPurchase;
use App\Models\ProgramReview;
use App\Models\User;
use App\Services\Cms\LegalPageTemplates;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * M12 — CMS & marketplace.
 * Always: `contact.received` notification templates, legal page templates for every gym (missing pages only).
 * Demo (non-production): Iron House website, FAQs, blog, a marketplace listing with reviews.
 */
class M12CmsSeeder extends Seeder
{
    public function run(): void
    {
        $this->templates();

        foreach (Gym::query()->get() as $gym) {
            LegalPageTemplates::ensureFor($gym);
        }

        if (app()->isProduction()) {
            return;
        }
        $iron = Gym::where('slug', 'iron-house')->first();
        if (! $iron) {
            return;
        }

        tenant()->runAs($iron->id, function () use ($iron) {
            $this->site($iron);
            $this->faqs();
            $this->blog();
            $this->marketplace($iron);
        });
    }

    private function templates(): void
    {
        $rows = [
            'in_app' => [
                'title' => ['en' => 'New contact message from {{name}}', 'ar' => 'رسالة تواصل جديدة من {{name}}'],
                'body' => ['en' => '{{subject}} — {{message_excerpt}}', 'ar' => '{{subject}} — {{message_excerpt}}'],
            ],
            'mail' => [
                'title' => ['en' => 'New website message: {{subject}}', 'ar' => 'رسالة جديدة من الموقع: {{subject}}'],
                'body' => [
                    'en' => '{{name}} ({{email}}) sent a message through your website: "{{message_excerpt}}". Open the inbox to reply.',
                    'ar' => 'أرسل {{name}} ({{email}}) رسالة عبر موقعك: "{{message_excerpt}}". افتح صندوق الوارد للرد.',
                ],
            ],
        ];
        foreach ($rows as $channel => $t) {
            NotificationTemplate::withoutGymScope()->updateOrCreate(
                ['gym_id' => null, 'event' => 'contact.received', 'channel' => $channel],
                $t + ['variables' => ['name', 'email', 'subject', 'message_excerpt', 'message_id'], 'action_url' => '/admin/website/inbox/{{message_id}}', 'is_active' => true]
            );
        }
    }

    private function page(string $slug, array $attrs, array $sections): void
    {
        $page = CmsPage::withTrashed()->where('slug', $slug)->first();
        if ($page) {
            return; // never overwrite admin edits
        }
        $page = CmsPage::create(['slug' => $slug, 'status' => 'published', 'published_at' => now()] + $attrs);
        foreach ($sections as $i => [$type, $data]) {
            CmsSection::create(['page_id' => $page->id, 'type' => $type, 'order' => $i, 'is_visible' => true, 'data' => $data]);
        }
    }

    private function site(Gym $gym): void
    {
        $this->page('home', [
            'title' => ['en' => 'Home', 'ar' => 'الرئيسية'], 'type' => 'home', 'template' => 'home',
            'show_in_nav' => true, 'nav_location' => 'header', 'nav_order' => 0,
            'seo' => ['title' => ['en' => 'Strength coaching in Dubai', 'ar' => 'تدريب القوة في دبي'], 'description' => ['en' => 'Expert strength & conditioning coaching, data-driven programs and a community that keeps you consistent.', 'ar' => 'تدريب قوة ولياقة على يد خبراء وبرامج مبنية على البيانات ومجتمع يساعدك على الاستمرار.'], 'noindex' => false],
        ], [
            ['hero', ['heading' => ['en' => 'Get strong. Stay consistent.', 'ar' => 'كن قويًا. واستمر.'], 'subheading' => ['en' => 'Expert coaches, structured programs and progress you can measure — in the gym or online.', 'ar' => 'مدربون خبراء وبرامج منظمة وتقدم يمكنك قياسه — في النادي أو عبر الإنترنت.'], 'cta_label' => ['en' => 'Start your free trial', 'ar' => 'ابدأ تجربتك المجانية'], 'cta_url' => '/register', 'secondary_cta_label' => ['en' => 'Meet the coaches', 'ar' => 'تعرّف على المدربين'], 'secondary_cta_url' => '/coaches', 'overlay' => 0.45, 'alignment' => 'left']],
            ['stats', ['items' => [
                ['value' => '1,200', 'suffix' => '+', 'label' => ['en' => 'Members coached', 'ar' => 'عضو تم تدريبه']],
                ['value' => '9', 'label' => ['en' => 'Certified coaches', 'ar' => 'مدربين معتمدين']],
                ['value' => '50k', 'suffix' => '+', 'label' => ['en' => 'Workouts logged', 'ar' => 'تمرين مسجل']],
                ['value' => '4.9', 'label' => ['en' => 'Average rating', 'ar' => 'متوسط التقييم']],
            ]]],
            ['features', ['heading' => ['en' => 'Why Iron House', 'ar' => 'لماذا آيرون هاوس'], 'items' => [
                ['icon' => 'fitness_center', 'title' => ['en' => 'Personalised programs', 'ar' => 'برامج مخصصة'], 'text' => ['en' => 'Your coach builds and adjusts every block around your goals and schedule.', 'ar' => 'يبني مدربك كل مرحلة ويعدّلها وفق أهدافك وجدولك.']],
                ['icon' => 'insights', 'title' => ['en' => 'Measurable progress', 'ar' => 'تقدم قابل للقياس'], 'text' => ['en' => 'Track PRs, volume, body measurements and check-ins in one app.', 'ar' => 'تتبع أرقامك القياسية وحجم التمرين والقياسات والمتابعات في تطبيق واحد.']],
                ['icon' => 'groups', 'title' => ['en' => 'Real accountability', 'ar' => 'التزام حقيقي'], 'text' => ['en' => 'Weekly check-ins and direct messaging with your coach.', 'ar' => 'متابعات أسبوعية ومراسلة مباشرة مع مدربك.']],
                ['icon' => 'restaurant', 'title' => ['en' => 'Nutrition support', 'ar' => 'دعم غذائي'], 'text' => ['en' => 'Simple targets and habits that fit your lifestyle.', 'ar' => 'أهداف وعادات بسيطة تناسب نمط حياتك.']],
            ]]],
            ['coaches', ['heading' => ['en' => 'Meet your coaches', 'ar' => 'تعرّف على مدربيك'], 'mode' => 'all_public', 'limit' => 6]],
            ['pricing', ['heading' => ['en' => 'Memberships', 'ar' => 'العضويات'], 'subheading' => ['en' => 'No joining fee. Cancel anytime.', 'ar' => 'بدون رسوم انضمام. ألغِ في أي وقت.'], 'mode' => 'all_public']],
            ['testimonials', ['heading' => ['en' => 'What members say', 'ar' => 'ماذا يقول أعضاؤنا'], 'items' => [
                ['name' => 'Jordan R.', 'role' => ['en' => 'Member since 2025', 'ar' => 'عضو منذ 2025'], 'quote' => ['en' => 'I added 40 kg to my deadlift in six months and finally understand how to train.', 'ar' => 'أضفت 40 كغ إلى رفعتي الميتة خلال ستة أشهر وأخيرًا فهمت كيف أتدرب.'], 'rating' => 5],
                ['name' => 'Maya K.', 'role' => ['en' => 'Online coaching', 'ar' => 'تدريب عن بُعد'], 'quote' => ['en' => 'The weekly check-ins kept me on track while travelling for work.', 'ar' => 'المتابعات الأسبوعية أبقتني على المسار أثناء سفري للعمل.'], 'rating' => 5],
                ['name' => 'Ethan B.', 'quote' => ['en' => 'Structured, no-nonsense programming. Best coaching I have had.', 'ar' => 'برامج منظمة وعملية. أفضل تدريب حصلت عليه.'], 'rating' => 5],
            ]]],
            ['faq', ['heading' => ['en' => 'Frequently asked questions', 'ar' => 'الأسئلة الشائعة'], 'limit' => 6]],
            ['cta', ['heading' => ['en' => 'Ready to start?', 'ar' => 'مستعد للبدء؟'], 'text' => ['en' => 'Book a free consultation with a coach this week.', 'ar' => 'احجز استشارة مجانية مع مدرب هذا الأسبوع.'], 'button_label' => ['en' => 'Book now', 'ar' => 'احجز الآن'], 'button_url' => '/contact', 'style' => 'primary']],
        ]);

        $this->page('about', ['title' => ['en' => 'About', 'ar' => 'من نحن'], 'show_in_nav' => true, 'nav_location' => 'both', 'nav_order' => 1], [
            ['hero', ['heading' => ['en' => 'Built by coaches, for people who want results', 'ar' => 'أسسه مدربون لمن يريد نتائج حقيقية'], 'alignment' => 'center']],
            ['text', ['heading' => ['en' => 'Our story', 'ar' => 'قصتنا'], 'body' => [
                'en' => "Iron House started in 2019 as a small strength gym with one goal: **make good coaching accessible**.\n\nToday our team of certified coaches works with members in Dubai and online, combining proven strength principles with simple tracking so every session counts.\n\n### What we believe\n- Consistency beats intensity.\n- Progress should be measured, not guessed.\n- Coaching is a relationship, not a PDF.",
                'ar' => "بدأ آيرون هاوس عام 2019 كنادٍ صغير للقوة بهدف واحد: **جعل التدريب الجيد في متناول الجميع**.\n\nاليوم يعمل فريقنا من المدربين المعتمدين مع الأعضاء في دبي وعبر الإنترنت، ونجمع بين مبادئ القوة المجرّبة والتتبع البسيط لتكون كل حصة ذات قيمة.\n\n### ما نؤمن به\n- الاستمرارية أهم من الشدة.\n- التقدم يُقاس ولا يُخمّن.\n- التدريب علاقة وليس ملف PDF.",
            ]]],
            ['coaches', ['heading' => ['en' => 'The team', 'ar' => 'الفريق'], 'mode' => 'all_public']],
        ]);

        $this->page('services', ['title' => ['en' => 'Services', 'ar' => 'الخدمات'], 'show_in_nav' => true, 'nav_location' => 'header', 'nav_order' => 2], [
            ['features', ['heading' => ['en' => 'How we can help', 'ar' => 'كيف نساعدك'], 'items' => [
                ['icon' => 'person', 'title' => ['en' => '1:1 personal training', 'ar' => 'تدريب شخصي فردي'], 'text' => ['en' => 'In-gym sessions with a dedicated coach.', 'ar' => 'حصص داخل النادي مع مدرب مخصص.']],
                ['icon' => 'phone_iphone', 'title' => ['en' => 'Online coaching', 'ar' => 'تدريب عن بُعد'], 'text' => ['en' => 'App-based programming, weekly check-ins and messaging.', 'ar' => 'برامج عبر التطبيق ومتابعات أسبوعية ومراسلة.']],
                ['icon' => 'groups', 'title' => ['en' => 'Small-group strength', 'ar' => 'تدريب قوة لمجموعات صغيرة'], 'text' => ['en' => 'Coached sessions of up to 6 people.', 'ar' => 'حصص بإشراف مدرب حتى 6 أشخاص.']],
            ]]],
            ['programs', ['heading' => ['en' => 'Digital programs', 'ar' => 'البرامج الرقمية'], 'mode' => 'all_public', 'limit' => 3]],
            ['pricing', ['heading' => ['en' => 'Plans', 'ar' => 'الباقات'], 'mode' => 'all_public']],
        ]);

        $this->page('contact', ['title' => ['en' => 'Contact', 'ar' => 'تواصل معنا'], 'show_in_nav' => true, 'nav_location' => 'both', 'nav_order' => 3], [
            ['contact', ['heading' => ['en' => 'Get in touch', 'ar' => 'تواصل معنا'], 'text' => ['en' => 'Questions about memberships or coaching? Send us a message and we will reply within one business day.', 'ar' => 'لديك أسئلة عن العضويات أو التدريب؟ أرسل لنا رسالة وسنرد خلال يوم عمل واحد.'], 'show_form' => true, 'show_map' => true, 'show_hours' => true, 'show_social' => true]],
        ]);
    }

    private function faqs(): void
    {
        $data = [
            ['membership', ['en' => 'Membership', 'ar' => 'العضوية'], [
                [['en' => 'Is there a joining fee?', 'ar' => 'هل توجد رسوم انضمام؟'], ['en' => 'No. You only pay for your plan.', 'ar' => 'لا. تدفع فقط قيمة الباقة.']],
                [['en' => 'Can I freeze my membership?', 'ar' => 'هل يمكنني تجميد عضويتي؟'], ['en' => 'Yes, for travel or medical reasons — contact the front desk.', 'ar' => 'نعم، للسفر أو لأسباب طبية — تواصل مع الاستقبال.']],
                [['en' => 'How do I cancel?', 'ar' => 'كيف ألغي العضوية؟'], ['en' => 'From your account or by contacting us. Cancellation applies at the end of the billing period.', 'ar' => 'من حسابك أو بالتواصل معنا. يسري الإلغاء في نهاية فترة الفوترة.']],
                [['en' => 'Do you offer a trial?', 'ar' => 'هل تقدمون فترة تجريبية؟'], ['en' => 'Yes, a free 7-day trial including one coached session.', 'ar' => 'نعم، تجربة مجانية لمدة 7 أيام تشمل حصة مع مدرب.']],
            ]],
            ['coaching', ['en' => 'Coaching', 'ar' => 'التدريب'], [
                [['en' => 'I am a complete beginner. Is that OK?', 'ar' => 'أنا مبتدئ تمامًا، هل هذا مناسب؟'], ['en' => 'Absolutely. Programs start from your current level and progress gradually.', 'ar' => 'بالتأكيد. تبدأ البرامج من مستواك الحالي وتتدرج تدريجيًا.']],
                [['en' => 'How does online coaching work?', 'ar' => 'كيف يعمل التدريب عن بُعد؟'], ['en' => 'Your coach assigns workouts in the app, reviews your logs and weekly check-ins, and messages you with adjustments.', 'ar' => 'يعيّن مدربك التمارين في التطبيق ويراجع سجلاتك ومتابعاتك الأسبوعية ويراسلك بالتعديلات.']],
                [['en' => 'Can I change my coach?', 'ar' => 'هل يمكنني تغيير مدربي؟'], ['en' => 'Yes, just let us know and we will match you with another coach.', 'ar' => 'نعم، أبلغنا وسنوفّر لك مدربًا آخر.']],
            ]],
            ['app', ['en' => 'App & privacy', 'ar' => 'التطبيق والخصوصية'], [
                [['en' => 'Who can see my progress photos?', 'ar' => 'من يمكنه رؤية صور تقدمي؟'], ['en' => 'Only you and your coach by default. You control visibility in settings.', 'ar' => 'أنت ومدربك فقط افتراضيًا، ويمكنك التحكم في ذلك من الإعدادات.']],
                [['en' => 'Can I download my data?', 'ar' => 'هل يمكنني تنزيل بياناتي؟'], ['en' => 'Yes — Profile → Privacy → Export my data.', 'ar' => 'نعم — الملف الشخصي ← الخصوصية ← تصدير بياناتي.']],
                [['en' => 'Is the app medical advice?', 'ar' => 'هل التطبيق نصيحة طبية؟'], ['en' => 'No. It provides general fitness guidance reviewed by your coach. Consult a doctor for medical questions.', 'ar' => 'لا. يقدّم إرشادات لياقة عامة يراجعها مدربك. استشر طبيبًا للأسئلة الطبية.']],
            ]],
        ];
        foreach ($data as $ci => [$slug, $name, $items]) {
            $cat = FaqCategory::updateOrCreate(['slug' => $slug], ['name' => $name, 'order' => $ci]);
            foreach ($items as $i => [$q, $a]) {
                if (! Faq::where('category_id', $cat->id)->where('question->en', $q['en'])->exists()) {
                    Faq::create(['category_id' => $cat->id, 'question' => $q, 'answer' => $a, 'order' => $i, 'status' => 'published']);
                }
            }
        }
    }

    private function blog(): void
    {
        $author = User::where('email', 'coach@ironhouse.test')->first();
        $cats = [];
        foreach ([['training', 'Training', 'التدريب'], ['nutrition', 'Nutrition', 'التغذية'], ['recovery', 'Recovery', 'الاستشفاء']] as $i => [$slug, $en, $ar]) {
            $cats[$slug] = BlogCategory::updateOrCreate(['slug' => $slug], ['name' => ['en' => $en, 'ar' => $ar], 'order' => $i]);
        }
        $tags = [];
        foreach ([['strength', 'Strength', 'القوة'], ['beginners', 'Beginners', 'المبتدئين'], ['protein', 'Protein', 'البروتين'], ['sleep', 'Sleep', 'النوم'], ['hypertrophy', 'Hypertrophy', 'التضخيم']] as [$slug, $en, $ar]) {
            $tags[$slug] = BlogTag::updateOrCreate(['slug' => $slug], ['name' => ['en' => $en, 'ar' => $ar]]);
        }

        $posts = [
            ['progressive-overload-explained', 'training', ['strength', 'beginners'], 21,
                ['en' => 'Progressive overload, explained simply', 'ar' => 'زيادة الحمل التدريجي بشرح بسيط'],
                ['en' => 'The one principle behind every successful strength program — and four practical ways to apply it.', 'ar' => 'المبدأ الأساسي وراء كل برنامج قوة ناجح — وأربع طرق عملية لتطبيقه.'],
                ['en' => "Your body adapts to the demands you place on it. **Progressive overload** means gradually increasing those demands so adaptation never stops.\n\n## Four ways to progress\n1. **Add load** — 1–2.5 kg on upper-body lifts, 2.5–5 kg on lower-body lifts when you hit the top of your rep range.\n2. **Add reps** — work within a range (e.g. 8–12) and add a rep per set before adding weight.\n3. **Add sets** — increase weekly volume slowly, about one set per muscle per week.\n4. **Improve quality** — slower eccentrics, full range of motion, shorter rest at the same load.\n\n## Keep it sustainable\n- Change one variable at a time.\n- Log every session so you know what to beat.\n- Expect plateaus; a lighter week every 4–8 weeks helps you keep progressing.\n\n> Track your sets in the app and your coach will suggest the next step automatically.",
                 'ar' => "يتكيف جسمك مع المتطلبات التي تفرضها عليه. **زيادة الحمل التدريجي** تعني رفع هذه المتطلبات تدريجيًا كي لا يتوقف التكيف.\n\n## أربع طرق للتقدم\n1. **زيادة الوزن** — 1 إلى 2.5 كغ في تمارين الجزء العلوي و2.5 إلى 5 كغ في الجزء السفلي عند الوصول لأعلى نطاق التكرارات.\n2. **زيادة التكرارات** — تدرّب ضمن نطاق (مثل 8–12) وأضف تكرارًا لكل مجموعة قبل زيادة الوزن.\n3. **زيادة المجموعات** — ارفع الحجم الأسبوعي ببطء، نحو مجموعة واحدة لكل عضلة أسبوعيًا.\n4. **تحسين الجودة** — نزول أبطأ ومدى حركة كامل وراحة أقصر بنفس الوزن.\n\n## اجعلها مستدامة\n- غيّر متغيرًا واحدًا في كل مرة.\n- سجّل كل حصة لتعرف ما الذي عليك تجاوزه.\n- توقع الثبات؛ أسبوع أخف كل 4–8 أسابيع يساعدك على الاستمرار في التقدم.\n\n> سجّل مجموعاتك في التطبيق وسيقترح مدربك الخطوة التالية تلقائيًا."]],
            ['how-much-protein-do-you-need', 'nutrition', ['protein', 'hypertrophy'], 14,
                ['en' => 'How much protein do you actually need?', 'ar' => 'كم تحتاج فعلًا من البروتين؟'],
                ['en' => 'Evidence-based targets for building muscle and losing fat, plus easy ways to hit them.', 'ar' => 'أهداف مبنية على الأدلة لبناء العضلات وخسارة الدهون وطرق سهلة لتحقيقها.'],
                ['en' => "For most people who lift, a daily intake of **1.6–2.2 g of protein per kg of body weight** supports muscle growth and recovery.\n\n## Practical targets\n| Goal | Daily protein |\n|---|---|\n| General health | 1.2–1.6 g/kg |\n| Building muscle | 1.6–2.2 g/kg |\n| Fat loss (preserve muscle) | 2.0–2.4 g/kg |\n\n## Make it easy\n- Spread protein over 3–5 meals of roughly 25–40 g.\n- Build each meal around a protein source: eggs, Greek yoghurt, chicken, fish, lentils, tofu.\n- Use a shake when whole food is not practical.\n\n*If you have kidney disease or another medical condition, check with your doctor before increasing protein.*",
                 'ar' => "لمعظم من يمارسون تمارين المقاومة، يدعم تناول **1.6–2.2 غ من البروتين لكل كغ من وزن الجسم** يوميًا نمو العضلات والاستشفاء.\n\n## أهداف عملية\n| الهدف | البروتين اليومي |\n|---|---|\n| الصحة العامة | 1.2–1.6 غ/كغ |\n| بناء العضلات | 1.6–2.2 غ/كغ |\n| خسارة الدهون (مع الحفاظ على العضلات) | 2.0–2.4 غ/كغ |\n\n## اجعلها سهلة\n- وزّع البروتين على 3–5 وجبات بنحو 25–40 غ لكل وجبة.\n- ابنِ كل وجبة حول مصدر بروتين: البيض، الزبادي اليوناني، الدجاج، السمك، العدس، التوفو.\n- استخدم مخفوق البروتين عندما لا يكون الطعام الكامل عمليًا.\n\n*إذا كنت تعاني من مرض في الكلى أو حالة صحية أخرى، استشر طبيبك قبل زيادة البروتين.*"]],
            ['sleep-the-best-recovery-tool', 'recovery', ['sleep'], 7,
                ['en' => 'Sleep: the most underrated recovery tool', 'ar' => 'النوم: أكثر أدوات الاستشفاء التي نستهين بها'],
                ['en' => 'Why 7–9 hours matters for strength, appetite and mood — and a simple routine to get there.', 'ar' => 'لماذا تهم 7–9 ساعات للقوة والشهية والمزاج — وروتين بسيط للوصول إليها.'],
                ['en' => "Short sleep reduces training performance, increases perceived effort and makes appetite harder to manage.\n\n## A simple evening routine\n- Keep a consistent wake-up time, even on weekends.\n- Avoid caffeine within 8 hours of bed.\n- Dim screens and lights for the last hour.\n- Keep the bedroom cool, dark and quiet.\n\n## On tough nights\nOne bad night will not ruin your progress. Train as planned, maybe reduce the top set intensity, and prioritise sleep the following night.\n\nLog your sleep in daily check-ins so your coach can adjust training load.",
                 'ar' => "قلة النوم تقلل الأداء في التمرين وتزيد الإحساس بالجهد وتجعل التحكم في الشهية أصعب.\n\n## روتين مسائي بسيط\n- حافظ على وقت استيقاظ ثابت حتى في عطلة نهاية الأسبوع.\n- تجنّب الكافيين قبل النوم بثماني ساعات.\n- خفّف إضاءة الشاشات والأنوار في الساعة الأخيرة.\n- اجعل غرفة النوم باردة ومظلمة وهادئة.\n\n## في الليالي الصعبة\nليلة سيئة واحدة لن تفسد تقدمك. تدرّب كما هو مخطط، وربما خفّف شدة المجموعة الأثقل، وأعطِ الأولوية للنوم في الليلة التالية.\n\nسجّل نومك في المتابعة اليومية ليتمكن مدربك من تعديل حمل التدريب."]],
            ['your-first-month-in-the-gym', 'training', ['beginners'], 3,
                ['en' => 'Your first month in the gym: a beginner roadmap', 'ar' => 'شهرك الأول في النادي: خريطة طريق للمبتدئين'],
                ['en' => 'What to focus on in weeks 1–4 so training becomes a habit.', 'ar' => 'ما الذي تركز عليه في الأسابيع 1–4 ليصبح التمرين عادة.'],
                ['en' => "## Week 1–2: learn the patterns\nSquat, hinge, push, pull and carry. Use light loads and focus on technique.\n\n## Week 3–4: build the habit\nTrain 3 times per week, full body, 45–60 minutes. Add a little weight or a rep when sessions feel easy.\n\n## Beginner checklist\n- [ ] Book a technique session with a coach\n- [ ] Log every workout\n- [ ] Walk 7,000+ steps a day\n- [ ] Eat protein at every meal\n- [ ] Sleep 7+ hours\n\nThe goal of month one is not exhaustion — it is showing up.",
                 'ar' => "## الأسبوع 1–2: تعلّم الأنماط الحركية\nالقرفصاء، والانحناء من الورك، والدفع، والسحب، والحمل. استخدم أوزانًا خفيفة وركّز على الأسلوب.\n\n## الأسبوع 3–4: ابنِ العادة\nتدرّب 3 مرات أسبوعيًا تمارين لكامل الجسم لمدة 45–60 دقيقة. أضف وزنًا بسيطًا أو تكرارًا عندما تصبح الحصص سهلة.\n\n## قائمة المبتدئ\n- [ ] احجز حصة لتعلم الأسلوب مع مدرب\n- [ ] سجّل كل تمرين\n- [ ] امشِ أكثر من 7000 خطوة يوميًا\n- [ ] تناول البروتين في كل وجبة\n- [ ] نم 7 ساعات أو أكثر\n\nهدف الشهر الأول ليس الإرهاق — بل الالتزام بالحضور."]],
        ];
        foreach ($posts as [$slug, $cat, $tagSlugs, $daysAgo, $title, $excerpt, $content]) {
            if (BlogPost::withTrashed()->where('slug', $slug)->exists()) {
                continue;
            }
            $post = BlogPost::create([
                'slug' => $slug, 'author_id' => $author?->id, 'category_id' => $cats[$cat]->id,
                'title' => $title, 'excerpt' => $excerpt, 'content' => $content,
                'status' => 'published', 'published_at' => now()->subDays($daysAgo),
            ]);
            $post->tags()->sync(collect($tagSlugs)->map(fn ($t) => $tags[$t]->id)->all());
        }
    }

    private function marketplace(Gym $gym): void
    {
        $alex = Coach::whereHas('user', fn ($q) => $q->where('email', 'coach@ironhouse.test'))->first();
        if (! $alex) {
            return;
        }
        $programId = null;
        if (Schema::hasTable('programs')) {
            $programId = DB::table('programs')->where('gym_id', $gym->id)->whereNull('deleted_at')
                ->where('name', 'like', '%12-Week Hypertrophy%')->value('id');
        }

        $listing = MarketplaceListing::withTrashed()->where('slug', '12-week-hypertrophy-blueprint')->first()
            ?? MarketplaceListing::create([
                'coach_id' => $alex->id,
                'program_id' => $programId,
                'slug' => '12-week-hypertrophy-blueprint',
                'title' => ['en' => '12-Week Hypertrophy Blueprint', 'ar' => 'برنامج التضخيم العضلي لمدة 12 أسبوعًا'],
                'description' => [
                    'en' => "A structured 12-week muscle-building program for intermediate lifters. Four training days per week with planned progression, a deload every fourth week and clear exercise substitutions.\n\n**You get:** the full program in the app, rest timers, progression suggestions and PR tracking.",
                    'ar' => "برنامج منظم لبناء العضلات لمدة 12 أسبوعًا للمتدربين المتوسطين. أربعة أيام تدريب أسبوعيًا مع تدرج مخطط وأسبوع تخفيف كل أربعة أسابيع وبدائل واضحة للتمارين.\n\n**ستحصل على:** البرنامج كاملًا في التطبيق ومؤقتات الراحة واقتراحات التدرج وتتبع الأرقام القياسية.",
                ],
                'target_audience' => ['en' => 'Intermediate lifters with 6+ months of consistent training.', 'ar' => 'المتدربون المتوسطون الذين تدربوا بانتظام لأكثر من 6 أشهر.'],
                'price' => 49,
                'currency' => $gym->currency ?: 'USD',
                'duration_weeks' => 12,
                'difficulty' => 'intermediate',
                'included_features' => [
                    'en' => ['48 coached workouts', 'Progression built in', 'Deload weeks', 'Exercise video library', 'In-app logging & PR tracking'],
                    'ar' => ['48 تمرينًا موجّهًا', 'تدرج مدمج', 'أسابيع تخفيف', 'مكتبة فيديو للتمارين', 'تسجيل داخل التطبيق وتتبع الأرقام القياسية'],
                ],
                'status' => 'published',
                'published_at' => now()->subDays(30),
            ]);

        $reviews = [
            ['player@ironhouse.test', 5, 'Best program I have followed', 'Clear progression and the deload weeks really helped. Gained 3 kg of lean mass.'],
            ['maya@ironhouse.test', 4, 'Challenging but doable', 'Great structure. I swapped a couple of exercises using the suggested alternatives.'],
        ];
        foreach ($reviews as $i => [$email, $rating, $title, $body]) {
            $user = User::where('email', $email)->first();
            if (! $user) {
                continue;
            }
            $purchase = ProgramPurchase::firstOrCreate(
                ['listing_id' => $listing->id, 'user_id' => $user->id, 'status' => 'paid'],
                [
                    'player_id' => DB::table('players')->where('user_id', $user->id)->value('id'),
                    'reference' => 'MP-DEMO'.($i + 1).$user->id,
                    'price' => $listing->price, 'currency' => $listing->currency,
                    'purchased_at' => now()->subDays(25 - $i * 5), 'access_granted_at' => now()->subDays(25 - $i * 5),
                    'paid_key' => $listing->id.':'.$user->id,
                ]
            );
            ProgramReview::firstOrCreate(['purchase_id' => $purchase->id], [
                'listing_id' => $listing->id, 'user_id' => $user->id, 'rating' => $rating, 'title' => $title, 'body' => $body,
                'status' => 'approved', 'verified_purchase' => true, 'moderated_at' => now()->subDays(3),
            ]);
        }
        $listing->forceFill(['sales_count' => ProgramPurchase::where('listing_id', $listing->id)->where('status', 'paid')->count()])->saveQuietly();
        $listing->recalculateRating();
    }
}
