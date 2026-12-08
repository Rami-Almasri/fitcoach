import i18n from '../../i18n'

/** Notification center, preferences, templates and announcements (`notifications.*`). */
const en = {
  notifications: {
    title: 'Notifications', unreadCount: '{{count}} unread', allCaughtUp: 'You are all caught up', preferences: 'Preferences', markAllRead: 'Mark all as read', filter: 'Filter',
    all: 'All', unread: 'Unread', type: 'Type', allTypes: 'All types', today: 'Today', yesterday: 'Yesterday', loadMore: 'Load more', viewAll: 'View all notifications', delete: 'Dismiss',
    empty: 'No notifications yet', emptyText: 'Updates about your training, messages and account will show up here.', noMatches: 'Nothing matches', noMatchesText: 'Try another filter.', clearFilters: 'Clear filters',
    prefsTitle: 'Notification preferences', prefsSubtitle: 'Choose how you want to hear about each event', prefsHint: 'Channels that are greyed out are not enabled by your gym for that event.',
    prefsSaved: 'Preferences saved', event: 'Event', unavailable: 'Not available for this event',
    channel: { in_app: 'In-app', mail: 'Email', push: 'Push', sms: 'SMS' },
    tpl: {
      title: 'Notification templates', subtitle: 'The messages sent for each event, per channel. Customize a platform default for your gym.', search: 'Search events', empty: 'No events match',
      override: 'Gym override', platformDefault: 'Platform default', inactive: 'Inactive', noTemplate: 'No template for this channel', view: 'View', customize: 'Customize', customized: 'Override created', reset: 'Reset to default',
      resetTitle: 'Reset to the platform default?', resetText: 'Your customized version will be deleted.', resetDone: 'Reverted to the default template',
      newTitle: 'New template', editTitle: 'Edit template', noEvent: 'No event selected', noEventText: 'Create templates from the template list.', readOnly: 'This is a platform default. Customize it to create your own version.',
      titleField: 'Title', bodyField: 'Body', variables: 'Click a variable to insert it into the {{target}}', actionUrl: 'Action link', actionUrlHelp: 'Where the notification opens. Start with / or https://', active: 'Active', saved: 'Template saved',
      preview: 'Live preview', previewHint: 'Rendered with sample data', previewEmpty: 'Start typing to see a preview.', sampleData: 'Sample data',
    },
    ann: {
      title: 'Announcements', subtitle: 'Broadcast a message to your members and staff', new: 'New announcement', edit: 'Edit announcement', titleField: 'Title', body: 'Message', audience: 'Audience', role: 'Role', people: 'People', schedule: 'Schedule', scheduleHelp: 'Optional. Leave empty to keep it as a draft and send manually.',
      aud: { all: 'Everyone', players: 'All players', coaches: 'All coaches', role: 'A role', custom: 'Specific people' }, status: { draft: 'Draft', scheduled: 'Scheduled', sending: 'Sending', sent: 'Sent' },
      when: 'Sent / scheduled', recipients: 'Recipients', author: 'Author', empty: 'No announcements yet', emptyText: 'Create one to reach your whole community.', saveDraft: 'Save draft', sendNow: 'Send now', sendNowInstead: 'Send now instead',
      sendTitle: 'Send this announcement?', sendConsequence: 'Recipients are notified right away. This cannot be undone.', queued: 'Announcement is being sent', saved: 'Announcement saved', deleted: 'Announcement deleted',
      locked: 'This announcement has already been sent and can no longer be edited.', recipientsHelp: 'People who will receive this announcement.', recipientsAfterSave: 'Save the draft to see how many people it will reach.',
    },
  },
}
const ar = {
  notifications: {
    title: 'الإشعارات', unreadCount: '{{count}} غير مقروءة', allCaughtUp: 'لا جديد لديك', preferences: 'التفضيلات', markAllRead: 'تحديد الكل كمقروء', filter: 'تصفية',
    all: 'الكل', unread: 'غير المقروءة', type: 'النوع', allTypes: 'كل الأنواع', today: 'اليوم', yesterday: 'أمس', loadMore: 'تحميل المزيد', viewAll: 'عرض كل الإشعارات', delete: 'تجاهل',
    empty: 'لا توجد إشعارات بعد', emptyText: 'ستظهر هنا مستجدات التدريب والرسائل وحسابك.', noMatches: 'لا توجد نتائج', noMatchesText: 'جرّب تصفية أخرى.', clearFilters: 'مسح التصفية',
    prefsTitle: 'تفضيلات الإشعارات', prefsSubtitle: 'اختر كيف تريد أن تصلك الإشعارات لكل حدث', prefsHint: 'القنوات الرمادية غير مفعّلة من ناديك لهذا الحدث.',
    prefsSaved: 'تم حفظ التفضيلات', event: 'الحدث', unavailable: 'غير متاحة لهذا الحدث',
    channel: { in_app: 'داخل التطبيق', mail: 'البريد', push: 'إشعار فوري', sms: 'رسالة نصية' },
    tpl: {
      title: 'قوالب الإشعارات', subtitle: 'الرسائل المرسلة لكل حدث وقناة. خصّص القالب الافتراضي للمنصة لناديك.', search: 'ابحث في الأحداث', empty: 'لا توجد أحداث مطابقة',
      override: 'تخصيص النادي', platformDefault: 'افتراضي المنصة', inactive: 'غير نشط', noTemplate: 'لا يوجد قالب لهذه القناة', view: 'عرض', customize: 'تخصيص', customized: 'تم إنشاء نسخة مخصصة', reset: 'إعادة للافتراضي',
      resetTitle: 'العودة إلى القالب الافتراضي؟', resetText: 'سيتم حذف نسختك المخصصة.', resetDone: 'تمت العودة إلى القالب الافتراضي',
      newTitle: 'قالب جديد', editTitle: 'تعديل القالب', noEvent: 'لم يتم اختيار حدث', noEventText: 'أنشئ القوالب من قائمة القوالب.', readOnly: 'هذا قالب افتراضي للمنصة. خصّصه لإنشاء نسختك الخاصة.',
      titleField: 'العنوان', bodyField: 'المحتوى', variables: 'اضغط على متغير لإدراجه في {{target}}', actionUrl: 'رابط الإجراء', actionUrlHelp: 'الوجهة عند فتح الإشعار. ابدأ بـ / أو https://', active: 'نشط', saved: 'تم حفظ القالب',
      preview: 'معاينة مباشرة', previewHint: 'معروضة ببيانات تجريبية', previewEmpty: 'ابدأ بالكتابة لعرض المعاينة.', sampleData: 'بيانات تجريبية',
    },
    ann: {
      title: 'الإعلانات', subtitle: 'أرسل رسالة إلى أعضائك وفريقك', new: 'إعلان جديد', edit: 'تعديل الإعلان', titleField: 'العنوان', body: 'الرسالة', audience: 'الجمهور', role: 'الدور', people: 'الأشخاص', schedule: 'الجدولة', scheduleHelp: 'اختياري. اتركه فارغاً ليبقى مسودة وأرسله يدوياً.',
      aud: { all: 'الجميع', players: 'كل اللاعبين', coaches: 'كل المدربين', role: 'دور محدد', custom: 'أشخاص محددون' }, status: { draft: 'مسودة', scheduled: 'مجدول', sending: 'قيد الإرسال', sent: 'تم الإرسال' },
      when: 'الإرسال / الجدولة', recipients: 'المستلمون', author: 'الكاتب', empty: 'لا توجد إعلانات بعد', emptyText: 'أنشئ إعلاناً للوصول إلى مجتمعك كله.', saveDraft: 'حفظ كمسودة', sendNow: 'إرسال الآن', sendNowInstead: 'أرسل الآن بدلاً من ذلك',
      sendTitle: 'إرسال هذا الإعلان؟', sendConsequence: 'سيتم إشعار المستلمين فوراً. لا يمكن التراجع.', queued: 'جارٍ إرسال الإعلان', saved: 'تم حفظ الإعلان', deleted: 'تم حذف الإعلان',
      locked: 'تم إرسال هذا الإعلان ولم يعد قابلاً للتعديل.', recipientsHelp: 'الأشخاص الذين سيصلهم هذا الإعلان.', recipientsAfterSave: 'احفظ المسودة لمعرفة عدد من سيصلهم.',
    },
  },
}
i18n.addResourceBundle('en', 'translation', en, true, false)
i18n.addResourceBundle('ar', 'translation', ar, true, false)
