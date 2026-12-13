-- ============================================================================
-- BuraqFlow — Initial Seed Data (Categories, Store Settings, Sample Products)
-- Migration: 002_seed_initial_data.sql
-- ============================================================================
-- Execute after 001_initial_schema.sql.
-- To promote your first admin user after creating them in Supabase Auth:
--   UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@yourdomain.com';
-- ============================================================================

INSERT INTO public.store_settings (
  id,
  store_name,
  telegram_handle,
  support_hours_en,
  support_hours_ar,
  announcement_en,
  announcement_ar,
  announcement_enabled,
  default_currency
)
VALUES (
  'default',
  'BuraqFlow',
  'BURAQFLOW',
  'Daily, 09:00 – 23:00 UTC',
  'يومياً من 09:00 صباحاً حتى 11:00 مساءً بتوقيت UTC',
  'Verified digital subscriptions fulfilled directly through @BURAQFLOW on Telegram.',
  'اشتراكات رقمية موثقة تُسلّم مباشرة عبر تيليجرام الرسمي @BURAQFLOW.',
  true,
  'USD'
)
ON CONFLICT (id) DO NOTHING;

-- Initial 5 Categories
INSERT INTO public.categories (slug, name_en, name_ar, description_en, description_ar, icon_name, display_order, is_active)
VALUES
  (
    'ai-tools',
    'AI Tools',
    'أدوات الذكاء الاصطناعي',
    'Frontier AI assistants, coding copilots, and generative research suites.',
    'مساعدو الذكاء الاصطناعي المتقدمون، أدوات البرمجة الذكية، ومنصات البحث التوليدي.',
    'Cpu',
    1,
    true
  ),
  (
    'design-graphics',
    'Design & Graphics',
    'التصميم والجرافيك',
    'Creative suites, vector design systems, and brand asset subscriptions.',
    'حزم التصميم الإبداعي، أنظمة التصميم المتجهي، واشتراكات الهوية البصرية.',
    'PenTool',
    2,
    true
  ),
  (
    'video-editing',
    'Video Editing',
    'مونتاج الفيديو',
    'Cinema color grading, motion graphics, and cloud rendering subscriptions.',
    'تلوين سينمائي، موشن جرافيك، واشتراكات المونتاج الاحترافي.',
    'Film',
    3,
    true
  ),
  (
    'productivity',
    'Productivity',
    'الإنتاجية',
    'Cloud workspaces, note systems, team collaboration, and automation plans.',
    'مساحات العمل السحابية، إدارة المشاريع، وأدوات الأتمتة للفرق والأفراد.',
    'Layers',
    4,
    true
  ),
  (
    'other-digital-products',
    'Other Digital Products',
    'منتجات رقمية أخرى',
    'Privacy utilities, cloud storage upgrades, and specialized digital licenses.',
    'أدوات الخصوصية، ترقيات التخزين السحابي، وتراخيص رقمية متخصصة.',
    'KeyRound',
    5,
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- Sample Catalog Products (Replace image_url with your Supabase Storage public URLs when live)
WITH cat AS (
  SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
  slug,
  sku,
  name_en,
  name_ar,
  description_en,
  description_ar,
  features_en,
  features_ar,
  price,
  compare_at_price,
  category_id,
  image_url,
  duration,
  duration_options,
  stock_status,
  is_featured,
  is_best_seller,
  is_active,
  popularity_score
)
VALUES
  (
    'chatgpt-plus-private',
    'BF-AI-001',
    'ChatGPT Plus Private Access',
    'اشتراك ChatGPT Plus خاص',
    'Full priority access to frontier reasoning models, deep research, image creation, and file analysis on a dedicated account.',
    'وصول كامل وخاص لأحدث نماذج الذكاء الاصطناعي، البحث العميق، توليد الصور، وتحليل الملفات على حساب مخصص.',
    '["Priority access during peak hours", "Advanced data & document analysis", "Dedicated account credentials", "Full warranty for subscription period"]'::jsonb,
    '["أولوية الوصول في أوقات الذروة", "تحليل متقدم للبيانات والمستندات", "بيانات دخول لحساب مخصص", "ضمان كامل طوال مدة الاشتراك"]'::jsonb,
    14.00,
    20.00,
    (SELECT id FROM cat WHERE slug = 'ai-tools'),
    '',
    '1 Month',
    '[{"label_en": "1 Month", "label_ar": "شهر واحد", "price": 14.00, "compare_at_price": 20.00}, {"label_en": "3 Months", "label_ar": "3 أشهر", "price": 39.00, "compare_at_price": 60.00}]'::jsonb,
    'in_stock',
    true,
    true,
    true,
    98
  ),
  (
    'adobe-creative-cloud-all-apps',
    'BF-DS-001',
    'Adobe Creative Cloud All Apps',
    'حزمة Adobe Creative Cloud الكاملة',
    'Official activation across Photoshop, Illustrator, After Effects, Premiere Pro, and 20+ desktop and cloud applications with 100GB storage.',
    'تفعيل رسمي يشمل فوتوشوب وإليستريتور وأفتر إفكتس وبريمير برو وأكثر من 20 تطبيقاً مع مساحة 100 جيجابايت.',
    '["20+ Creative Cloud desktop & mobile apps", "Activated directly on your personal email", "100 GB cloud storage & Adobe Fonts", "Supports Windows & macOS"]'::jsonb,
    '["أكثر من 20 تطبيقاً لسطح المكتب والجوال", "تفعيل مباشر على بريدك الإلكتروني الشخصي", "مساحة سحابية 100 جيجابايت وخطوط أدوبي", "يدعم أنظمة Windows و macOS"]'::jsonb,
    18.00,
    59.99,
    (SELECT id FROM cat WHERE slug = 'design-graphics'),
    '',
    '3 Months',
    '[{"label_en": "1 Month", "label_ar": "شهر واحد", "price": 8.00, "compare_at_price": 59.99}, {"label_en": "3 Months", "label_ar": "3 أشهر", "price": 18.00, "compare_at_price": 179.97}, {"label_en": "12 Months", "label_ar": "12 شهراً", "price": 58.00, "compare_at_price": 659.88}]'::jsonb,
    'in_stock',
    true,
    true,
    true,
    95
  ),
  (
    'capcut-pro-creator',
    'BF-VD-001',
    'CapCut Pro Creator Plan',
    'اشتراك CapCut Pro للمبدعين',
    'Unlock 4K export, AI auto-captions, commercial effects library, background removal, and cloud project sync across devices.',
    'افتح التصدير بدقة 4K، الترجمة التلقائية بالذكاء الاصطناعي، مكتبة المؤثرات الاحترافية، ومزامنة المشاريع السحابية.',
    '["Watermark-free 4K 60fps exports", "Full Pro effects, LUTs & transitions", "AI captions & voice isolation", "Desktop, Web & Mobile sync"]'::jsonb,
    '["تصدير بدقة 4K 60fps بدون علامة مائية", "مكتبة المؤثرات والانتقالات الاحترافية الكاملة", "ترجمة تلقائية وعزل صوت بالذكاء الاصطناعي", "مزامنة بين سطح المكتب والويب والجوال"]'::jsonb,
    7.50,
    12.99,
    (SELECT id FROM cat WHERE slug = 'video-editing'),
    '',
    '1 Month',
    '[{"label_en": "1 Month", "label_ar": "شهر واحد", "price": 7.50, "compare_at_price": 12.99}, {"label_en": "6 Months", "label_ar": "6 أشهر", "price": 36.00, "compare_at_price": 74.99}, {"label_en": "12 Months", "label_ar": "12 شهراً", "price": 64.00, "compare_at_price": 149.99}]'::jsonb,
    'in_stock',
    true,
    true,
    true,
    91
  ),
  (
    'notion-plus-ai-workspace',
    'BF-PR-001',
    'Notion Plus + AI Workspace',
    'اشتراك Notion Plus مع الذكاء الاصطناعي',
    'Unlimited collaborative blocks, file uploads, 30-day version history, and integrated workspace AI for structured documentation.',
    'مساحة عمل متكاملة بلا حدود للعناصر والملفات مع سجل التعديلات ومساعد الذكاء الاصطناعي المدمج لتنظيم الفرق والمشاريع.',
    '["Unlimited blocks & file uploads", "Integrated AI writing & Q&A assistant", "30-day page version history", "Custom domain & guest collaboration"]'::jsonb,
    '["عناصر ورفع ملفات بلا حدود", "مساعد ذكاء اصطناعي مدمج للكتابة والبحث", "سجل تعديلات للصفحات لمدة 30 يوماً", "نطاق مخصص وتعاون مع الضيوف"]'::jsonb,
    29.00,
    96.00,
    (SELECT id FROM cat WHERE slug = 'productivity'),
    '',
    '12 Months',
    '[{"label_en": "6 Months", "label_ar": "6 أشهر", "price": 17.00, "compare_at_price": 48.00}, {"label_en": "12 Months", "label_ar": "12 شهراً", "price": 29.00, "compare_at_price": 96.00}]'::jsonb,
    'in_stock',
    false,
    true,
    true,
    84
  ),
  (
    'google-one-2tb-upgrade',
    'BF-OT-001',
    'Cloud Storage 2TB Personal Upgrade',
    'ترقية التخزين السحابي 2 تيرابايت',
    'Expand your personal cloud storage across Drive, Photos, and Mail with seamless private family-safe upgrade activation.',
    'وسّع مساحتك السحابية الشخصية للملفات والصور والبريد الإلكتروني بتفعيل آمن ومباشر على حسابك الشخصي.',
    '["2 TB high-speed cloud storage", "Activated directly on your own account", "Private storage — no shared file visibility", "Full term warranty & renewal reminders"]'::jsonb,
    '["مساحة تخزين سحابي فائقة السرعة 2 تيرابايت", "تفعيل مباشر على حسابك الشخصي", "خصوصية كاملة لملفاتك دون مشاركة", "ضمان طوال المدة وتذكير قبل التجديد"]'::jsonb,
    24.00,
    99.99,
    (SELECT id FROM cat WHERE slug = 'other-digital-products'),
    '',
    '12 Months',
    '[{"label_en": "12 Months", "label_ar": "12 شهراً", "price": 24.00, "compare_at_price": 99.99}]'::jsonb,
    'limited',
    true,
    false,
    true,
    79
  )
ON CONFLICT (slug) DO NOTHING;
