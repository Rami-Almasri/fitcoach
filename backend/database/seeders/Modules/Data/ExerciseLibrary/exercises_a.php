<?php

/*
| Exercise seed data — group A (chest, shoulders, triceps).
| Format documented in Database\Seeders\Modules\M03ExerciseLibrarySeeder.
*/

return [
    [
        'slug' => 'barbell-bench-press',
        'name' => ['en' => 'Barbell Bench Press', 'ar' => 'ضغط البنش بالبار'],
        'description' => [
            'en' => 'The classic horizontal press performed lying on a flat bench. It is the primary barbell lift for building chest, front shoulder and triceps strength.',
            'ar' => 'تمرين الضغط الأفقي الكلاسيكي على بنش مستوٍ، وهو التمرين الأساسي بالبار لبناء قوة الصدر والكتف الأمامي والعضلة ثلاثية الرؤوس.',
        ],
        'instructions' => [
            'en' => "Shoulder blades pinned back and down\nFeet planted, slight arch in the upper back\nLower the bar to the mid-chest under control\nPress up and slightly back over the shoulders",
            'ar' => "ثبّت لوحي الكتف للخلف والأسفل\nثبّت القدمين على الأرض مع تقوس خفيف في أعلى الظهر\nأنزل البار إلى منتصف الصدر بتحكم\nادفع البار للأعلى وللخلف قليلًا فوق الكتفين",
        ],
        'setup' => [
            'en' => "1. Lie on the bench with your eyes directly under the bar.\n2. Grip the bar slightly wider than shoulder width, wrists stacked over elbows.\n3. Squeeze your shoulder blades together and plant your feet firmly on the floor.\n4. Unrack the bar with straight arms and bring it over your shoulders.",
            'ar' => "1. استلقِ على البنش بحيث تكون عيناك تحت البار مباشرة.\n2. أمسك البار بقبضة أعرض قليلًا من الكتفين مع استقامة الرسغين فوق المرفقين.\n3. اضمم لوحي الكتف وثبّت قدميك بقوة على الأرض.\n4. ارفع البار من الحامل بذراعين ممدودتين وضعه فوق الكتفين.",
        ],
        'execution' => [
            'en' => "1. Take a breath and brace your core.\n2. Lower the bar in a slight arc to touch the lower-middle chest, elbows about 45-70 degrees from your torso.\n3. Pause briefly without bouncing.\n4. Drive the bar back up to the start position, keeping your shoulder blades retracted.",
            'ar' => "1. خذ نفسًا وشدّ عضلات الجذع.\n2. أنزل البار بمسار قوسي خفيف حتى يلمس منتصف الصدر السفلي، مع إبقاء المرفقين بزاوية 45-70 درجة عن الجذع.\n3. توقف لحظة دون ارتداد البار عن الصدر.\n4. ادفع البار للأعلى حتى وضع البداية مع إبقاء لوحي الكتف مضمومين.",
        ],
        'breathing' => [
            'en' => 'Inhale and hold your breath as you lower the bar; exhale forcefully through the top half of the press.',
            'ar' => 'استنشق واحبس نفسك أثناء إنزال البار، ثم ازفر بقوة خلال النصف العلوي من الدفع.',
        ],
        'mistakes' => [
            'en' => "- Flaring the elbows to 90 degrees, stressing the shoulders\n- Bouncing the bar off the chest\n- Lifting the hips off the bench\n- Losing upper-back tightness at lockout",
            'ar' => "- فتح المرفقين بزاوية 90 درجة مما يجهد الكتفين\n- ارتداد البار عن الصدر\n- رفع الوركين عن البنش\n- فقدان شدّ أعلى الظهر عند نهاية الحركة",
        ],
        'safety' => [
            'en' => 'Always use a spotter or safety pins/arms when training heavy. Never use a thumbless (suicide) grip.',
            'ar' => 'استخدم دائمًا مساعدًا أو مصدات الأمان عند التدريب بأوزان ثقيلة، ولا تستخدم القبضة دون الإبهام أبدًا.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['middle-chest', 'primary', 90], ['upper-chest', 'secondary', 55], ['front-delts', 'secondary', 60], ['triceps', 'secondary', 60], ['lats', 'stabilizer', 25]],
        'equipment' => ['barbell', 'flat-bench'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['alternative', 'dumbbell-bench-press', 'equipment_unavailable', ['en' => 'Use dumbbells when no barbell or rack is free; allows a greater range of motion.', 'ar' => 'استخدم الدمبل عند عدم توفر البار أو الحامل، ويتيح مدى حركة أكبر.']],
            ['alternative', 'machine-chest-press', 'beginner', ['en' => 'A guided path suits beginners or lifters training around a shoulder issue.', 'ar' => 'المسار الموجَّه مناسب للمبتدئين أو لمن يتدرب مع إصابة في الكتف.']],
            ['alternative', 'push-up', 'equipment_unavailable', ['en' => 'Bodyweight horizontal press when no equipment is available.', 'ar' => 'ضغط أفقي بوزن الجسم عند عدم توفر الأدوات.']],
            ['progression', 'close-grip-bench-press', 'variation', ['en' => 'Narrow-grip variation that shifts more work to the triceps.', 'ar' => 'نسخة بقبضة ضيقة تنقل جزءًا أكبر من العمل إلى العضلة ثلاثية الرؤوس.']],
        ],
    ],
    [
        'slug' => 'dumbbell-bench-press',
        'name' => ['en' => 'Dumbbell Bench Press', 'ar' => 'ضغط البنش بالدمبل'],
        'description' => [
            'en' => 'A flat-bench press with a dumbbell in each hand. It builds the chest with a deeper stretch than the barbell and exposes left-right strength imbalances.',
            'ar' => 'ضغط على بنش مستوٍ بدمبل في كل يد، يبني الصدر بمدى إطالة أعمق من البار ويكشف الفروق في القوة بين الجانبين.',
        ],
        'instructions' => [
            'en' => "Shoulder blades squeezed together\nLower until you feel a stretch across the chest\nPress up and slightly in without clanking the dumbbells",
            'ar' => "اضمم لوحي الكتف\nانزل حتى تشعر بإطالة في الصدر\nادفع للأعلى ونحو الداخل قليلًا دون أن تتصادم الدمبلات",
        ],
        'setup' => [
            'en' => "1. Sit on the end of the bench with the dumbbells resting on your thighs.\n2. Lie back and use your knees to kick the dumbbells up to your chest.\n3. Press them up over your shoulders, palms facing your feet or slightly inward.\n4. Retract your shoulder blades and plant your feet.",
            'ar' => "1. اجلس على طرف البنش والدمبلات على فخذيك.\n2. استلقِ للخلف واستخدم ركبتيك لدفع الدمبلات إلى مستوى الصدر.\n3. ادفعها فوق الكتفين وراحتا اليدين نحو القدمين أو للداخل قليلًا.\n4. اضمم لوحي الكتف وثبّت قدميك.",
        ],
        'execution' => [
            'en' => "1. Lower the dumbbells slowly to the sides of your chest, elbows about 45 degrees from your body.\n2. Stop when the dumbbells are level with your chest or you feel a strong stretch.\n3. Press back up, bringing the dumbbells slightly together at the top.",
            'ar' => "1. أنزل الدمبلات ببطء إلى جانبي الصدر مع إبقاء المرفقين بزاوية 45 درجة تقريبًا.\n2. توقف عندما تصل الدمبلات إلى مستوى الصدر أو تشعر بإطالة قوية.\n3. ادفع للأعلى مع تقريب الدمبلات قليلًا في الأعلى.",
        ],
        'breathing' => [
            'en' => 'Inhale on the way down, exhale as you press up.',
            'ar' => 'استنشق أثناء النزول وازفر أثناء الدفع للأعلى.',
        ],
        'mistakes' => [
            'en' => "- Letting the dumbbells drift too far out to the sides\n- Dropping too deep and losing shoulder position\n- Pressing unevenly with one arm leading",
            'ar' => "- ترك الدمبلات تبتعد كثيرًا إلى الجانبين\n- النزول أعمق من اللازم وفقدان وضعية الكتف\n- الدفع بشكل غير متساوٍ بحيث تسبق إحدى الذراعين الأخرى",
        ],
        'safety' => [
            'en' => 'At the end of the set, bring the dumbbells to your chest and sit up with them on your thighs rather than dropping them out to the sides.',
            'ar' => 'في نهاية المجموعة أعد الدمبلات إلى صدرك واجلس بها على فخذيك بدل إسقاطها إلى الجانبين.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['middle-chest', 'primary', 90], ['upper-chest', 'secondary', 50], ['front-delts', 'secondary', 60], ['triceps', 'secondary', 50]],
        'equipment' => ['dumbbell', 'flat-bench'],
        'categories' => ['hypertrophy', 'strength'],
        'relations' => [
            ['alternative', 'barbell-bench-press', 'variation', ['en' => 'Barbell version allows heavier loading for strength.', 'ar' => 'نسخة البار تسمح بأوزان أثقل لبناء القوة.']],
            ['alternative', 'machine-chest-press', 'beginner', ['en' => 'More stable option if balancing the dumbbells is difficult.', 'ar' => 'خيار أكثر ثباتًا إذا كان التحكم بالدمبلات صعبًا.']],
            ['progression', 'incline-dumbbell-press', 'variation', ['en' => 'Incline angle shifts emphasis to the upper chest.', 'ar' => 'الزاوية المائلة تنقل التركيز إلى أعلى الصدر.']],
        ],
    ],
    [
        'slug' => 'incline-barbell-bench-press',
        'name' => ['en' => 'Incline Barbell Bench Press', 'ar' => 'ضغط البنش المائل بالبار'],
        'description' => [
            'en' => 'A barbell press on a bench set to 30-45 degrees. It emphasises the upper (clavicular) chest and front delts.',
            'ar' => 'ضغط بالبار على بنش مائل بزاوية 30-45 درجة، يركز على أعلى الصدر (الرأس الترقوي) والدالية الأمامية.',
        ],
        'instructions' => [
            'en' => "Bench at 30-45 degrees\nTouch the bar just below the collarbones\nKeep the shoulder blades back\nPress straight up over the shoulders",
            'ar' => "اضبط البنش على 30-45 درجة\nالمس البار أسفل عظمتي الترقوة مباشرة\nأبقِ لوحي الكتف للخلف\nادفع مباشرة للأعلى فوق الكتفين",
        ],
        'setup' => [
            'en' => "1. Set the bench to a 30-45 degree incline and position it so your eyes are under the bar.\n2. Grip the bar slightly wider than shoulder width.\n3. Retract your shoulder blades, plant your feet and unrack.",
            'ar' => "1. اضبط البنش بزاوية 30-45 درجة وضعه بحيث تكون عيناك تحت البار.\n2. أمسك البار بقبضة أعرض قليلًا من الكتفين.\n3. اضمم لوحي الكتف وثبّت قدميك ثم ارفع البار من الحامل.",
        ],
        'execution' => [
            'en' => "1. Lower the bar under control to the upper chest just below the collarbones.\n2. Keep the elbows slightly tucked, forearms vertical.\n3. Press the bar back up in a straight line until the arms are extended.",
            'ar' => "1. أنزل البار بتحكم إلى أعلى الصدر أسفل الترقوة مباشرة.\n2. أبقِ المرفقين قريبين قليلًا من الجسم والساعدين عموديين.\n3. ادفع البار للأعلى في خط مستقيم حتى تمتد الذراعان.",
        ],
        'breathing' => [
            'en' => 'Inhale and brace before lowering; exhale as you pass the hardest part of the press.',
            'ar' => 'استنشق وشدّ الجذع قبل الإنزال، وازفر عند تجاوز أصعب نقطة في الدفع.',
        ],
        'mistakes' => [
            'en' => "- Setting the bench too steep, turning it into a shoulder press\n- Lowering the bar to the mid-chest\n- Arching excessively so the chest flattens the incline",
            'ar' => "- ضبط البنش بزاوية حادة جدًا فيتحول التمرين إلى ضغط أكتاف\n- إنزال البار إلى منتصف الصدر\n- التقوس المفرط بحيث يلغي زاوية الميل",
        ],
        'safety' => [
            'en' => 'Use a spotter or safety arms. Reduce the load if you feel pinching at the front of the shoulder.',
            'ar' => 'استخدم مساعدًا أو مصدات أمان، وخفف الوزن إذا شعرت بانضغاط في مقدمة الكتف.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['upper-chest', 'primary', 90], ['front-delts', 'primary', 70], ['middle-chest', 'secondary', 50], ['triceps', 'secondary', 55]],
        'equipment' => ['barbell', 'incline-bench'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['alternative', 'incline-dumbbell-press', 'equipment_unavailable', ['en' => 'Dumbbell version when no incline rack is available.', 'ar' => 'نسخة الدمبل عند عدم توفر حامل بنش مائل.']],
            ['alternative', 'landmine-press', 'injury', ['en' => 'Arcing landmine path is friendlier for irritated shoulders.', 'ar' => 'مسار اللاندماين القوسي ألطف على الأكتاف المتهيجة.']],
        ],
    ],
    [
        'slug' => 'incline-dumbbell-press',
        'name' => ['en' => 'Incline Dumbbell Press', 'ar' => 'ضغط الدمبل المائل'],
        'description' => [
            'en' => 'A dumbbell press on an incline bench that targets the upper chest with a free, natural pressing path.',
            'ar' => 'ضغط بالدمبل على بنش مائل يستهدف أعلى الصدر بمسار دفع حر وطبيعي.',
        ],
        'instructions' => [
            'en' => "Bench at 30-45 degrees\nElbows slightly below and in front of the shoulders\nPress up and together over the upper chest",
            'ar' => "اضبط البنش على 30-45 درجة\nالمرفقان أسفل الكتفين وأمامهما قليلًا\nادفع للأعلى ونحو الداخل فوق أعلى الصدر",
        ],
        'setup' => [
            'en' => "1. Set the bench to 30-45 degrees and sit with the dumbbells on your thighs.\n2. Lie back and kick the dumbbells up to shoulder level.\n3. Retract the shoulder blades and plant your feet.",
            'ar' => "1. اضبط البنش على 30-45 درجة واجلس والدمبلات على فخذيك.\n2. استلقِ للخلف وارفع الدمبلات بمساعدة الركبتين إلى مستوى الكتفين.\n3. اضمم لوحي الكتف وثبّت قدميك.",
        ],
        'execution' => [
            'en' => "1. Press the dumbbells up until your arms are straight over the upper chest.\n2. Lower slowly until the dumbbells are beside the upper chest.\n3. Press back up without letting the elbows flare wide.",
            'ar' => "1. ادفع الدمبلات للأعلى حتى تمتد ذراعاك فوق أعلى الصدر.\n2. أنزلها ببطء حتى تصبح بجانب أعلى الصدر.\n3. ادفع مجددًا للأعلى دون فتح المرفقين كثيرًا.",
        ],
        'breathing' => [
            'en' => 'Inhale as you lower, exhale as you press.',
            'ar' => 'استنشق أثناء الإنزال وازفر أثناء الدفع.',
        ],
        'mistakes' => [
            'en' => "- Bench angle too high\n- Short range of motion\n- Shrugging the shoulders towards the ears",
            'ar' => "- زاوية البنش مرتفعة جدًا\n- مدى حركة قصير\n- رفع الكتفين نحو الأذنين",
        ],
        'safety' => [
            'en' => 'Control the dumbbells on the way down and finish each set by bringing them to the chest before sitting up.',
            'ar' => 'تحكم بالدمبلات أثناء النزول، وأنهِ كل مجموعة بإعادتها إلى الصدر قبل الجلوس.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['upper-chest', 'primary', 90], ['front-delts', 'primary', 65], ['middle-chest', 'secondary', 45], ['triceps', 'secondary', 45]],
        'equipment' => ['dumbbell', 'incline-bench'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'incline-barbell-bench-press', 'variation', ['en' => 'Barbell version allows heavier loading.', 'ar' => 'نسخة البار تسمح بأوزان أثقل.']],
            ['alternative', 'landmine-press', 'injury', ['en' => 'Shoulder-friendly upper-chest press.', 'ar' => 'ضغط لأعلى الصدر ألطف على الكتفين.']],
            ['regression', 'incline-push-up', 'beginner', ['en' => 'Bodyweight option for beginners.', 'ar' => 'خيار بوزن الجسم للمبتدئين.']],
        ],
    ],
    [
        'slug' => 'decline-bench-press',
        'name' => ['en' => 'Decline Bench Press', 'ar' => 'ضغط البنش المنحدر'],
        'description' => [
            'en' => 'A barbell press on a bench angled head-down. It emphasises the lower chest and usually allows a shorter, stronger range of motion.',
            'ar' => 'ضغط بالبار على بنش منحدر والرأس للأسفل، يركز على أسفل الصدر ويتيح عادةً مدى حركة أقصر وأقوى.',
        ],
        'instructions' => [
            'en' => "Hook the feet securely\nLower to the lower chest\nKeep the wrists stacked over the elbows",
            'ar' => "ثبّت القدمين جيدًا في المسند\nأنزل البار إلى أسفل الصدر\nأبقِ الرسغين فوق المرفقين",
        ],
        'setup' => [
            'en' => "1. Set the bench to a 15-30 degree decline and lock your legs under the pads.\n2. Lie back with your eyes under the bar.\n3. Grip slightly wider than shoulder width and have a spotter help you unrack.",
            'ar' => "1. اضبط البنش بانحدار 15-30 درجة وثبّت ساقيك تحت الوسائد.\n2. استلقِ بحيث تكون عيناك تحت البار.\n3. أمسك البار بقبضة أعرض قليلًا من الكتفين واطلب من المساعد مساعدتك في رفعه من الحامل.",
        ],
        'execution' => [
            'en' => "1. Lower the bar under control to the lower part of your chest.\n2. Pause lightly at the bottom.\n3. Press the bar back up over your shoulders.",
            'ar' => "1. أنزل البار بتحكم إلى الجزء السفلي من الصدر.\n2. توقف لحظة خفيفة في الأسفل.\n3. ادفع البار للأعلى فوق الكتفين.",
        ],
        'breathing' => [
            'en' => 'Inhale on the descent, exhale on the press. Avoid long breath holds while head-down.',
            'ar' => 'استنشق أثناء النزول وازفر أثناء الدفع، وتجنب حبس النفس طويلًا والرأس للأسفل.',
        ],
        'mistakes' => [
            'en' => "- Bringing the bar too high towards the neck\n- Excessive decline angle\n- Training without a spotter",
            'ar' => "- إنزال البار عاليًا نحو الرقبة\n- زاوية انحدار مبالغ فيها\n- التدريب دون مساعد",
        ],
        'safety' => [
            'en' => 'Always use a spotter: escaping a failed rep is difficult in the decline position. Sit up slowly to avoid dizziness.',
            'ar' => 'استخدم مساعدًا دائمًا لأن التخلص من تكرار فاشل صعب في الوضع المنحدر، واجلس ببطء لتجنب الدوار.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['lower-chest', 'primary', 90], ['middle-chest', 'secondary', 60], ['triceps', 'secondary', 55], ['front-delts', 'secondary', 40]],
        'equipment' => ['barbell', 'flat-bench'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['alternative', 'chest-dip', 'equipment_unavailable', ['en' => 'Dips also emphasise the lower chest.', 'ar' => 'تمرين المتوازي يركز أيضًا على أسفل الصدر.']],
            ['alternative', 'barbell-bench-press', 'variation', ['en' => 'Flat version for overall chest development.', 'ar' => 'النسخة المستوية لتطوير الصدر بشكل عام.']],
        ],
    ],
    [
        'slug' => 'machine-chest-press',
        'name' => ['en' => 'Machine Chest Press', 'ar' => 'ضغط الصدر على الجهاز'],
        'description' => [
            'en' => 'A seated chest press on a guided machine. The fixed path makes it ideal for beginners, high-rep hypertrophy work and safe training to failure.',
            'ar' => 'ضغط صدر جالسًا على جهاز بمسار موجّه، مثالي للمبتدئين وللتكرارات العالية للتضخيم وللتدريب الآمن حتى الفشل.',
        ],
        'instructions' => [
            'en' => "Handles at mid-chest height\nBack and shoulder blades against the pad\nPress without locking the elbows hard",
            'ar' => "المقابض بمستوى منتصف الصدر\nالظهر ولوحا الكتف ملتصقان بالمسند\nادفع دون قفل المرفقين بعنف",
        ],
        'setup' => [
            'en' => "1. Adjust the seat so the handles line up with your mid-chest.\n2. Sit with your back flat against the pad and feet on the floor.\n3. Grip the handles with wrists straight.",
            'ar' => "1. اضبط المقعد بحيث تكون المقابض بمحاذاة منتصف الصدر.\n2. اجلس وظهرك مستوٍ على المسند وقدماك على الأرض.\n3. أمسك المقابض مع استقامة الرسغين.",
        ],
        'execution' => [
            'en' => "1. Press the handles forward until your arms are nearly straight.\n2. Pause and squeeze the chest.\n3. Return slowly until you feel a stretch in the chest, without letting the weight stack touch down.",
            'ar' => "1. ادفع المقابض للأمام حتى تكاد ذراعاك تستقيمان.\n2. توقف واعصر عضلات الصدر.\n3. ارجع ببطء حتى تشعر بإطالة في الصدر دون أن تلمس الأوزان بعضها.",
        ],
        'breathing' => [
            'en' => 'Exhale as you press, inhale as you return.',
            'ar' => 'ازفر أثناء الدفع واستنشق أثناء الرجوع.',
        ],
        'mistakes' => [
            'en' => "- Seat too low or too high\n- Shoulders rolling forward off the pad\n- Letting the weight slam between reps",
            'ar' => "- المقعد منخفض أو مرتفع أكثر من اللازم\n- خروج الكتفين للأمام عن المسند\n- ترك الأوزان ترتطم بين التكرارات",
        ],
        'safety' => [
            'en' => 'A good choice when training around shoulder or wrist issues; stay in a pain-free range.',
            'ar' => 'خيار جيد عند التدريب مع مشكلات في الكتف أو الرسغ، والتزم بمدى حركة خالٍ من الألم.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['middle-chest', 'primary', 85], ['front-delts', 'secondary', 50], ['triceps', 'secondary', 50]],
        'equipment' => ['machine'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['progression', 'dumbbell-bench-press', 'difficulty', ['en' => 'Progress to free weights once technique and strength are solid.', 'ar' => 'انتقل إلى الأوزان الحرة عندما يصبح الأداء والقوة جيدين.']],
            ['alternative', 'push-up', 'equipment_unavailable', ['en' => 'Bodyweight press when the machine is busy.', 'ar' => 'ضغط بوزن الجسم عندما يكون الجهاز مشغولًا.']],
        ],
    ],
    [
        'slug' => 'push-up',
        'name' => ['en' => 'Push-up', 'ar' => 'تمرين الضغط'],
        'description' => [
            'en' => 'The fundamental bodyweight press. It builds the chest, shoulders and triceps while training the core to hold a rigid plank.',
            'ar' => 'تمرين الضغط الأساسي بوزن الجسم، يبني الصدر والكتفين وثلاثية الرؤوس ويدرّب الجذع على الثبات كلوح مستقيم.',
        ],
        'instructions' => [
            'en' => "Body in a straight line from head to heels\nHands just wider than the shoulders\nElbows about 45 degrees from the body\nChest touches the floor, then press away",
            'ar' => "الجسم في خط مستقيم من الرأس حتى الكعبين\nاليدان أعرض قليلًا من الكتفين\nالمرفقان بزاوية 45 درجة تقريبًا عن الجسم\nالمس الأرض بصدرك ثم ادفع بعيدًا عنها",
        ],
        'setup' => [
            'en' => "1. Place your hands on the floor slightly wider than shoulder width, fingers pointing forward.\n2. Step your feet back into a high plank.\n3. Squeeze your glutes and brace your abs so your body forms a straight line.",
            'ar' => "1. ضع يديك على الأرض أعرض قليلًا من الكتفين والأصابع للأمام.\n2. أرجع قدميك للخلف إلى وضعية البلانك العالي.\n3. اشدد عضلات الأرداف والبطن ليصبح جسمك خطًا مستقيمًا.",
        ],
        'execution' => [
            'en' => "1. Bend the elbows and lower your whole body as one unit.\n2. Stop when your chest is just above or touching the floor.\n3. Push the floor away until your arms are straight, keeping the hips in line.",
            'ar' => "1. اثنِ المرفقين وأنزل جسمك كله كقطعة واحدة.\n2. توقف عندما يقترب صدرك من الأرض أو يلامسها.\n3. ادفع الأرض بعيدًا حتى تستقيم ذراعاك مع إبقاء الوركين على الخط نفسه.",
        ],
        'breathing' => [
            'en' => 'Inhale as you lower, exhale as you push up.',
            'ar' => 'استنشق أثناء النزول وازفر أثناء الدفع للأعلى.',
        ],
        'mistakes' => [
            'en' => "- Sagging hips or piking the hips up\n- Flaring the elbows straight out to the sides\n- Partial reps that stop halfway\n- Leading with the head instead of the chest",
            'ar' => "- هبوط الوركين أو رفعهما للأعلى\n- فتح المرفقين إلى الجانبين تمامًا\n- تكرارات جزئية تتوقف في المنتصف\n- النزول بالرأس بدل الصدر",
        ],
        'safety' => [
            'en' => 'If you feel wrist discomfort, use push-up handles or dumbbells to keep the wrists neutral.',
            'ar' => 'إذا شعرت بانزعاج في الرسغين فاستخدم مقابض الضغط أو الدمبلات للحفاظ على استقامتهما.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['middle-chest', 'primary', 80], ['front-delts', 'secondary', 55], ['triceps', 'secondary', 60], ['abs', 'stabilizer', 40], ['transverse-abdominis', 'stabilizer', 35]],
        'equipment' => ['bodyweight'],
        'categories' => ['strength', 'hypertrophy', 'warm-up'],
        'relations' => [
            ['regression', 'incline-push-up', 'beginner', ['en' => 'Hands elevated reduces the load until you can do full push-ups with good form.', 'ar' => 'رفع اليدين يقلل الحمل حتى تتمكن من أداء الضغط الكامل بأداء صحيح.']],
            ['progression', 'deficit-push-up', 'difficulty', ['en' => 'Once you can do 15-20 clean reps, add range of motion or load.', 'ar' => 'عندما تتمكن من 15-20 تكرارًا نظيفًا، زد مدى الحركة أو الحمل.']],
            ['alternative', 'dumbbell-bench-press', 'variation', ['en' => 'Loaded alternative for progressive overload.', 'ar' => 'بديل بأوزان لتطبيق زيادة الحمل التدريجية.']],
        ],
    ],
    [
        'slug' => 'incline-push-up',
        'name' => ['en' => 'Incline Push-up', 'ar' => 'الضغط المائل (اليدان مرتفعتان)'],
        'description' => [
            'en' => 'A push-up with the hands on a bench, box or bar. Raising the hands reduces the percentage of bodyweight lifted, making it the ideal first step towards full push-ups.',
            'ar' => 'تمرين ضغط واليدان على بنش أو صندوق أو بار، ورفع اليدين يقلل نسبة وزن الجسم المرفوع، مما يجعله الخطوة الأولى المثالية نحو الضغط الكامل.',
        ],
        'instructions' => [
            'en' => "Hands on a stable elevated surface\nStraight line from head to heels\nLower the chest to the edge, then press away",
            'ar' => "اليدان على سطح مرتفع وثابت\nخط مستقيم من الرأس حتى الكعبين\nأنزل صدرك نحو الحافة ثم ادفع بعيدًا",
        ],
        'setup' => [
            'en' => "1. Place your hands on a bench, box or Smith bar slightly wider than shoulder width.\n2. Walk your feet back until your body is straight.\n3. Brace your abs and squeeze your glutes.",
            'ar' => "1. ضع يديك على بنش أو صندوق أو بار سميث أعرض قليلًا من الكتفين.\n2. أرجع قدميك حتى يستقيم جسمك.\n3. شدّ عضلات البطن والأرداف.",
        ],
        'execution' => [
            'en' => "1. Lower your chest towards the edge of the surface, elbows at about 45 degrees.\n2. Touch lightly or stop just above it.\n3. Press back to straight arms.",
            'ar' => "1. أنزل صدرك نحو حافة السطح مع إبقاء المرفقين بزاوية 45 درجة تقريبًا.\n2. المس الحافة برفق أو توقف فوقها مباشرة.\n3. ادفع حتى تستقيم الذراعان.",
        ],
        'breathing' => [
            'en' => 'Inhale down, exhale up.',
            'ar' => 'استنشق عند النزول وازفر عند الصعود.',
        ],
        'mistakes' => [
            'en' => "- Hips sagging\n- Using an unstable surface\n- Lowering only halfway",
            'ar' => "- هبوط الوركين\n- استخدام سطح غير ثابت\n- النزول إلى المنتصف فقط",
        ],
        'safety' => [
            'en' => 'Make sure the bench or box cannot slide. Lower the height gradually as you get stronger.',
            'ar' => 'تأكد من أن البنش أو الصندوق لا ينزلق، وخفّض الارتفاع تدريجيًا كلما زادت قوتك.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['middle-chest', 'primary', 70], ['lower-chest', 'secondary', 50], ['triceps', 'secondary', 50], ['front-delts', 'secondary', 45], ['abs', 'stabilizer', 30]],
        'equipment' => ['bodyweight'],
        'equipment_optional' => ['flat-bench', 'box', 'smith-machine'],
        'categories' => ['strength', 'warm-up'],
        'relations' => [
            ['progression', 'push-up', 'difficulty', ['en' => 'Move to the floor when you can do 15+ controlled reps at a low incline.', 'ar' => 'انتقل إلى الأرض عندما تتمكن من 15 تكرارًا متحكمًا أو أكثر على ارتفاع منخفض.']],
        ],
    ],
    [
        'slug' => 'deficit-push-up',
        'name' => ['en' => 'Deficit / Weighted Push-up', 'ar' => 'الضغط العميق / الضغط بوزن إضافي'],
        'description' => [
            'en' => 'An advanced push-up performed with the hands on plates or handles for extra depth, or with a weight plate or vest on the back. It increases chest stretch and load beyond the standard push-up.',
            'ar' => 'تمرين ضغط متقدم يؤدى واليدان على أقراص أو مقابض لزيادة العمق، أو مع قرص وزن أو سترة أثقال على الظهر، ويزيد إطالة الصدر والحمل مقارنة بالضغط العادي.',
        ],
        'instructions' => [
            'en' => "Hands elevated on handles or plates\nLower the chest below hand level\nKeep a rigid plank throughout",
            'ar' => "اليدان على مقابض أو أقراص مرتفعة\nأنزل الصدر أسفل مستوى اليدين\nحافظ على وضعية بلانك مشدودة طوال الحركة",
        ],
        'setup' => [
            'en' => "1. Place two push-up handles, dumbbells or stable plates shoulder-width apart.\n2. Grip them and step back into a plank.\n3. For the weighted version, have a partner place a plate on your upper back or wear a weight vest.",
            'ar' => "1. ضع مقبضي ضغط أو دمبلين أو قرصين ثابتين بعرض الكتفين.\n2. أمسكهما وارجع إلى وضعية البلانك.\n3. للنسخة بالوزن الإضافي، اطلب من زميل وضع قرص على أعلى ظهرك أو ارتدِ سترة أثقال.",
        ],
        'execution' => [
            'en' => "1. Lower slowly until your chest drops below the level of your hands.\n2. Pause briefly in the stretched position.\n3. Press powerfully back to straight arms.",
            'ar' => "1. انزل ببطء حتى ينخفض صدرك أسفل مستوى يديك.\n2. توقف لحظة في وضع الإطالة.\n3. ادفع بقوة حتى تستقيم الذراعان.",
        ],
        'breathing' => [
            'en' => 'Inhale during the slow descent, exhale as you press.',
            'ar' => 'استنشق خلال النزول البطيء وازفر أثناء الدفع.',
        ],
        'mistakes' => [
            'en' => "- Going deeper than shoulder mobility allows\n- Losing the plank under load\n- Rushing the stretched position",
            'ar' => "- النزول أعمق مما تسمح به مرونة الكتف\n- فقدان وضعية البلانك تحت الحمل\n- التسرع في وضع الإطالة",
        ],
        'safety' => [
            'en' => 'Increase depth gradually; stop if you feel pain at the front of the shoulder. Ensure plates or handles cannot roll.',
            'ar' => 'زد العمق تدريجيًا وتوقف إذا شعرت بألم في مقدمة الكتف، وتأكد من أن الأقراص أو المقابض لا تتدحرج.',
        ],
        'difficulty' => 'advanced',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['middle-chest', 'primary', 90], ['front-delts', 'secondary', 60], ['triceps', 'secondary', 60], ['abs', 'stabilizer', 45]],
        'equipment' => ['bodyweight'],
        'equipment_optional' => ['dumbbell'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['regression', 'push-up', 'difficulty', ['en' => 'Return to standard push-ups if you cannot control the deeper range.', 'ar' => 'عد إلى الضغط العادي إذا لم تستطع التحكم في المدى الأعمق.']],
            ['alternative', 'dumbbell-bench-press', 'variation', ['en' => 'Loaded alternative with a similar stretch.', 'ar' => 'بديل بأوزان مع إطالة مشابهة.']],
        ],
    ],
    [
        'slug' => 'cable-fly',
        'name' => ['en' => 'Cable Fly', 'ar' => 'تفتيح الصدر بالكابل'],
        'description' => [
            'en' => 'A chest isolation exercise using two cable pulleys. The cables keep tension on the chest through the whole range, especially at the squeeze.',
            'ar' => 'تمرين عزل للصدر باستخدام بكرتي كابل، ويحافظ الكابل على الشد على الصدر طوال المدى خصوصًا عند العصر.',
        ],
        'instructions' => [
            'en' => "Soft, fixed bend in the elbows\nMove from the shoulders, not the elbows\nHug a big tree and squeeze",
            'ar' => "انثناء خفيف وثابت في المرفقين\nالحركة من الكتفين لا من المرفقين\nكأنك تعانق شجرة كبيرة ثم اعصر الصدر",
        ],
        'setup' => [
            'en' => "1. Set both pulleys at shoulder height (or high for lower chest, low for upper chest).\n2. Grab a handle in each hand and take a step forward into a staggered stance.\n3. Lean slightly forward with the chest up and arms open, elbows softly bent.",
            'ar' => "1. اضبط البكرتين بمستوى الكتف (أو عاليًا لأسفل الصدر ومنخفضًا لأعلاه).\n2. أمسك مقبضًا بكل يد وتقدم خطوة بوقفة متباعدة.\n3. مِل للأمام قليلًا مع رفع الصدر وفتح الذراعين بانثناء خفيف في المرفقين.",
        ],
        'execution' => [
            'en' => "1. Bring the handles together in a wide arc in front of your chest.\n2. Squeeze the chest for a second.\n3. Open the arms slowly until you feel a stretch, keeping the elbow angle constant.",
            'ar' => "1. اجمع المقبضين بمسار قوسي واسع أمام صدرك.\n2. اعصر الصدر لثانية.\n3. افتح الذراعين ببطء حتى تشعر بالإطالة مع الحفاظ على زاوية المرفق ثابتة.",
        ],
        'breathing' => [
            'en' => 'Exhale as you bring the hands together, inhale as you open.',
            'ar' => 'ازفر أثناء جمع اليدين واستنشق أثناء فتحهما.',
        ],
        'mistakes' => [
            'en' => "- Turning it into a press by bending the elbows\n- Using too much weight and losing the arc\n- Overstretching behind the body",
            'ar' => "- تحويله إلى تمرين ضغط بثني المرفقين\n- استخدام وزن كبير وفقدان المسار القوسي\n- الإطالة المفرطة خلف الجسم",
        ],
        'safety' => [
            'en' => 'Keep the stretch within a comfortable range to protect the shoulder joint and biceps tendon.',
            'ar' => 'أبقِ الإطالة ضمن مدى مريح لحماية مفصل الكتف ووتر العضلة ذات الرأسين.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['middle-chest', 'primary', 85], ['lower-chest', 'secondary', 50], ['upper-chest', 'secondary', 45], ['front-delts', 'secondary', 35]],
        'equipment' => ['cable'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'dumbbell-fly', 'equipment_unavailable', ['en' => 'Dumbbell version when no cable station is available.', 'ar' => 'نسخة الدمبل عند عدم توفر جهاز الكابل.']],
        ],
    ],
    [
        'slug' => 'dumbbell-fly',
        'name' => ['en' => 'Dumbbell Fly', 'ar' => 'تفتيح الصدر بالدمبل'],
        'description' => [
            'en' => 'A lying chest isolation movement with dumbbells that emphasises the stretched position of the pecs.',
            'ar' => 'تمرين عزل للصدر بالدمبل مستلقيًا، يركز على وضع الإطالة للعضلات الصدرية.',
        ],
        'instructions' => [
            'en' => "Slight, locked bend in the elbows\nLower in a wide arc to chest level\nBring the dumbbells together over the chest",
            'ar' => "انثناء خفيف وثابت في المرفقين\nأنزل الدمبلات بمسار قوسي واسع إلى مستوى الصدر\nاجمع الدمبلات فوق الصدر",
        ],
        'setup' => [
            'en' => "1. Lie on a flat bench with a dumbbell in each hand pressed over the chest, palms facing each other.\n2. Bend the elbows slightly and retract the shoulder blades.\n3. Plant your feet.",
            'ar' => "1. استلقِ على بنش مستوٍ مع دمبل في كل يد فوق الصدر وراحتا اليدين متقابلتان.\n2. اثنِ المرفقين قليلًا واضمم لوحي الكتف.\n3. ثبّت قدميك.",
        ],
        'execution' => [
            'en' => "1. Lower the dumbbells out to the sides in a wide arc.\n2. Stop when your upper arms are level with your torso.\n3. Squeeze the chest to bring the dumbbells back together.",
            'ar' => "1. أنزل الدمبلات إلى الجانبين بمسار قوسي واسع.\n2. توقف عندما يصبح العضدان بمستوى الجذع.\n3. اعصر الصدر لإعادة الدمبلات إلى الأعلى.",
        ],
        'breathing' => [
            'en' => 'Inhale as you lower, exhale as you squeeze up.',
            'ar' => 'استنشق أثناء الإنزال وازفر أثناء العصر للأعلى.',
        ],
        'mistakes' => [
            'en' => "- Lowering far below the bench\n- Straightening the arms completely\n- Going too heavy and turning it into a press",
            'ar' => "- النزول أسفل مستوى البنش كثيرًا\n- مد الذراعين بالكامل\n- استخدام وزن ثقيل وتحويله إلى تمرين ضغط",
        ],
        'safety' => [
            'en' => 'Use moderate weights; the long lever puts high stress on the shoulders at the bottom.',
            'ar' => 'استخدم أوزانًا متوسطة، فطول الذراع يضع ضغطًا كبيرًا على الكتفين في الأسفل.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['middle-chest', 'primary', 85], ['upper-chest', 'secondary', 40], ['front-delts', 'secondary', 35]],
        'equipment' => ['dumbbell', 'flat-bench'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'cable-fly', 'variation', ['en' => 'Cables keep tension at the top of the movement.', 'ar' => 'الكابل يحافظ على الشد في أعلى الحركة.']],
        ],
    ],
    [
        'slug' => 'chest-dip',
        'name' => ['en' => 'Chest Dip', 'ar' => 'تمرين المتوازي للصدر'],
        'description' => [
            'en' => 'A bodyweight dip on parallel bars with a forward lean. It strongly loads the lower chest, front delts and triceps.',
            'ar' => 'تمرين الغطس على المتوازي مع ميل الجسم للأمام، ويحمّل أسفل الصدر والدالية الأمامية وثلاثية الرؤوس بقوة.',
        ],
        'instructions' => [
            'en' => "Lean the torso forward\nElbows flare slightly\nLower until the shoulders are just below the elbows\nPress back to locked arms",
            'ar' => "أمِل الجذع للأمام\nافتح المرفقين قليلًا\nانزل حتى يصبح الكتفان أسفل المرفقين بقليل\nادفع حتى تستقيم الذراعان",
        ],
        'setup' => [
            'en' => "1. Grip the parallel bars and jump or step up to straight arms.\n2. Cross your ankles or let the legs hang slightly forward.\n3. Depress the shoulders away from the ears and lean the chest forward.",
            'ar' => "1. أمسك قضبان المتوازي واقفز أو اصعد حتى تستقيم ذراعاك.\n2. اعقد كاحليك أو اترك ساقيك متدليتين للأمام قليلًا.\n3. اخفض الكتفين بعيدًا عن الأذنين وأمِل الصدر للأمام.",
        ],
        'execution' => [
            'en' => "1. Bend the elbows and lower your body while keeping the forward lean.\n2. Descend until you feel a stretch in the chest (shoulders slightly below elbows).\n3. Press back up to full arm extension.",
            'ar' => "1. اثنِ المرفقين وأنزل جسمك مع الحفاظ على الميل للأمام.\n2. انزل حتى تشعر بإطالة في الصدر (الكتفان أسفل المرفقين قليلًا).\n3. ادفع للأعلى حتى تمتد الذراعان بالكامل.",
        ],
        'breathing' => [
            'en' => 'Inhale on the way down, exhale as you press up.',
            'ar' => 'استنشق أثناء النزول وازفر أثناء الدفع للأعلى.',
        ],
        'mistakes' => [
            'en' => "- Dropping too deep with the shoulders rolling forward\n- Shrugging the shoulders up to the ears\n- Swinging the legs for momentum",
            'ar' => "- النزول بعمق مفرط مع انقلاب الكتفين للأمام\n- رفع الكتفين نحو الأذنين\n- أرجحة الساقين لاكتساب الزخم",
        ],
        'safety' => [
            'en' => 'Not recommended for people with existing shoulder pain. Use an assisted dip machine or band if you cannot control the descent.',
            'ar' => 'غير مستحسن لمن يعانون من ألم في الكتف، واستخدم جهاز المساعدة أو حبلًا مطاطيًا إذا لم تستطع التحكم بالنزول.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'vertical-push',
        'muscles' => [['lower-chest', 'primary', 85], ['triceps', 'primary', 70], ['front-delts', 'secondary', 55], ['middle-chest', 'secondary', 50]],
        'equipment' => ['dip-station'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['regression', 'bench-dip', 'beginner', ['en' => 'Feet-supported dips are easier while building strength.', 'ar' => 'الغطس على البنش مع دعم القدمين أسهل أثناء بناء القوة.']],
            ['alternative', 'decline-bench-press', 'injury', ['en' => 'Loads the lower chest with less shoulder extension.', 'ar' => 'يحمّل أسفل الصدر مع امتداد أقل للكتف.']],
        ],
    ],
    [
        'slug' => 'overhead-press',
        'name' => ['en' => 'Standing Overhead Press', 'ar' => 'الضغط العسكري واقفًا بالبار'],
        'description' => [
            'en' => 'A standing barbell press from the shoulders to overhead. It is the key strength lift for the shoulders and also demands full-body bracing.',
            'ar' => 'ضغط البار واقفًا من الكتفين إلى فوق الرأس، وهو تمرين القوة الأساسي للأكتاف ويتطلب شدّ الجسم بالكامل.',
        ],
        'instructions' => [
            'en' => "Squeeze glutes and brace the abs\nBar path straight up, head moves back then through\nFinish with the bar over the mid-foot, biceps by the ears",
            'ar' => "اشدد الأرداف والبطن\nمسار البار مستقيم للأعلى، حرّك الرأس للخلف ثم للأمام تحت البار\nأنهِ الحركة والبار فوق منتصف القدم والعضدان بجانب الأذنين",
        ],
        'setup' => [
            'en' => "1. Set the bar in a rack at upper-chest height.\n2. Grip just outside shoulder width, wrists over elbows, and unrack with the bar on the front of the shoulders.\n3. Stand with feet hip-width apart, glutes and abs tight.",
            'ar' => "1. ضع البار في الحامل بمستوى أعلى الصدر.\n2. أمسكه بقبضة أعرض قليلًا من الكتفين والرسغان فوق المرفقين، وارفعه ليستقر على مقدمة الكتفين.\n3. قف والقدمان بعرض الوركين مع شدّ الأرداف والبطن.",
        ],
        'execution' => [
            'en' => "1. Pull your chin back slightly and press the bar straight up.\n2. As the bar passes your forehead, push your head forward under it.\n3. Lock out overhead with the bar over the mid-foot.\n4. Lower under control back to the shoulders.",
            'ar' => "1. أرجع ذقنك للخلف قليلًا وادفع البار مباشرة للأعلى.\n2. عندما يتجاوز البار جبهتك، حرّك رأسك للأمام تحته.\n3. أكمل الحركة فوق الرأس والبار فوق منتصف القدم.\n4. أنزل البار بتحكم إلى الكتفين.",
        ],
        'breathing' => [
            'en' => 'Take a big breath and brace before each rep; exhale at or after lockout.',
            'ar' => 'خذ نفسًا عميقًا وشدّ الجذع قبل كل تكرار، وازفر عند نهاية الحركة أو بعدها.',
        ],
        'mistakes' => [
            'en' => "- Leaning back excessively and arching the lower back\n- Pressing the bar forward around the face\n- Flared elbows at the start\n- Using leg drive (that makes it a push press)",
            'ar' => "- الميل للخلف بشكل مفرط وتقوس أسفل الظهر\n- دفع البار للأمام حول الوجه\n- فتح المرفقين في البداية\n- استخدام دفع الساقين (فيتحول إلى دفع ضغط)",
        ],
        'safety' => [
            'en' => 'Keep the ribs down to protect the lower back. Press inside a rack so you can return the bar safely.',
            'ar' => 'أبقِ الأضلاع للأسفل لحماية أسفل الظهر، واضغط داخل الحامل لتتمكن من إعادة البار بأمان.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'vertical-push',
        'muscles' => [['front-delts', 'primary', 90], ['side-delts', 'secondary', 55], ['triceps', 'secondary', 60], ['upper-chest', 'secondary', 35], ['upper-traps', 'secondary', 40], ['abs', 'stabilizer', 45], ['erector-spinae', 'stabilizer', 40]],
        'equipment' => ['barbell'],
        'categories' => ['strength'],
        'relations' => [
            ['alternative', 'seated-dumbbell-shoulder-press', 'beginner', ['en' => 'Seated dumbbells need less core control and are easier to learn.', 'ar' => 'الضغط جالسًا بالدمبل يتطلب تحكمًا أقل بالجذع وتعلمه أسهل.']],
            ['alternative', 'landmine-press', 'injury', ['en' => 'Angled press for lifters who cannot press straight overhead pain-free.', 'ar' => 'ضغط مائل لمن لا يستطيع الضغط فوق الرأس مباشرة دون ألم.']],
        ],
    ],
    [
        'slug' => 'seated-dumbbell-shoulder-press',
        'name' => ['en' => 'Seated Dumbbell Shoulder Press', 'ar' => 'ضغط الأكتاف جالسًا بالدمبل'],
        'description' => [
            'en' => 'An overhead press with dumbbells on a bench with back support. A stable, beginner-friendly way to build the deltoids.',
            'ar' => 'ضغط فوق الرأس بالدمبل جالسًا على بنش بمسند ظهر، وهو طريقة ثابتة ومناسبة للمبتدئين لبناء العضلات الدالية.',
        ],
        'instructions' => [
            'en' => "Back flat against the pad\nStart with the dumbbells at ear height\nPress up and slightly in\nDo not bang the dumbbells together",
            'ar' => "الظهر مستوٍ على المسند\nابدأ والدمبلات بمستوى الأذنين\nادفع للأعلى ونحو الداخل قليلًا\nلا تصادم الدمبلات ببعضها",
        ],
        'setup' => [
            'en' => "1. Set the bench upright (80-90 degrees).\n2. Sit with the dumbbells on your thighs and kick them up to shoulder height.\n3. Palms face forward or slightly inward, elbows slightly in front of the body.",
            'ar' => "1. اضبط البنش بوضع عمودي (80-90 درجة).\n2. اجلس والدمبلات على فخذيك ثم ارفعها إلى مستوى الكتفين.\n3. راحتا اليدين للأمام أو للداخل قليلًا والمرفقان أمام الجسم قليلًا.",
        ],
        'execution' => [
            'en' => "1. Press the dumbbells overhead until the arms are straight.\n2. Pause briefly at the top.\n3. Lower slowly back to ear level.",
            'ar' => "1. ادفع الدمبلات فوق الرأس حتى تستقيم الذراعان.\n2. توقف لحظة في الأعلى.\n3. أنزلها ببطء إلى مستوى الأذنين.",
        ],
        'breathing' => [
            'en' => 'Exhale as you press, inhale as you lower.',
            'ar' => 'ازفر أثناء الدفع واستنشق أثناء الإنزال.',
        ],
        'mistakes' => [
            'en' => "- Arching the lower back off the pad\n- Lowering only halfway\n- Elbows flared directly out to the sides",
            'ar' => "- تقوس أسفل الظهر بعيدًا عن المسند\n- الإنزال إلى المنتصف فقط\n- فتح المرفقين إلى الجانبين تمامًا",
        ],
        'safety' => [
            'en' => 'Choose a weight you can control at the bottom; ask for a spot on heavy sets.',
            'ar' => 'اختر وزنًا تستطيع التحكم به في الأسفل، واطلب المساعدة في المجموعات الثقيلة.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'vertical-push',
        'muscles' => [['front-delts', 'primary', 85], ['side-delts', 'secondary', 55], ['triceps', 'secondary', 55], ['upper-traps', 'secondary', 30]],
        'equipment' => ['dumbbell', 'incline-bench'],
        'categories' => ['hypertrophy', 'strength'],
        'relations' => [
            ['progression', 'overhead-press', 'difficulty', ['en' => 'Standing barbell press adds load and core demand.', 'ar' => 'الضغط واقفًا بالبار يضيف حملًا ومتطلبات أكبر للجذع.']],
            ['alternative', 'landmine-press', 'injury', ['en' => 'Shoulder-friendly angled press.', 'ar' => 'ضغط مائل ألطف على الكتف.']],
        ],
    ],
    [
        'slug' => 'dumbbell-lateral-raise',
        'name' => ['en' => 'Dumbbell Lateral Raise', 'ar' => 'الرفرفة الجانبية بالدمبل'],
        'description' => [
            'en' => 'An isolation exercise for the side delts that builds shoulder width. Light weights and strict form work best.',
            'ar' => 'تمرين عزل للدالية الجانبية يمنح الكتفين عرضًا، وتنجح فيه الأوزان الخفيفة والأداء الصارم أكثر من غيرها.',
        ],
        'instructions' => [
            'en' => "Slight bend in the elbows\nLead with the elbows, not the hands\nRaise to shoulder height only\nLower slowly",
            'ar' => "انثناء خفيف في المرفقين\nارفع بقيادة المرفقين لا اليدين\nارفع حتى مستوى الكتف فقط\nأنزل ببطء",
        ],
        'setup' => [
            'en' => "1. Stand tall holding a dumbbell in each hand at your sides.\n2. Lean forward very slightly and bend the elbows a little.\n3. Brace your core and keep the shoulders down.",
            'ar' => "1. قف مستقيمًا مع دمبل في كل يد بجانب جسمك.\n2. مِل للأمام قليلًا جدًا واثنِ المرفقين قليلًا.\n3. شدّ الجذع وأبقِ الكتفين منخفضين.",
        ],
        'execution' => [
            'en' => "1. Raise the dumbbells out to the sides in a wide arc until your arms are parallel to the floor.\n2. Pause for a moment at the top.\n3. Lower slowly over 2-3 seconds.",
            'ar' => "1. ارفع الدمبلات إلى الجانبين بمسار قوسي واسع حتى تصبح الذراعان موازيتين للأرض.\n2. توقف لحظة في الأعلى.\n3. أنزلها ببطء خلال 2-3 ثوانٍ.",
        ],
        'breathing' => [
            'en' => 'Exhale as you raise, inhale as you lower.',
            'ar' => 'ازفر أثناء الرفع واستنشق أثناء الإنزال.',
        ],
        'mistakes' => [
            'en' => "- Swinging the torso to lift heavier weights\n- Shrugging the traps up\n- Raising well above shoulder height\n- Leading with the wrists",
            'ar' => "- أرجحة الجذع لرفع أوزان أثقل\n- رفع شبه المنحرفة (هز الكتفين)\n- الرفع أعلى من مستوى الكتف بكثير\n- قيادة الحركة بالرسغين",
        ],
        'safety' => [
            'en' => 'Keep the load light and avoid internally rotating the shoulder (pinky up) if you feel pinching.',
            'ar' => 'حافظ على وزن خفيف وتجنب تدوير الكتف للداخل (رفع الإصبع الصغير) إذا شعرت بانضغاط.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['side-delts', 'primary', 90], ['front-delts', 'secondary', 35], ['upper-traps', 'secondary', 35]],
        'equipment' => ['dumbbell'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'seated-dumbbell-shoulder-press', 'variation', ['en' => 'Compound press that also trains the side delts.', 'ar' => 'تمرين ضغط مركب يدرّب الدالية الجانبية أيضًا.']],
        ],
    ],
    [
        'slug' => 'rear-delt-fly',
        'name' => ['en' => 'Bent-over Rear Delt Fly', 'ar' => 'الرفرفة الخلفية منحنيًا بالدمبل'],
        'description' => [
            'en' => 'A bent-over dumbbell raise targeting the rear deltoids and upper-back muscles. Great for posture and balanced shoulders.',
            'ar' => 'رفرفة بالدمبل مع انحناء الجذع تستهدف الدالية الخلفية وعضلات أعلى الظهر، ممتازة لوضعية الجسم وتوازن الكتفين.',
        ],
        'instructions' => [
            'en' => "Hinge forward with a flat back\nArms out wide, slight elbow bend\nThink of pushing the dumbbells away to the sides",
            'ar' => "انحنِ من الورك مع استقامة الظهر\nالذراعان مفتوحتان مع انثناء خفيف في المرفقين\nتخيّل أنك تدفع الدمبلات بعيدًا إلى الجانبين",
        ],
        'setup' => [
            'en' => "1. Hold light dumbbells and hinge at the hips until your torso is almost parallel to the floor.\n2. Let the dumbbells hang under your shoulders, palms facing each other.\n3. Keep your neck neutral and back flat.",
            'ar' => "1. أمسك دمبلات خفيفة وانحنِ من الورك حتى يصبح الجذع شبه موازٍ للأرض.\n2. اترك الدمبلات تتدلى تحت الكتفين وراحتا اليدين متقابلتان.\n3. أبقِ الرقبة محايدة والظهر مستويًا.",
        ],
        'execution' => [
            'en' => "1. Raise the dumbbells out to the sides until the arms are in line with the body.\n2. Pause and feel the back of the shoulders working.\n3. Lower slowly.",
            'ar' => "1. ارفع الدمبلات إلى الجانبين حتى تصبح الذراعان على خط الجسم.\n2. توقف واشعر بعمل الجزء الخلفي من الكتفين.\n3. أنزلها ببطء.",
        ],
        'breathing' => [
            'en' => 'Exhale on the raise, inhale on the way down.',
            'ar' => 'ازفر أثناء الرفع واستنشق أثناء النزول.',
        ],
        'mistakes' => [
            'en' => "- Rounding the back\n- Squeezing the shoulder blades hard so the traps take over\n- Using momentum from the torso",
            'ar' => "- تقويس الظهر\n- عصر لوحي الكتف بقوة فتتولى شبه المنحرفة العمل\n- استخدام زخم الجذع",
        ],
        'safety' => [
            'en' => 'Use light weights. If hinging bothers your lower back, perform it chest-supported on an incline bench.',
            'ar' => 'استخدم أوزانًا خفيفة، وإذا أزعج الانحناء أسفل ظهرك فأدّه مستندًا بصدرك على بنش مائل.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'pull',
        'pattern' => null,
        'muscles' => [['rear-delts', 'primary', 90], ['middle-traps', 'secondary', 50], ['rhomboids', 'secondary', 45], ['erector-spinae', 'stabilizer', 30]],
        'equipment' => ['dumbbell'],
        'equipment_optional' => ['incline-bench'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'face-pull', 'variation', ['en' => 'Cable option that also trains external rotation.', 'ar' => 'خيار بالكابل يدرّب أيضًا التدوير الخارجي للكتف.']],
        ],
    ],
    [
        'slug' => 'landmine-press',
        'name' => ['en' => 'Single-arm Landmine Press', 'ar' => 'ضغط اللاندماين بذراع واحدة'],
        'description' => [
            'en' => 'A one-arm press of a barbell anchored in a landmine. The angled path is easy on the shoulders and trains the upper chest, front delt and core anti-rotation.',
            'ar' => 'ضغط بذراع واحدة لبار مثبت في اللاندماين، ومساره المائل لطيف على الكتفين ويدرّب أعلى الصدر والدالية الأمامية ومقاومة الدوران في الجذع.',
        ],
        'instructions' => [
            'en' => "Staggered stance, ribs down\nPress up and forward along the arc\nDo not let the torso twist",
            'ar' => "وقفة متباعدة مع إبقاء الأضلاع للأسفل\nادفع للأعلى وللأمام على المسار القوسي\nلا تسمح للجذع بالالتفاف",
        ],
        'setup' => [
            'en' => "1. Anchor one end of a barbell in a landmine or corner and load the other end.\n2. Hold the end of the bar at shoulder height with one hand.\n3. Take a staggered stance with the opposite leg forward and brace your core.",
            'ar' => "1. ثبّت أحد طرفي البار في اللاندماين أو زاوية وحمّل الطرف الآخر.\n2. أمسك طرف البار بيد واحدة بمستوى الكتف.\n3. اتخذ وقفة متباعدة والساق المعاكسة للأمام وشدّ الجذع.",
        ],
        'execution' => [
            'en' => "1. Press the bar up and forward until your arm is fully extended.\n2. Let the shoulder blade move forward naturally at the top.\n3. Lower under control back to the shoulder. Complete all reps, then switch sides.",
            'ar' => "1. ادفع البار للأعلى وللأمام حتى تمتد ذراعك بالكامل.\n2. اسمح للوح الكتف بالتحرك للأمام بشكل طبيعي في الأعلى.\n3. أنزل البار بتحكم إلى الكتف، وأكمل جميع التكرارات ثم بدّل الجانب.",
        ],
        'breathing' => [
            'en' => 'Exhale as you press, inhale as you lower.',
            'ar' => 'ازفر أثناء الدفع واستنشق أثناء الإنزال.',
        ],
        'mistakes' => [
            'en' => "- Leaning back to press\n- Twisting the torso\n- Flaring the elbow wide",
            'ar' => "- الميل للخلف أثناء الدفع\n- لفّ الجذع\n- فتح المرفق كثيرًا",
        ],
        'safety' => [
            'en' => 'Make sure the bar end is secured so it cannot slide. A good pressing option for lifters with limited overhead mobility.',
            'ar' => 'تأكد من تثبيت طرف البار حتى لا ينزلق، وهو خيار ضغط جيد لمن لديهم مرونة محدودة فوق الرأس.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'push',
        'pattern' => 'vertical-push',
        'muscles' => [['front-delts', 'primary', 80], ['upper-chest', 'primary', 65], ['triceps', 'secondary', 50], ['obliques', 'stabilizer', 40], ['transverse-abdominis', 'stabilizer', 35]],
        'equipment' => ['landmine', 'barbell'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['progression', 'overhead-press', 'difficulty', ['en' => 'Progress to strict overhead pressing once mobility allows.', 'ar' => 'انتقل إلى الضغط فوق الرأس عندما تسمح المرونة بذلك.']],
            ['alternative', 'incline-dumbbell-press', 'equipment_unavailable', ['en' => 'Trains a similar upper-chest angle without a landmine.', 'ar' => 'يدرّب زاوية مشابهة لأعلى الصدر دون لاندماين.']],
        ],
    ],
    [
        'slug' => 'close-grip-bench-press',
        'name' => ['en' => 'Close-grip Bench Press', 'ar' => 'ضغط البنش بقبضة ضيقة'],
        'description' => [
            'en' => 'A bench press with a shoulder-width grip and tucked elbows. A heavy compound builder for the triceps that also trains the chest.',
            'ar' => 'ضغط بنش بقبضة بعرض الكتفين ومرفقين قريبين من الجسم، وهو تمرين مركب ثقيل لبناء ثلاثية الرؤوس ويدرّب الصدر أيضًا.',
        ],
        'instructions' => [
            'en' => "Hands about shoulder-width apart\nElbows tucked close to the ribs\nTouch the lower chest, press to lockout",
            'ar' => "اليدان بعرض الكتفين تقريبًا\nالمرفقان قريبان من الأضلاع\nالمس أسفل الصدر ثم ادفع حتى الامتداد الكامل",
        ],
        'setup' => [
            'en' => "1. Lie on a flat bench with eyes under the bar.\n2. Grip the bar with hands shoulder-width apart (not narrower).\n3. Retract the shoulder blades, plant the feet and unrack.",
            'ar' => "1. استلقِ على بنش مستوٍ وعيناك تحت البار.\n2. أمسك البار واليدان بعرض الكتفين (وليس أضيق).\n3. اضمم لوحي الكتف وثبّت القدمين ثم ارفع البار من الحامل.",
        ],
        'execution' => [
            'en' => "1. Lower the bar to the lower chest, keeping elbows close to your sides.\n2. Touch lightly.\n3. Press up, focusing on straightening the elbows forcefully.",
            'ar' => "1. أنزل البار إلى أسفل الصدر مع إبقاء المرفقين قريبين من الجانبين.\n2. المس الصدر برفق.\n3. ادفع للأعلى مع التركيز على مد المرفقين بقوة.",
        ],
        'breathing' => [
            'en' => 'Inhale and brace on the way down, exhale through the lockout.',
            'ar' => 'استنشق وشدّ الجذع أثناء النزول، وازفر أثناء الامتداد الكامل.',
        ],
        'mistakes' => [
            'en' => "- Grip too narrow, straining the wrists\n- Flaring the elbows\n- Bouncing the bar",
            'ar' => "- قبضة ضيقة جدًا تجهد الرسغين\n- فتح المرفقين\n- ارتداد البار عن الصدر",
        ],
        'safety' => [
            'en' => 'Use a spotter or safety arms. Keep the wrists straight over the elbows.',
            'ar' => 'استخدم مساعدًا أو مصدات أمان، وأبقِ الرسغين مستقيمين فوق المرفقين.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'horizontal-push',
        'muscles' => [['triceps', 'primary', 85], ['middle-chest', 'secondary', 60], ['front-delts', 'secondary', 50]],
        'equipment' => ['barbell', 'flat-bench'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['alternative', 'skull-crusher', 'variation', ['en' => 'Isolation option for the triceps.', 'ar' => 'خيار عزل لثلاثية الرؤوس.']],
            ['alternative', 'barbell-bench-press', 'variation', ['en' => 'Wider grip shifts emphasis back to the chest.', 'ar' => 'القبضة الأعرض تعيد التركيز إلى الصدر.']],
        ],
    ],
    [
        'slug' => 'triceps-pushdown',
        'name' => ['en' => 'Cable Triceps Pushdown', 'ar' => 'دفع الترايسبس بالكابل للأسفل'],
        'description' => [
            'en' => 'A cable isolation exercise for the triceps using a bar or rope attachment. Simple to learn and easy to load progressively.',
            'ar' => 'تمرين عزل لثلاثية الرؤوس بالكابل باستخدام بار أو حبل، سهل التعلم وسهل في زيادة الحمل تدريجيًا.',
        ],
        'instructions' => [
            'en' => "Elbows pinned to your sides\nOnly the forearms move\nFully straighten the arms at the bottom",
            'ar' => "المرفقان ملتصقان بجانبي الجسم\nالساعدان فقط يتحركان\nمد الذراعين بالكامل في الأسفل",
        ],
        'setup' => [
            'en' => "1. Attach a straight bar or rope to a high pulley.\n2. Grip it and stand close with a slight forward lean.\n3. Tuck your elbows against your sides with forearms roughly parallel to the floor.",
            'ar' => "1. ثبّت بارًا مستقيمًا أو حبلًا على البكرة العلوية.\n2. أمسكه وقف قريبًا مع ميل خفيف للأمام.\n3. ألصق مرفقيك بجانبيك والساعدان موازيان للأرض تقريبًا.",
        ],
        'execution' => [
            'en' => "1. Push the attachment down until your arms are fully straight.\n2. Squeeze the triceps (spread the rope at the bottom if using one).\n3. Let the forearms rise slowly back to parallel without moving the elbows.",
            'ar' => "1. ادفع المقبض للأسفل حتى تستقيم ذراعاك تمامًا.\n2. اعصر ثلاثية الرؤوس (وافتح الحبل في الأسفل إن كنت تستخدمه).\n3. اترك الساعدين يرتفعان ببطء إلى وضع التوازي دون تحريك المرفقين.",
        ],
        'breathing' => [
            'en' => 'Exhale as you push down, inhale as you return.',
            'ar' => 'ازفر أثناء الدفع للأسفل واستنشق أثناء الرجوع.',
        ],
        'mistakes' => [
            'en' => "- Elbows drifting forward and the shoulders taking over\n- Leaning the bodyweight onto the bar\n- Short, bouncy reps",
            'ar' => "- تحرك المرفقين للأمام وتولي الكتفين العمل\n- الاتكاء بوزن الجسم على البار\n- تكرارات قصيرة ومرتدة",
        ],
        'safety' => [
            'en' => 'A joint-friendly triceps exercise; use a rope if a straight bar irritates the wrists.',
            'ar' => 'تمرين لطيف على المفاصل لثلاثية الرؤوس، واستخدم الحبل إذا أزعج البار المستقيم رسغيك.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['triceps', 'primary', 90], ['forearms', 'stabilizer', 20]],
        'equipment' => ['cable'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'overhead-triceps-extension', 'variation', ['en' => 'Overhead position trains the long head in a stretch.', 'ar' => 'الوضع فوق الرأس يدرّب الرأس الطويل في وضع الإطالة.']],
            ['alternative', 'bench-dip', 'equipment_unavailable', ['en' => 'Bodyweight triceps option with no cable needed.', 'ar' => 'خيار بوزن الجسم لثلاثية الرؤوس دون حاجة للكابل.']],
        ],
    ],
    [
        'slug' => 'overhead-triceps-extension',
        'name' => ['en' => 'Overhead Triceps Extension', 'ar' => 'مد الترايسبس فوق الرأس'],
        'description' => [
            'en' => 'A triceps extension performed with the arms overhead, using a dumbbell or cable. It loads the long head of the triceps in a stretched position.',
            'ar' => 'تمرين مد لثلاثية الرؤوس والذراعان فوق الرأس باستخدام دمبل أو كابل، ويحمّل الرأس الطويل للعضلة في وضع الإطالة.',
        ],
        'instructions' => [
            'en' => "Elbows point forward, close to the head\nLower behind the head for a deep stretch\nExtend fully without moving the upper arms",
            'ar' => "المرفقان للأمام وقريبان من الرأس\nأنزل الوزن خلف الرأس لإطالة عميقة\nمد الذراعين بالكامل دون تحريك العضدين",
        ],
        'setup' => [
            'en' => "1. Sit on an upright bench or stand tall holding one dumbbell with both hands under the top plate.\n2. Press it overhead with arms straight.\n3. Brace your abs to keep the ribs down.",
            'ar' => "1. اجلس على بنش عمودي أو قف مستقيمًا وأمسك دمبلًا واحدًا بكلتا يديك أسفل القرص العلوي.\n2. ارفعه فوق الرأس والذراعان ممدودتان.\n3. شدّ البطن لإبقاء الأضلاع للأسفل.",
        ],
        'execution' => [
            'en' => "1. Bend the elbows and lower the dumbbell behind your head.\n2. Go down until you feel a strong stretch in the triceps.\n3. Extend the elbows to raise the dumbbell back overhead.",
            'ar' => "1. اثنِ المرفقين وأنزل الدمبل خلف رأسك.\n2. انزل حتى تشعر بإطالة قوية في ثلاثية الرؤوس.\n3. مد المرفقين لرفع الدمبل مجددًا فوق الرأس.",
        ],
        'breathing' => [
            'en' => 'Inhale as you lower, exhale as you extend.',
            'ar' => 'استنشق أثناء الإنزال وازفر أثناء المد.',
        ],
        'mistakes' => [
            'en' => "- Elbows flaring wide\n- Arching the lower back\n- Cutting the range short",
            'ar' => "- فتح المرفقين للخارج كثيرًا\n- تقوس أسفل الظهر\n- تقصير مدى الحركة",
        ],
        'safety' => [
            'en' => 'Hold the dumbbell securely and start light; the stretched position can stress the elbows.',
            'ar' => 'أمسك الدمبل بإحكام وابدأ بوزن خفيف، فوضع الإطالة قد يجهد المرفقين.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['triceps', 'primary', 90], ['abs', 'stabilizer', 20]],
        'equipment' => ['dumbbell'],
        'equipment_optional' => ['cable', 'incline-bench'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'triceps-pushdown', 'injury', ['en' => 'Less shoulder flexion if overhead positions are uncomfortable.', 'ar' => 'ثني أقل للكتف إذا كانت الأوضاع فوق الرأس غير مريحة.']],
            ['alternative', 'skull-crusher', 'variation', ['en' => 'Lying version that can be loaded heavier.', 'ar' => 'نسخة مستلقية يمكن تحميلها بوزن أثقل.']],
        ],
    ],
    [
        'slug' => 'skull-crusher',
        'name' => ['en' => 'EZ-bar Skull Crusher', 'ar' => 'تمرين سكل كراشر بالبار المتعرج'],
        'description' => [
            'en' => 'A lying triceps extension with an EZ bar lowered towards the forehead. A staple mass builder for all three triceps heads.',
            'ar' => 'تمرين مد لثلاثية الرؤوس مستلقيًا ببار متعرج يُنزل نحو الجبهة، وهو تمرين أساسي لبناء جميع رؤوس العضلة الثلاثة.',
        ],
        'instructions' => [
            'en' => "Upper arms angled slightly back\nLower the bar to just above or behind the head\nOnly the elbows bend",
            'ar' => "العضدان مائلان للخلف قليلًا\nأنزل البار إلى ما فوق الرأس أو خلفه مباشرة\nالمرفقان فقط ينثنيان",
        ],
        'setup' => [
            'en' => "1. Lie on a flat bench holding an EZ bar with a narrow grip on the angled sections.\n2. Press the bar up over your chest, then let the arms tilt slightly back towards your head.\n3. Plant your feet.",
            'ar' => "1. استلقِ على بنش مستوٍ وأمسك البار المتعرج بقبضة ضيقة على الأجزاء المائلة.\n2. ارفع البار فوق صدرك ثم أمِل الذراعين قليلًا للخلف نحو الرأس.\n3. ثبّت قدميك.",
        ],
        'execution' => [
            'en' => "1. Bend the elbows to lower the bar towards your forehead or just behind your head.\n2. Keep the elbows pointing up and in.\n3. Extend the elbows to bring the bar back to the start.",
            'ar' => "1. اثنِ المرفقين لإنزال البار نحو الجبهة أو خلف الرأس مباشرة.\n2. أبقِ المرفقين متجهين للأعلى وللداخل.\n3. مد المرفقين لإعادة البار إلى وضع البداية.",
        ],
        'breathing' => [
            'en' => 'Inhale on the descent, exhale as you extend.',
            'ar' => 'استنشق أثناء النزول وازفر أثناء المد.',
        ],
        'mistakes' => [
            'en' => "- Elbows flaring out\n- Moving the upper arms so it becomes a press\n- Dropping the bar fast",
            'ar' => "- فتح المرفقين للخارج\n- تحريك العضدين فيتحول التمرين إلى ضغط\n- إنزال البار بسرعة",
        ],
        'safety' => [
            'en' => 'Control every rep, the bar travels towards your head. Use a spotter or lighter load if close to failure.',
            'ar' => 'تحكم في كل تكرار لأن البار يتجه نحو رأسك، واستخدم مساعدًا أو وزنًا أخف عند الاقتراب من الفشل.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['triceps', 'primary', 90], ['forearms', 'stabilizer', 20]],
        'equipment' => ['ez-bar', 'flat-bench'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'overhead-triceps-extension', 'equipment_unavailable', ['en' => 'Dumbbell option without an EZ bar.', 'ar' => 'خيار بالدمبل دون الحاجة للبار المتعرج.']],
            ['alternative', 'triceps-pushdown', 'injury', ['en' => 'Easier on the elbows.', 'ar' => 'ألطف على المرفقين.']],
        ],
    ],
    [
        'slug' => 'bench-dip',
        'name' => ['en' => 'Bench Dip', 'ar' => 'الغطس على البنش'],
        'description' => [
            'en' => 'A bodyweight triceps exercise with the hands on a bench behind you and feet on the floor. A simple option that needs minimal equipment.',
            'ar' => 'تمرين لثلاثية الرؤوس بوزن الجسم واليدان على بنش خلفك والقدمان على الأرض، خيار بسيط يحتاج أدوات قليلة.',
        ],
        'instructions' => [
            'en' => "Hips close to the bench\nLower until the upper arms are parallel to the floor\nPush through the palms to straighten the arms",
            'ar' => "الوركان قريبان من البنش\nانزل حتى يصبح العضدان موازيين للأرض\nادفع براحتي يديك لمد الذراعين",
        ],
        'setup' => [
            'en' => "1. Sit on the edge of a bench and place your hands next to your hips, fingers forward.\n2. Slide your hips off the bench, supporting your weight on your hands.\n3. Bend the knees with feet flat (easier) or straighten the legs (harder).",
            'ar' => "1. اجلس على حافة البنش وضع يديك بجانب وركيك والأصابع للأمام.\n2. أنزل وركيك عن البنش مع دعم وزنك على يديك.\n3. اثنِ الركبتين والقدمان على الأرض (أسهل) أو مد الساقين (أصعب).",
        ],
        'execution' => [
            'en' => "1. Bend the elbows straight back to lower your hips towards the floor.\n2. Stop when the upper arms are about parallel to the floor.\n3. Press back up to straight arms.",
            'ar' => "1. اثنِ المرفقين للخلف مباشرة لإنزال الوركين نحو الأرض.\n2. توقف عندما يصبح العضدان موازيين للأرض تقريبًا.\n3. ادفع للأعلى حتى تستقيم الذراعان.",
        ],
        'breathing' => [
            'en' => 'Inhale as you lower, exhale as you press up.',
            'ar' => 'استنشق أثناء النزول وازفر أثناء الدفع للأعلى.',
        ],
        'mistakes' => [
            'en' => "- Going too deep and straining the front of the shoulder\n- Letting the hips drift far from the bench\n- Elbows flaring out",
            'ar' => "- النزول بعمق مفرط وإجهاد مقدمة الكتف\n- ابتعاد الوركين كثيرًا عن البنش\n- فتح المرفقين للخارج",
        ],
        'safety' => [
            'en' => 'Stop at a comfortable depth; skip this exercise if you have front-of-shoulder pain.',
            'ar' => 'توقف عند عمق مريح، وتجنب هذا التمرين إذا كنت تعاني من ألم في مقدمة الكتف.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'vertical-push',
        'muscles' => [['triceps', 'primary', 85], ['front-delts', 'secondary', 45], ['lower-chest', 'secondary', 35]],
        'equipment' => ['flat-bench'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['progression', 'chest-dip', 'difficulty', ['en' => 'Full bodyweight dips on parallel bars.', 'ar' => 'الغطس بوزن الجسم الكامل على المتوازي.']],
            ['alternative', 'triceps-pushdown', 'injury', ['en' => 'Shoulder-friendly cable option.', 'ar' => 'خيار بالكابل ألطف على الكتف.']],
        ],
    ],
];
