import i18n from '../../../i18n'

i18n.addResourceBundle('en', 'translation', {
  progress: {
    habits: {
      libraryTitle: 'Habits', librarySubtitle: 'Build a library of daily habits and assign them to your players.',
      new: 'New habit', edit: 'Edit habit', saved: 'Habit saved', deleted: 'Habit deleted', deleteTitle: 'Delete this habit?',
      emptyTitle: 'No habits yet', emptyText: 'Create habits like water, steps or stretching and assign them to players.',
      name: 'Name', icon: 'Icon', color: 'Color', frequency: 'Frequency', days: 'Days', target: 'Daily target', unit: 'Unit (e.g. ml)',
      freq: { daily: 'Every day', weekly: 'Weekly', specific_days: 'Specific days' },
      metricKey: 'Syncs with', metricHint: 'Logs also update this tracked metric.', metric: { water: 'Water', steps: 'Steps', sleep: 'Sleep' },
      assignTitle: 'Assign "{{name}}"', assigned: 'Habit assigned', targetOverride: 'Custom target {{unit}}', targetOverrideHint: 'Default target: {{target}}', startDate: 'Start date', endDate: 'End date',
      myTitle: 'Habits', mySubtitle: 'Small daily wins add up. Tap to complete.', today: 'Today', doneOf: '{{done}} of {{total}} done',
      noneTitle: 'No habits assigned', noneText: 'Your coach has not assigned any habits yet.', notToday: 'Not scheduled today',
      markDone: 'mark as done', markUndone: 'mark as not done', increase: 'Increase', decrease: 'Decrease',
      streakDays_one: '{{count}} day streak', streakDays_other: '{{count}} day streak', history: 'History', noHistory: 'No habit history yet',
      completionRate: '{{n}}% completion', streakBest: 'Streak {{current}} · best {{best}}',
    },
  },
}, true, true)

i18n.addResourceBundle('ar', 'translation', {
  progress: {
    habits: {
      libraryTitle: 'العادات', librarySubtitle: 'ابنِ مكتبة من العادات اليومية وعيّنها للاعبيك.',
      new: 'عادة جديدة', edit: 'تعديل العادة', saved: 'تم حفظ العادة', deleted: 'تم حذف العادة', deleteTitle: 'حذف هذه العادة؟',
      emptyTitle: 'لا توجد عادات بعد', emptyText: 'أنشئ عادات مثل شرب الماء أو الخطوات أو التمدد وعيّنها للاعبين.',
      name: 'الاسم', icon: 'الأيقونة', color: 'اللون', frequency: 'التكرار', days: 'الأيام', target: 'الهدف اليومي', unit: 'الوحدة (مثل مل)',
      freq: { daily: 'كل يوم', weekly: 'أسبوعيًا', specific_days: 'أيام محددة' },
      metricKey: 'يتزامن مع', metricHint: 'التسجيلات تحدّث أيضًا هذا المؤشر.', metric: { water: 'الماء', steps: 'الخطوات', sleep: 'النوم' },
      assignTitle: 'تعيين "{{name}}"', assigned: 'تم تعيين العادة', targetOverride: 'هدف مخصص {{unit}}', targetOverrideHint: 'الهدف الافتراضي: {{target}}', startDate: 'تاريخ البدء', endDate: 'تاريخ الانتهاء',
      myTitle: 'العادات', mySubtitle: 'الانتصارات الصغيرة اليومية تتراكم. اضغط للإنجاز.', today: 'اليوم', doneOf: 'تم {{done}} من {{total}}',
      noneTitle: 'لا توجد عادات معيّنة', noneText: 'لم يعيّن مدربك أي عادات بعد.', notToday: 'غير مجدولة اليوم',
      markDone: 'تحديد كمنجزة', markUndone: 'تحديد كغير منجزة', increase: 'زيادة', decrease: 'إنقاص',
      streakDays_one: 'سلسلة يوم واحد', streakDays_two: 'سلسلة يومين', streakDays_few: 'سلسلة {{count}} أيام', streakDays_many: 'سلسلة {{count}} يومًا', streakDays_other: 'سلسلة {{count}} يوم', history: 'السجل', noHistory: 'لا يوجد سجل عادات بعد',
      completionRate: 'إنجاز {{n}}%', streakBest: 'السلسلة {{current}} · الأفضل {{best}}',
    },
  },
}, true, true)
