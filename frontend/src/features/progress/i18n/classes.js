import i18n from '../../../i18n'

i18n.addResourceBundle('en', 'translation', {
  progress: {
    classes: {
      adminTitle: 'Classes', adminSubtitle: 'Group classes, their schedule and attendance.', playerTitle: 'Classes', playerSubtitle: 'Book a spot in upcoming group sessions.',
      new: 'New class', edit: 'Edit class', saved: 'Class saved', deleted: 'Class deleted', deleteTitle: 'Delete this class?',
      emptyTitle: 'No classes yet', emptyText: 'Create a class, then generate its weekly sessions.',
      coach: 'Coach', capacity: 'Capacity', duration: 'Duration',
      spots_one: '{{count}} spot', spots_other: '{{count}} spots', upcoming_one: '{{count}} upcoming session', upcoming_other: '{{count}} upcoming sessions',
      manageSessions: 'Manage sessions', sessionsTitle: 'Sessions: {{name}}', generate: 'Generate sessions', generated: 'Sessions generated', time: 'Time', weeks: 'Number of weeks',
      capacityOverride: 'Capacity override (optional)', capacityOverrideHint: 'Class default: {{n}}',
      singleSession: 'Add a single session', addSession: 'Add', noSessions: 'No sessions', noSessionsText: 'Generate a recurring schedule to get started.',
      cancelSession: 'Cancel', cancelSessionTitle: 'Cancel this session?', cancelSessionText: 'All bookings for this session will be cancelled.', sessionCancelled: 'Session cancelled',
      bookings: 'Bookings', noBookings: 'No bookings yet', waitlist: 'waitlisted', capacityBar: 'Capacity',
      booking: { booked: 'Booked', waitlisted: 'Waitlisted', cancelled: 'Cancelled', attended: 'Attended', no_show: 'No-show' },
      mark: { attended: 'Attended', no_show: 'No-show' },
      upcomingTab: 'Upcoming', myBookings: 'My bookings', noMine: 'No bookings', noMineText: 'Book a class from the upcoming tab.', noUpcomingText: 'No sessions are scheduled right now. Check back soon.',
      full: 'Full', spotsLeft_one: '{{count}} spot left', spotsLeft_other: '{{count}} spots left', onWaitlist_one: '{{count}} on waitlist', onWaitlist_other: '{{count}} on waitlist',
      book: 'Book a spot', joinWaitlist: 'Join waitlist', youAreBooked: 'You are booked', youAreWaitlisted: 'On the waitlist', leaveWaitlist: 'Leave waitlist', cancelBooking: 'Cancel booking',
      cancelBookingTitle: 'Cancel your booking?', booked: 'Spot booked', waitlisted: 'Added to the waitlist', cancelled: 'Booking cancelled',
    },
  },
}, true, true)

i18n.addResourceBundle('ar', 'translation', {
  progress: {
    classes: {
      adminTitle: 'الحصص', adminSubtitle: 'الحصص الجماعية وجدولها والحضور.', playerTitle: 'الحصص', playerSubtitle: 'احجز مكانًا في الجلسات الجماعية القادمة.',
      new: 'حصة جديدة', edit: 'تعديل الحصة', saved: 'تم حفظ الحصة', deleted: 'تم حذف الحصة', deleteTitle: 'حذف هذه الحصة؟',
      emptyTitle: 'لا توجد حصص بعد', emptyText: 'أنشئ حصة ثم ولّد جلساتها الأسبوعية.',
      coach: 'المدرب', capacity: 'السعة', duration: 'المدة',
      spots_one: 'مكان واحد', spots_two: 'مكانان', spots_few: '{{count}} أماكن', spots_many: '{{count}} مكانًا', spots_other: '{{count}} مكان',
      upcoming_one: 'جلسة قادمة واحدة', upcoming_two: 'جلستان قادمتان', upcoming_few: '{{count}} جلسات قادمة', upcoming_many: '{{count}} جلسة قادمة', upcoming_other: '{{count}} جلسة قادمة',
      manageSessions: 'إدارة الجلسات', sessionsTitle: 'الجلسات: {{name}}', generate: 'توليد الجلسات', generated: 'تم توليد الجلسات', time: 'الوقت', weeks: 'عدد الأسابيع',
      capacityOverride: 'تجاوز السعة (اختياري)', capacityOverrideHint: 'الافتراضي للحصة: {{n}}',
      singleSession: 'إضافة جلسة واحدة', addSession: 'إضافة', noSessions: 'لا توجد جلسات', noSessionsText: 'ولّد جدولًا متكررًا للبدء.',
      cancelSession: 'إلغاء', cancelSessionTitle: 'إلغاء هذه الجلسة؟', cancelSessionText: 'ستُلغى جميع الحجوزات لهذه الجلسة.', sessionCancelled: 'تم إلغاء الجلسة',
      bookings: 'الحجوزات', noBookings: 'لا توجد حجوزات بعد', waitlist: 'بالانتظار', capacityBar: 'السعة',
      booking: { booked: 'محجوز', waitlisted: 'في قائمة الانتظار', cancelled: 'ملغى', attended: 'حضر', no_show: 'لم يحضر' },
      mark: { attended: 'حضر', no_show: 'لم يحضر' },
      upcomingTab: 'القادمة', myBookings: 'حجوزاتي', noMine: 'لا توجد حجوزات', noMineText: 'احجز حصة من تبويب القادمة.', noUpcomingText: 'لا توجد جلسات مجدولة الآن. عد قريبًا.',
      full: 'ممتلئة', spotsLeft_one: 'باقٍ مكان واحد', spotsLeft_two: 'باقٍ مكانان', spotsLeft_few: 'باقٍ {{count}} أماكن', spotsLeft_many: 'باقٍ {{count}} مكانًا', spotsLeft_other: 'باقٍ {{count}} مكان',
      onWaitlist_one: 'واحد بالانتظار', onWaitlist_two: 'اثنان بالانتظار', onWaitlist_few: '{{count}} بالانتظار', onWaitlist_many: '{{count}} بالانتظار', onWaitlist_other: '{{count}} بالانتظار',
      book: 'احجز مكانًا', joinWaitlist: 'انضم لقائمة الانتظار', youAreBooked: 'أنت محجوز', youAreWaitlisted: 'في قائمة الانتظار', leaveWaitlist: 'مغادرة قائمة الانتظار', cancelBooking: 'إلغاء الحجز',
      cancelBookingTitle: 'إلغاء حجزك؟', booked: 'تم حجز المكان', waitlisted: 'تمت إضافتك لقائمة الانتظار', cancelled: 'تم إلغاء الحجز',
    },
  },
}, true, true)
