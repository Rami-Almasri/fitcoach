import i18n from '../../i18n'

/** Nutrition UI strings (`nutrition.*`). Business content (foods, categories, units) comes from the API. */
const en = {
  nutrition: {
    tab: 'Nutrition', kcal: 'kcal', calories: 'Calories', quantity: 'Quantity', unit: 'Unit', total: 'Total', actions: 'Actions',
    unitIncompatible: 'This unit cannot be converted for this food. Pick the food’s own unit or a servings unit.',
    kcalRemaining: 'kcal remaining', kcalOver: 'kcal over target', ofTarget: 'of {{target}} kcal', left: '{{value}} g left', over: '{{value}} g over',
    noTarget: 'No daily target yet. Your coach can set one for you.',
    macro: { protein: 'Protein', carbs: 'Carbs', fat: 'Fat', proteinShort: 'P', carbsShort: 'C', fatShort: 'F' },
    slot: { label: 'Meal', breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks' },
    food: { searchPlaceholder: 'Search foods (name, brand or barcode)', noResults: 'No foods found', noResultsText: 'Try another spelling, or add it as a custom food.' },
    custom: { name: 'Food name' },
    today: {
      title: 'Nutrition', subtitle: 'Track what you eat and drink today', today: 'Today', prevDay: 'Previous day', nextDay: 'Next day', myPlan: 'My meal plan',
      addFood: 'Add food', add: 'Add', addToLog: 'Add to log', searchFoods: 'Search foods', customFood: 'Custom food', editItem: 'Edit entry',
      added: 'Food added', updated: 'Entry updated', removed: 'Entry removed', removeTitle: 'Remove this entry?', nothingLogged: 'Nothing logged',
    },
    water: { title: 'Water', undo: 'Undo', remaining: '{{value}} {{unit}} to go', targetMl: 'Daily water target (ml)' },
    adherence: {
      title: 'Weekly adherence', subtitle: 'Calories vs target, last days', percent: '{{value}}% on target', empty: 'No data yet', emptyText: 'Log your meals and your adherence will appear here.',
      target: 'Target {{value}}', days: '{{adherent}} of {{counted}} days on target', avg: 'Avg {{value}} kcal / logged day',
    },
    plan: {
      title: 'Meal plan', subtitle: 'The plan your coach assigned to you', none: 'No meal plan yet', noneText: 'Your coach has not assigned a meal plan. You can still log your meals every day.',
      since: 'Since {{date}}', until: 'until {{date}}', totalPerDay: 'kcal per day', noFoods: 'No foods in this meal', macroSplit: 'Macro split by calories', assigned: 'Assigned meal plan',
      noneCoach: 'No active meal plan', noneCoachText: 'Assign a plan from Nutrition → Meal plans.',
    },
    target: {
      title: 'Daily targets', subtitle: 'Current targets and history', set: 'Set targets', saved: 'Targets updated', none: 'No targets yet', noneText: 'Set calories, macros and water for this player.',
      history: 'History', effectiveFrom: 'Effective from', effectiveHint: 'Leave empty to start today', notes: 'Notes', fromMacros: 'Macros add up to about {{value}} kcal',
    },
    coach: {
      title: 'Meal plans', subtitle: 'Build, share and assign meal plans', new: 'New meal plan', edit: 'Edit meal plan', name: 'Name', template: 'Template', templatesOnly: 'Templates only', mine: 'Created by me',
      macros: 'Macros', meals: 'Meals', assigned: 'Assigned', creator: 'Created by', status: { draft: 'Draft', active: 'Active', archived: 'Archived' },
      duplicate: 'Duplicate', duplicated: 'Plan duplicated', assign: 'Assign', unassign: 'Unassign', deleted: 'Meal plan deleted', saved: 'Meal plan saved',
      empty: 'No meal plans yet', emptyText: 'Create your first plan, then assign it to your players.',
      builderSubtitle: 'Add meals and foods; totals update as you build', details: 'Details', description: 'Description', goal: 'Goal', goalHint: 'e.g. muscle gain, fat loss', isTemplate: 'Save as shared template',
      mealN: 'Meal {{n}}', mealName: 'Meal name', time: 'Time', mealNotes: 'Notes', addMeal: 'Add meal', addFood: 'Add food', moveUp: 'Move up', moveDown: 'Move down', removeMeal: 'Remove meal', planTotals: 'Plan totals',
      assignTitle: 'Assign “{{name}}”', players: 'Players', startDate: 'Start date', endDate: 'End date (optional)', assignHint: 'Assigning replaces the player’s current active plan.',
      currentlyAssigned: 'Currently assigned', noAssignments: 'Not assigned to anyone yet.', assigned_ok: 'Plan assigned', dayLog: 'Food log',
    },
    admin: {
      foodsTitle: 'Food database', foodsSubtitle: 'Foods available to log and use in meal plans', newFood: 'New food', editFood: 'Edit food', foodSaved: 'Food saved', foodDeleted: 'Food deleted',
      noFoods: 'No foods yet', noFoodsText: 'Add foods to your database or use the global catalogue.', name: 'Name', brand: 'Brand', category: 'Category', serving: 'Serving', macros: 'Macros (g)',
      scope: 'Scope', platform: 'Global', gym: 'Your gym', activeOnly: 'Active only', active: 'Active', basics: 'Basics', servingSize: 'Serving size', nutrition: 'Nutrition', perServing: 'Values per serving.',
      fiber: 'Fiber', sugar: 'Sugar', sodium: 'Sodium', other: 'Other', barcode: 'Barcode', saved: 'Saved', deleted: 'Deleted',
      categoriesTitle: 'Food categories', categoriesSubtitle: 'Group foods in the database', newCategory: 'New category', editCategory: 'Edit category', noCategories: 'No categories', noCategoriesText: 'Create a category to organise foods.',
      slug: 'Slug', color: 'Color', icon: 'Icon', sortOrder: 'Sort order', foodsCount: 'Foods',
      unitsTitle: 'Serving units', unitsSubtitle: 'Units used to measure foods', newUnit: 'New unit', editUnit: 'Edit unit', noUnits: 'No units', noUnitsText: 'Create a serving unit.',
      code: 'Code', codeHelp: 'Technical code, e.g. g, ml, cup', gramsEquivalent: 'Grams equivalent',
    },
  },
}
const ar = {
  nutrition: {
    tab: 'التغذية', kcal: 'سعرة', calories: 'السعرات', quantity: 'الكمية', unit: 'الوحدة', total: 'الإجمالي', actions: 'إجراءات',
    unitIncompatible: 'لا يمكن تحويل هذه الوحدة لهذا الطعام. اختر وحدة الطعام نفسها أو وحدة الحصة.',
    kcalRemaining: 'سعرة متبقية', kcalOver: 'سعرة فوق الهدف', ofTarget: 'من {{target}} سعرة', left: 'متبقي {{value}} غ', over: 'زيادة {{value}} غ',
    noTarget: 'لا يوجد هدف يومي بعد. يمكن لمدربك تحديده.',
    macro: { protein: 'البروتين', carbs: 'الكربوهيدرات', fat: 'الدهون', proteinShort: 'ب', carbsShort: 'ك', fatShort: 'د' },
    slot: { label: 'الوجبة', breakfast: 'الفطور', lunch: 'الغداء', dinner: 'العشاء', snack: 'وجبات خفيفة' },
    food: { searchPlaceholder: 'ابحث عن طعام (الاسم أو العلامة أو الباركود)', noResults: 'لم يتم العثور على أطعمة', noResultsText: 'جرّب كتابة أخرى أو أضفه كطعام مخصص.' },
    custom: { name: 'اسم الطعام' },
    today: {
      title: 'التغذية', subtitle: 'تابع ما تأكله وتشربه اليوم', today: 'اليوم', prevDay: 'اليوم السابق', nextDay: 'اليوم التالي', myPlan: 'خطتي الغذائية',
      addFood: 'إضافة طعام', add: 'إضافة', addToLog: 'إضافة إلى السجل', searchFoods: 'بحث عن أطعمة', customFood: 'طعام مخصص', editItem: 'تعديل الإدخال',
      added: 'تمت إضافة الطعام', updated: 'تم تحديث الإدخال', removed: 'تم حذف الإدخال', removeTitle: 'حذف هذا الإدخال؟', nothingLogged: 'لا شيء مسجّل',
    },
    water: { title: 'الماء', undo: 'تراجع', remaining: 'متبقي {{value}} {{unit}}', targetMl: 'هدف الماء اليومي (مل)' },
    adherence: {
      title: 'الالتزام الأسبوعي', subtitle: 'السعرات مقابل الهدف خلال الأيام الأخيرة', percent: '{{value}}٪ ضمن الهدف', empty: 'لا توجد بيانات بعد', emptyText: 'سجّل وجباتك وسيظهر التزامك هنا.',
      target: 'الهدف {{value}}', days: '{{adherent}} من {{counted}} أيام ضمن الهدف', avg: 'المتوسط {{value}} سعرة لكل يوم مسجّل',
    },
    plan: {
      title: 'الخطة الغذائية', subtitle: 'الخطة التي حدّدها لك مدربك', none: 'لا توجد خطة غذائية بعد', noneText: 'لم يعيّن مدربك خطة غذائية. يمكنك مع ذلك تسجيل وجباتك كل يوم.',
      since: 'منذ {{date}}', until: 'حتى {{date}}', totalPerDay: 'سعرة يومياً', noFoods: 'لا توجد أطعمة في هذه الوجبة', macroSplit: 'توزيع المغذيات حسب السعرات', assigned: 'الخطة الغذائية المعيّنة',
      noneCoach: 'لا توجد خطة غذائية نشطة', noneCoachText: 'عيّن خطة من التغذية ← الخطط الغذائية.',
    },
    target: {
      title: 'الأهداف اليومية', subtitle: 'الأهداف الحالية والسجل', set: 'تحديد الأهداف', saved: 'تم تحديث الأهداف', none: 'لا توجد أهداف بعد', noneText: 'حدّد السعرات والمغذيات والماء لهذا اللاعب.',
      history: 'السجل', effectiveFrom: 'يسري من', effectiveHint: 'اتركه فارغاً للبدء اليوم', notes: 'ملاحظات', fromMacros: 'مجموع المغذيات يعادل نحو {{value}} سعرة',
    },
    coach: {
      title: 'الخطط الغذائية', subtitle: 'أنشئ الخطط الغذائية وشاركها وعيّنها', new: 'خطة غذائية جديدة', edit: 'تعديل الخطة الغذائية', name: 'الاسم', template: 'قالب', templatesOnly: 'القوالب فقط', mine: 'أنشأتها أنا',
      macros: 'المغذيات', meals: 'الوجبات', assigned: 'المعيّنة', creator: 'أنشأها', status: { draft: 'مسودة', active: 'نشطة', archived: 'مؤرشفة' },
      duplicate: 'تكرار', duplicated: 'تم تكرار الخطة', assign: 'تعيين', unassign: 'إلغاء التعيين', deleted: 'تم حذف الخطة الغذائية', saved: 'تم حفظ الخطة الغذائية',
      empty: 'لا توجد خطط غذائية بعد', emptyText: 'أنشئ أول خطة ثم عيّنها للاعبيك.',
      builderSubtitle: 'أضف الوجبات والأطعمة؛ تتحدث الإجماليات أثناء البناء', details: 'التفاصيل', description: 'الوصف', goal: 'الهدف', goalHint: 'مثل: بناء العضلات، خسارة الدهون', isTemplate: 'حفظ كقالب مشترك',
      mealN: 'الوجبة {{n}}', mealName: 'اسم الوجبة', time: 'الوقت', mealNotes: 'ملاحظات', addMeal: 'إضافة وجبة', addFood: 'إضافة طعام', moveUp: 'تحريك للأعلى', moveDown: 'تحريك للأسفل', removeMeal: 'حذف الوجبة', planTotals: 'إجماليات الخطة',
      assignTitle: 'تعيين «{{name}}»', players: 'اللاعبون', startDate: 'تاريخ البدء', endDate: 'تاريخ الانتهاء (اختياري)', assignHint: 'التعيين يستبدل الخطة النشطة الحالية للاعب.',
      currentlyAssigned: 'المعيّنة حالياً', noAssignments: 'غير معيّنة لأحد بعد.', assigned_ok: 'تم تعيين الخطة', dayLog: 'سجل الطعام',
    },
    admin: {
      foodsTitle: 'قاعدة الأطعمة', foodsSubtitle: 'الأطعمة المتاحة للتسجيل وللخطط الغذائية', newFood: 'طعام جديد', editFood: 'تعديل الطعام', foodSaved: 'تم حفظ الطعام', foodDeleted: 'تم حذف الطعام',
      noFoods: 'لا توجد أطعمة بعد', noFoodsText: 'أضف أطعمة إلى قاعدتك أو استخدم الدليل العام.', name: 'الاسم', brand: 'العلامة التجارية', category: 'الفئة', serving: 'الحصة', macros: 'المغذيات (غ)',
      scope: 'النطاق', platform: 'عام', gym: 'ناديك', activeOnly: 'النشطة فقط', active: 'نشط', basics: 'الأساسيات', servingSize: 'حجم الحصة', nutrition: 'القيم الغذائية', perServing: 'القيم لكل حصة.',
      fiber: 'الألياف', sugar: 'السكر', sodium: 'الصوديوم', other: 'أخرى', barcode: 'الباركود', saved: 'تم الحفظ', deleted: 'تم الحذف',
      categoriesTitle: 'فئات الأطعمة', categoriesSubtitle: 'نظّم الأطعمة في القاعدة', newCategory: 'فئة جديدة', editCategory: 'تعديل الفئة', noCategories: 'لا توجد فئات', noCategoriesText: 'أنشئ فئة لتنظيم الأطعمة.',
      slug: 'المعرّف', color: 'اللون', icon: 'الأيقونة', sortOrder: 'ترتيب العرض', foodsCount: 'الأطعمة',
      unitsTitle: 'وحدات الحصص', unitsSubtitle: 'الوحدات المستخدمة لقياس الأطعمة', newUnit: 'وحدة جديدة', editUnit: 'تعديل الوحدة', noUnits: 'لا توجد وحدات', noUnitsText: 'أنشئ وحدة حصة.',
      code: 'الرمز', codeHelp: 'رمز تقني مثل g أو ml أو cup', gramsEquivalent: 'المكافئ بالغرام',
    },
  },
}
i18n.addResourceBundle('en', 'translation', en, true, false)
i18n.addResourceBundle('ar', 'translation', ar, true, false)
