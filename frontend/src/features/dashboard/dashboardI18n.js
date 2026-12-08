import i18n from '../../i18n'

/** Dashboard-specific strings (`pdash.*`, `cdash.*`). */
i18n.addResourceBundle('en', 'translation', {
  pdash: {
    readiness: 'Readiness',
    best: 'Best: {{value}}',
    streak: { workout: 'Workout streak', habit: 'Habit streak', check_in: 'Check-in streak', login: 'Login streak' },
    unit: { weeks: 'weeks', days: 'days', check_ins: 'check-ins' },
    habitsToday: 'Habits today',
    habitsDone: '{{done}} of {{total}} done',
    viewAll: 'View all',
    checkInDue: 'Due {{when}}',
    fillCheckIn: 'Fill check-in',
    bodyStats: 'Body stats',
    upcoming: 'Upcoming sessions',
  },
}, true, false)

i18n.addResourceBundle('ar', 'translation', {
  pdash: {
    readiness: 'الجاهزية',
    best: 'الأفضل: {{value}}',
    streak: { workout: 'سلسلة التمرين', habit: 'سلسلة العادات', check_in: 'سلسلة المتابعات', login: 'سلسلة الدخول' },
    unit: { weeks: 'أسابيع', days: 'أيام', check_ins: 'متابعات' },
    habitsToday: 'عادات اليوم',
    habitsDone: 'تم {{done}} من {{total}}',
    viewAll: 'عرض الكل',
    checkInDue: 'مستحقة {{when}}',
    fillCheckIn: 'املأ المتابعة',
    bodyStats: 'قياسات الجسم',
    upcoming: 'الجلسات القادمة',
  },
}, true, false)
