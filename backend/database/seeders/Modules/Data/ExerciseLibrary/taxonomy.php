<?php

/*
| Platform starter catalogue for the exercise library (gym_id NULL).
| Consumed by Database\Seeders\Modules\M03ExerciseLibrarySeeder. Editable afterwards via Admin CRUD.
|
| Muscles: [slug, parent_slug|null, en, ar, region, body_side, color, recovery_hours, model_identifier, description_en, description_ar]
| Body regions: [svg_id(=slug), view, side, en, ar, model_identifier, [muscle slugs]]  — see docs/modules/body-map-svg.md
*/

return [
    'muscles' => [
        // Chest
        ['chest', null, 'Chest', 'الصدر', 'upper_body', 'front', '#E53935', 72, 'pectoralis_major', 'The pectoral muscles that push the arms forward and across the body.', 'عضلات الصدر المسؤولة عن دفع الذراعين للأمام وتقريبهما نحو منتصف الجسم.'],
        ['upper-chest', 'chest', 'Upper Chest', 'أعلى الصدر', 'upper_body', 'front', '#EF5350', 72, 'pectoralis_major_clavicular', 'Clavicular head of the pectoralis major; emphasised by incline pressing.', 'الرأس الترقوي للعضلة الصدرية الكبرى، ويُستهدف أكثر بتمارين الضغط المائل.'],
        ['middle-chest', 'chest', 'Middle Chest', 'منتصف الصدر', 'upper_body', 'front', '#E53935', 72, 'pectoralis_major_sternal', 'Sternal head of the pectoralis major; the largest part of the chest.', 'الرأس القصي للعضلة الصدرية الكبرى، وهو الجزء الأكبر من الصدر.'],
        ['lower-chest', 'chest', 'Lower Chest', 'أسفل الصدر', 'upper_body', 'front', '#C62828', 72, 'pectoralis_major_abdominal', 'Lower (costal/abdominal) fibres of the pectoralis major; emphasised by dips and decline pressing.', 'الألياف السفلية للعضلة الصدرية الكبرى، وتُستهدف بتمارين المتوازي والضغط المنحدر.'],
        // Back
        ['back', null, 'Back', 'الظهر', 'upper_body', 'back', '#1E88E5', 72, 'back', 'The muscles of the upper and lower back that pull, stabilise and extend the spine.', 'عضلات الظهر العلوي والسفلي المسؤولة عن السحب وتثبيت العمود الفقري ومدّه.'],
        ['lats', 'back', 'Lats', 'العضلة الظهرية العريضة', 'upper_body', 'back', '#1E88E5', 72, 'latissimus_dorsi', 'Latissimus dorsi: pulls the arms down and back; gives the back its width.', 'العضلة الظهرية العريضة: تسحب الذراعين للأسفل والخلف وتمنح الظهر عرضه.'],
        ['traps', 'back', 'Traps', 'العضلة شبه المنحرفة', 'upper_body', 'back', '#3949AB', 48, 'trapezius', 'Trapezius: elevates, retracts and depresses the shoulder blades.', 'العضلة شبه المنحرفة: ترفع لوحي الكتف وتقربهما وتخفضهما.'],
        ['upper-traps', 'traps', 'Upper Traps', 'شبه المنحرفة العلوية', 'upper_body', 'both', '#5C6BC0', 48, 'trapezius_upper', 'Upper fibres of the trapezius; shrug the shoulders and support the neck.', 'الألياف العلوية لشبه المنحرفة، ترفع الكتفين وتدعم الرقبة.'],
        ['middle-traps', 'traps', 'Middle Traps', 'شبه المنحرفة الوسطى', 'upper_body', 'back', '#3949AB', 48, 'trapezius_middle', 'Middle fibres of the trapezius; squeeze the shoulder blades together.', 'الألياف الوسطى لشبه المنحرفة، تقرّب لوحي الكتف من بعضهما.'],
        ['lower-traps', 'traps', 'Lower Traps', 'شبه المنحرفة السفلية', 'upper_body', 'back', '#283593', 48, 'trapezius_lower', 'Lower fibres of the trapezius; depress the shoulder blades and support overhead positions.', 'الألياف السفلية لشبه المنحرفة، تخفض لوحي الكتف وتدعم الحركات فوق الرأس.'],
        ['rhomboids', 'back', 'Rhomboids', 'العضلات المعينية', 'upper_body', 'back', '#1565C0', 48, 'rhomboids', 'Rhomboid major and minor: retract the shoulder blades towards the spine.', 'العضلتان المعينيتان الكبرى والصغرى: تسحبان لوحي الكتف نحو العمود الفقري.'],
        ['erector-spinae', 'back', 'Lower Back (Erector Spinae)', 'أسفل الظهر (ناصبات الفقار)', 'core', 'back', '#0D47A1', 72, 'erector_spinae', 'Erector spinae: extend and stabilise the spine; key in hinging and squatting.', 'ناصبات الفقار: تمد العمود الفقري وتثبته، وهي أساسية في تمارين الانحناء والقرفصاء.'],
        // Shoulders
        ['shoulders', null, 'Shoulders', 'الأكتاف', 'upper_body', 'both', '#FB8C00', 48, 'deltoid', 'The deltoids: lift the arm in every direction.', 'العضلات الدالية: ترفع الذراع في جميع الاتجاهات.'],
        ['front-delts', 'shoulders', 'Front Delts', 'الدالية الأمامية', 'upper_body', 'front', '#FFA726', 48, 'deltoid_anterior', 'Anterior deltoid: raises the arm forward; works hard in all pressing.', 'الدالية الأمامية: ترفع الذراع للأمام وتعمل بقوة في جميع تمارين الضغط.'],
        ['side-delts', 'shoulders', 'Side Delts', 'الدالية الجانبية', 'upper_body', 'both', '#FB8C00', 48, 'deltoid_lateral', 'Lateral deltoid: raises the arm to the side; builds shoulder width.', 'الدالية الجانبية: ترفع الذراع جانبًا وتمنح الكتفين عرضًا.'],
        ['rear-delts', 'shoulders', 'Rear Delts', 'الدالية الخلفية', 'upper_body', 'back', '#EF6C00', 48, 'deltoid_posterior', 'Posterior deltoid: pulls the arm back; important for posture and shoulder health.', 'الدالية الخلفية: تسحب الذراع للخلف، ومهمة لوضعية الجسم وصحة الكتف.'],
        // Arms
        ['biceps', null, 'Biceps', 'العضلة ذات الرأسين', 'upper_body', 'front', '#8E24AA', 48, 'biceps_brachii', 'Biceps brachii and brachialis: bend the elbow and supinate the forearm.', 'العضلة ذات الرأسين والعضدية: تثنيان المرفق وتلفّان الساعد للخارج.'],
        ['triceps', null, 'Triceps', 'العضلة ثلاثية الرؤوس', 'upper_body', 'back', '#6A1B9A', 48, 'triceps_brachii', 'Triceps brachii: straighten the elbow; about two thirds of upper-arm mass.', 'العضلة ثلاثية الرؤوس: تمد المرفق وتشكل نحو ثلثي حجم العضد.'],
        ['forearms', null, 'Forearms', 'الساعدان', 'upper_body', 'both', '#AB47BC', 36, 'forearm_flexors_extensors', 'Wrist and finger flexors/extensors and brachioradialis; drive grip strength.', 'قابضات وباسطات الرسغ والأصابع والعضلة العضدية الكعبرية، مسؤولة عن قوة القبضة.'],
        // Core
        ['core', null, 'Core', 'عضلات الجذع', 'core', 'front', '#FDD835', 24, 'core', 'The abdominal wall that braces and moves the trunk.', 'جدار البطن الذي يثبت الجذع ويحركه.'],
        ['abs', 'core', 'Abs (Rectus Abdominis)', 'عضلات البطن (المستقيمة)', 'core', 'front', '#FDD835', 24, 'rectus_abdominis', 'Rectus abdominis: flexes the spine and resists over-arching of the lower back.', 'العضلة البطنية المستقيمة: تثني العمود الفقري وتمنع تقوس أسفل الظهر الزائد.'],
        ['obliques', 'core', 'Obliques', 'العضلات المائلة', 'core', 'both', '#F9A825', 24, 'obliques', 'Internal and external obliques: rotate and side-bend the trunk and resist rotation.', 'المائلتان الداخلية والخارجية: تدوّران الجذع وتميلانه جانبًا وتقاومان الدوران.'],
        ['transverse-abdominis', 'core', 'Transverse Abdominis', 'العضلة البطنية المستعرضة', 'core', 'front', '#FFEE58', 24, 'transversus_abdominis', 'Deep corset-like muscle that braces the abdomen and stabilises the spine.', 'عضلة عميقة تعمل كالمشد لتثبيت البطن والعمود الفقري.'],
        // Hips
        ['glutes', null, 'Glutes', 'عضلات الأرداف', 'lower_body', 'back', '#D81B60', 72, 'gluteus', 'The gluteal muscles: extend, abduct and rotate the hip.', 'عضلات الأرداف: تمد الورك وتبعده وتدوّره.'],
        ['gluteus-maximus', 'glutes', 'Gluteus Maximus', 'الألوية الكبرى', 'lower_body', 'back', '#D81B60', 72, 'gluteus_maximus', 'The largest glute muscle; powerful hip extensor for squats, hinges and sprints.', 'أكبر عضلات الأرداف؛ ماد قوي للورك في القرفصاء والانحناء والعدو.'],
        ['gluteus-medius', 'glutes', 'Gluteus Medius', 'الألوية الوسطى', 'lower_body', 'back', '#EC407A', 48, 'gluteus_medius', 'Abducts the hip and keeps the pelvis level on one leg.', 'تبعد الورك وتحافظ على استواء الحوض عند الوقوف على ساق واحدة.'],
        ['hip-flexors', null, 'Hip Flexors', 'مثنيات الورك', 'lower_body', 'front', '#00897B', 48, 'iliopsoas', 'Iliopsoas and rectus femoris: lift the thigh towards the trunk.', 'العضلة الحرقفية القطنية والمستقيمة الفخذية: ترفعان الفخذ نحو الجذع.'],
        ['adductors', null, 'Adductors', 'العضلات المقرِّبة', 'lower_body', 'both', '#26A69A', 48, 'adductors', 'Inner-thigh muscles that pull the legs together and assist hip extension.', 'عضلات الفخذ الداخلية التي تقرّب الساقين وتساعد في مد الورك.'],
        ['abductors', null, 'Abductors', 'العضلات المبعِدة', 'lower_body', 'both', '#4DB6AC', 48, 'hip_abductors', 'Outer-hip muscles (gluteus medius/minimus, TFL) that move the leg away from the midline.', 'عضلات الورك الخارجية (الألوية الوسطى والصغرى والموترة) التي تبعد الساق عن خط المنتصف.'],
        // Legs
        ['quads', null, 'Quads', 'العضلة الرباعية', 'lower_body', 'front', '#43A047', 72, 'quadriceps', 'Quadriceps femoris: straighten the knee; prime movers in squats and lunges.', 'العضلة رباعية الرؤوس: تمد الركبة، وهي المحرك الأساسي في القرفصاء والطعنات.'],
        ['hamstrings', null, 'Hamstrings', 'أوتار الركبة الخلفية', 'lower_body', 'back', '#2E7D32', 72, 'hamstrings', 'Bend the knee and extend the hip; key in hinges and sprinting.', 'تثني الركبة وتمد الورك، وهي أساسية في تمارين الانحناء والعدو.'],
        ['calves', null, 'Calves', 'عضلات السمانة', 'lower_body', 'back', '#7CB342', 48, 'triceps_surae', 'Gastrocnemius and soleus: point the foot and propel walking, running and jumping.', 'التوأمية والنعلية: تمدان القدم وتدفعان المشي والجري والقفز.'],
        ['gastrocnemius', 'calves', 'Gastrocnemius', 'العضلة التوأمية', 'lower_body', 'back', '#7CB342', 48, 'gastrocnemius', 'The two-headed upper calf; trained best with a straight knee.', 'عضلة السمانة العلوية ذات الرأسين، وتُدرّب أفضل والركبة ممدودة.'],
        ['soleus', 'calves', 'Soleus', 'العضلة النعلية', 'lower_body', 'back', '#9CCC65', 48, 'soleus', 'Deep calf muscle; emphasised with a bent knee (seated calf raise).', 'عضلة السمانة العميقة، وتُستهدف أكثر والركبة مثنية (رفع السمانة جالسًا).'],
        ['tibialis', null, 'Tibialis Anterior', 'الظنبوبية الأمامية', 'lower_body', 'front', '#558B2F', 24, 'tibialis_anterior', 'Front of the shin; lifts the toes and protects the knees and ankles.', 'مقدمة الساق؛ ترفع أصابع القدم وتحمي الركبتين والكاحلين.'],
        ['neck', null, 'Neck', 'الرقبة', 'upper_body', 'both', '#6D4C41', 48, 'neck', 'Sternocleidomastoid and deep neck flexors/extensors; support and move the head.', 'العضلة القصية الترقوية الخشائية وعضلات الرقبة العميقة؛ تدعم الرأس وتحركه.'],
    ],

    // svg_id is identical to slug. Side = the figure's anatomical side (model's left/right), not the viewer's.
    'body_regions' => [
        // FRONT VIEW
        ['front-neck', 'front', 'center', 'Neck', 'الرقبة', 'neck.C', ['neck']],
        ['front-traps-left', 'front', 'left', 'Upper Traps (left)', 'شبه المنحرفة العلوية (يسار)', 'trapezius_upper.L', ['upper-traps']],
        ['front-traps-right', 'front', 'right', 'Upper Traps (right)', 'شبه المنحرفة العلوية (يمين)', 'trapezius_upper.R', ['upper-traps']],
        ['front-delts-left', 'front', 'left', 'Shoulder (left)', 'الكتف (يسار)', 'deltoid.L', ['front-delts', 'side-delts']],
        ['front-delts-right', 'front', 'right', 'Shoulder (right)', 'الكتف (يمين)', 'deltoid.R', ['front-delts', 'side-delts']],
        ['front-chest-left', 'front', 'left', 'Chest (left)', 'الصدر (يسار)', 'pectoralis_major.L', ['chest', 'upper-chest', 'middle-chest', 'lower-chest']],
        ['front-chest-right', 'front', 'right', 'Chest (right)', 'الصدر (يمين)', 'pectoralis_major.R', ['chest', 'upper-chest', 'middle-chest', 'lower-chest']],
        ['front-biceps-left', 'front', 'left', 'Biceps (left)', 'العضلة ذات الرأسين (يسار)', 'biceps_brachii.L', ['biceps']],
        ['front-biceps-right', 'front', 'right', 'Biceps (right)', 'العضلة ذات الرأسين (يمين)', 'biceps_brachii.R', ['biceps']],
        ['front-forearms-left', 'front', 'left', 'Forearm (left)', 'الساعد (يسار)', 'forearm.L', ['forearms']],
        ['front-forearms-right', 'front', 'right', 'Forearm (right)', 'الساعد (يمين)', 'forearm.R', ['forearms']],
        ['front-abs', 'front', 'center', 'Abs', 'عضلات البطن', 'rectus_abdominis.C', ['core', 'abs', 'transverse-abdominis']],
        ['front-obliques-left', 'front', 'left', 'Obliques (left)', 'المائلة (يسار)', 'obliques.L', ['obliques']],
        ['front-obliques-right', 'front', 'right', 'Obliques (right)', 'المائلة (يمين)', 'obliques.R', ['obliques']],
        ['front-hip-flexors-left', 'front', 'left', 'Hip Flexors (left)', 'مثنيات الورك (يسار)', 'iliopsoas.L', ['hip-flexors']],
        ['front-hip-flexors-right', 'front', 'right', 'Hip Flexors (right)', 'مثنيات الورك (يمين)', 'iliopsoas.R', ['hip-flexors']],
        ['front-abductors-left', 'front', 'left', 'Outer Hip (left)', 'الورك الخارجي (يسار)', 'tensor_fasciae_latae.L', ['abductors']],
        ['front-abductors-right', 'front', 'right', 'Outer Hip (right)', 'الورك الخارجي (يمين)', 'tensor_fasciae_latae.R', ['abductors']],
        ['front-adductors-left', 'front', 'left', 'Inner Thigh (left)', 'الفخذ الداخلي (يسار)', 'adductors.L', ['adductors']],
        ['front-adductors-right', 'front', 'right', 'Inner Thigh (right)', 'الفخذ الداخلي (يمين)', 'adductors.R', ['adductors']],
        ['front-quads-left', 'front', 'left', 'Quads (left)', 'الرباعية (يسار)', 'quadriceps.L', ['quads']],
        ['front-quads-right', 'front', 'right', 'Quads (right)', 'الرباعية (يمين)', 'quadriceps.R', ['quads']],
        ['front-tibialis-left', 'front', 'left', 'Shin (left)', 'الساق الأمامية (يسار)', 'tibialis_anterior.L', ['tibialis']],
        ['front-tibialis-right', 'front', 'right', 'Shin (right)', 'الساق الأمامية (يمين)', 'tibialis_anterior.R', ['tibialis']],
        ['front-calves-left', 'front', 'left', 'Calf (left, front view)', 'السمانة (يسار، منظر أمامي)', 'gastrocnemius_medial.L', ['calves', 'gastrocnemius', 'soleus']],
        ['front-calves-right', 'front', 'right', 'Calf (right, front view)', 'السمانة (يمين، منظر أمامي)', 'gastrocnemius_medial.R', ['calves', 'gastrocnemius', 'soleus']],
        // BACK VIEW
        ['back-neck', 'back', 'center', 'Neck (back)', 'الرقبة (خلف)', 'neck_posterior.C', ['neck']],
        ['back-traps-left', 'back', 'left', 'Traps (left)', 'شبه المنحرفة (يسار)', 'trapezius.L', ['traps', 'upper-traps', 'middle-traps', 'lower-traps']],
        ['back-traps-right', 'back', 'right', 'Traps (right)', 'شبه المنحرفة (يمين)', 'trapezius.R', ['traps', 'upper-traps', 'middle-traps', 'lower-traps']],
        ['back-rear-delts-left', 'back', 'left', 'Rear Shoulder (left)', 'الكتف الخلفي (يسار)', 'deltoid_posterior.L', ['rear-delts', 'side-delts']],
        ['back-rear-delts-right', 'back', 'right', 'Rear Shoulder (right)', 'الكتف الخلفي (يمين)', 'deltoid_posterior.R', ['rear-delts', 'side-delts']],
        ['back-rhomboids-left', 'back', 'left', 'Rhomboids (left)', 'المعينية (يسار)', 'rhomboids.L', ['rhomboids']],
        ['back-rhomboids-right', 'back', 'right', 'Rhomboids (right)', 'المعينية (يمين)', 'rhomboids.R', ['rhomboids']],
        ['back-lats-left', 'back', 'left', 'Lats (left)', 'الظهرية العريضة (يسار)', 'latissimus_dorsi.L', ['back', 'lats']],
        ['back-lats-right', 'back', 'right', 'Lats (right)', 'الظهرية العريضة (يمين)', 'latissimus_dorsi.R', ['back', 'lats']],
        ['back-triceps-left', 'back', 'left', 'Triceps (left)', 'ثلاثية الرؤوس (يسار)', 'triceps_brachii.L', ['triceps']],
        ['back-triceps-right', 'back', 'right', 'Triceps (right)', 'ثلاثية الرؤوس (يمين)', 'triceps_brachii.R', ['triceps']],
        ['back-forearms-left', 'back', 'left', 'Forearm (left, back view)', 'الساعد (يسار، منظر خلفي)', 'forearm_extensors.L', ['forearms']],
        ['back-forearms-right', 'back', 'right', 'Forearm (right, back view)', 'الساعد (يمين، منظر خلفي)', 'forearm_extensors.R', ['forearms']],
        ['back-lower-back', 'back', 'center', 'Lower Back', 'أسفل الظهر', 'erector_spinae.C', ['erector-spinae']],
        ['back-glutes-left', 'back', 'left', 'Glutes (left)', 'الأرداف (يسار)', 'gluteus_maximus.L', ['glutes', 'gluteus-maximus']],
        ['back-glutes-right', 'back', 'right', 'Glutes (right)', 'الأرداف (يمين)', 'gluteus_maximus.R', ['glutes', 'gluteus-maximus']],
        ['back-abductors-left', 'back', 'left', 'Gluteus Medius (left)', 'الألوية الوسطى (يسار)', 'gluteus_medius.L', ['gluteus-medius', 'abductors']],
        ['back-abductors-right', 'back', 'right', 'Gluteus Medius (right)', 'الألوية الوسطى (يمين)', 'gluteus_medius.R', ['gluteus-medius', 'abductors']],
        ['back-adductors-left', 'back', 'left', 'Inner Thigh (left, back view)', 'الفخذ الداخلي (يسار، منظر خلفي)', 'adductor_magnus.L', ['adductors']],
        ['back-adductors-right', 'back', 'right', 'Inner Thigh (right, back view)', 'الفخذ الداخلي (يمين، منظر خلفي)', 'adductor_magnus.R', ['adductors']],
        ['back-hamstrings-left', 'back', 'left', 'Hamstrings (left)', 'أوتار الركبة (يسار)', 'hamstrings.L', ['hamstrings']],
        ['back-hamstrings-right', 'back', 'right', 'Hamstrings (right)', 'أوتار الركبة (يمين)', 'hamstrings.R', ['hamstrings']],
        ['back-calves-left', 'back', 'left', 'Calf (left)', 'السمانة (يسار)', 'triceps_surae.L', ['calves', 'gastrocnemius', 'soleus']],
        ['back-calves-right', 'back', 'right', 'Calf (right)', 'السمانة (يمين)', 'triceps_surae.R', ['calves', 'gastrocnemius', 'soleus']],
    ],

    // [slug, en, ar, weight_applicable, description_en, description_ar]
    'equipment' => [
        ['barbell', 'Barbell', 'بار حديد (باربل)', true, 'Olympic bar loaded with plates.', 'بار أولمبي يُحمّل بالأقراص.'],
        ['dumbbell', 'Dumbbell', 'دمبل', true, 'Hand-held free weights used singly or in pairs.', 'أوزان حرة تُمسك باليد مفردة أو مزدوجة.'],
        ['kettlebell', 'Kettlebell', 'كيتل بل', true, 'Cast-iron ball with a handle for swings, carries and presses.', 'كرة حديدية بمقبض لتمارين التأرجح والحمل والضغط.'],
        ['cable', 'Cable Machine', 'جهاز الكابل', true, 'Adjustable pulley station providing constant tension.', 'محطة بكرات قابلة للتعديل توفر شدًا ثابتًا.'],
        ['smith-machine', 'Smith Machine', 'جهاز سميث', true, 'Barbell fixed on vertical rails with safety catches.', 'بار مثبت على قضبان رأسية مع مصدات أمان.'],
        ['flat-bench', 'Flat Bench', 'بنش مستوٍ', false, 'Horizontal training bench.', 'مقعد تدريب أفقي.'],
        ['incline-bench', 'Incline Bench', 'بنش مائل', false, 'Adjustable bench set at an incline.', 'مقعد قابل للتعديل بزاوية مائلة.'],
        ['machine', 'Machine', 'جهاز', true, 'Selectorised or plate-loaded resistance machine.', 'جهاز مقاومة بأوزان مدمجة أو أقراص.'],
        ['pull-up-bar', 'Pull-up Bar', 'عقلة', false, 'Fixed overhead bar for hanging and pulling exercises.', 'بار علوي ثابت لتمارين التعلق والسحب.'],
        ['resistance-band', 'Resistance Band', 'حبل مقاومة مطاطي', false, 'Elastic band that adds or assists resistance.', 'شريط مطاطي يضيف مقاومة أو يساعد في الحركة.'],
        ['bodyweight', 'Bodyweight', 'وزن الجسم', false, 'No equipment required.', 'لا يتطلب أي أدوات.'],
        ['ez-bar', 'EZ Bar', 'بار متعرج (EZ)', true, 'Cambered bar that is easier on the wrists and elbows.', 'بار منحنٍ يخفف الضغط على الرسغين والمرفقين.'],
        ['trap-bar', 'Trap Bar', 'بار سداسي (تراب بار)', true, 'Hexagonal bar you stand inside for deadlifts and carries.', 'بار سداسي تقف داخله لتمارين الرفعة الميتة والحمل.'],
        ['medicine-ball', 'Medicine Ball', 'كرة طبية', true, 'Weighted ball for throws and core work.', 'كرة مثقلة لتمارين الرمي والجذع.'],
        ['trx', 'TRX / Suspension Trainer', 'حبال التعليق (TRX)', false, 'Suspension straps that use bodyweight as resistance.', 'أحزمة تعليق تستخدم وزن الجسم كمقاومة.'],
        ['rower', 'Rowing Machine', 'جهاز التجديف', false, 'Air or magnetic rowing ergometer.', 'جهاز تجديف هوائي أو مغناطيسي.'],
        ['treadmill', 'Treadmill', 'جهاز المشي', false, 'Motorised running and walking machine.', 'جهاز كهربائي للمشي والجري.'],
        ['bike', 'Stationary Bike', 'دراجة ثابتة', false, 'Upright, recumbent or air bike.', 'دراجة ثابتة عمودية أو مستلقية أو هوائية.'],
        ['box', 'Plyo Box', 'صندوق القفز', false, 'Sturdy box for jumps, step-ups and elevated work.', 'صندوق متين للقفز والصعود والتمارين المرتفعة.'],
        ['landmine', 'Landmine', 'لاندماين', true, 'Barbell anchored at one end for arcing presses and rows.', 'بار مثبت من طرف واحد لتمارين الضغط والسحب القوسية.'],
        ['sled', 'Sled', 'زلاجة الدفع', true, 'Loaded sled for pushing and dragging.', 'زلاجة محمّلة بالأوزان للدفع والسحب.'],
        ['dip-station', 'Dip Station / Parallel Bars', 'المتوازي', false, 'Parallel bars for dips and leg raises.', 'قضبان متوازية لتمارين الغطس ورفع الأرجل.'],
        ['ab-wheel', 'Ab Wheel', 'عجلة البطن', false, 'Wheel with handles for rollouts.', 'عجلة بمقبضين لتمارين التدحرج.'],
    ],

    // [slug, en, ar, icon, color, description_en, description_ar]
    'categories' => [
        ['strength', 'Strength', 'القوة', 'fitness_center', '#D32F2F', 'Heavy, low-rep work to increase maximal force.', 'تدريب بأوزان ثقيلة وتكرارات قليلة لزيادة القوة القصوى.'],
        ['hypertrophy', 'Hypertrophy', 'التضخيم العضلي', 'trending_up', '#7B1FA2', 'Moderate loads and volume to build muscle size.', 'أوزان متوسطة وحجم تدريب لبناء الكتلة العضلية.'],
        ['power', 'Power', 'القدرة الانفجارية', 'bolt', '#F57C00', 'Fast, explosive movements that develop rate of force.', 'حركات سريعة وانفجارية لتطوير سرعة إنتاج القوة.'],
        ['mobility', 'Mobility', 'المرونة الحركية', 'self_improvement', '#0097A7', 'Active range-of-motion and joint control drills.', 'تمارين لتحسين مدى الحركة النشط والتحكم بالمفاصل.'],
        ['conditioning', 'Conditioning', 'اللياقة البدنية', 'local_fire_department', '#E64A19', 'Work capacity and metabolic training.', 'تدريب لرفع القدرة على التحمل والأيض.'],
        ['warm-up', 'Warm-up', 'الإحماء', 'wb_sunny', '#FBC02D', 'Preparation drills that raise temperature and prime movement.', 'تمارين تحضيرية ترفع حرارة الجسم وتهيئ الحركة.'],
        ['cardio', 'Cardio', 'الكارديو', 'directions_run', '#1976D2', 'Aerobic training for the heart and lungs.', 'تدريب هوائي لصحة القلب والرئتين.'],
        ['recovery', 'Recovery', 'الاستشفاء', 'spa', '#388E3C', 'Low-intensity work and stretching that aid recovery.', 'تمارين منخفضة الشدة وإطالات تساعد على الاستشفاء.'],
        ['core', 'Core', 'الجذع', 'center_focus_strong', '#FFA000', 'Trunk strength and stability.', 'قوة الجذع وثباته.'],
    ],

    // [slug, en, ar, description_en, description_ar]
    'movement_patterns' => [
        ['horizontal-push', 'Horizontal Push', 'دفع أفقي', 'Pressing away from the chest (bench press, push-up).', 'الدفع بعيدًا عن الصدر (ضغط البنش، الضغط).'],
        ['horizontal-pull', 'Horizontal Pull', 'سحب أفقي', 'Rowing towards the torso.', 'التجديف وسحب الوزن نحو الجذع.'],
        ['vertical-push', 'Vertical Push', 'دفع رأسي', 'Pressing overhead.', 'الضغط فوق الرأس.'],
        ['vertical-pull', 'Vertical Pull', 'سحب رأسي', 'Pulling down from overhead (pull-ups, pulldowns).', 'السحب من فوق الرأس للأسفل (العقلة، السحب العلوي).'],
        ['squat', 'Squat', 'قرفصاء', 'Knee- and hip-dominant lowering and standing.', 'النزول والوقوف بمشاركة الركبتين والوركين.'],
        ['hinge', 'Hinge', 'انحناء الورك', 'Hip-dominant bending with a neutral spine.', 'الانحناء من الورك مع عمود فقري محايد.'],
        ['lunge', 'Lunge', 'طعنة', 'Split-stance and single-leg patterns.', 'أنماط الوقفة المنفرجة وتمارين الساق الواحدة.'],
        ['carry', 'Carry', 'حمل ومشي', 'Walking while holding a load.', 'المشي مع حمل وزن.'],
        ['rotation', 'Rotation', 'دوران', 'Producing rotation through the hips and trunk.', 'إنتاج الدوران عبر الوركين والجذع.'],
        ['anti-rotation', 'Anti-rotation', 'مقاومة الدوران', 'Resisting rotation of the trunk.', 'مقاومة دوران الجذع.'],
        ['anti-extension', 'Anti-extension', 'مقاومة التمدد', 'Resisting arching of the lower back (planks, rollouts).', 'مقاومة تقوس أسفل الظهر (البلانك، التدحرج).'],
        ['gait', 'Gait', 'المشي والجري', 'Walking, running and other locomotion.', 'المشي والجري وأشكال التنقل الأخرى.'],
    ],
];
