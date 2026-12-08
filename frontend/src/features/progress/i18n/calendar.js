import i18n from '../../../i18n'

i18n.addResourceBundle('en', 'translation', {
  progress: {
    calendar: {
      title: 'Calendar', coachSubtitle: 'Appointments, workouts, check-ins and classes in one place.', playerSubtitle: 'Your sessions, check-ins and bookings.',
      today: 'Today', prev: 'Previous', next: 'Next', view: 'Calendar view', views: { month: 'Month', week: 'Week', agenda: 'Agenda' },
      types: { appointment: 'Appointments', workout: 'Workouts', check_in: 'Check-ins', class: 'Classes' },
      status: { scheduled: 'Scheduled', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No-show', missed: 'Missed', pending: 'Pending', overdue: 'Overdue', submitted: 'Submitted', reviewed: 'Reviewed', skipped: 'Skipped', partial: 'Partial' },
      action: { confirm: 'Confirm', complete: 'Complete', cancel: 'Cancel appointment', noShow: 'No-show' },
      nothing: 'Nothing scheduled in this period.', more: '+{{count}} more', open: 'Open',
      newAppointment: 'New appointment', book: 'Book appointment', create: 'Create', requestBooking: 'Book', created: 'Appointment saved',
      type: 'Type', noType: 'No type', min: 'min', starts: 'Starts', ends: 'Ends', location: 'Location',
      override: 'Book anyway, outside availability',
      statusUpdated: 'Appointment updated', cancelled: 'Appointment cancelled', cancelTitle: 'Cancel this appointment?',
    },
  },
}, true, true)

i18n.addResourceBundle('ar', 'translation', {
  progress: {
    calendar: {
      title: 'التقويم', coachSubtitle: 'المواعيد والتمارين والمتابعات والحصص في مكان واحد.', playerSubtitle: 'جلساتك ومتابعاتك وحجوزاتك.',
      today: 'اليوم', prev: 'السابق', next: 'التالي', view: 'عرض التقويم', views: { month: 'شهر', week: 'أسبوع', agenda: 'جدول' },
      types: { appointment: 'المواعيد', workout: 'التمارين', check_in: 'المتابعات', class: 'الحصص' },
      status: { scheduled: 'مجدول', confirmed: 'مؤكد', completed: 'مكتمل', cancelled: 'ملغى', no_show: 'لم يحضر', missed: 'فائت', pending: 'قيد الانتظار', overdue: 'متأخر', submitted: 'مُرسل', reviewed: 'تمت المراجعة', skipped: 'متخطى', partial: 'جزئي' },
      action: { confirm: 'تأكيد', complete: 'إكمال', cancel: 'إلغاء الموعد', noShow: 'لم يحضر' },
      nothing: 'لا شيء مجدول في هذه الفترة.', more: '+{{count}} أخرى', open: 'فتح',
      newAppointment: 'موعد جديد', book: 'حجز موعد', create: 'إنشاء', requestBooking: 'حجز', created: 'تم حفظ الموعد',
      type: 'النوع', noType: 'بدون نوع', min: 'د', starts: 'يبدأ', ends: 'ينتهي', location: 'الموقع',
      override: 'احجز رغم ذلك، خارج أوقات التوفر',
      statusUpdated: 'تم تحديث الموعد', cancelled: 'تم إلغاء الموعد', cancelTitle: 'إلغاء هذا الموعد؟',
    },
  },
}, true, true)
