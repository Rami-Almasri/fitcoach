import i18n from '../../../i18n'

i18n.addResourceBundle('en', 'translation', {
  progress: {
    recovery: {
      title: 'Recovery', subtitle: 'Check in with your body so training matches how you feel.',
      readiness: 'Readiness', notLogged: 'Not logged yet', notLoggedText: 'Log today\'s recovery to see your readiness estimate.',
      band: { high: 'Ready to push', moderate: 'Train smart', low: 'Take it easy' },
      bandText: { high: 'Your recovery looks strong today.', moderate: 'Moderate recovery. Listen to your body.', low: 'Recovery looks low. Consider lighter work or rest.' },
      estimate: 'This is an estimate from your self-reported inputs, for training guidance only. It is not medical advice.',
      checkIn: 'Daily check-in', save: 'Save today\'s check-in', saved: 'Recovery saved', sleepHours: 'Sleep (hours)',
      scale: { sleep_quality: 'Sleep quality', soreness: 'Muscle soreness', fatigue: 'Fatigue', stress: 'Stress', mood: 'Mood' },
      low: { sleep_quality: 'Poor', soreness: 'None', fatigue: 'Fresh', stress: 'Calm', mood: 'Low' },
      high: { sleep_quality: 'Great', soreness: 'Severe', fatigue: 'Exhausted', stress: 'Very high', mood: 'Great' },
      trend: 'Readiness trend', trendHint: 'Last 30 days',
      metrics: 'Daily metrics', metricsHint: 'Log steps, heart rate and more.', metric: 'Metric', value: 'Value', logMetric: 'Log metric', metricSaved: 'Metric saved',
      metricName: { steps: 'Steps', sleep_minutes: 'Sleep (min)', resting_hr: 'Resting heart rate', active_minutes: 'Active minutes', calories_burned: 'Calories burned', distance_m: 'Distance (m)', hrv: 'HRV' },
    },
  },
}, true, true)

i18n.addResourceBundle('ar', 'translation', {
  progress: {
    recovery: {
      title: 'التعافي', subtitle: 'تحقق من جسمك ليتناسب التدريب مع ما تشعر به.',
      readiness: 'الجاهزية', notLogged: 'لم يُسجَّل بعد', notLoggedText: 'سجّل تعافي اليوم لترى تقدير جاهزيتك.',
      band: { high: 'جاهز للدفع', moderate: 'تدرّب بذكاء', low: 'خفّف الحمل' },
      bandText: { high: 'تعافيك يبدو قويًا اليوم.', moderate: 'تعافٍ متوسط. أنصت لجسمك.', low: 'التعافي منخفض. فكّر في تمرين أخف أو راحة.' },
      estimate: 'هذا تقدير مبني على مدخلاتك الذاتية، للإرشاد التدريبي فقط وليس نصيحة طبية.',
      checkIn: 'المتابعة اليومية', save: 'حفظ متابعة اليوم', saved: 'تم حفظ التعافي', sleepHours: 'النوم (ساعات)',
      scale: { sleep_quality: 'جودة النوم', soreness: 'الألم العضلي', fatigue: 'الإرهاق', stress: 'التوتر', mood: 'المزاج' },
      low: { sleep_quality: 'سيئة', soreness: 'لا يوجد', fatigue: 'نشيط', stress: 'هادئ', mood: 'منخفض' },
      high: { sleep_quality: 'ممتازة', soreness: 'شديد', fatigue: 'منهك', stress: 'مرتفع جدًا', mood: 'رائع' },
      trend: 'اتجاه الجاهزية', trendHint: 'آخر 30 يومًا',
      metrics: 'المؤشرات اليومية', metricsHint: 'سجّل الخطوات ومعدل ضربات القلب وغيرها.', metric: 'المؤشر', value: 'القيمة', logMetric: 'تسجيل المؤشر', metricSaved: 'تم حفظ المؤشر',
      metricName: { steps: 'الخطوات', sleep_minutes: 'النوم (دقيقة)', resting_hr: 'معدل النبض أثناء الراحة', active_minutes: 'دقائق النشاط', calories_burned: 'السعرات المحروقة', distance_m: 'المسافة (م)', hrv: 'تقلب معدل النبض' },
    },
  },
}, true, true)
