<?php

namespace App\Services\Cms;

use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Models\Gym;

/**
 * Platform-default legal page TEMPLATES (seed content, editable per gym in Admin → Website → Pages).
 * They are generic starting points and must be reviewed by the gym's own legal advisor.
 * ensureFor() only creates missing pages — it never overwrites a gym's edits.
 */
class LegalPageTemplates
{
    private const NOTICE_EN = "> **Template notice:** this is a generic template provided by the platform. It is not legal advice. Have it reviewed and adapted by your own legal advisor before publishing.\n\n";

    private const NOTICE_AR = "> **تنبيه:** هذا نموذج عام توفره المنصة وليس استشارة قانونية. يجب مراجعته وتعديله من قبل مستشارك القانوني قبل النشر.\n\n";

    public static function pages(): array
    {
        return [
            'terms' => [
                'title' => ['en' => 'Terms of Service', 'ar' => 'شروط الخدمة'],
                'body' => [
                    'en' => self::NOTICE_EN."## 1. About these terms\nThese terms govern your use of {{gym}}'s website, apps and coaching services. By creating an account or using our services you agree to them.\n\n## 2. Your account\n- You must provide accurate information and keep your login details confidential.\n- You are responsible for activity under your account.\n- You must be at least 16 years old, or have a parent/guardian's consent.\n\n## 3. Services\nWe provide training programs, coaching, progress tracking and related tools. Programs are general fitness guidance and are adapted by your coach based on the information you share.\n\n## 4. Not medical software\nThe platform is **not a medical device or medical software**. It does not diagnose, treat or prevent any disease. Consult a qualified healthcare professional before starting any exercise or nutrition program, especially if you have a medical condition, injury or are pregnant.\n\n## 5. Acceptable use\nDo not misuse the services, share content you do not have rights to, harass others, or attempt to access other users' data.\n\n## 6. Payments\nFees, renewals and refunds are described in the Membership Terms and the Cancellation Policy.\n\n## 7. Liability\nTo the extent permitted by law, we are not liable for indirect losses or for injuries resulting from exercises performed against the advice of a coach or healthcare professional.\n\n## 8. Changes\nWe may update these terms. We will notify you of material changes; continued use means you accept the updated terms.\n\n## 9. Contact\nQuestions? Use our contact page.",
                    'ar' => self::NOTICE_AR."## 1. حول هذه الشروط\nتحكم هذه الشروط استخدامك لموقع {{gym}} وتطبيقاته وخدمات التدريب. بإنشائك حسابًا أو استخدامك لخدماتنا فإنك توافق عليها.\n\n## 2. حسابك\n- يجب تقديم معلومات صحيحة والحفاظ على سرية بيانات الدخول.\n- أنت مسؤول عن أي نشاط يتم عبر حسابك.\n- يجب ألا يقل عمرك عن 16 عامًا أو الحصول على موافقة ولي الأمر.\n\n## 3. الخدمات\nنقدم برامج تدريبية وتدريبًا شخصيًا وتتبعًا للتقدم وأدوات ذات صلة. البرامج إرشادات لياقة عامة يكيّفها مدربك وفق المعلومات التي تشاركها.\n\n## 4. ليست برمجية طبية\nالمنصة **ليست جهازًا أو برمجية طبية** ولا تشخّص أي مرض أو تعالجه أو تمنعه. استشر مختصًا صحيًا مؤهلًا قبل بدء أي برنامج تمارين أو تغذية، خاصة إذا كانت لديك حالة صحية أو إصابة أو حمل.\n\n## 5. الاستخدام المقبول\nلا تُسئ استخدام الخدمات ولا تشارك محتوى لا تملك حقوقه ولا تضايق الآخرين ولا تحاول الوصول إلى بيانات المستخدمين الآخرين.\n\n## 6. المدفوعات\nالرسوم والتجديد والاسترداد موضحة في شروط العضوية وسياسة الإلغاء.\n\n## 7. المسؤولية\nفي حدود ما يسمح به القانون، لا نتحمل مسؤولية الخسائر غير المباشرة أو الإصابات الناتجة عن أداء تمارين خلافًا لنصيحة المدرب أو المختص الصحي.\n\n## 8. التعديلات\nقد نحدّث هذه الشروط وسنبلغك بالتغييرات الجوهرية، ويعني استمرارك في الاستخدام قبولك لها.\n\n## 9. التواصل\nللاستفسارات استخدم صفحة التواصل.",
                ],
            ],
            'privacy' => [
                'title' => ['en' => 'Privacy Policy', 'ar' => 'سياسة الخصوصية'],
                'body' => [
                    'en' => self::NOTICE_EN."## What we collect\n- **Account data:** name, email, phone, profile photo.\n- **Fitness data:** goals, workouts, measurements, progress photos, check-ins, habits and nutrition logs you or your coach record.\n- **Health-related data** you choose to share (e.g. injuries) — processed only with your explicit consent.\n- **Technical data:** device, IP address and usage logs for security.\n\n## Why we use it\nTo deliver coaching, track your progress, process payments, send service notifications and keep the platform secure. We never sell your personal data.\n\n## Who can see it\nYour assigned coach(es) and authorised gym staff. Progress photos follow the visibility you choose.\n\n## Your rights\n- **Export:** download a copy of your data from your profile (Privacy → Export my data).\n- **Deletion:** request account deletion; your account is deactivated immediately and personal data is anonymized after the retention period.\n- **Consent:** review or withdraw optional consents (marketing, photos, health data) at any time.\n\n## Retention\nWe keep data while your account is active. Accounting records may be kept longer where the law requires.\n\n## Security\nData is encrypted in transit, access is role-based and audited.\n\n## Contact\nFor privacy questions use our contact page.",
                    'ar' => self::NOTICE_AR."## ما الذي نجمعه\n- **بيانات الحساب:** الاسم والبريد الإلكتروني والهاتف وصورة الملف.\n- **بيانات اللياقة:** الأهداف والتمارين والقياسات وصور التقدم والمتابعات والعادات وسجلات التغذية التي تسجلها أنت أو مدربك.\n- **البيانات الصحية** التي تختار مشاركتها (مثل الإصابات) — تُعالج فقط بموافقتك الصريحة.\n- **البيانات التقنية:** الجهاز وعنوان IP وسجلات الاستخدام لأغراض الأمان.\n\n## لماذا نستخدمها\nلتقديم التدريب وتتبع تقدمك ومعالجة المدفوعات وإرسال إشعارات الخدمة والحفاظ على أمان المنصة. لا نبيع بياناتك الشخصية أبدًا.\n\n## من يمكنه رؤيتها\nمدربك المعيّن وطاقم النادي المخوّل. تتبع صور التقدم إعدادات الظهور التي تختارها.\n\n## حقوقك\n- **التصدير:** نزّل نسخة من بياناتك من ملفك الشخصي (الخصوصية ← تصدير بياناتي).\n- **الحذف:** اطلب حذف حسابك؛ يتم إيقافه فورًا وإخفاء هوية بياناتك بعد فترة الاحتفاظ.\n- **الموافقات:** راجع أو اسحب الموافقات الاختيارية (التسويق، الصور، البيانات الصحية) في أي وقت.\n\n## الاحتفاظ\nنحتفظ بالبيانات طوال نشاط حسابك، وقد نحتفظ بالسجلات المحاسبية لمدة أطول عندما يتطلب القانون ذلك.\n\n## الأمان\nالبيانات مشفرة أثناء النقل والوصول قائم على الأدوار ومُدقق.\n\n## التواصل\nلأسئلة الخصوصية استخدم صفحة التواصل.",
                ],
            ],
            'cancellation-policy' => [
                'title' => ['en' => 'Cancellation Policy', 'ar' => 'سياسة الإلغاء'],
                'body' => [
                    'en' => self::NOTICE_EN."## Memberships\n- You can cancel a recurring membership at any time from your account or by contacting us.\n- Cancellation takes effect at the end of the current billing period; you keep access until then.\n- Fees already paid for the current period are non-refundable unless required by law.\n\n## Sessions & appointments\n- Please cancel or reschedule at least **24 hours** in advance.\n- Late cancellations or no-shows may count as a used session.\n\n## Digital programs\nDigital programs give immediate access to content. Refund requests are reviewed case by case within **14 days** of purchase if the content has not been substantially used.\n\n## Medical exceptions\nIf you cannot train for medical reasons, contact us — we may freeze your membership on presentation of a medical note.",
                    'ar' => self::NOTICE_AR."## العضويات\n- يمكنك إلغاء العضوية المتجددة في أي وقت من حسابك أو بالتواصل معنا.\n- يسري الإلغاء في نهاية فترة الفوترة الحالية ويظل وصولك متاحًا حتى ذلك الحين.\n- الرسوم المدفوعة للفترة الحالية غير قابلة للاسترداد ما لم يقتضِ القانون خلاف ذلك.\n\n## الجلسات والمواعيد\n- يرجى الإلغاء أو إعادة الجدولة قبل **24 ساعة** على الأقل.\n- قد يُحتسب الإلغاء المتأخر أو عدم الحضور جلسة مستخدمة.\n\n## البرامج الرقمية\nتمنح البرامج الرقمية وصولًا فوريًا للمحتوى. تُراجع طلبات الاسترداد كل حالة على حدة خلال **14 يومًا** من الشراء إذا لم يُستخدم المحتوى بشكل كبير.\n\n## الاستثناءات الطبية\nإذا لم تتمكن من التدريب لأسباب طبية تواصل معنا — قد نجمّد عضويتك عند تقديم تقرير طبي.",
                ],
            ],
            'membership-terms' => [
                'title' => ['en' => 'Membership Terms', 'ar' => 'شروط العضوية'],
                'body' => [
                    'en' => self::NOTICE_EN."## Plans & billing\n- Plan prices, durations and included services are shown at checkout.\n- Recurring plans renew automatically at the end of each period until cancelled.\n- Prices may change with at least 30 days' notice before your next renewal.\n\n## Access\n- Your membership is personal and non-transferable.\n- Follow the gym rules and staff instructions at all times.\n\n## Freezing\nMemberships may be frozen according to the gym's freeze rules (e.g. travel or medical reasons).\n\n## Health declaration\nBy joining, you confirm you are fit to exercise or have consulted a doctor, and that you will tell your coach about any injuries or medical conditions.\n\n## Termination\nWe may suspend memberships for non-payment or serious breach of gym rules.",
                    'ar' => self::NOTICE_AR."## الباقات والفوترة\n- تظهر أسعار الباقات ومددها والخدمات المشمولة عند الدفع.\n- تتجدد الباقات المتكررة تلقائيًا في نهاية كل فترة حتى إلغائها.\n- قد تتغير الأسعار بإشعار مسبق لا يقل عن 30 يومًا قبل التجديد التالي.\n\n## الوصول\n- العضوية شخصية وغير قابلة للتحويل.\n- التزم بقواعد النادي وتعليمات الطاقم في جميع الأوقات.\n\n## التجميد\nيمكن تجميد العضويات وفق قواعد التجميد في النادي (مثل السفر أو الأسباب الطبية).\n\n## الإقرار الصحي\nبانضمامك تؤكد أنك لائق لممارسة الرياضة أو أنك استشرت طبيبًا، وأنك ستُبلغ مدربك بأي إصابة أو حالة صحية.\n\n## الإنهاء\nيجوز لنا إيقاف العضوية لعدم السداد أو للمخالفة الجسيمة لقواعد النادي.",
                ],
            ],
            'coaching-disclaimer' => [
                'title' => ['en' => 'Coaching Disclaimer', 'ar' => 'إخلاء مسؤولية التدريب'],
                'body' => [
                    'en' => self::NOTICE_EN."## General fitness guidance only\nTraining programs, nutrition targets, readiness scores and any AI-assisted suggestions provided through this platform are **general fitness guidance**, reviewed by your coach. They are **not medical advice**.\n\n## Not medical software\nThis platform is not medical software and is not intended to diagnose, treat, cure or prevent any disease or injury. Estimated values (such as one-rep maxes, calorie targets or recovery scores) are approximations.\n\n## Your responsibility\n- Consult a physician before beginning any new exercise or nutrition program.\n- Stop exercising and seek medical help if you feel pain, dizziness, chest discomfort or shortness of breath.\n- Inform your coach about injuries, medications and medical conditions.\n\n## Results\nResults vary between individuals and depend on adherence, sleep, nutrition and other factors. No specific outcome is guaranteed.",
                    'ar' => self::NOTICE_AR."## إرشادات لياقة عامة فقط\nالبرامج التدريبية وأهداف التغذية ودرجات الجاهزية وأي اقتراحات مدعومة بالذكاء الاصطناعي عبر هذه المنصة هي **إرشادات لياقة عامة** يراجعها مدربك، وهي **ليست نصيحة طبية**.\n\n## ليست برمجية طبية\nهذه المنصة ليست برمجية طبية ولا تهدف إلى تشخيص أي مرض أو إصابة أو علاجه أو شفائه أو الوقاية منه. القيم التقديرية (مثل الحد الأقصى لتكرار واحد أو أهداف السعرات أو درجات الاستشفاء) تقريبية.\n\n## مسؤوليتك\n- استشر طبيبًا قبل بدء أي برنامج تمارين أو تغذية جديد.\n- توقف عن التمرين واطلب المساعدة الطبية إذا شعرت بألم أو دوار أو انزعاج في الصدر أو ضيق في التنفس.\n- أبلغ مدربك بالإصابات والأدوية والحالات الصحية.\n\n## النتائج\nتختلف النتائج من شخص لآخر وتعتمد على الالتزام والنوم والتغذية وعوامل أخرى، ولا نضمن نتيجة محددة.",
                ],
            ],
        ];
    }

    /** Create missing legal pages for a gym (published, footer-linked). Never overwrites edits. */
    public static function ensureFor(Gym $gym): void
    {
        tenant()->runAs($gym->id, function () use ($gym) {
            $order = 100;
            foreach (self::pages() as $slug => $tpl) {
                $order++;
                if (CmsPage::withTrashed()->where('slug', $slug)->exists()) {
                    continue;
                }
                $body = array_map(fn ($t) => str_replace('{{gym}}', $gym->name, $t), $tpl['body']);
                $page = CmsPage::create([
                    'slug' => $slug,
                    'title' => $tpl['title'],
                    'type' => 'legal',
                    'template' => 'legal',
                    'status' => 'published',
                    'published_at' => now(),
                    'show_in_nav' => false,
                    'nav_location' => 'footer',
                    'nav_order' => $order,
                ]);
                CmsSection::create(['page_id' => $page->id, 'type' => 'text', 'order' => 0, 'is_visible' => true, 'data' => ['heading' => $tpl['title'], 'body' => $body]]);
            }
        });
    }
}
