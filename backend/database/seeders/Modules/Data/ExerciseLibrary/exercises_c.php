<?php

/*
| Exercise seed data — group C (lower body, core, mobility). Platform catalogue (gym_id NULL).
| Consumed by Database\Seeders\Modules\M03ExerciseLibrarySeeder.
*/

return [
    [
        'slug' => 'back-squat',
        'name' => ['en' => 'Barbell Back Squat', 'ar' => 'القرفصاء الخلفية بالبار'],
        'description' => [
            'en' => 'The foundational lower-body strength lift: a loaded barbell rests across the upper back while you squat to depth and stand up. It builds the quads, glutes and overall trunk strength.',
            'ar' => 'تمرين القوة الأساسي للجزء السفلي: يُحمل البار على أعلى الظهر ثم تنزل في وضعية القرفصاء إلى العمق المناسب وتقف. يبني عضلات الفخذ الأمامية والأرداف وقوة الجذع عمومًا.',
        ],
        'instructions' => [
            'en' => "Brace your core before every rep\nKnees track over the toes\nSit down between your hips, chest proud\nDrive the floor away to stand",
            'ar' => "شدّ عضلات الجذع قبل كل تكرار\nاجعل الركبتين في اتجاه أصابع القدمين\nانزل بين الوركين مع رفع الصدر\nادفع الأرض بقدميك للوقوف",
        ],
        'setup' => [
            'en' => "1. Set the bar in the rack at mid-chest height.\n2. Step under it and place it on your upper traps (high bar) or across the rear delts (low bar).\n3. Grip the bar just outside the shoulders and pull the elbows down to lock the upper back tight.\n4. Unrack, take two or three steps back and stand with feet about shoulder-width apart, toes turned out 15–30°.",
            'ar' => "1. ضع البار على الحامل بمستوى منتصف الصدر.\n2. ادخل تحته وضعه على عضلة شبه المنحرفة العلوية (وضع عالٍ) أو على الدالية الخلفية (وضع منخفض).\n3. أمسك البار خارج الكتفين مباشرة واسحب المرفقين للأسفل لشد أعلى الظهر.\n4. ارفع البار عن الحامل وتراجع خطوتين أو ثلاثًا، وقف والقدمان بعرض الكتفين تقريبًا وأصابع القدم مائلة للخارج 15–30 درجة.",
        ],
        'execution' => [
            'en' => "1. Take a deep breath into your belly and brace.\n2. Break at the hips and knees together and descend under control.\n3. Keep the bar over mid-foot and the knees pushed out in line with the toes.\n4. Reach at least parallel (hip crease at or below the knee) if mobility allows.\n5. Drive up through the whole foot, keeping the chest and hips rising at the same rate.\n6. Exhale at the top and re-brace before the next rep.",
            'ar' => "1. خذ نفسًا عميقًا إلى البطن وشدّ الجذع.\n2. اثنِ الوركين والركبتين معًا وانزل بتحكم.\n3. حافظ على البار فوق منتصف القدم والركبتين مدفوعتين للخارج باتجاه أصابع القدم.\n4. انزل حتى يصبح الفخذ موازيًا للأرض على الأقل إن سمحت مرونتك.\n5. اصعد بالضغط بكامل القدم مع ارتفاع الصدر والوركين بالمعدل نفسه.\n6. أخرج النفس في الأعلى وأعد شدّ الجذع قبل التكرار التالي.",
        ],
        'breathing' => [
            'en' => 'Inhale and brace at the top, hold the breath through the descent and the hardest part of the ascent, exhale near lockout.',
            'ar' => 'استنشق وشدّ الجذع في الأعلى، واحبس النفس أثناء النزول وأصعب جزء من الصعود، ثم أخرجه قرب الوقوف الكامل.',
        ],
        'mistakes' => [
            'en' => "- Knees caving inward on the way up\n- Heels lifting or weight shifting to the toes\n- Hips shooting up first so the squat turns into a good morning\n- Losing the brace and rounding the lower back at the bottom",
            'ar' => "- انهيار الركبتين للداخل أثناء الصعود\n- ارتفاع الكعبين أو انتقال الوزن إلى أصابع القدم\n- صعود الوركين أولًا فيتحول التمرين إلى انحناء للأمام\n- فقدان شدّ الجذع وتقوس أسفل الظهر في الأسفل",
        ],
        'safety' => [
            'en' => 'Always squat inside a rack with safety bars set just below your bottom position, or use a spotter. Use collars on the bar and stop the set if your form breaks down.',
            'ar' => 'تمرّن دائمًا داخل الحامل مع ضبط قضبان الأمان أسفل أدنى نقطة تصل إليها مباشرة، أو استعن بمساعد. ثبّت الأقراص بالمشابك وأوقف المجموعة إذا اختل الأداء.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'squat',
        'muscles' => [['quads', 'primary', 90], ['gluteus-maximus', 'primary', 80], ['adductors', 'secondary', 60], ['hamstrings', 'secondary', 35], ['erector-spinae', 'stabilizer', 55], ['abs', 'stabilizer', 40]],
        'equipment' => ['barbell'],
        'equipment_optional' => ['smith-machine'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['regression', 'goblet-squat', 'beginner', ['en' => 'Teaches upright squat mechanics with a light front-loaded weight before loading the spine.', 'ar' => 'يعلّم آلية القرفصاء المستقيمة بوزن خفيف أمامي قبل تحميل العمود الفقري.']],
            ['alternative', 'front-squat', 'variation', ['en' => 'Front-loaded variation that keeps the torso more upright and emphasises the quads.', 'ar' => 'نسخة بحمل أمامي تُبقي الجذع أكثر استقامة وتركّز على العضلة الرباعية.']],
            ['alternative', 'leg-press', 'injury', ['en' => 'Trains the same muscles without axial loading on the spine — useful with back discomfort or for beginners.', 'ar' => 'يدرّب العضلات نفسها دون ضغط محوري على العمود الفقري، ومفيد عند آلام الظهر أو للمبتدئين.']],
            ['alternative', 'bulgarian-split-squat', 'equipment_unavailable', ['en' => 'Single-leg option that needs only dumbbells and a bench.', 'ar' => 'خيار بساق واحدة يحتاج فقط إلى دمبلز ومقعد.']],
        ],
    ],
    [
        'slug' => 'front-squat',
        'name' => ['en' => 'Barbell Front Squat', 'ar' => 'القرفصاء الأمامية بالبار'],
        'description' => [
            'en' => 'A squat with the barbell racked on the front of the shoulders. The upright torso shifts emphasis to the quads and upper back and is often easier on the lower back.',
            'ar' => 'قرفصاء يُحمل فيها البار على مقدمة الكتفين. الجذع المستقيم ينقل التركيز إلى العضلة الرباعية وأعلى الظهر، وغالبًا ما يكون أخف على أسفل الظهر.',
        ],
        'instructions' => [
            'en' => "Elbows high, upper arms parallel to the floor\nStay tall through the whole rep\nKnees travel forward over the toes\nDrive the elbows up out of the bottom",
            'ar' => "ارفع المرفقين بحيث يكون العضد موازيًا للأرض\nابقَ مستقيمًا طوال التكرار\nدع الركبتين تتقدمان فوق أصابع القدم\nادفع المرفقين للأعلى عند الخروج من الأسفل",
        ],
        'setup' => [
            'en' => "1. Set the bar at upper-chest height in the rack.\n2. Place the bar on the front delts against the throat, using a clean grip (fingertips under the bar) or crossed arms.\n3. Lift the elbows high so the bar sits on the shoulders, not the hands.\n4. Unrack, step back and take a shoulder-width stance with toes slightly out.",
            'ar' => "1. اضبط البار بمستوى أعلى الصدر على الحامل.\n2. ضع البار على الدالية الأمامية ملاصقًا للعنق، بقبضة الكلين (أطراف الأصابع تحت البار) أو بذراعين متقاطعين.\n3. ارفع المرفقين عاليًا ليستقر البار على الكتفين لا على اليدين.\n4. ارفع البار وتراجع وقف بعرض الكتفين مع ميل بسيط لأصابع القدم للخارج.",
        ],
        'execution' => [
            'en' => "1. Brace hard and keep the elbows up.\n2. Sit straight down, allowing the knees to move forward.\n3. Descend to full depth while keeping the torso as vertical as possible.\n4. Drive up through mid-foot, leading with the elbows and chest.\n5. Stand tall and reset the brace.",
            'ar' => "1. شدّ الجذع بقوة وأبقِ المرفقين مرتفعين.\n2. انزل مباشرة للأسفل مع السماح للركبتين بالتقدم.\n3. انزل للعمق الكامل مع إبقاء الجذع عموديًا قدر الإمكان.\n4. اصعد بالضغط من منتصف القدم مع قيادة الحركة بالمرفقين والصدر.\n5. قف مستقيمًا وأعد شدّ الجذع.",
        ],
        'breathing' => [
            'en' => 'Big breath and brace at the top, hold through the bottom, exhale as you pass the sticking point.',
            'ar' => 'نفس عميق وشدّ في الأعلى، احبسه حتى الأسفل، وأخرجه بعد تجاوز النقطة الأصعب.',
        ],
        'mistakes' => [
            'en' => "- Elbows dropping, letting the bar roll forward\n- Rounding the upper back\n- Holding the bar in the hands instead of on the shoulders\n- Cutting depth because of tight ankles",
            'ar' => "- هبوط المرفقين مما يجعل البار يتدحرج للأمام\n- تقوس أعلى الظهر\n- حمل البار باليدين بدل الكتفين\n- تقصير العمق بسبب تيبس الكاحلين",
        ],
        'safety' => [
            'en' => 'If you lose the bar, push it forward and step back — never try to save a collapsing front squat. Set safety bars and build wrist and lat flexibility for the rack position.',
            'ar' => 'إذا فقدت السيطرة فادفع البار للأمام وتراجع، ولا تحاول إنقاذ قرفصاء أمامية منهارة. اضبط قضبان الأمان وطوّر مرونة الرسغين والظهر لوضعية الحمل.',
        ],
        'difficulty' => 'advanced',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'squat',
        'muscles' => [['quads', 'primary', 95], ['gluteus-maximus', 'primary', 70], ['adductors', 'secondary', 50], ['upper-traps', 'stabilizer', 40], ['erector-spinae', 'stabilizer', 50], ['abs', 'stabilizer', 55]],
        'equipment' => ['barbell'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['regression', 'goblet-squat', 'beginner', ['en' => 'Same upright front-loaded pattern with a much simpler hold.', 'ar' => 'النمط الأمامي المستقيم نفسه مع طريقة حمل أبسط بكثير.']],
            ['alternative', 'back-squat', 'variation', ['en' => 'Allows heavier loads with less demand on wrist and upper-back mobility.', 'ar' => 'يسمح بأوزان أثقل مع متطلبات أقل لمرونة الرسغين وأعلى الظهر.']],
            ['alternative', 'leg-press', 'injury', ['en' => 'Quad-focused option without spinal loading.', 'ar' => 'خيار يركز على الرباعية دون تحميل العمود الفقري.']],
        ],
    ],
    [
        'slug' => 'goblet-squat',
        'name' => ['en' => 'Goblet Squat', 'ar' => 'القرفصاء بالكأس (غوبلت)'],
        'description' => [
            'en' => 'A squat holding a dumbbell or kettlebell at the chest. The front load acts as a counterbalance, making it the best way to learn a deep, upright squat.',
            'ar' => 'قرفصاء مع حمل دمبل أو كيتل بل أمام الصدر. يعمل الحمل الأمامي كثقل موازن، ما يجعله أفضل طريقة لتعلم قرفصاء عميقة ومستقيمة.',
        ],
        'instructions' => [
            'en' => "Hold the weight tight to your chest\nElbows inside the knees at the bottom\nChest up, spine long\nPush the knees out as you stand",
            'ar' => "أمسك الوزن ملاصقًا للصدر\nالمرفقان داخل الركبتين في الأسفل\nالصدر مرفوع والظهر ممدود\nادفع الركبتين للخارج أثناء الوقوف",
        ],
        'setup' => [
            'en' => "1. Hold a dumbbell vertically by one end (or a kettlebell by the horns) against your sternum.\n2. Stand with feet slightly wider than shoulder-width, toes turned out a little.\n3. Squeeze the weight in with your elbows pointing down.",
            'ar' => "1. أمسك الدمبل عموديًا من أحد طرفيه (أو الكيتل بل من المقبض) على عظمة الصدر.\n2. قف والقدمان أعرض قليلًا من الكتفين وأصابع القدم مائلة للخارج قليلًا.\n3. اضغط الوزن نحو جسمك والمرفقان متجهان للأسفل.",
        ],
        'execution' => [
            'en' => "1. Brace and sit down between your heels.\n2. Lower until your elbows brush the inside of your knees.\n3. Pause briefly, keeping the chest tall.\n4. Drive through the whole foot to stand, squeezing the glutes at the top.",
            'ar' => "1. شدّ الجذع وانزل بين كعبيك.\n2. انزل حتى يلامس المرفقان باطن الركبتين.\n3. توقف لحظة مع إبقاء الصدر مرفوعًا.\n4. ادفع بكامل القدم للوقوف واعصر الأرداف في الأعلى.",
        ],
        'breathing' => [
            'en' => 'Inhale on the way down, exhale as you stand up.',
            'ar' => 'استنشق أثناء النزول وأخرج النفس أثناء الوقوف.',
        ],
        'mistakes' => [
            'en' => "- Letting the weight drift away from the chest\n- Rounding forward at the bottom\n- Heels coming off the floor\n- Knees collapsing inward",
            'ar' => "- ابتعاد الوزن عن الصدر\n- الانحناء للأمام في الأسفل\n- ارتفاع الكعبين عن الأرض\n- انهيار الركبتين للداخل",
        ],
        'safety' => [
            'en' => 'Choose a weight you can hold comfortably for the whole set; if your heels rise, elevate them on small plates while you work on ankle mobility.',
            'ar' => 'اختر وزنًا يمكنك حمله براحة طوال المجموعة، وإذا ارتفع الكعبان فضعهما على أقراص صغيرة ريثما تحسّن مرونة الكاحل.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'squat',
        'muscles' => [['quads', 'primary', 85], ['gluteus-maximus', 'primary', 70], ['adductors', 'secondary', 50], ['abs', 'stabilizer', 45], ['upper-traps', 'stabilizer', 25]],
        'equipment' => ['dumbbell'],
        'equipment_optional' => ['kettlebell'],
        'categories' => ['strength', 'hypertrophy', 'warm-up'],
        'relations' => [
            ['progression', 'back-squat', 'difficulty', ['en' => 'Once you can goblet squat with a heavy dumbbell and good depth, move to the barbell for more load.', 'ar' => 'عندما تتقن القرفصاء بدمبل ثقيل وعمق جيد، انتقل إلى البار لتحميل أكبر.']],
            ['progression', 'front-squat', 'difficulty', ['en' => 'Keeps the same upright, front-loaded pattern with a barbell.', 'ar' => 'يحافظ على النمط الأمامي المستقيم نفسه باستخدام البار.']],
            ['alternative', 'leg-press', 'equipment_unavailable', ['en' => 'Machine option when free weights are taken.', 'ar' => 'خيار بالجهاز عند انشغال الأوزان الحرة.']],
        ],
    ],
    [
        'slug' => 'leg-press',
        'name' => ['en' => 'Leg Press', 'ar' => 'دفع الأرجل بالجهاز'],
        'description' => [
            'en' => 'A machine press where you push a weighted sled away with your legs. It loads the quads and glutes heavily without stressing the spine or requiring balance.',
            'ar' => 'تمرين بالجهاز تدفع فيه منصة محملة بالأوزان بقدميك. يحمّل الرباعية والأرداف بقوة دون إجهاد العمود الفقري أو الحاجة إلى التوازن.',
        ],
        'instructions' => [
            'en' => "Lower back stays glued to the pad\nKnees track over the toes\nControl the descent\nDon't lock the knees hard at the top",
            'ar' => "أبقِ أسفل الظهر ملتصقًا بالمسند\nالركبتان باتجاه أصابع القدم\nتحكّم في النزول\nلا تقفل الركبتين بعنف في الأعلى",
        ],
        'setup' => [
            'en' => "1. Sit with your back and hips flat against the pad.\n2. Place feet hip- to shoulder-width apart in the middle of the platform.\n3. Push the platform up slightly and release the safety handles.",
            'ar' => "1. اجلس والظهر والوركان ملتصقان بالمسند.\n2. ضع القدمين بعرض الوركين إلى الكتفين في منتصف المنصة.\n3. ادفع المنصة قليلًا وحرّر مقابض الأمان.",
        ],
        'execution' => [
            'en' => "1. Lower the platform by bending the knees towards your chest.\n2. Stop before your lower back starts to peel off the pad (usually around 90° of knee bend or a little deeper).\n3. Press through the whole foot back to a nearly straight leg.\n4. Re-engage the safety handles after the last rep.",
            'ar' => "1. أنزل المنصة بثني الركبتين نحو الصدر.\n2. توقف قبل أن يبدأ أسفل الظهر بالانفصال عن المسند (عادة عند زاوية 90 درجة للركبة أو أعمق قليلًا).\n3. ادفع بكامل القدم حتى تصبح الساق شبه ممدودة.\n4. أعد تثبيت مقابض الأمان بعد التكرار الأخير.",
        ],
        'breathing' => [
            'en' => 'Inhale as the platform comes down, exhale as you press.',
            'ar' => 'استنشق أثناء نزول المنصة وأخرج النفس أثناء الدفع.',
        ],
        'mistakes' => [
            'en' => "- Going so deep the pelvis tucks and the lower back rounds\n- Slamming the knees into lockout\n- Pushing through the toes with the heels lifting\n- Bouncing out of the bottom",
            'ar' => "- النزول لعمق يجعل الحوض ينقلب وأسفل الظهر يتقوس\n- قفل الركبتين بقوة في الأعلى\n- الدفع بأصابع القدم مع رفع الكعبين\n- الارتداد من الأسفل",
        ],
        'safety' => [
            'en' => 'Always use the safety stops, keep the knees soft at the top and never place your hands on your knees to help push.',
            'ar' => 'استخدم مصدات الأمان دائمًا، وأبقِ الركبتين غير مقفلتين في الأعلى، ولا تضع يديك على ركبتيك للمساعدة في الدفع.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'squat',
        'muscles' => [['quads', 'primary', 90], ['gluteus-maximus', 'primary', 65], ['adductors', 'secondary', 45], ['hamstrings', 'secondary', 25]],
        'equipment' => ['machine'],
        'categories' => ['hypertrophy', 'strength'],
        'relations' => [
            ['alternative', 'back-squat', 'variation', ['en' => 'Free-weight option that adds trunk and balance demands.', 'ar' => 'خيار بالأوزان الحرة يضيف متطلبات للجذع والتوازن.']],
            ['alternative', 'goblet-squat', 'equipment_unavailable', ['en' => 'No machine needed — just one dumbbell.', 'ar' => 'لا يحتاج إلى جهاز، فقط دمبل واحد.']],
            ['alternative', 'leg-extension', 'injury', ['en' => 'Isolates the quads when hips or back need a rest.', 'ar' => 'يعزل الرباعية عندما يحتاج الورك أو الظهر إلى الراحة.']],
        ],
    ],
    [
        'slug' => 'bulgarian-split-squat',
        'name' => ['en' => 'Bulgarian Split Squat', 'ar' => 'القرفصاء البلغارية'],
        'description' => [
            'en' => 'A single-leg squat with the rear foot elevated on a bench. It builds quad and glute strength, fixes left–right imbalances and challenges balance.',
            'ar' => 'قرفصاء بساق واحدة مع رفع القدم الخلفية على مقعد. تبني قوة الرباعية والأرداف، وتعالج الفروق بين الجانبين وتتحدى التوازن.',
        ],
        'instructions' => [
            'en' => "Most of the weight on the front foot\nDrop the back knee straight down\nFront knee tracks over the toes\nStay tall or lean slightly forward for more glute",
            'ar' => "معظم الوزن على القدم الأمامية\nأنزل الركبة الخلفية مباشرة للأسفل\nالركبة الأمامية باتجاه أصابع القدم\nابقَ مستقيمًا أو مِل قليلًا للأمام لتركيز أكبر على الأرداف",
        ],
        'setup' => [
            'en' => "1. Stand about two feet in front of a bench, holding dumbbells at your sides.\n2. Place the top of your rear foot on the bench.\n3. Adjust the front foot so that at the bottom the shin is roughly vertical or slightly forward.",
            'ar' => "1. قف أمام المقعد بمسافة تقارب خطوتين مع حمل الدمبلز بجانبيك.\n2. ضع ظهر القدم الخلفية على المقعد.\n3. اضبط موضع القدم الأمامية بحيث تكون الساق عمودية تقريبًا أو مائلة قليلًا للأمام في الأسفل.",
        ],
        'execution' => [
            'en' => "1. Brace and lower your hips until the front thigh is about parallel to the floor.\n2. Keep the front heel down and the knee in line with the toes.\n3. Drive through the front foot to stand.\n4. Complete all reps on one side, then switch.",
            'ar' => "1. شدّ الجذع وأنزل الوركين حتى يصبح الفخذ الأمامي موازيًا للأرض تقريبًا.\n2. أبقِ الكعب الأمامي على الأرض والركبة في اتجاه أصابع القدم.\n3. ادفع بالقدم الأمامية للوقوف.\n4. أكمل جميع التكرارات على جانب ثم بدّل.",
        ],
        'breathing' => [
            'en' => 'Inhale as you lower, exhale as you drive up.',
            'ar' => 'استنشق أثناء النزول وأخرج النفس أثناء الصعود.',
        ],
        'mistakes' => [
            'en' => "- Standing too close to the bench so the front heel lifts\n- Pushing off the back leg instead of the front\n- Front knee caving inward\n- Rushing reps and losing balance",
            'ar' => "- الوقوف قريبًا جدًا من المقعد فيرتفع الكعب الأمامي\n- الدفع بالساق الخلفية بدل الأمامية\n- انهيار الركبة الأمامية للداخل\n- الاستعجال في التكرارات وفقدان التوازن",
        ],
        'safety' => [
            'en' => 'Start with bodyweight to find your stance; use a bench that is knee height or lower, and hold onto a rack for balance if needed.',
            'ar' => 'ابدأ بوزن الجسم لتحديد وقفتك، واستخدم مقعدًا بارتفاع الركبة أو أقل، وتمسّك بالحامل للتوازن عند الحاجة.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'push',
        'pattern' => 'lunge',
        'muscles' => [['quads', 'primary', 85], ['gluteus-maximus', 'primary', 80], ['adductors', 'secondary', 45], ['gluteus-medius', 'stabilizer', 50], ['hip-flexors', 'stabilizer', 30]],
        'equipment' => ['dumbbell', 'flat-bench'],
        'equipment_optional' => ['barbell', 'kettlebell'],
        'categories' => ['strength', 'hypertrophy'],
        'relations' => [
            ['regression', 'reverse-lunge', 'beginner', ['en' => 'Easier balance with both feet on the floor.', 'ar' => 'توازن أسهل مع بقاء القدمين على الأرض.']],
            ['alternative', 'walking-lunge', 'variation', ['en' => 'Dynamic single-leg alternative with similar muscle emphasis.', 'ar' => 'بديل ديناميكي بساق واحدة مع تركيز عضلي مشابه.']],
            ['alternative', 'back-squat', 'variation', ['en' => 'Bilateral option for heavier absolute loading.', 'ar' => 'خيار بالساقين معًا لتحميل مطلق أثقل.']],
        ],
    ],
    [
        'slug' => 'walking-lunge',
        'name' => ['en' => 'Walking Lunge', 'ar' => 'الطعنات مع المشي'],
        'description' => [
            'en' => 'Alternating forward lunges travelling across the floor. Builds the quads and glutes while training balance, coordination and conditioning.',
            'ar' => 'طعنات أمامية متبادلة مع التقدم على الأرض. تبني الرباعية والأرداف وتدرّب التوازن والتنسيق واللياقة.',
        ],
        'instructions' => [
            'en' => "Long enough stride that both knees reach ~90°\nTorso tall, core braced\nPush through the front heel to step through\nControl each step — don't stomp",
            'ar' => "خطوة طويلة بما يكفي لتصل الركبتان إلى 90 درجة تقريبًا\nالجذع مستقيم ومشدود\nادفع بكعب القدم الأمامية للانتقال\nتحكّم في كل خطوة ولا تضرب الأرض بقوة",
        ],
        'setup' => [
            'en' => "1. Hold dumbbells at your sides (or bodyweight to start).\n2. Find a clear lane of at least 10–15 metres.\n3. Stand tall with feet hip-width apart.",
            'ar' => "1. أمسك الدمبلز بجانبيك (أو ابدأ بوزن الجسم).\n2. اختر ممرًا خاليًا لا يقل عن 10–15 مترًا.\n3. قف مستقيمًا والقدمان بعرض الوركين.",
        ],
        'execution' => [
            'en' => "1. Step forward and lower until the back knee nearly touches the floor.\n2. Keep the front knee over the mid-foot.\n3. Drive through the front foot and bring the back leg forward into the next lunge.\n4. Continue alternating legs for the prescribed reps per leg.",
            'ar' => "1. اخطُ للأمام وانزل حتى تكاد الركبة الخلفية تلامس الأرض.\n2. أبقِ الركبة الأمامية فوق منتصف القدم.\n3. ادفع بالقدم الأمامية وقدّم الساق الخلفية إلى الطعنة التالية.\n4. استمر بالتبديل بين الساقين للعدد المحدد لكل ساق.",
        ],
        'breathing' => [
            'en' => 'Inhale as you step and lower, exhale as you push through to the next step.',
            'ar' => 'استنشق أثناء الخطو والنزول، وأخرج النفس أثناء الدفع للخطوة التالية.',
        ],
        'mistakes' => [
            'en' => "- Steps too short, overloading the front knee\n- Walking on a tightrope (feet in one line) and losing balance\n- Leaning the torso far forward\n- Back knee slamming into the floor",
            'ar' => "- خطوات قصيرة جدًا تحمّل الركبة الأمامية أكثر من اللازم\n- وضع القدمين على خط واحد وفقدان التوازن\n- ميل الجذع كثيرًا للأمام\n- ارتطام الركبة الخلفية بالأرض",
        ],
        'safety' => [
            'en' => 'Keep feet hip-width apart for a stable base and make sure the path is clear. Reduce load if knees feel unstable.',
            'ar' => 'حافظ على مسافة بعرض الوركين بين القدمين لقاعدة ثابتة، وتأكد من خلو الممر. خفّف الوزن إذا شعرت بعدم ثبات الركبتين.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'push',
        'pattern' => 'lunge',
        'muscles' => [['quads', 'primary', 85], ['gluteus-maximus', 'primary', 80], ['adductors', 'secondary', 40], ['hamstrings', 'secondary', 30], ['gluteus-medius', 'stabilizer', 45], ['gastrocnemius', 'stabilizer', 25]],
        'equipment' => ['dumbbell'],
        'equipment_optional' => ['barbell', 'kettlebell'],
        'categories' => ['strength', 'hypertrophy', 'conditioning'],
        'relations' => [
            ['regression', 'reverse-lunge', 'beginner', ['en' => 'Stepping back is easier to balance and gentler on the knees.', 'ar' => 'الخطو للخلف أسهل في التوازن وألطف على الركبتين.']],
            ['progression', 'bulgarian-split-squat', 'difficulty', ['en' => 'Elevating the rear foot increases range and load on the front leg.', 'ar' => 'رفع القدم الخلفية يزيد المدى والحمل على الساق الأمامية.']],
        ],
    ],
    [
        'slug' => 'reverse-lunge',
        'name' => ['en' => 'Reverse Lunge', 'ar' => 'الطعنة العكسية'],
        'description' => [
            'en' => 'A lunge performed by stepping backwards. It keeps the shin more vertical, making it knee-friendly and a great entry point to single-leg training.',
            'ar' => 'طعنة تُنفذ بالخطو إلى الخلف. تُبقي الساق أكثر عمودية، مما يجعلها لطيفة على الركبة ونقطة بداية ممتازة لتمارين الساق الواحدة.',
        ],
        'instructions' => [
            'en' => "Step back, not sideways\nDrop the back knee under the hip\nWeight stays in the front heel\nStand up by pushing the front foot down",
            'ar' => "اخطُ للخلف لا للجانب\nأنزل الركبة الخلفية تحت الورك\nالوزن على كعب القدم الأمامية\nقف بالضغط بالقدم الأمامية على الأرض",
        ],
        'setup' => [
            'en' => "1. Stand tall with feet hip-width apart, dumbbells at your sides or hands on hips.\n2. Brace your core.",
            'ar' => "1. قف مستقيمًا والقدمان بعرض الوركين، والدمبلز بجانبيك أو اليدان على الخصر.\n2. شدّ عضلات الجذع.",
        ],
        'execution' => [
            'en' => "1. Step one foot back about a stride length.\n2. Lower until the back knee is just above the floor and the front thigh is near parallel.\n3. Push through the front heel to return to standing.\n4. Alternate legs or complete all reps on one side.",
            'ar' => "1. أرجع إحدى القدمين للخلف بمسافة خطوة تقريبًا.\n2. انزل حتى تصبح الركبة الخلفية فوق الأرض مباشرة والفخذ الأمامي قريبًا من الموازاة.\n3. ادفع بكعب القدم الأمامية للعودة إلى الوقوف.\n4. بدّل الساقين أو أكمل جميع التكرارات على جانب واحد.",
        ],
        'breathing' => [
            'en' => 'Inhale as you step back and lower, exhale as you return.',
            'ar' => 'استنشق أثناء الخطو للخلف والنزول، وأخرج النفس أثناء العودة.',
        ],
        'mistakes' => [
            'en' => "- Stepping back too short\n- Pushing off the back toes to return\n- Torso collapsing forward\n- Front knee drifting inward",
            'ar' => "- خطوة خلفية قصيرة جدًا\n- الدفع بأصابع القدم الخلفية للعودة\n- انهيار الجذع للأمام\n- انحراف الركبة الأمامية للداخل",
        ],
        'safety' => [
            'en' => 'Hold onto a support for balance when learning. Use a pad under the back knee if you tend to touch down.',
            'ar' => 'تمسّك بداعم للتوازن أثناء التعلم، واستخدم وسادة تحت الركبة الخلفية إن كنت تلامس الأرض.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'push',
        'pattern' => 'lunge',
        'muscles' => [['gluteus-maximus', 'primary', 80], ['quads', 'primary', 80], ['hamstrings', 'secondary', 35], ['adductors', 'secondary', 40], ['gluteus-medius', 'stabilizer', 45]],
        'equipment' => ['bodyweight'],
        'equipment_optional' => ['dumbbell', 'kettlebell'],
        'categories' => ['strength', 'hypertrophy', 'warm-up'],
        'relations' => [
            ['progression', 'walking-lunge', 'difficulty', ['en' => 'Adds forward momentum and continuous balance demand.', 'ar' => 'يضيف زخمًا أماميًا ومتطلبات توازن مستمرة.']],
            ['progression', 'bulgarian-split-squat', 'difficulty', ['en' => 'Rear-foot elevation increases range and front-leg load.', 'ar' => 'رفع القدم الخلفية يزيد المدى وحمل الساق الأمامية.']],
            ['alternative', 'goblet-squat', 'variation', ['en' => 'Bilateral squat pattern if balance is limited.', 'ar' => 'نمط قرفصاء بالساقين إذا كان التوازن محدودًا.']],
        ],
    ],
    [
        'slug' => 'hip-thrust',
        'name' => ['en' => 'Barbell Hip Thrust', 'ar' => 'دفع الورك بالبار'],
        'description' => [
            'en' => 'A loaded hip extension with the upper back on a bench and a barbell across the hips. One of the most effective exercises for glute strength and size.',
            'ar' => 'مد للورك بحمل، مع إسناد أعلى الظهر على مقعد ووضع البار على الوركين. من أكثر التمارين فاعلية لقوة الأرداف وحجمها.',
        ],
        'instructions' => [
            'en' => "Chin tucked, ribs down\nShins vertical at the top\nSqueeze the glutes hard to lock out\nDon't arch the lower back to finish",
            'ar' => "الذقن للداخل والأضلاع للأسفل\nالساقان عموديتان في الأعلى\nاعصر الأرداف بقوة لإكمال الحركة\nلا تقوّس أسفل الظهر لإنهاء التكرار",
        ],
        'setup' => [
            'en' => "1. Sit on the floor with the bottom of your shoulder blades against the edge of a bench.\n2. Roll a padded barbell over your legs until it sits in the hip crease.\n3. Plant your feet hip-width apart, close enough that shins will be vertical at the top.",
            'ar' => "1. اجلس على الأرض وأسفل لوحي الكتف على حافة المقعد.\n2. دحرج بارًا مبطنًا فوق ساقيك حتى يستقر في ثنية الورك.\n3. ثبّت القدمين بعرض الوركين وبمسافة تجعل الساقين عموديتين في الأعلى.",
        ],
        'execution' => [
            'en' => "1. Brace and drive through your heels to lift the hips.\n2. Rise until your torso is parallel to the floor and hips are fully extended.\n3. Pause for one second with a hard glute squeeze.\n4. Lower the hips under control until they are just above the floor.",
            'ar' => "1. شدّ الجذع وادفع بالكعبين لرفع الوركين.\n2. ارتفع حتى يصبح الجذع موازيًا للأرض والوركان ممدودين بالكامل.\n3. توقف ثانية مع عصر قوي للأرداف.\n4. أنزل الوركين بتحكم حتى يصبحا فوق الأرض مباشرة.",
        ],
        'breathing' => [
            'en' => 'Inhale and brace at the bottom, exhale as you lock out at the top.',
            'ar' => 'استنشق وشدّ الجذع في الأسفل، وأخرج النفس عند الوصول للأعلى.',
        ],
        'mistakes' => [
            'en' => "- Hyperextending the lower back instead of extending the hips\n- Feet too far away so the hamstrings take over\n- Feet too close so the quads take over\n- Pushing through the toes",
            'ar' => "- فرط تقوس أسفل الظهر بدل مد الوركين\n- إبعاد القدمين كثيرًا فتتولى أوتار الركبة العمل\n- تقريب القدمين كثيرًا فتتولى الرباعية العمل\n- الدفع بأصابع القدم",
        ],
        'safety' => [
            'en' => 'Use a thick bar pad, make sure the bench is anchored so it cannot slide, and keep your gaze forward to protect your neck.',
            'ar' => 'استخدم وسادة سميكة للبار، وتأكد من تثبيت المقعد كي لا ينزلق، وانظر للأمام لحماية الرقبة.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'hinge',
        'muscles' => [['gluteus-maximus', 'primary', 95], ['hamstrings', 'secondary', 45], ['quads', 'secondary', 35], ['gluteus-medius', 'secondary', 40], ['adductors', 'stabilizer', 30], ['abs', 'stabilizer', 30]],
        'equipment' => ['barbell', 'flat-bench'],
        'categories' => ['hypertrophy', 'strength'],
        'relations' => [
            ['regression', 'glute-bridge', 'beginner', ['en' => 'Same hip-extension pattern from the floor with bodyweight.', 'ar' => 'نمط مد الورك نفسه من الأرض بوزن الجسم.']],
            ['alternative', 'romanian-deadlift', 'variation', ['en' => 'Hinge option that loads the glutes in a stretched position.', 'ar' => 'خيار انحناء يحمّل الأرداف في وضعية الإطالة.']],
            ['alternative', 'cable-hip-abduction', 'variation', ['en' => 'Complements thrusts by targeting the upper glutes.', 'ar' => 'يكمل دفع الورك باستهداف الأرداف العلوية.']],
        ],
    ],
    [
        'slug' => 'glute-bridge',
        'name' => ['en' => 'Glute Bridge', 'ar' => 'جسر الأرداف'],
        'description' => [
            'en' => 'A floor-based hip extension lying on your back. A simple way to learn glute activation and a great warm-up or rehab exercise.',
            'ar' => 'مد للورك من وضعية الاستلقاء على الظهر. طريقة بسيطة لتعلم تفعيل الأرداف، وتمرين ممتاز للإحماء أو التأهيل.',
        ],
        'instructions' => [
            'en' => "Press through the heels\nFlatten the lower back before lifting\nSqueeze the glutes at the top\nKnees stay hip-width apart",
            'ar' => "اضغط بالكعبين\nسطّح أسفل الظهر قبل الرفع\nاعصر الأرداف في الأعلى\nأبقِ الركبتين بعرض الوركين",
        ],
        'setup' => [
            'en' => "1. Lie on your back with knees bent and feet flat, hip-width apart.\n2. Place your heels about a hand's length from your glutes.\n3. Arms rest on the floor by your sides.",
            'ar' => "1. استلقِ على ظهرك مع ثني الركبتين والقدمان مسطحتان بعرض الوركين.\n2. ضع الكعبين على بعد كف تقريبًا من الأرداف.\n3. الذراعان على الأرض بجانبيك.",
        ],
        'execution' => [
            'en' => "1. Tilt the pelvis slightly to flatten the lower back.\n2. Drive through the heels and lift the hips until knees, hips and shoulders form a straight line.\n3. Hold for 1–2 seconds squeezing the glutes.\n4. Lower slowly to the floor.",
            'ar' => "1. أمل الحوض قليلًا لتسطيح أسفل الظهر.\n2. ادفع بالكعبين وارفع الوركين حتى تشكل الركبتان والوركان والكتفان خطًا مستقيمًا.\n3. اثبت ثانية أو ثانيتين مع عصر الأرداف.\n4. انزل ببطء إلى الأرض.",
        ],
        'breathing' => [
            'en' => 'Exhale as you lift, inhale as you lower.',
            'ar' => 'أخرج النفس أثناء الرفع واستنشق أثناء النزول.',
        ],
        'mistakes' => [
            'en' => "- Arching the lower back at the top\n- Feeling it mainly in the hamstrings (feet too far away)\n- Knees falling outward or inward\n- Rushing without a pause at the top",
            'ar' => "- تقوس أسفل الظهر في الأعلى\n- الشعور بالعمل في أوتار الركبة أساسًا (القدمان بعيدتان)\n- سقوط الركبتين للخارج أو للداخل\n- الاستعجال دون توقف في الأعلى",
        ],
        'safety' => [
            'en' => 'Very low risk. Stop if you feel cramping in the hamstrings and bring the feet closer.',
            'ar' => 'خطورته منخفضة جدًا. توقف إن شعرت بتشنج في أوتار الركبة وقرّب القدمين.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'hinge',
        'muscles' => [['gluteus-maximus', 'primary', 80], ['hamstrings', 'secondary', 40], ['gluteus-medius', 'secondary', 30], ['abs', 'stabilizer', 25]],
        'equipment' => ['bodyweight'],
        'equipment_optional' => ['resistance-band', 'dumbbell'],
        'categories' => ['warm-up', 'hypertrophy', 'recovery'],
        'relations' => [
            ['progression', 'hip-thrust', 'difficulty', ['en' => 'Elevating the back and adding a barbell allows much greater load and range.', 'ar' => 'رفع الظهر وإضافة البار يسمحان بحمل ومدى أكبر بكثير.']],
            ['alternative', 'back-extension', 'variation', ['en' => 'Another posterior-chain option for glutes and lower back.', 'ar' => 'خيار آخر للسلسلة الخلفية يستهدف الأرداف وأسفل الظهر.']],
        ],
    ],
    [
        'slug' => 'leg-extension',
        'name' => ['en' => 'Leg Extension', 'ar' => 'مد الساقين بالجهاز'],
        'description' => [
            'en' => 'A seated machine exercise that isolates the quadriceps by straightening the knee against resistance. Ideal for quad hypertrophy and building knee extension strength.',
            'ar' => 'تمرين بالجهاز جالسًا يعزل العضلة الرباعية بمد الركبة ضد المقاومة. مثالي لتضخيم الرباعية وبناء قوة مد الركبة.',
        ],
        'instructions' => [
            'en' => "Line the knee up with the machine pivot\nExtend fully and squeeze\nLower slowly over 2–3 seconds\nKeep hips down on the seat",
            'ar' => "اجعل الركبة على محاذاة محور الجهاز\nمدّ الساق بالكامل واعصر\nأنزل ببطء خلال 2–3 ثوانٍ\nأبقِ الوركين على المقعد",
        ],
        'setup' => [
            'en' => "1. Adjust the backrest so your knees line up with the machine's axis of rotation.\n2. Set the ankle pad just above the front of your ankles.\n3. Hold the side handles to keep your hips in place.",
            'ar' => "1. اضبط مسند الظهر بحيث تكون ركبتاك على محاذاة محور دوران الجهاز.\n2. ضع وسادة الكاحل فوق مقدمة الكاحلين مباشرة.\n3. أمسك المقابض الجانبية لتثبيت الوركين.",
        ],
        'execution' => [
            'en' => "1. Straighten your knees until the legs are fully extended.\n2. Pause and squeeze the quads for a second.\n3. Lower the weight slowly until the knees are bent about 90°.\n4. Repeat without letting the stack rest.",
            'ar' => "1. مدّ ركبتيك حتى تصبح الساقان ممدودتين بالكامل.\n2. توقف واعصر الرباعية لثانية.\n3. أنزل الوزن ببطء حتى تنثني الركبتان نحو 90 درجة.\n4. كرر دون أن تترك الأوزان ترتاح.",
        ],
        'breathing' => [
            'en' => 'Exhale as you extend, inhale as you lower.',
            'ar' => 'أخرج النفس أثناء المد واستنشق أثناء النزول.',
        ],
        'mistakes' => [
            'en' => "- Swinging the weight up with momentum\n- Hips lifting off the seat\n- Partial reps that skip full extension\n- Dropping the weight quickly",
            'ar' => "- أرجحة الوزن للأعلى بالزخم\n- ارتفاع الوركين عن المقعد\n- تكرارات جزئية دون مد كامل\n- إسقاط الوزن بسرعة",
        ],
        'safety' => [
            'en' => 'Use moderate loads and controlled tempo; if you have patellar tendon pain, limit the range to what is pain-free.',
            'ar' => 'استخدم أوزانًا متوسطة وإيقاعًا متحكمًا به، وإذا كان لديك ألم في وتر الرضفة فاقتصر على المدى الخالي من الألم.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['quads', 'primary', 95]],
        'equipment' => ['machine'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'leg-press', 'variation', ['en' => 'Compound quad option that also trains the glutes.', 'ar' => 'خيار مركب للرباعية يدرّب الأرداف أيضًا.']],
            ['alternative', 'goblet-squat', 'equipment_unavailable', ['en' => 'Free-weight quad work when no machine is available.', 'ar' => 'تمرين للرباعية بالأوزان الحرة عند عدم توفر الجهاز.']],
        ],
    ],
    [
        'slug' => 'lying-leg-curl',
        'name' => ['en' => 'Lying Leg Curl', 'ar' => 'ثني الساقين مستلقيًا'],
        'description' => [
            'en' => 'A machine exercise performed face down that isolates the hamstrings by bending the knee. Builds hamstring size and helps protect the knee.',
            'ar' => 'تمرين بالجهاز على البطن يعزل أوتار الركبة بثني الركبة. يبني حجم العضلات الخلفية للفخذ ويساعد على حماية الركبة.',
        ],
        'instructions' => [
            'en' => "Hips pressed into the pad\nCurl the heels towards the glutes\nPause at the top\nLower under control",
            'ar' => "اضغط الوركين على المسند\nاثنِ الكعبين نحو الأرداف\nتوقف في الأعلى\nأنزل بتحكم",
        ],
        'setup' => [
            'en' => "1. Lie face down with knees just off the edge of the bench, lined up with the machine pivot.\n2. Position the roller pad just above your heels.\n3. Hold the handles firmly.",
            'ar' => "1. استلقِ على بطنك والركبتان خارج حافة المقعد مباشرة وعلى محاذاة محور الجهاز.\n2. ضع وسادة الأسطوانة فوق الكعبين مباشرة.\n3. أمسك المقابض بثبات.",
        ],
        'execution' => [
            'en' => "1. Curl your heels towards your glutes as far as possible.\n2. Squeeze the hamstrings for a second at the top.\n3. Lower slowly to almost full extension.\n4. Keep your hips pinned throughout.",
            'ar' => "1. اثنِ كعبيك نحو الأرداف إلى أقصى حد.\n2. اعصر أوتار الركبة لثانية في الأعلى.\n3. أنزل ببطء حتى المد شبه الكامل.\n4. أبقِ الوركين مثبتين طوال الحركة.",
        ],
        'breathing' => [
            'en' => 'Exhale as you curl, inhale as you lower.',
            'ar' => 'أخرج النفس أثناء الثني واستنشق أثناء النزول.',
        ],
        'mistakes' => [
            'en' => "- Hips rising off the pad\n- Jerking the weight up\n- Short range of motion\n- Letting the weight slam down",
            'ar' => "- ارتفاع الوركين عن المسند\n- رفع الوزن بحركة عنيفة\n- مدى حركة قصير\n- ترك الوزن يرتطم للأسفل",
        ],
        'safety' => [
            'en' => 'Hamstrings cramp easily — warm up with lighter sets and avoid jerky reps.',
            'ar' => 'أوتار الركبة معرضة للتشنج بسهولة، فقم بالإحماء بمجموعات أخف وتجنب الحركات المفاجئة.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'pull',
        'pattern' => null,
        'muscles' => [['hamstrings', 'primary', 95], ['gastrocnemius', 'secondary', 40]],
        'equipment' => ['machine'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'romanian-deadlift', 'equipment_unavailable', ['en' => 'Free-weight hamstring option trained through hip extension.', 'ar' => 'خيار بالأوزان الحرة لأوتار الركبة عبر مد الورك.']],
            ['alternative', 'glute-bridge', 'beginner', ['en' => 'Bodyweight posterior-chain option with no machine.', 'ar' => 'خيار بوزن الجسم للسلسلة الخلفية دون جهاز.']],
        ],
    ],
    [
        'slug' => 'standing-calf-raise',
        'name' => ['en' => 'Standing Calf Raise', 'ar' => 'رفع السمانة واقفًا'],
        'description' => [
            'en' => 'Rising onto the balls of the feet with straight knees. Targets the gastrocnemius and builds ankle strength for running and jumping.',
            'ar' => 'الارتفاع على مقدمة القدمين مع ركبتين ممدودتين. يستهدف العضلة التوأمية ويبني قوة الكاحل للجري والقفز.',
        ],
        'instructions' => [
            'en' => "Knees straight but not locked\nFull stretch at the bottom\nRise as high as possible\nPause at the top",
            'ar' => "الركبتان ممدودتان دون قفل\nإطالة كاملة في الأسفل\nارتفع إلى أعلى ما يمكن\nتوقف في الأعلى",
        ],
        'setup' => [
            'en' => "1. Stand on the edge of a step or calf block with the balls of your feet on the platform.\n2. Hold dumbbells or position your shoulders under the pads of a calf machine.\n3. Let your heels hang off the edge.",
            'ar' => "1. قف على حافة درجة أو مكعب السمانة ومقدمة القدمين على المنصة.\n2. أمسك دمبلز أو ضع كتفيك تحت وسائد جهاز السمانة.\n3. اترك الكعبين متدليين عن الحافة.",
        ],
        'execution' => [
            'en' => "1. Lower your heels below the platform for a deep stretch.\n2. Pause for one second at the bottom.\n3. Push through the big toe and rise as high as you can.\n4. Hold the top for a second, then lower slowly.",
            'ar' => "1. أنزل الكعبين أسفل المنصة لإطالة عميقة.\n2. توقف ثانية في الأسفل.\n3. ادفع بإصبع القدم الكبير وارتفع إلى أعلى ما تستطيع.\n4. اثبت في الأعلى ثانية ثم انزل ببطء.",
        ],
        'breathing' => [
            'en' => 'Exhale as you rise, inhale as you lower.',
            'ar' => 'أخرج النفس أثناء الارتفاع واستنشق أثناء النزول.',
        ],
        'mistakes' => [
            'en' => "- Bouncing quickly without pauses\n- Bending the knees to help\n- Partial range of motion\n- Rolling onto the outside of the foot",
            'ar' => "- الارتداد السريع دون توقف\n- ثني الركبتين للمساعدة\n- مدى حركة جزئي\n- الانقلاب على حافة القدم الخارجية",
        ],
        'safety' => [
            'en' => 'Hold onto a support for balance and progress range and load gradually if you have Achilles tendon issues.',
            'ar' => 'تمسّك بداعم للتوازن وزد المدى والحمل تدريجيًا إذا كانت لديك مشاكل في وتر أخيل.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['gastrocnemius', 'primary', 90], ['soleus', 'secondary', 55]],
        'equipment' => ['machine'],
        'equipment_optional' => ['dumbbell', 'smith-machine'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'seated-calf-raise', 'variation', ['en' => 'Bent-knee version that shifts work to the soleus.', 'ar' => 'نسخة بركبة مثنية تنقل العمل إلى العضلة النعلية.']],
        ],
    ],
    [
        'slug' => 'seated-calf-raise',
        'name' => ['en' => 'Seated Calf Raise', 'ar' => 'رفع السمانة جالسًا'],
        'description' => [
            'en' => 'A calf raise performed seated with the knees bent, which reduces gastrocnemius involvement and targets the deeper soleus.',
            'ar' => 'رفع للسمانة جالسًا مع ثني الركبتين، مما يقلل مشاركة العضلة التوأمية ويستهدف العضلة النعلية الأعمق.',
        ],
        'instructions' => [
            'en' => "Knees bent at 90°\nDeep stretch at the bottom\nDrive up through the big toe\nSlow, controlled reps",
            'ar' => "الركبتان مثنيتان بزاوية 90 درجة\nإطالة عميقة في الأسفل\nادفع بإصبع القدم الكبير\nتكرارات بطيئة ومتحكم بها",
        ],
        'setup' => [
            'en' => "1. Sit on the machine with the balls of your feet on the platform.\n2. Position the knee pad snugly on the lower thighs.\n3. Release the safety lever.",
            'ar' => "1. اجلس على الجهاز ومقدمة القدمين على المنصة.\n2. ضع وسادة الركبة بإحكام على أسفل الفخذين.\n3. حرّر ذراع الأمان.",
        ],
        'execution' => [
            'en' => "1. Lower your heels as far as comfortable.\n2. Pause in the stretch.\n3. Raise your heels as high as possible.\n4. Squeeze for a second at the top and lower slowly.",
            'ar' => "1. أنزل كعبيك إلى أبعد حد مريح.\n2. توقف في وضعية الإطالة.\n3. ارفع كعبيك إلى أعلى ما يمكن.\n4. اعصر ثانية في الأعلى ثم انزل ببطء.",
        ],
        'breathing' => [
            'en' => 'Exhale on the way up, inhale on the way down.',
            'ar' => 'أخرج النفس أثناء الصعود واستنشق أثناء النزول.',
        ],
        'mistakes' => [
            'en' => "- Bouncing at the bottom\n- Using a load too heavy for a full range\n- Pushing with the hands on the knee pad",
            'ar' => "- الارتداد في الأسفل\n- استخدام وزن ثقيل لا يسمح بالمدى الكامل\n- الدفع باليدين على وسادة الركبة",
        ],
        'safety' => [
            'en' => 'Re-engage the safety lever before getting out of the machine.',
            'ar' => 'أعد تثبيت ذراع الأمان قبل الخروج من الجهاز.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => null,
        'muscles' => [['soleus', 'primary', 90], ['gastrocnemius', 'secondary', 35]],
        'equipment' => ['machine'],
        'equipment_optional' => ['dumbbell', 'flat-bench'],
        'categories' => ['hypertrophy'],
        'relations' => [
            ['alternative', 'standing-calf-raise', 'variation', ['en' => 'Straight-knee version that emphasises the gastrocnemius.', 'ar' => 'نسخة بركبة ممدودة تركز على العضلة التوأمية.']],
        ],
    ],
    [
        'slug' => 'box-jump',
        'name' => ['en' => 'Box Jump', 'ar' => 'القفز على الصندوق'],
        'description' => [
            'en' => 'An explosive jump from the floor onto a box. Develops lower-body power and teaches safe, soft landings.',
            'ar' => 'قفزة انفجارية من الأرض إلى صندوق. تطوّر القدرة الانفجارية للجزء السفلي وتعلّم الهبوط الآمن والناعم.',
        ],
        'instructions' => [
            'en' => "Swing the arms and jump explosively\nLand softly in a quarter squat\nStand tall on the box\nStep down — don't jump down",
            'ar' => "أرجح الذراعين واقفز بانفجار\nاهبط بنعومة في ربع قرفصاء\nقف مستقيمًا على الصندوق\nانزل بالخطو ولا تقفز للأسفل",
        ],
        'setup' => [
            'en' => "1. Choose a box height you can land on comfortably without tucking your knees to your chest.\n2. Stand about a foot away from the box with feet hip-width apart.",
            'ar' => "1. اختر ارتفاع صندوق يمكنك الهبوط عليه براحة دون ضم الركبتين إلى الصدر.\n2. قف على بعد قدم تقريبًا من الصندوق والقدمان بعرض الوركين.",
        ],
        'execution' => [
            'en' => "1. Dip quickly into a quarter squat while swinging the arms back.\n2. Explode upward, swinging the arms forward.\n3. Land softly on the whole foot with knees tracking over the toes.\n4. Stand up fully, then step down one foot at a time.\n5. Reset before each rep.",
            'ar' => "1. انزل بسرعة إلى ربع قرفصاء مع أرجحة الذراعين للخلف.\n2. انطلق للأعلى بانفجار مع أرجحة الذراعين للأمام.\n3. اهبط بنعومة على كامل القدم والركبتان باتجاه أصابع القدم.\n4. قف بالكامل ثم انزل بالخطو قدمًا بعد قدم.\n5. أعد التموضع قبل كل تكرار.",
        ],
        'breathing' => [
            'en' => 'Inhale during the dip, exhale forcefully as you jump.',
            'ar' => 'استنشق أثناء النزول التحضيري وأخرج النفس بقوة أثناء القفز.',
        ],
        'mistakes' => [
            'en' => "- Using a box that is too high and landing in a deep squat\n- Knees caving in on landing\n- Jumping down, which adds impact without benefit\n- Doing high-rep box jumps when fatigued",
            'ar' => "- استخدام صندوق مرتفع جدًا والهبوط في قرفصاء عميقة\n- انهيار الركبتين للداخل عند الهبوط\n- القفز للأسفل مما يزيد الصدمة دون فائدة\n- أداء تكرارات كثيرة أثناء التعب",
        ],
        'safety' => [
            'en' => 'Use a stable or soft plyo box, keep reps low (3–5 per set) and stop before fatigue degrades landing quality.',
            'ar' => 'استخدم صندوقًا ثابتًا أو إسفنجيًا، وأبقِ التكرارات قليلة (3–5 في المجموعة)، وتوقف قبل أن يؤثر التعب على جودة الهبوط.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'push',
        'pattern' => 'squat',
        'muscles' => [['quads', 'primary', 85], ['gluteus-maximus', 'primary', 80], ['gastrocnemius', 'secondary', 60], ['hamstrings', 'secondary', 40], ['abs', 'stabilizer', 30]],
        'equipment' => ['box'],
        'categories' => ['power', 'conditioning'],
        'relations' => [
            ['regression', 'goblet-squat', 'beginner', ['en' => 'Build squat strength and landing mechanics before jumping.', 'ar' => 'ابنِ قوة القرفصاء وآلية الهبوط قبل البدء بالقفز.']],
            ['alternative', 'kettlebell-swing', 'injury', ['en' => 'Power development without landing impact.', 'ar' => 'تطوير القدرة الانفجارية دون صدمة الهبوط.']],
        ],
    ],
    [
        'slug' => 'plank',
        'name' => ['en' => 'Plank', 'ar' => 'البلانك'],
        'description' => [
            'en' => 'An isometric hold on the forearms and toes that trains the core to resist lower-back extension. A foundational core-stability exercise.',
            'ar' => 'ثبات على الساعدين وأصابع القدم يدرّب الجذع على مقاومة تقوس أسفل الظهر. تمرين أساسي لثبات الجذع.',
        ],
        'instructions' => [
            'en' => "Straight line from head to heels\nSqueeze the glutes and brace the abs\nElbows under the shoulders\nBreathe — don't hold your breath",
            'ar' => "خط مستقيم من الرأس إلى الكعبين\nاعصر الأرداف وشدّ البطن\nالمرفقان تحت الكتفين\nتنفّس ولا تحبس نفسك",
        ],
        'setup' => [
            'en' => "1. Place your forearms on the floor with elbows directly under your shoulders.\n2. Extend your legs back and rest on the balls of your feet, feet hip-width apart.",
            'ar' => "1. ضع ساعديك على الأرض والمرفقان تحت الكتفين مباشرة.\n2. مدّ ساقيك للخلف وارتكز على مقدمة القدمين بعرض الوركين.",
        ],
        'execution' => [
            'en' => "1. Lift your hips so your body forms a straight line.\n2. Tuck the pelvis slightly, squeeze the glutes and pull the ribs down.\n3. Push the floor away with your forearms.\n4. Hold for the prescribed time while breathing steadily.",
            'ar' => "1. ارفع الوركين ليشكل جسمك خطًا مستقيمًا.\n2. أمل الحوض قليلًا، واعصر الأرداف، واسحب الأضلاع للأسفل.\n3. ادفع الأرض بساعديك.\n4. اثبت للمدة المحددة مع التنفس بانتظام.",
        ],
        'breathing' => [
            'en' => 'Breathe slowly through the nose while keeping the abs braced; short exhales help maintain tension.',
            'ar' => 'تنفّس ببطء من الأنف مع الحفاظ على شدّ البطن، والزفير القصير يساعد على إبقاء التوتر.',
        ],
        'mistakes' => [
            'en' => "- Hips sagging towards the floor\n- Hips piked too high\n- Head dropping or craning up\n- Holding the breath",
            'ar' => "- هبوط الوركين نحو الأرض\n- رفع الوركين عاليًا جدًا\n- تدلي الرأس أو رفعه للأعلى\n- حبس النفس",
        ],
        'safety' => [
            'en' => 'End the set when you can no longer keep a neutral spine; longer holds with poor form stress the lower back.',
            'ar' => 'أنهِ المجموعة عندما لا تستطيع الحفاظ على استقامة الظهر، فالثبات الطويل بأداء سيئ يجهد أسفل الظهر.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'time',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'static',
        'pattern' => 'anti-extension',
        'muscles' => [['abs', 'primary', 80], ['transverse-abdominis', 'primary', 75], ['obliques', 'secondary', 50], ['gluteus-maximus', 'stabilizer', 35], ['front-delts', 'stabilizer', 30]],
        'equipment' => ['bodyweight'],
        'categories' => ['core', 'warm-up'],
        'relations' => [
            ['progression', 'ab-wheel-rollout', 'difficulty', ['en' => 'Dynamic anti-extension with a much longer lever.', 'ar' => 'مقاومة تمدد ديناميكية بذراع رافعة أطول بكثير.']],
            ['regression', 'dead-bug', 'beginner', ['en' => 'Teaches the same rib-down, braced position lying on your back.', 'ar' => 'يعلّم وضعية الشدّ نفسها مع خفض الأضلاع من الاستلقاء على الظهر.']],
            ['alternative', 'side-plank', 'variation', ['en' => 'Lateral version that emphasises the obliques.', 'ar' => 'نسخة جانبية تركز على العضلات المائلة.']],
        ],
    ],
    [
        'slug' => 'side-plank',
        'name' => ['en' => 'Side Plank', 'ar' => 'البلانك الجانبي'],
        'description' => [
            'en' => 'An isometric hold on one forearm and the side of the foot. Strengthens the obliques and lateral hip muscles that stabilise the spine and pelvis.',
            'ar' => 'ثبات على ساعد واحد وجانب القدم. يقوّي العضلات المائلة وعضلات الورك الجانبية التي تثبت العمود الفقري والحوض.',
        ],
        'instructions' => [
            'en' => "Elbow under the shoulder\nHips high, body in one line\nStack the feet or stagger them\nDon't let the top shoulder roll forward",
            'ar' => "المرفق تحت الكتف\nالوركان مرتفعان والجسم على خط واحد\nضع القدمين فوق بعضهما أو إحداهما أمام الأخرى\nلا تدع الكتف العلوي ينقلب للأمام",
        ],
        'setup' => [
            'en' => "1. Lie on your side with the forearm on the floor and the elbow under the shoulder.\n2. Straighten the legs and stack the feet (or place the top foot in front for more stability).",
            'ar' => "1. استلقِ على جانبك والساعد على الأرض والمرفق تحت الكتف.\n2. مدّ الساقين وضع القدمين فوق بعضهما (أو القدم العلوية أمامًا لمزيد من الثبات).",
        ],
        'execution' => [
            'en' => "1. Lift your hips until your body is straight from head to feet.\n2. Brace the core and keep the hips stacked.\n3. Hold for the prescribed time.\n4. Lower and repeat on the other side.",
            'ar' => "1. ارفع الوركين حتى يستقيم جسمك من الرأس إلى القدمين.\n2. شدّ الجذع وأبقِ الوركين فوق بعضهما.\n3. اثبت للمدة المحددة.\n4. انزل وكرر على الجانب الآخر.",
        ],
        'breathing' => [
            'en' => 'Steady, controlled breaths throughout the hold.',
            'ar' => 'أنفاس منتظمة ومتحكم بها طوال فترة الثبات.',
        ],
        'mistakes' => [
            'en' => "- Hips dropping towards the floor\n- Rotating the chest towards the floor\n- Shoulder shrugged up to the ear",
            'ar' => "- هبوط الوركين نحو الأرض\n- دوران الصدر نحو الأرض\n- رفع الكتف نحو الأذن",
        ],
        'safety' => [
            'en' => 'If the shoulder is uncomfortable, perform it from the knees or against an elevated surface.',
            'ar' => 'إذا شعرت بانزعاج في الكتف فأدِّه على الركبتين أو مستندًا إلى سطح مرتفع.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'time',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'static',
        'pattern' => 'anti-rotation',
        'muscles' => [['obliques', 'primary', 85], ['gluteus-medius', 'secondary', 55], ['transverse-abdominis', 'secondary', 50], ['abs', 'stabilizer', 35], ['side-delts', 'stabilizer', 30]],
        'equipment' => ['bodyweight'],
        'categories' => ['core'],
        'relations' => [
            ['regression', 'plank', 'beginner', ['en' => 'Build basic trunk stability on both forearms first.', 'ar' => 'ابنِ ثبات الجذع الأساسي على الساعدين أولًا.']],
            ['progression', 'copenhagen-plank', 'difficulty', ['en' => 'Adds heavy adductor demand to the side-plank position.', 'ar' => 'يضيف عبئًا كبيرًا على العضلات المقربة في وضعية البلانك الجانبي.']],
            ['alternative', 'pallof-press', 'variation', ['en' => 'Standing anti-rotation option for the obliques.', 'ar' => 'خيار واقف لمقاومة الدوران يستهدف المائلة.']],
        ],
    ],
    [
        'slug' => 'hanging-leg-raise',
        'name' => ['en' => 'Hanging Leg Raise', 'ar' => 'رفع الساقين معلقًا'],
        'description' => [
            'en' => 'Hanging from a bar and raising the legs by curling the pelvis up. A demanding exercise for the abs and hip flexors that also builds grip strength.',
            'ar' => 'التعلق من البار ورفع الساقين بلف الحوض للأعلى. تمرين صعب لعضلات البطن ومثنيات الورك ويبني قوة القبضة أيضًا.',
        ],
        'instructions' => [
            'en' => "Start from a dead stop — no swinging\nCurl the pelvis, not just the legs\nLower slowly\nShoulders active, not relaxed",
            'ar' => "ابدأ من ثبات تام دون أرجحة\nلفّ الحوض لا الساقين فقط\nانزل ببطء\nالكتفان نشطان وغير مرتخيين",
        ],
        'setup' => [
            'en' => "1. Hang from a pull-up bar with an overhand grip, hands shoulder-width apart.\n2. Pull the shoulders down slightly to engage the lats.\n3. Let the legs hang straight and still.",
            'ar' => "1. تعلّق من بار العقلة بقبضة علوية واليدان بعرض الكتفين.\n2. اسحب الكتفين للأسفل قليلًا لتفعيل الظهرية العريضة.\n3. اترك الساقين متدليتين ومستقيمتين وثابتتين.",
        ],
        'execution' => [
            'en' => "1. Brace the abs and raise your legs (bent knees for beginners, straight for advanced).\n2. Continue until the thighs pass parallel, curling the pelvis towards the ribs.\n3. Pause briefly at the top.\n4. Lower under control without swinging.",
            'ar' => "1. شدّ البطن وارفع ساقيك (بركبتين مثنيتين للمبتدئين ومستقيمتين للمتقدمين).\n2. استمر حتى يتجاوز الفخذان الموازاة مع لف الحوض نحو الأضلاع.\n3. توقف قليلًا في الأعلى.\n4. انزل بتحكم دون أرجحة.",
        ],
        'breathing' => [
            'en' => 'Exhale as you raise the legs, inhale as you lower.',
            'ar' => 'أخرج النفس أثناء رفع الساقين واستنشق أثناء النزول.',
        ],
        'mistakes' => [
            'en' => "- Swinging and using momentum\n- Only lifting the legs with the hip flexors without tilting the pelvis\n- Dropping the legs quickly\n- Losing grip before the abs are fatigued",
            'ar' => "- الأرجحة واستخدام الزخم\n- رفع الساقين بمثنيات الورك فقط دون إمالة الحوض\n- إسقاط الساقين بسرعة\n- فقدان القبضة قبل تعب البطن",
        ],
        'safety' => [
            'en' => 'Use straps if grip limits you and avoid the exercise during acute lower-back pain.',
            'ar' => 'استخدم أحزمة القبضة إذا كانت قبضتك تحدّك، وتجنب التمرين أثناء آلام أسفل الظهر الحادة.',
        ],
        'difficulty' => 'advanced',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'pull',
        'pattern' => null,
        'muscles' => [['abs', 'primary', 85], ['hip-flexors', 'primary', 75], ['obliques', 'secondary', 50], ['forearms', 'stabilizer', 50], ['lats', 'stabilizer', 30]],
        'equipment' => ['pull-up-bar'],
        'equipment_optional' => ['dip-station'],
        'categories' => ['core'],
        'relations' => [
            ['regression', 'dead-bug', 'beginner', ['en' => 'Floor-based core control before hanging work.', 'ar' => 'تحكم بالجذع على الأرض قبل تمارين التعلق.']],
            ['alternative', 'ab-wheel-rollout', 'variation', ['en' => 'Equally challenging abdominal exercise without hanging.', 'ar' => 'تمرين بطن بالصعوبة نفسها دون تعلق.']],
        ],
    ],
    [
        'slug' => 'dead-bug',
        'name' => ['en' => 'Dead Bug', 'ar' => 'تمرين الحشرة الميتة'],
        'description' => [
            'en' => 'A floor exercise lying on the back where opposite arm and leg extend while the lower back stays flat. Teaches deep core control and coordination.',
            'ar' => 'تمرين أرضي على الظهر تُمد فيه الذراع والساق المتقابلتان مع بقاء أسفل الظهر مسطحًا. يعلّم التحكم العميق بالجذع والتنسيق.',
        ],
        'instructions' => [
            'en' => "Lower back pressed into the floor\nMove slowly\nOpposite arm and leg together\nExhale fully as you extend",
            'ar' => "أسفل الظهر مضغوط على الأرض\nتحرك ببطء\nالذراع والساق المتقابلتان معًا\nأخرج النفس كاملًا أثناء المد",
        ],
        'setup' => [
            'en' => "1. Lie on your back with arms pointing to the ceiling.\n2. Lift the legs so hips and knees are bent at 90° (tabletop).\n3. Flatten your lower back into the floor.",
            'ar' => "1. استلقِ على ظهرك والذراعان متجهتان نحو السقف.\n2. ارفع الساقين بحيث يكون الوركان والركبتان بزاوية 90 درجة (وضعية الطاولة).\n3. سطّح أسفل ظهرك على الأرض.",
        ],
        'execution' => [
            'en' => "1. Slowly extend one arm overhead and the opposite leg towards the floor.\n2. Stop just before the lower back starts to arch.\n3. Return to the start position.\n4. Repeat on the other side; each side counts as one rep.",
            'ar' => "1. مدّ ببطء ذراعًا فوق الرأس والساق المقابلة نحو الأرض.\n2. توقف قبل أن يبدأ أسفل الظهر بالتقوس مباشرة.\n3. عُد إلى وضعية البداية.\n4. كرر على الجانب الآخر، وكل جانب يُحسب تكرارًا.",
        ],
        'breathing' => [
            'en' => 'Exhale slowly as the limbs extend, inhale as they return.',
            'ar' => 'أخرج النفس ببطء أثناء مد الأطراف واستنشق أثناء عودتها.',
        ],
        'mistakes' => [
            'en' => "- Lower back lifting off the floor\n- Moving too fast\n- Holding the breath\n- Moving the same-side arm and leg",
            'ar' => "- ارتفاع أسفل الظهر عن الأرض\n- التحرك بسرعة كبيرة\n- حبس النفس\n- تحريك الذراع والساق من الجانب نفسه",
        ],
        'safety' => [
            'en' => 'Very safe and suitable for most back-rehab programmes; reduce the range if the back arches.',
            'ar' => 'آمن جدًا ومناسب لمعظم برامج تأهيل الظهر، وقلّل المدى إذا تقوّس الظهر.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'static',
        'pattern' => 'anti-extension',
        'muscles' => [['transverse-abdominis', 'primary', 80], ['abs', 'primary', 70], ['obliques', 'secondary', 45], ['hip-flexors', 'secondary', 30]],
        'equipment' => ['bodyweight'],
        'categories' => ['core', 'warm-up', 'recovery'],
        'relations' => [
            ['progression', 'plank', 'difficulty', ['en' => 'Hold the same braced position against gravity.', 'ar' => 'حافظ على وضعية الشدّ نفسها ضد الجاذبية.']],
            ['progression', 'hanging-leg-raise', 'difficulty', ['en' => 'Advanced dynamic core flexion once control is solid.', 'ar' => 'ثني ديناميكي متقدم للجذع بعد إتقان التحكم.']],
        ],
    ],
    [
        'slug' => 'pallof-press',
        'name' => ['en' => 'Pallof Press', 'ar' => 'ضغط بالوف'],
        'description' => [
            'en' => 'Pressing a cable or band straight out from the chest while standing side-on to the anchor. The core must resist being pulled into rotation.',
            'ar' => 'دفع الكابل أو الحبل المطاطي مباشرة من الصدر للأمام أثناء الوقوف جانبيًا لنقطة التثبيت. يجب على الجذع مقاومة الانجرار إلى الدوران.',
        ],
        'instructions' => [
            'en' => "Stand side-on to the cable\nPress straight out — hands stay centred\nDon't let the hips or shoulders turn\nPause with arms extended",
            'ar' => "قف جانبيًا للكابل\nادفع مباشرة للأمام واليدان في المنتصف\nلا تدع الوركين أو الكتفين يدوران\nتوقف والذراعان ممدودتان",
        ],
        'setup' => [
            'en' => "1. Set a cable handle at chest height.\n2. Hold it with both hands at the sternum and step away from the stack until there is tension.\n3. Stand side-on with feet shoulder-width, knees soft.",
            'ar' => "1. اضبط مقبض الكابل بمستوى الصدر.\n2. أمسكه باليدين عند عظمة الصدر وابتعد عن الجهاز حتى يتولد شدّ.\n3. قف جانبيًا والقدمان بعرض الكتفين والركبتان مرتخيتان قليلًا.",
        ],
        'execution' => [
            'en' => "1. Brace the core and glutes.\n2. Press the handle straight out until the arms are extended.\n3. Hold for 2–3 seconds, resisting rotation.\n4. Bring the handle back to the chest under control.\n5. Complete the reps, then switch sides.",
            'ar' => "1. شدّ الجذع والأرداف.\n2. ادفع المقبض مباشرة حتى تمتد الذراعان.\n3. اثبت 2–3 ثوانٍ مقاومًا الدوران.\n4. أعد المقبض إلى الصدر بتحكم.\n5. أكمل التكرارات ثم بدّل الجانب.",
        ],
        'breathing' => [
            'en' => 'Exhale as you press out, inhale as you bring the handle back.',
            'ar' => 'أخرج النفس أثناء الدفع واستنشق أثناء إعادة المقبض.',
        ],
        'mistakes' => [
            'en' => "- Letting the torso rotate towards the anchor\n- Leaning away from the cable\n- Using too much weight\n- Shrugging the shoulders",
            'ar' => "- السماح للجذع بالدوران نحو نقطة التثبيت\n- الميل بعيدًا عن الكابل\n- استخدام وزن كبير جدًا\n- رفع الكتفين",
        ],
        'safety' => [
            'en' => 'Low risk; choose a load you can fully control without twisting.',
            'ar' => 'خطورته منخفضة، فاختر وزنًا تتحكم به بالكامل دون التواء.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'static',
        'pattern' => 'anti-rotation',
        'muscles' => [['obliques', 'primary', 80], ['transverse-abdominis', 'primary', 70], ['abs', 'secondary', 45], ['gluteus-medius', 'stabilizer', 30]],
        'equipment' => ['cable'],
        'equipment_optional' => ['resistance-band'],
        'categories' => ['core'],
        'relations' => [
            ['alternative', 'side-plank', 'equipment_unavailable', ['en' => 'Bodyweight oblique stability with no cable required.', 'ar' => 'ثبات للمائلة بوزن الجسم دون الحاجة إلى كابل.']],
            ['progression', 'cable-woodchop', 'difficulty', ['en' => 'Moves from resisting rotation to producing it.', 'ar' => 'ينتقل من مقاومة الدوران إلى إنتاجه.']],
        ],
    ],
    [
        'slug' => 'cable-woodchop',
        'name' => ['en' => 'Cable Woodchop', 'ar' => 'تمرين الحطّاب بالكابل'],
        'description' => [
            'en' => 'A diagonal pulling motion across the body with a cable, rotating through the hips and trunk. Trains rotational power and oblique strength for sport.',
            'ar' => 'حركة سحب قطرية عبر الجسم بالكابل مع الدوران من الوركين والجذع. يدرّب القدرة الدورانية وقوة المائلة للرياضة.',
        ],
        'instructions' => [
            'en' => "Rotate from the hips, not just the arms\nPivot the back foot\nArms stay long\nControl the return",
            'ar' => "دُر من الوركين لا بالذراعين فقط\nدوّر القدم الخلفية\nأبقِ الذراعين ممدودتين\nتحكّم في العودة",
        ],
        'setup' => [
            'en' => "1. Set the cable pulley high (high-to-low chop) or low (low-to-high lift).\n2. Stand side-on, feet wider than shoulders, and grab the handle with both hands.\n3. Step away until there is tension with arms extended towards the pulley.",
            'ar' => "1. اضبط بكرة الكابل في الأعلى (من الأعلى للأسفل) أو في الأسفل (من الأسفل للأعلى).\n2. قف جانبيًا والقدمان أعرض من الكتفين وأمسك المقبض باليدين.\n3. ابتعد حتى يتولد شدّ والذراعان ممدودتان نحو البكرة.",
        ],
        'execution' => [
            'en' => "1. Brace and rotate the hips and torso away from the machine.\n2. Pull the handle diagonally across your body to the opposite hip (or shoulder).\n3. Pivot on the back foot as you turn.\n4. Return slowly along the same path.\n5. Finish the set and switch sides.",
            'ar' => "1. شدّ الجذع ودوّر الوركين والجذع بعيدًا عن الجهاز.\n2. اسحب المقبض قطريًا عبر جسمك نحو الورك (أو الكتف) المقابل.\n3. دوّر القدم الخلفية أثناء الالتفاف.\n4. عُد ببطء على المسار نفسه.\n5. أنهِ المجموعة وبدّل الجانب.",
        ],
        'breathing' => [
            'en' => 'Exhale sharply through the chop, inhale on the return.',
            'ar' => 'أخرج النفس بقوة أثناء السحب واستنشق أثناء العودة.',
        ],
        'mistakes' => [
            'en' => "- Pulling only with the arms\n- Twisting the lower back while the hips stay locked\n- Bending the elbows excessively\n- Letting the cable yank you back",
            'ar' => "- السحب بالذراعين فقط\n- لف أسفل الظهر مع تثبيت الوركين\n- ثني المرفقين بشكل مفرط\n- ترك الكابل يشدّك للخلف بقوة",
        ],
        'safety' => [
            'en' => 'Rotate the whole body together and start light; avoid if rotation provokes back pain.',
            'ar' => 'دوّر الجسم كله معًا وابدأ بوزن خفيف، وتجنّب التمرين إذا سبب الدوران ألمًا في الظهر.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'pull',
        'pattern' => 'rotation',
        'muscles' => [['obliques', 'primary', 85], ['abs', 'secondary', 50], ['transverse-abdominis', 'secondary', 45], ['gluteus-maximus', 'secondary', 30], ['front-delts', 'stabilizer', 30]],
        'equipment' => ['cable'],
        'equipment_optional' => ['resistance-band', 'medicine-ball'],
        'categories' => ['core', 'power'],
        'relations' => [
            ['regression', 'pallof-press', 'beginner', ['en' => 'Learn to resist rotation before producing it.', 'ar' => 'تعلّم مقاومة الدوران قبل إنتاجه.']],
        ],
    ],
    [
        'slug' => 'ab-wheel-rollout',
        'name' => ['en' => 'Ab Wheel Rollout', 'ar' => 'التدحرج بعجلة البطن'],
        'description' => [
            'en' => 'Rolling an ab wheel forward from the knees and pulling it back while keeping the spine neutral. One of the most effective anti-extension core exercises.',
            'ar' => 'دحرجة عجلة البطن للأمام من وضعية الركوع ثم سحبها للخلف مع الحفاظ على استقامة الظهر. من أكثر تمارين مقاومة التمدد للجذع فاعلية.',
        ],
        'instructions' => [
            'en' => "Ribs down, glutes squeezed\nRoll only as far as you can control\nDon't let the hips sag\nPull back with the abs, not the hips",
            'ar' => "الأضلاع للأسفل والأرداف معصورة\nتدحرج فقط بقدر ما تستطيع التحكم\nلا تدع الوركين يهبطان\nاسحب بالبطن لا بالوركين",
        ],
        'setup' => [
            'en' => "1. Kneel on a mat holding the ab wheel under your shoulders.\n2. Tuck the pelvis slightly and brace the core.",
            'ar' => "1. اركع على حصيرة ممسكًا بعجلة البطن تحت الكتفين.\n2. أمل الحوض قليلًا وشدّ الجذع.",
        ],
        'execution' => [
            'en' => "1. Roll the wheel forward slowly, extending the hips and arms together.\n2. Go as far as you can without the lower back arching.\n3. Pull the wheel back towards the knees using the abs.\n4. Reset your brace before each rep.",
            'ar' => "1. دحرج العجلة ببطء للأمام مع مد الوركين والذراعين معًا.\n2. تقدم بقدر ما تستطيع دون تقوس أسفل الظهر.\n3. اسحب العجلة نحو الركبتين باستخدام البطن.\n4. أعد شدّ الجذع قبل كل تكرار.",
        ],
        'breathing' => [
            'en' => 'Inhale as you roll out, exhale as you pull back.',
            'ar' => 'استنشق أثناء التدحرج للأمام وأخرج النفس أثناء السحب للخلف.',
        ],
        'mistakes' => [
            'en' => "- Lower back sagging at full extension\n- Leading the return with the hips (piking)\n- Rolling out too far too soon\n- Bending the arms",
            'ar' => "- تقوس أسفل الظهر عند المد الكامل\n- قيادة العودة بالوركين (رفعهما)\n- التدحرج لمسافة بعيدة مبكرًا\n- ثني الذراعين",
        ],
        'safety' => [
            'en' => 'Start with short ranges or roll towards a wall as a stopper; avoid with existing lower-back injuries until cleared.',
            'ar' => 'ابدأ بمدى قصير أو تدحرج نحو جدار كمصدّ، وتجنّبه عند وجود إصابة في أسفل الظهر حتى يُسمح لك.',
        ],
        'difficulty' => 'advanced',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'bilateral',
        'force' => 'static',
        'pattern' => 'anti-extension',
        'muscles' => [['abs', 'primary', 90], ['transverse-abdominis', 'primary', 75], ['obliques', 'secondary', 50], ['lats', 'secondary', 40], ['front-delts', 'stabilizer', 35]],
        'equipment' => ['ab-wheel'],
        'categories' => ['core'],
        'relations' => [
            ['regression', 'plank', 'beginner', ['en' => 'Build static anti-extension strength first.', 'ar' => 'ابنِ قوة مقاومة التمدد الثابتة أولًا.']],
            ['alternative', 'hanging-leg-raise', 'equipment_unavailable', ['en' => 'Advanced ab exercise using only a bar.', 'ar' => 'تمرين بطن متقدم يحتاج فقط إلى بار.']],
        ],
    ],
    [
        'slug' => 'copenhagen-plank',
        'name' => ['en' => 'Copenhagen Plank', 'ar' => 'بلانك كوبنهاغن'],
        'description' => [
            'en' => 'A side plank with the top leg supported on a bench, so the inner thigh holds the body up. Proven to strengthen the adductors and reduce groin injuries.',
            'ar' => 'بلانك جانبي مع إسناد الساق العلوية على مقعد، بحيث تحمل عضلات الفخذ الداخلية الجسم. ثبتت فاعليته في تقوية العضلات المقربة وتقليل إصابات الفخذ الداخلي.',
        ],
        'instructions' => [
            'en' => "Top leg on the bench, bottom leg free\nHips lifted in a straight line\nSqueeze the top leg into the bench\nStart with the knee on the bench",
            'ar' => "الساق العلوية على المقعد والسفلية حرة\nالوركان مرفوعان على خط مستقيم\nاضغط الساق العلوية على المقعد\nابدأ بوضع الركبة على المقعد",
        ],
        'setup' => [
            'en' => "1. Lie on your side next to a bench with your forearm on the floor under the shoulder.\n2. Place the top leg on the bench — the knee (easier) or the inside of the foot/ankle (harder).\n3. Let the bottom leg rest under the bench.",
            'ar' => "1. استلقِ على جانبك بجوار مقعد والساعد على الأرض تحت الكتف.\n2. ضع الساق العلوية على المقعد: الركبة (أسهل) أو باطن القدم والكاحل (أصعب).\n3. اترك الساق السفلية تحت المقعد.",
        ],
        'execution' => [
            'en' => "1. Press the top leg into the bench and lift the hips until the body is straight.\n2. Optionally lift the bottom leg up to meet the bench.\n3. Hold for the prescribed time.\n4. Lower and switch sides.",
            'ar' => "1. اضغط الساق العلوية على المقعد وارفع الوركين حتى يستقيم الجسم.\n2. يمكنك رفع الساق السفلية للأعلى نحو المقعد.\n3. اثبت للمدة المحددة.\n4. انزل وبدّل الجانب.",
        ],
        'breathing' => [
            'en' => 'Breathe steadily; avoid holding your breath during the hold.',
            'ar' => 'تنفّس بانتظام وتجنّب حبس النفس أثناء الثبات.',
        ],
        'mistakes' => [
            'en' => "- Hips sagging or rotating\n- Starting with the long-lever (foot) version too soon\n- Holds that are too long at first",
            'ar' => "- هبوط الوركين أو دورانهما\n- البدء بنسخة الذراع الطويلة (القدم) مبكرًا\n- فترات ثبات طويلة جدًا في البداية",
        ],
        'safety' => [
            'en' => 'Expect significant inner-thigh soreness at first; begin with short (10–15 s) knee-supported holds and progress gradually.',
            'ar' => 'توقّع ألمًا ملحوظًا في الفخذ الداخلي في البداية، فابدأ بفترات قصيرة (10–15 ثانية) بإسناد الركبة وتدرّج.',
        ],
        'difficulty' => 'intermediate',
        'tracking_type' => 'time',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => 'static',
        'pattern' => 'anti-rotation',
        'muscles' => [['adductors', 'primary', 90], ['obliques', 'secondary', 60], ['transverse-abdominis', 'stabilizer', 40], ['gluteus-medius', 'stabilizer', 35]],
        'equipment' => ['flat-bench'],
        'categories' => ['core', 'strength'],
        'relations' => [
            ['regression', 'side-plank', 'beginner', ['en' => 'Master the basic side plank before loading the adductors.', 'ar' => 'أتقن البلانك الجانبي الأساسي قبل تحميل العضلات المقربة.']],
        ],
    ],
    [
        'slug' => 'cable-hip-abduction',
        'name' => ['en' => 'Cable Hip Abduction', 'ar' => 'إبعاد الورك بالكابل'],
        'description' => [
            'en' => 'Standing side-on to a low cable and sweeping the outside leg away from the body. Isolates the gluteus medius and outer hip, which stabilise the pelvis and knees.',
            'ar' => 'الوقوف جانبيًا لكابل منخفض وإبعاد الساق الخارجية عن الجسم. يعزل الألوية الوسطى والورك الخارجي اللذين يثبتان الحوض والركبتين.',
        ],
        'instructions' => [
            'en' => "Stand tall, don't lean\nLead with the heel, toes forward\nSmall, controlled range\nPause at the top",
            'ar' => "قف مستقيمًا ولا تمِل\nقُد الحركة بالكعب وأصابع القدم للأمام\nمدى صغير ومتحكم به\nتوقف في الأعلى",
        ],
        'setup' => [
            'en' => "1. Attach an ankle cuff to a low cable pulley.\n2. Strap it to the outside ankle and stand side-on to the machine.\n3. Hold the machine with the near hand for balance.",
            'ar' => "1. ثبّت سوار الكاحل على بكرة كابل منخفضة.\n2. اربطه بالكاحل البعيد عن الجهاز وقف جانبيًا له.\n3. أمسك الجهاز باليد القريبة للتوازن.",
        ],
        'execution' => [
            'en' => "1. Brace the core and keep the standing knee soft.\n2. Lift the working leg out to the side to about 30–45°.\n3. Pause for a second.\n4. Return slowly without letting the weight touch down.\n5. Switch sides after the set.",
            'ar' => "1. شدّ الجذع وأبقِ ركبة الساق الثابتة مرتخية قليلًا.\n2. ارفع الساق العاملة جانبًا إلى نحو 30–45 درجة.\n3. توقف ثانية.\n4. عُد ببطء دون أن يلامس الوزن قاعدته.\n5. بدّل الجانب بعد المجموعة.",
        ],
        'breathing' => [
            'en' => 'Exhale as you lift the leg, inhale as you return.',
            'ar' => 'أخرج النفس أثناء رفع الساق واستنشق أثناء العودة.',
        ],
        'mistakes' => [
            'en' => "- Leaning the torso away to lift higher\n- Rotating the toes up, which shifts work to the hip flexors\n- Swinging the leg",
            'ar' => "- إمالة الجذع بعيدًا للرفع أعلى\n- تدوير أصابع القدم للأعلى مما ينقل العمل إلى مثنيات الورك\n- أرجحة الساق",
        ],
        'safety' => [
            'en' => 'Use light loads; this is a control exercise, not a strength test.',
            'ar' => 'استخدم أوزانًا خفيفة، فهذا تمرين تحكم وليس اختبار قوة.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'weight_reps',
        'mechanic' => 'isolation',
        'laterality' => 'unilateral',
        'force' => 'pull',
        'pattern' => null,
        'muscles' => [['gluteus-medius', 'primary', 85], ['abductors', 'primary', 80], ['obliques', 'stabilizer', 25]],
        'equipment' => ['cable'],
        'equipment_optional' => ['resistance-band', 'machine'],
        'categories' => ['hypertrophy', 'warm-up'],
        'relations' => [
            ['alternative', 'side-plank', 'equipment_unavailable', ['en' => 'Bodyweight option that also loads the gluteus medius.', 'ar' => 'خيار بوزن الجسم يحمّل الألوية الوسطى أيضًا.']],
            ['alternative', 'glute-bridge', 'variation', ['en' => 'Pair with bridges using a band around the knees for glute activation.', 'ar' => 'يمكن دمجه مع الجسر بحبل مطاطي حول الركبتين لتفعيل الأرداف.']],
        ],
    ],
    [
        'slug' => 'tibialis-raise',
        'name' => ['en' => 'Tibialis Raise', 'ar' => 'رفع مقدمة القدم (الظنبوبية)'],
        'description' => [
            'en' => 'Leaning against a wall and lifting the toes towards the shins. Strengthens the tibialis anterior to support the knees and ankles and reduce shin splints.',
            'ar' => 'الاستناد إلى جدار ورفع أصابع القدم نحو الساق. يقوّي الظنبوبية الأمامية لدعم الركبتين والكاحلين وتقليل آلام قصبة الساق.',
        ],
        'instructions' => [
            'en' => "Heels on the floor, legs straight\nLift the toes as high as possible\nPause at the top\nLower slowly",
            'ar' => "الكعبان على الأرض والساقان ممدودتان\nارفع أصابع القدم إلى أعلى ما يمكن\nتوقف في الأعلى\nانزل ببطء",
        ],
        'setup' => [
            'en' => "1. Stand with your back against a wall.\n2. Walk your feet out 30–60 cm in front of you — further is harder.\n3. Keep the legs straight and the heels on the floor.",
            'ar' => "1. قف وظهرك مستند إلى جدار.\n2. قدّم قدميك 30–60 سم للأمام، وكلما ابتعدت زادت الصعوبة.\n3. أبقِ الساقين ممدودتين والكعبين على الأرض.",
        ],
        'execution' => [
            'en' => "1. Pull your toes up towards your shins as far as possible.\n2. Hold for a second at the top.\n3. Lower the toes slowly without letting them slap the floor.\n4. Repeat for high reps (15–25).",
            'ar' => "1. اسحب أصابع قدميك نحو الساقين إلى أقصى حد.\n2. اثبت ثانية في الأعلى.\n3. أنزل الأصابع ببطء دون أن ترتطم بالأرض.\n4. كرر لعدد كبير من التكرارات (15–25).",
        ],
        'breathing' => [
            'en' => 'Breathe naturally with a steady rhythm.',
            'ar' => 'تنفّس بشكل طبيعي وبإيقاع منتظم.',
        ],
        'mistakes' => [
            'en' => "- Bending the knees\n- Bouncing through partial reps\n- Feet so far out that you slide down the wall",
            'ar' => "- ثني الركبتين\n- الارتداد بتكرارات جزئية\n- إبعاد القدمين كثيرًا فتنزلق على الجدار",
        ],
        'safety' => [
            'en' => 'A burning sensation in the shins is normal; stop if you feel sharp pain along the shin bone.',
            'ar' => 'الإحساس بالحرقة في مقدمة الساق طبيعي، وتوقف إن شعرت بألم حاد على طول عظمة الساق.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'reps',
        'mechanic' => 'isolation',
        'laterality' => 'bilateral',
        'force' => 'pull',
        'pattern' => null,
        'muscles' => [['tibialis', 'primary', 95]],
        'equipment' => ['bodyweight'],
        'categories' => ['warm-up', 'recovery'],
        'relations' => [
            ['alternative', 'standing-calf-raise', 'variation', ['en' => 'Trains the opposing muscles on the back of the lower leg.', 'ar' => 'يدرّب العضلات المقابلة في خلف الساق.']],
        ],
    ],
    [
        'slug' => 'worlds-greatest-stretch',
        'name' => ['en' => "World's Greatest Stretch", 'ar' => 'أعظم إطالة في العالم'],
        'description' => [
            'en' => 'A flowing lunge-based mobility drill combining a hip flexor stretch, thoracic rotation and hamstring stretch. An efficient full-body warm-up.',
            'ar' => 'تمرين مرونة متدفق قائم على الطعنة يجمع بين إطالة مثنيات الورك ودوران الظهر العلوي وإطالة أوتار الركبة. إحماء فعال لكامل الجسم.',
        ],
        'instructions' => [
            'en' => "Deep lunge, back knee off the floor\nElbow down towards the front instep\nRotate and reach to the ceiling\nMove slowly through each position",
            'ar' => "طعنة عميقة والركبة الخلفية مرفوعة عن الأرض\nأنزل المرفق نحو باطن القدم الأمامية\nدُر ومدّ يدك نحو السقف\nتحرك ببطء في كل وضعية",
        ],
        'setup' => [
            'en' => "1. Stand tall with space in front of you.\n2. Step one foot forward into a long lunge.\n3. Place both hands on the floor inside the front foot.",
            'ar' => "1. قف مستقيمًا مع مساحة كافية أمامك.\n2. اخطُ بقدم للأمام في طعنة طويلة.\n3. ضع اليدين على الأرض داخل القدم الأمامية.",
        ],
        'execution' => [
            'en' => "1. Keep the back leg straight and sink the hips to stretch the hip flexor.\n2. Lower the inside elbow towards the instep of the front foot and hold for a breath.\n3. Rotate the chest open and reach that arm towards the ceiling, following it with your eyes.\n4. Return the hand to the floor, shift the hips back and straighten the front leg to stretch the hamstring.\n5. Step through to the other side; each side counts as one rep.",
            'ar' => "1. أبقِ الساق الخلفية ممدودة وأنزل الوركين لإطالة مثنيات الورك.\n2. أنزل المرفق الداخلي نحو باطن القدم الأمامية واثبت لنفس واحد.\n3. افتح الصدر بالدوران ومدّ الذراع نحو السقف متابعًا إياها بعينيك.\n4. أعد اليد إلى الأرض، وادفع الوركين للخلف ومدّ الساق الأمامية لإطالة أوتار الركبة.\n5. انتقل إلى الجانب الآخر، وكل جانب يُحسب تكرارًا.",
        ],
        'breathing' => [
            'en' => 'Take one slow breath in each position; exhale as you deepen each stretch.',
            'ar' => 'خذ نفسًا بطيئًا في كل وضعية، وأخرج النفس أثناء تعميق كل إطالة.',
        ],
        'mistakes' => [
            'en' => "- Rushing through positions\n- Letting the back knee collapse to the floor\n- Rotating only the arm instead of the upper back",
            'ar' => "- الاستعجال بين الوضعيات\n- ترك الركبة الخلفية تسقط على الأرض\n- تدوير الذراع فقط بدل الظهر العلوي",
        ],
        'safety' => [
            'en' => 'Work within a comfortable range; you should feel a stretch, never pain.',
            'ar' => 'تحرك ضمن مدى مريح؛ يجب أن تشعر بإطالة لا بألم.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'reps',
        'mechanic' => 'compound',
        'laterality' => 'unilateral',
        'force' => null,
        'pattern' => 'lunge',
        'muscles' => [['hip-flexors', 'primary', 60], ['hamstrings', 'secondary', 45], ['gluteus-maximus', 'secondary', 40], ['obliques', 'secondary', 35], ['adductors', 'secondary', 35]],
        'equipment' => ['bodyweight'],
        'categories' => ['mobility', 'warm-up'],
        'relations' => [
            ['alternative', 'couch-stretch', 'variation', ['en' => 'Static, deeper stretch for the hip flexors and quads.', 'ar' => 'إطالة ثابتة وأعمق لمثنيات الورك والرباعية.']],
        ],
    ],
    [
        'slug' => 'couch-stretch',
        'name' => ['en' => 'Couch Stretch', 'ar' => 'إطالة الأريكة'],
        'description' => [
            'en' => 'A kneeling stretch with the back foot elevated against a wall or bench. Deeply stretches the hip flexors and quads, which tighten from prolonged sitting.',
            'ar' => 'إطالة من وضعية الركوع مع رفع القدم الخلفية على جدار أو مقعد. تطيل مثنيات الورك والرباعية بعمق، وهي عضلات تتيبس من الجلوس الطويل.',
        ],
        'instructions' => [
            'en' => "Squeeze the glute of the back leg\nTuck the pelvis — don't arch\nStay tall through the torso\nBreathe and relax into it",
            'ar' => "اعصر أرداف الساق الخلفية\nأمل الحوض للداخل ولا تقوّس الظهر\nأبقِ الجذع مستقيمًا\nتنفّس واسترخِ في الإطالة",
        ],
        'setup' => [
            'en' => "1. Place a pad against a wall or bench.\n2. Kneel with one knee on the pad and the top of that foot up against the wall.\n3. Step the other foot forward into a lunge position.",
            'ar' => "1. ضع وسادة عند الجدار أو المقعد.\n2. اركع بركبة واحدة على الوسادة وظهر القدم نفسها مستند إلى الجدار.\n3. قدّم القدم الأخرى للأمام في وضعية الطعنة.",
        ],
        'execution' => [
            'en' => "1. Squeeze the glute on the kneeling side and tilt the pelvis under.\n2. Gradually lift the torso upright until you feel a strong stretch in the front of the thigh and hip.\n3. Hold for the prescribed time, breathing slowly.\n4. Switch sides.",
            'ar' => "1. اعصر أرداف جانب الركوع وأمل الحوض للداخل.\n2. ارفع الجذع تدريجيًا حتى يستقيم وتشعر بإطالة قوية في مقدمة الفخذ والورك.\n3. اثبت للمدة المحددة مع التنفس ببطء.\n4. بدّل الجانب.",
        ],
        'breathing' => [
            'en' => 'Long, slow exhales help the muscles relax deeper into the stretch.',
            'ar' => 'الزفير الطويل والبطيء يساعد العضلات على الاسترخاء والتعمق في الإطالة.',
        ],
        'mistakes' => [
            'en' => "- Arching the lower back instead of tucking the pelvis\n- Going too deep too quickly\n- Kneeling directly on the kneecap without padding",
            'ar' => "- تقويس أسفل الظهر بدل إمالة الحوض\n- التعمق بسرعة كبيرة\n- الركوع على الرضفة مباشرة دون وسادة",
        ],
        'safety' => [
            'en' => 'Always pad the knee and back off if you feel pinching in the hip or knee pain.',
            'ar' => 'ضع وسادة تحت الركبة دائمًا وخفّف الإطالة إذا شعرت بقرصة في الورك أو ألم في الركبة.',
        ],
        'difficulty' => 'beginner',
        'tracking_type' => 'time',
        'mechanic' => 'isolation',
        'laterality' => 'unilateral',
        'force' => 'static',
        'pattern' => null,
        'muscles' => [['hip-flexors', 'primary', 70], ['quads', 'primary', 65]],
        'equipment' => ['bodyweight'],
        'equipment_optional' => ['flat-bench'],
        'categories' => ['mobility', 'recovery'],
        'relations' => [
            ['regression', 'worlds-greatest-stretch', 'beginner', ['en' => 'A gentler, dynamic hip-flexor stretch.', 'ar' => 'إطالة ديناميكية ألطف لمثنيات الورك.']],
        ],
    ],
];
