import i18n from '../../i18n'

/** Messaging UI strings (`messaging.*`). */
const en = {
  messaging: {
    title: 'Messages', subtitle: 'Conversations with your team and clients',
    search: 'Search conversations', newChat: 'New message', newGroup: 'New group', startChat: 'Start conversation',
    noConversations: 'No conversations yet', noConversationsText: 'Start a conversation to keep everyone aligned.',
    noResults: 'No conversations match your search', selectConversation: 'Select a conversation', selectConversationText: 'Pick a chat from the list or start a new one.',
    typeMessage: 'Write a message…', send: 'Send', attach: 'Attach files', maxAttachments: 'You can attach up to 5 files', fileTooLarge: '{{name}} is larger than 10 MB', fileType: '{{name}} is not a supported file type',
    uploading: 'Uploading {{percent}}%', sending: 'Sending…', failed: 'Not sent', retry: 'Retry', discard: 'Discard',
    edited: 'edited', deleted: 'This message was deleted', edit: 'Edit', delete: 'Delete', copy: 'Copy text', copied: 'Copied',
    editing: 'Editing message', cancel: 'Cancel', save: 'Save', deleteConfirm: 'Delete this message?', deleteConfirmText: 'It will be removed for everyone in this conversation.',
    today: 'Today', yesterday: 'Yesterday', seen: 'Seen', delivered: 'Sent', seenBy: 'Seen by {{names}}',
    loadingOlder: 'Loading earlier messages…', loadOlder: 'Load earlier messages', startOfConversation: 'Beginning of the conversation',
    you: 'You', unread: '{{count}} unread', attachment: 'Attachment', photo: 'Photo', file: 'File',
    noMessages: 'Say hello', noMessagesText: 'No messages yet. Send the first one below.',
    back: 'Back to conversations', group: 'Group', participants: 'Participants', mute: 'Mute notifications', unmute: 'Unmute notifications', muted: 'Muted', mutedToast: 'Notifications muted', unmutedToast: 'Notifications on',
    contacts: 'People', searchContacts: 'Search people', noContacts: 'No people found', noContactsText: 'Try a different name.',
    groupTitle: 'Group name', groupMembers: 'Members', addMembers: 'Add people', create: 'Create group', created: 'Group created',
    rename: 'Rename', renamed: 'Group renamed', leave: 'Leave group', leaveConfirm: 'Leave this group?', leaveText: 'You will stop receiving messages from it.', left: 'You left the group',
    remove: 'Remove', admin: 'Admin', members: '{{count}} members', add: 'Add', added: 'People added', removed: 'Participant removed',
    sendFailed: 'Message could not be sent', loadFailed: 'Could not load messages', pickAtLeastOne: 'Pick at least one person', details: 'Details', openImage: 'Open image',
  },
}
const ar = {
  messaging: {
    title: 'الرسائل', subtitle: 'محادثاتك مع الفريق والعملاء',
    search: 'ابحث في المحادثات', newChat: 'رسالة جديدة', newGroup: 'مجموعة جديدة', startChat: 'بدء محادثة',
    noConversations: 'لا توجد محادثات بعد', noConversationsText: 'ابدأ محادثة لتبقى الجميع على اطلاع.',
    noResults: 'لا توجد محادثات مطابقة', selectConversation: 'اختر محادثة', selectConversationText: 'اختر محادثة من القائمة أو ابدأ محادثة جديدة.',
    typeMessage: 'اكتب رسالة…', send: 'إرسال', attach: 'إرفاق ملفات', maxAttachments: 'يمكنك إرفاق 5 ملفات كحد أقصى', fileTooLarge: 'الملف {{name}} أكبر من 10 ميغابايت', fileType: 'نوع الملف {{name}} غير مدعوم',
    uploading: 'جارٍ الرفع {{percent}}٪', sending: 'جارٍ الإرسال…', failed: 'لم تُرسل', retry: 'إعادة المحاولة', discard: 'تجاهل',
    edited: 'معدّلة', deleted: 'تم حذف هذه الرسالة', edit: 'تعديل', delete: 'حذف', copy: 'نسخ النص', copied: 'تم النسخ',
    editing: 'تعديل الرسالة', cancel: 'إلغاء', save: 'حفظ', deleteConfirm: 'حذف هذه الرسالة؟', deleteConfirmText: 'ستُحذف للجميع في هذه المحادثة.',
    today: 'اليوم', yesterday: 'أمس', seen: 'تمت المشاهدة', delivered: 'أُرسلت', seenBy: 'شاهدها {{names}}',
    loadingOlder: 'جارٍ تحميل الرسائل الأقدم…', loadOlder: 'تحميل رسائل أقدم', startOfConversation: 'بداية المحادثة',
    you: 'أنت', unread: '{{count}} غير مقروءة', attachment: 'مرفق', photo: 'صورة', file: 'ملف',
    noMessages: 'قل مرحباً', noMessagesText: 'لا توجد رسائل بعد. أرسل أول رسالة بالأسفل.',
    back: 'العودة إلى المحادثات', group: 'مجموعة', participants: 'المشاركون', mute: 'كتم الإشعارات', unmute: 'إلغاء كتم الإشعارات', muted: 'مكتومة', mutedToast: 'تم كتم الإشعارات', unmutedToast: 'تم تفعيل الإشعارات',
    contacts: 'الأشخاص', searchContacts: 'ابحث عن شخص', noContacts: 'لا يوجد أشخاص', noContactsText: 'جرّب اسماً آخر.',
    groupTitle: 'اسم المجموعة', groupMembers: 'الأعضاء', addMembers: 'إضافة أشخاص', create: 'إنشاء المجموعة', created: 'تم إنشاء المجموعة',
    rename: 'إعادة تسمية', renamed: 'تمت إعادة تسمية المجموعة', leave: 'مغادرة المجموعة', leaveConfirm: 'مغادرة هذه المجموعة؟', leaveText: 'لن تصلك رسائلها بعد الآن.', left: 'غادرت المجموعة',
    remove: 'إزالة', admin: 'مشرف', members: '{{count}} أعضاء', add: 'إضافة', added: 'تمت إضافة الأشخاص', removed: 'تمت إزالة المشارك',
    sendFailed: 'تعذّر إرسال الرسالة', loadFailed: 'تعذّر تحميل الرسائل', pickAtLeastOne: 'اختر شخصاً واحداً على الأقل', details: 'التفاصيل', openImage: 'فتح الصورة',
  },
}
i18n.addResourceBundle('en', 'translation', en, true, false)
i18n.addResourceBundle('ar', 'translation', ar, true, false)
