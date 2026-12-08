import i18n from '../../i18n'

/** CMS admin UI strings (`cms.*`). */
const en = {
  cms: {
    tabs: { pages: 'Pages', blog: 'Blog', faq: 'FAQ', messages: 'Messages', marketplace: 'Marketplace' },
    common: {
      saved: 'Saved', created: 'Created', deleted: 'Deleted', restored: 'Restored', live: 'Live', notLive: 'Not live', untitled: 'Untitled',
      viewLive: 'View live', slug: 'Slug', slugHelp: 'Lowercase letters, numbers and dashes', type: 'Type', status: 'Status', publishedAt: 'Publish date',
      title: 'Title', name: 'Name', order: 'Order', category: 'Category', none: 'None', dragToReorder: 'Drag to reorder', reordered: 'Order saved',
      seo: 'SEO', seoHelp: 'Leave blank to use the page title and site description.', seoTitle: 'Meta title', seoDescription: 'Meta description',
      ogTitle: 'Social share title', ogDescription: 'Social share description', ogImage: 'Social share image path', canonical: 'Canonical URL (https)', noindex: 'Hide from search engines',
      noindexHelp: 'Adds noindex — the page stays reachable by link.', details: 'Details', trashed: 'Deleted', withTrashed: 'Show deleted',
    },
    statuses: { draft: 'Draft', published: 'Published', archived: 'Archived', scheduled: 'Scheduled', pending_review: 'Pending review', rejected: 'Rejected', pending: 'Pending', approved: 'Approved', new: 'New', read: 'Read' },
    pages: {
      title: 'Website pages', subtitle: 'Build your public website from flexible sections.', new: 'New page', edit: 'Edit page', empty: 'No pages yet', emptyText: 'Create your home page to launch your website.',
      sections: 'Sections', nav: 'Navigation', showInNav: 'Show in navigation', navLocation: 'Menu location', navOrder: 'Menu order', template: 'Template',
      duplicate: 'Duplicate', duplicated: 'Page duplicated', preview: 'Preview', previewHelp: 'Opens a private preview link valid for a limited time.', deleteConfirm: 'Delete this page?',
      types: { page: 'Page', home: 'Home page', legal: 'Legal', landing: 'Landing page' }, locations: { header: 'Header', footer: 'Footer', both: 'Header & footer' },
      sectionsCount: '{{count}} sections', saveFirst: 'Save the page first to preview it.',
    },
    sections: {
      add: 'Add section', empty: 'No sections yet', emptyText: 'Add a hero, features, pricing and more.', visible: 'Visible', hidden: 'Hidden', remove: 'Remove section', removeConfirm: 'Remove this section?',
      duplicate: 'Duplicate section', moveUp: 'Move up', moveDown: 'Move down', drag: 'Drag to reorder', choose: 'Choose a section type', addItem: 'Add item', item: 'Item {{n}}',
      oneOf: 'Provide one of: {{fields}}', ids: 'Comma-separated IDs', selectedOnly: 'Used when mode is “Selected”',
      types: {
        hero: 'Hero', text: 'Rich text', image: 'Image', video: 'Video', cta: 'Call to action', features: 'Features', pricing: 'Pricing', testimonials: 'Testimonials',
        coaches: 'Coaches', faq: 'FAQ', gallery: 'Gallery', stats: 'Stats', programs: 'Programs', contact: 'Contact',
      },
      descriptions: {
        hero: 'Full-bleed headline with background media and buttons', text: 'Markdown content block', image: 'A single responsive image', video: 'YouTube, Vimeo or uploaded video',
        cta: 'Bold band with one button', features: 'Icon grid of benefits', pricing: 'Membership plan cards', testimonials: 'Member quotes with ratings',
        coaches: 'Coach cards linking to profiles', faq: 'Accordion of questions', gallery: 'Masonry gallery with lightbox', stats: 'Big animated numbers',
        programs: 'Marketplace program cards', contact: 'Contact details, hours and form',
      },
      fields: {
        heading: 'Heading', subheading: 'Subheading', cta_label: 'Button label', cta_url: 'Button link', secondary_cta_label: 'Secondary button label', secondary_cta_url: 'Secondary button link',
        background_media_id: 'Background image / video', overlay: 'Overlay darkness (0–1)', alignment: 'Alignment', body: 'Content', media_id: 'Media', alt: 'Alt text', caption: 'Caption',
        link_url: 'Link', video_url: 'YouTube / Vimeo URL', poster_media_id: 'Poster image', text: 'Text', button_label: 'Button label', button_url: 'Button link', style: 'Style',
        items: 'Items', icon: 'Icon', title: 'Title', mode: 'Mode', plan_ids: 'Plan IDs', name: 'Name', role: 'Role', quote: 'Quote', rating: 'Rating', avatar_media_id: 'Avatar',
        coach_ids: 'Coach IDs', limit: 'Limit', category_id: 'FAQ category', faq_ids: 'FAQ IDs', value: 'Value', suffix: 'Suffix', label: 'Label', listing_ids: 'Program IDs',
        show_form: 'Show contact form', show_map: 'Show map', show_hours: 'Show opening hours', show_social: 'Show social links',
      },
      values: { left: 'Left', center: 'Center', right: 'Right', primary: 'Primary', secondary: 'Secondary', accent: 'Accent', all_public: 'All public', selected: 'Selected' },
    },
    media: { upload: 'Upload', replace: 'Replace', remove: 'Remove', uploading: 'Uploading…', current: 'Media #{{id}}', uploaded: 'File uploaded' },
    blog: {
      title: 'Blog', subtitle: 'Articles that help members and attract new ones.', new: 'New post', edit: 'Edit post', empty: 'No posts yet', emptyText: 'Write your first article.',
      excerpt: 'Excerpt', content: 'Content', cover: 'Cover image', tags: 'Tags', schedule: 'Publish date', scheduleHelp: 'Set a future date with status “Scheduled” to publish automatically.',
      categories: 'Categories', manageTaxonomies: 'Categories & tags', newCategory: 'New category', newTag: 'New tag', views: 'Views', author: 'Author', reading: '{{count}} min read', deleteConfirm: 'Delete this post?',
    },
    faq: {
      title: 'FAQ', subtitle: 'Answer common questions once, everywhere.', new: 'New question', edit: 'Edit question', question: 'Question', answer: 'Answer', empty: 'No questions yet',
      emptyText: 'Add the questions your front desk hears every day.', categories: 'Categories', newCategory: 'New category', uncategorized: 'Uncategorized', all: 'All',
      reorderHint: 'Drag questions to change their order on the website.', deleteConfirm: 'Delete this question?', deleteCategory: 'Delete category',
    },
    messages: {
      title: 'Contact messages', subtitle: 'Messages sent from the website contact form.', empty: 'Inbox zero', emptyText: 'New contact form messages will appear here.',
      markRead: 'Mark as read', markNew: 'Mark as unread', archive: 'Archive', unarchive: 'Move to inbox', reply: 'Reply by email', from: 'From', received: 'Received', subject: 'Subject', noSubject: '(no subject)', unread: '{{count}} unread',
      deleteConfirm: 'Delete this message?',
    },
    marketplace: {
      title: 'Marketplace moderation', subtitle: 'Review programs and reviews before they go public.', listings: 'Programs', reviews: 'Reviews', approve: 'Approve', reject: 'Reject',
      reason: 'Reason for rejection', reasonHelp: 'Shared with the coach.', approved: 'Approved', rejected: 'Rejected', coach: 'Coach', price: 'Price', sales: 'Sales', rating: 'Rating',
      listing: 'Program', reviewer: 'Reviewer', emptyListings: 'No programs to review', emptyReviews: 'No reviews to moderate', disabled: 'The marketplace module is not enabled for this gym.',
    },
  },
}

const ar = {
  cms: {
    tabs: { pages: 'الصفحات', blog: 'المدونة', faq: 'الأسئلة الشائعة', messages: 'الرسائل', marketplace: 'المتجر' },
    common: {
      saved: 'تم الحفظ', created: 'تم الإنشاء', deleted: 'تم الحذف', restored: 'تمت الاستعادة', live: 'منشورة', notLive: 'غير منشورة', untitled: 'بدون عنوان',
      viewLive: 'عرض مباشر', slug: 'الرابط المختصر', slugHelp: 'أحرف إنجليزية صغيرة وأرقام وشرطات', type: 'النوع', status: 'الحالة', publishedAt: 'تاريخ النشر',
      title: 'العنوان', name: 'الاسم', order: 'الترتيب', category: 'التصنيف', none: 'بلا', dragToReorder: 'اسحب لإعادة الترتيب', reordered: 'تم حفظ الترتيب',
      seo: 'تحسين محركات البحث', seoHelp: 'اتركها فارغة لاستخدام عنوان الصفحة ووصف الموقع.', seoTitle: 'عنوان الميتا', seoDescription: 'وصف الميتا',
      ogTitle: 'عنوان المشاركة الاجتماعية', ogDescription: 'وصف المشاركة الاجتماعية', ogImage: 'مسار صورة المشاركة', canonical: 'الرابط الأساسي (https)', noindex: 'إخفاء من محركات البحث',
      noindexHelp: 'يضيف noindex — تبقى الصفحة متاحة عبر الرابط.', details: 'التفاصيل', trashed: 'محذوف', withTrashed: 'عرض المحذوف',
    },
    statuses: { draft: 'مسودة', published: 'منشور', archived: 'مؤرشف', scheduled: 'مجدول', pending_review: 'بانتظار المراجعة', rejected: 'مرفوض', pending: 'قيد الانتظار', approved: 'مقبول', new: 'جديد', read: 'مقروء' },
    pages: {
      title: 'صفحات الموقع', subtitle: 'ابنِ موقعك العام من أقسام مرنة.', new: 'صفحة جديدة', edit: 'تعديل الصفحة', empty: 'لا توجد صفحات بعد', emptyText: 'أنشئ صفحتك الرئيسية لإطلاق موقعك.',
      sections: 'الأقسام', nav: 'التنقل', showInNav: 'إظهار في القائمة', navLocation: 'موضع القائمة', navOrder: 'ترتيب القائمة', template: 'القالب',
      duplicate: 'نسخ', duplicated: 'تم نسخ الصفحة', preview: 'معاينة', previewHelp: 'يفتح رابط معاينة خاصاً صالحاً لفترة محدودة.', deleteConfirm: 'حذف هذه الصفحة؟',
      types: { page: 'صفحة', home: 'الصفحة الرئيسية', legal: 'قانونية', landing: 'صفحة هبوط' }, locations: { header: 'الترويسة', footer: 'التذييل', both: 'الترويسة والتذييل' },
      sectionsCount: '{{count}} أقسام', saveFirst: 'احفظ الصفحة أولاً لمعاينتها.',
    },
    sections: {
      add: 'إضافة قسم', empty: 'لا توجد أقسام بعد', emptyText: 'أضف واجهة رئيسية ومزايا وأسعاراً والمزيد.', visible: 'ظاهر', hidden: 'مخفي', remove: 'حذف القسم', removeConfirm: 'حذف هذا القسم؟',
      duplicate: 'نسخ القسم', moveUp: 'تحريك للأعلى', moveDown: 'تحريك للأسفل', drag: 'اسحب لإعادة الترتيب', choose: 'اختر نوع القسم', addItem: 'إضافة عنصر', item: 'العنصر {{n}}',
      oneOf: 'أدخل أحد الحقول: {{fields}}', ids: 'معرّفات مفصولة بفواصل', selectedOnly: 'يُستخدم عند اختيار وضع «محدد»',
      types: {
        hero: 'الواجهة الرئيسية', text: 'نص منسق', image: 'صورة', video: 'فيديو', cta: 'دعوة لاتخاذ إجراء', features: 'المزايا', pricing: 'الأسعار', testimonials: 'آراء الأعضاء',
        coaches: 'المدربون', faq: 'الأسئلة الشائعة', gallery: 'معرض الصور', stats: 'الإحصائيات', programs: 'البرامج', contact: 'التواصل',
      },
      descriptions: {
        hero: 'عنوان بعرض كامل مع وسائط خلفية وأزرار', text: 'كتلة محتوى بتنسيق ماركداون', image: 'صورة واحدة متجاوبة', video: 'فيديو يوتيوب أو فيميو أو مرفوع',
        cta: 'شريط بارز مع زر واحد', features: 'شبكة أيقونات للمزايا', pricing: 'بطاقات باقات العضوية', testimonials: 'اقتباسات الأعضاء مع التقييمات',
        coaches: 'بطاقات المدربين مع روابط لملفاتهم', faq: 'قائمة أسئلة قابلة للطي', gallery: 'معرض صور مع عارض مكبّر', stats: 'أرقام كبيرة متحركة',
        programs: 'بطاقات برامج المتجر', contact: 'بيانات التواصل وساعات العمل والنموذج',
      },
      fields: {
        heading: 'العنوان', subheading: 'العنوان الفرعي', cta_label: 'نص الزر', cta_url: 'رابط الزر', secondary_cta_label: 'نص الزر الثانوي', secondary_cta_url: 'رابط الزر الثانوي',
        background_media_id: 'صورة / فيديو الخلفية', overlay: 'درجة التعتيم (0–1)', alignment: 'المحاذاة', body: 'المحتوى', media_id: 'الوسائط', alt: 'النص البديل', caption: 'التعليق',
        link_url: 'الرابط', video_url: 'رابط يوتيوب / فيميو', poster_media_id: 'صورة الغلاف', text: 'النص', button_label: 'نص الزر', button_url: 'رابط الزر', style: 'النمط',
        items: 'العناصر', icon: 'الأيقونة', title: 'العنوان', mode: 'الوضع', plan_ids: 'معرّفات الباقات', name: 'الاسم', role: 'الصفة', quote: 'الاقتباس', rating: 'التقييم', avatar_media_id: 'الصورة الشخصية',
        coach_ids: 'معرّفات المدربين', limit: 'الحد الأقصى', category_id: 'تصنيف الأسئلة', faq_ids: 'معرّفات الأسئلة', value: 'القيمة', suffix: 'اللاحقة', label: 'التسمية', listing_ids: 'معرّفات البرامج',
        show_form: 'إظهار نموذج التواصل', show_map: 'إظهار الخريطة', show_hours: 'إظهار ساعات العمل', show_social: 'إظهار روابط التواصل',
      },
      values: { left: 'يسار', center: 'وسط', right: 'يمين', primary: 'أساسي', secondary: 'ثانوي', accent: 'مميز', all_public: 'كل العام', selected: 'محدد' },
    },
    media: { upload: 'رفع', replace: 'استبدال', remove: 'إزالة', uploading: 'جارٍ الرفع…', current: 'وسائط #{{id}}', uploaded: 'تم رفع الملف' },
    blog: {
      title: 'المدونة', subtitle: 'مقالات تساعد الأعضاء وتجذب أعضاء جدداً.', new: 'مقال جديد', edit: 'تعديل المقال', empty: 'لا توجد مقالات بعد', emptyText: 'اكتب مقالك الأول.',
      excerpt: 'المقتطف', content: 'المحتوى', cover: 'صورة الغلاف', tags: 'الوسوم', schedule: 'تاريخ النشر', scheduleHelp: 'حدد تاريخاً مستقبلياً مع حالة «مجدول» للنشر تلقائياً.',
      categories: 'التصنيفات', manageTaxonomies: 'التصنيفات والوسوم', newCategory: 'تصنيف جديد', newTag: 'وسم جديد', views: 'المشاهدات', author: 'الكاتب', reading: 'قراءة {{count}} دقيقة', deleteConfirm: 'حذف هذا المقال؟',
    },
    faq: {
      title: 'الأسئلة الشائعة', subtitle: 'أجب عن الأسئلة المتكررة مرة واحدة وفي كل مكان.', new: 'سؤال جديد', edit: 'تعديل السؤال', question: 'السؤال', answer: 'الإجابة', empty: 'لا توجد أسئلة بعد',
      emptyText: 'أضف الأسئلة التي يسمعها فريق الاستقبال يومياً.', categories: 'التصنيفات', newCategory: 'تصنيف جديد', uncategorized: 'غير مصنف', all: 'الكل',
      reorderHint: 'اسحب الأسئلة لتغيير ترتيبها على الموقع.', deleteConfirm: 'حذف هذا السؤال؟', deleteCategory: 'حذف التصنيف',
    },
    messages: {
      title: 'رسائل التواصل', subtitle: 'الرسائل المرسلة من نموذج التواصل في الموقع.', empty: 'لا توجد رسائل', emptyText: 'ستظهر هنا رسائل نموذج التواصل الجديدة.',
      markRead: 'تعليم كمقروءة', markNew: 'تعليم كغير مقروءة', archive: 'أرشفة', unarchive: 'نقل إلى الوارد', reply: 'الرد بالبريد', from: 'من', received: 'تاريخ الاستلام', subject: 'الموضوع', noSubject: '(بدون موضوع)', unread: '{{count}} غير مقروءة',
      deleteConfirm: 'حذف هذه الرسالة؟',
    },
    marketplace: {
      title: 'مراجعة المتجر', subtitle: 'راجع البرامج والتقييمات قبل نشرها للعامة.', listings: 'البرامج', reviews: 'التقييمات', approve: 'قبول', reject: 'رفض',
      reason: 'سبب الرفض', reasonHelp: 'سيتم إبلاغ المدرب به.', approved: 'تم القبول', rejected: 'تم الرفض', coach: 'المدرب', price: 'السعر', sales: 'المبيعات', rating: 'التقييم',
      listing: 'البرنامج', reviewer: 'المقيّم', emptyListings: 'لا توجد برامج للمراجعة', emptyReviews: 'لا توجد تقييمات للمراجعة', disabled: 'وحدة المتجر غير مفعّلة لهذا النادي.',
    },
  },
}

i18n.addResourceBundle('en', 'translation', en, true, false)
i18n.addResourceBundle('ar', 'translation', ar, true, false)
