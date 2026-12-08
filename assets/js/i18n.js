/* =========================================================
   BIG OAK: BILINGUAL LAYER (English / Arabic)
   Adds a language switch to every page and swaps the visible
   copy. English stays the source of truth in the HTML; Arabic
   lives in the dictionary below. Choice is remembered in
   localStorage and can be shared with ?lang=ar.
   ========================================================= */
(function () {
  "use strict";

  var STORAGE_KEY = "oak-lang";

  var DICT = {
    /* ---------- shared navigation, footer and forms ---------- */
    "Oak Presence": "أوك بريزنس",
    "Oak Academy": "أوك أكاديمي",
    "Portfolio": "أعمالنا",
    "Blog": "المدونة",
    "Free Audit": "تدقيق مجاني",
    "Book a free call": "احجز مكالمة مجانية",
    "Call Us": "اتصل بنا",
    "WhatsApp": "واتساب",
    "Home": "الرئيسية",
    "Company": "الشركة",
    "Programs": "البرامج",
    "Contact": "تواصل معنا",
    "Services": "الخدمات",
    "Process": "طريقة العمل",
    "Results": "النتائج",
    "Free Website Calculator": "حاسبة الموقع المجانية",
    "Built to help you grow.": "مصمم ليساعدك على النمو.",
    "© 2026 Big Oak Technologies. All rights reserved.": "© 2026 بيك أوك تكنولوجيز. جميع الحقوق محفوظة.",
    "Websites, SEO, AI marketing, and automatic follow-up that help businesses get more leads, more sales, and grow faster.":
      "مواقع وتحسين محركات البحث وتسويق بالذكاء الاصطناعي ومتابعة تلقائية تساعد الشركات على جذب عملاء أكثر وبيع أكثر ونمو أسرع.",
    "Full name": "الاسم الكامل",
    "Phone number": "رقم الهاتف",
    "Anything else?": "أي تفاصيل أخرى؟",
    "Optional": "اختياري",
    "Jane Doe": "الاسم الكامل",
    "With your country code": "مع رمز الدولة",
    "What do you need?": "ماذا تحتاج؟",
    "A new website": "موقع جديد",
    "A sales funnel": "مسار بيع",
    "Automatic follow-up": "متابعة تلقائية",
    "SEO": "تحسين محركات البحث",
    "Oak Presence (AI + social)": "أوك بريزنس (ذكاء اصطناعي وسوشيال)",
    "Oak Academy (training/certification)": "أوك أكاديمي (تدريب وشهادات)",
    "Not sure yet": "لست متأكدا بعد",
    "Send & Continue on WhatsApp": "أرسل وتابع على واتساب",
    "Thanks! Opening WhatsApp with your details...": "شكرا. نفتح واتساب مع بياناتك...",
    "Let's talk about your business": "لنتحدث عن أعمالك",
    "Get started": "ابدأ الآن",
    "Next step": "الخطوة التالية",

    /* ---------- homepage ---------- */
    "Doha, Qatar": "الدوحة، قطر",
    "The enquiry to booking system for Qatar businesses.": "نظام يحول الاستفسارات إلى حجوزات للشركات في قطر.",
    "We scan your website, price what it loses in riyals, then install the WhatsApp and follow-up system that turns visitors into booked customers.":
      "نفحص موقعك ونحدد بالريال ما يخسره، ثم نركب نظام واتساب ومتابعة يحول الزوار إلى عملاء محجوزين.",
    "Run the free audit": "شغّل التدقيق المجاني",
    "Talk on WhatsApp": "تحدث على واتساب",
    "20 checks": "20 فحصا",
    "60 seconds": "60 ثانية",
    "Priced in QAR": "بالتسعير بالريال",
    "The system, in four moves": "النظام في أربع خطوات",
    "Scan": "افحص",
    "We read the live page and score 23 things a buyer actually feels.": "نقرأ صفحتك المباشرة ونقيّم 23 عنصرا يشعر بها العميل فعليا.",
    "Price": "سعّر",
    "A conversion model turns the leaks into an annual figure in riyals.": "نموذج تحويل يحول الفاقد إلى رقم سنوي بالريال.",
    "Fix": "أصلح",
    "The six changes worth the most money are ranked first.": "نرتب التغييرات الستة الأعلى قيمة أولا.",
    "Operate": "شغّل",
    "WhatsApp routing, follow-up and a monthly number that proves it.": "توجيه واتساب والمتابعة ورقم شهري يثبت النتيجة.",
    "Why Qatar": "لماذا قطر",
    "25,000+": "أكثر من 25,000",
    "private businesses, the majority small and family run.": "شركة خاصة، غالبيتها صغيرة وتديرها عائلات.",
    "97%": "97%",
    "of private enterprises are SMEs, and most still sell through WhatsApp.": "من المنشآت الخاصة صغيرة ومتوسطة، ومعظمها يبيع عبر واتساب.",
    "6%": "6%",
    "annual growth target for the SME share of non-oil GDP in the national strategy.": "هدف النمو السنوي لنصيب الشركات الصغيرة من الناتج غير النفطي.",
    "Sources: QDB and Mastercard SME research, Ministry of Development Planning and Statistics 2020 census, Qatar National Development Strategy 3.":
      "المصادر: دراسات بنك قطر للتنمية وماستركارد، وتعداد 2020 لوزارة التخطيط والإحصاء، واستراتيجية التنمية الوطنية الثالثة.",
    "What we install": "ما نركبه",
    "Four pieces, installed in order, each one measurable.": "أربع قطع، تركب بالترتيب، وكل واحدة قابلة للقياس.",
    "Growth audit": "تدقيق النمو",
    "A live scan of your website with the leaks ranked and priced in riyals.": "فحص مباشر لموقعك مع ترتيب الفاقد وتسعيره بالريال.",
    "Conversion website": "موقع تحويلي",
    "A fast page built around one action: a WhatsApp message or a booked call.": "صفحة سريعة مبنية حول إجراء واحد: رسالة واتساب أو مكالمة محجوزة.",
    "Enquiry routing": "توجيه الاستفسارات",
    "Every form and click lands in WhatsApp within seconds, with the source attached.": "كل نموذج ونقرة تصل إلى واتساب في ثوان، مع مصدرها.",
    "Monthly reporting": "تقرير شهري",
    "One page each month: enquiries, response time, bookings and revenue recovered.": "صفحة واحدة كل شهر: الاستفسارات وزمن الاستجابة والحجوزات والإيراد المستعاد.",
    "How the first 30 days run": "كيف تسير أول 30 يوما",
    "Discover": "اكتشاف",
    "We look at where your traffic comes from and where visitors are dropping off.": "ننظر من أين يأتي زوارك وأين يتوقفون.",
    "Design": "تصميم",
    "Wireframes built around one goal: your next customer action.": "مخططات مبنية حول هدف واحد: إجراء العميل التالي.",
    "Build": "بناء",
    "Hand-built pages with WhatsApp and follow-up wired in from the start.": "صفحات مبنية يدويا مع ربط واتساب والمتابعة من البداية.",
    "Launch": "إطلاق",
    "Go live with tracking so every source of enquiries is measurable.": "إطلاق مع تتبع يجعل كل مصدر للاستفسارات قابلا للقياس.",
    "Grow": "نمو",
    "Ongoing search work and fresh content keep momentum.": "عمل مستمر على البحث ومحتوى جديد يحافظان على الزخم.",
    "Step 1": "الخطوة 1",
    "Step 2": "الخطوة 2",
    "Step 3": "الخطوة 3",
    "Step 4": "الخطوة 4",
    "Step 5": "الخطوة 5",
    "Book a Free Call": "احجز مكالمة مجانية",
    "Live work": "أعمال مباشرة",
    "Real sites, running right now.": "مواقع حقيقية تعمل الآن.",
    "Tap any preview to open the live site.": "اضغط أي معاينة لفتح الموقع الفعلي.",
    "Add this to your business": "أضفه إلى أعمالك",
    "Start with the audit. Decide later.": "ابدأ بالتدقيق. وقرر لاحقا.",
    "The scan is free, takes under a minute and gives you the same ranked fix list we use on paid work.":
      "الفحص مجاني، يستغرق أقل من دقيقة، ويعطيك قائمة الإصلاحات المرتبة نفسها التي نستخدمها في الأعمال المدفوعة.",
    "Two minutes to fill out. We reply on WhatsApp or by phone within one business day.":
      "دقيقتان للتعبئة. نرد على واتساب أو بالهاتف خلال يوم عمل واحد.",
    "View the free audit": "اطلع على التدقيق المجاني",

    /* ---------- audit page ---------- */
    "The Growth Audit": "تدقيق النمو",
    "Your website is losing enquiries.": "موقعك يفقد استفسارات.",
    "Find out where.": "اكتشف أين.",
    "Paste your address and we scan the live page the way a customer experiences it: speed on a phone, whether WhatsApp is one tap away, whether Google can read it. You get a score, the leaks ranked, and the annual revenue at risk in riyals.":
      "الصق عنوان موقعك ونفحص الصفحة المباشرة كما يراها العميل: سرعتها على الهاتف، وهل واتساب على بعد نقرة، وهل يستطيع جوجل قراءتها. تحصل على درجة، وترتيب الفاقد، والإيراد السنوي المعرض للخطر بالريال.",
    "Your website address": "عنوان موقعك",
    "Run my free audit": "شغّل تدقيقي المجاني",
    "What kind of business?": "ما نوع النشاط؟",
    "Clinic / dental / aesthetics": "عيادة / أسنان / تجميل",
    "Restaurant / cafe": "مطعم / مقهى",
    "Real estate": "عقارات",
    "Salon / spa / grooming": "صالون / سبا / عناية",
    "Home & trade services": "خدمات منزلية ومهنية",
    "Retail / boutique": "تجزئة / متجر",
    "Other local business": "نشاط محلي آخر",
    "WhatsApp number": "رقم واتساب",
    "(for your report)": "(لإرسال التقرير)",
    "Business name": "اسم النشاط",
    "(optional)": "(اختياري)",
    "Your name": "اسمك",
    "Send me the report and follow up about my enquiry on WhatsApp or email. No marketing lists, unsubscribe any time.":
      "أرسل لي التقرير وتابع استفساري على واتساب أو البريد. لا قوائم تسويقية، ويمكنك إلغاء الاشتراك في أي وقت.",
    "We read your public page only, nothing is installed on your site. One scan takes about 10 seconds. Your consent is recorded with a timestamp, as Qatar's data protection law requires.":
      "نقرأ صفحتك العامة فقط، ولا نثبت شيئا على موقعك. الفحص يستغرق نحو 10 ثوان، ويتم تسجيل موافقتك بالتاريخ والوقت كما يطلب قانون حماية البيانات في قطر.",
    "yourbusiness.com": "موقعك.قطر",
    "974...": "974...",
    "First name or firm": "اسمك أو اسم الشركة",
    "Al Sadd Dental": "عيادة في السد",
    "100 points, five groups": "100 نقطة في خمس مجموعات",
    "/ 100": "من 100",
    "Conversion paths": "مسارات التحويل",
    "Speed": "السرعة",
    "Search readiness": "الجاهزية للبحث",
    "Mobile experience": "تجربة الهاتف",
    "Trust signals": "إشارات الثقة",
    "run live against your page, then priced in QAR.": "تعمل مباشرة على صفحتك ثم تسعّر بالريال.",
    "Scanning...": "جار المسح...",
    "Result for": "نتيجة لـ",
    "The money": "المال",
    "What these leaks cost you, in riyals": "ما يكلفك هذا الفاقد بالريال",
    "Annual revenue at risk": "إيراد سنوي معرض للخطر",
    "Enquiry rate today": "نسبة الاستفسارات اليوم",
    "Achievable rate": "النسبة الممكنة",
    "visitor → customer": "زائر إلى عميل",
    "after the fixes below": "بعد الإصلاحات أدناه",
    "Fix these first": "أصلح هذه أولا",
    "The six changes that move the most money": "التغييرات الستة الأكثر تأثيرا على المال",
    "Ranked by the points they are holding back, not by how hard they are.": "مرتبة حسب النقاط المفقودة، لا حسب صعوبة التنفيذ.",
    "See all 20 checks": "عرض كل الفحوصات (20)",
    "Send my report on WhatsApp": "أرسل تقريري على واتساب",
    "Open printable report": "افتح التقرير للطباعة",
    "Copy shareable link": "انسخ رابط المشاركة",
    "What happens next": "ما يحدث بعد ذلك",
    "A fixed-scope sprint, then a system that keeps working.": "سبرنت محدد النطاق، ثم نظام يستمر في العمل.",

    /* ---------- presence ---------- */
    "Look sharp,": "ظهور قوي،",
    "everywhere.": "في كل مكان.",
    "Done-for-you content, generated and produced for you, keeps your brand consistent across every platform your customers use.":
      "محتوى بإدارة كاملة، يُنتج لك، يحافظ على اتساق علامتك على كل منصة يستخدمها عملاؤك.",
    "Done-for-you": "بإدارة كاملة",
    "AI + human production": "إنتاج آلي وبشري",
    "Every platform": "كل المنصات",
    "Reputation monitoring": "متابعة السمعة",
    "See What We Create": "شاهد ما ننتجه",
    "The Oak Cre8tive Suite": "حزمة أوك كرييتف",
    "A full content studio, done for you": "استوديو محتوى كامل يعمل نيابة عنك",
    "What we create": "ما ننتجه",
    "Everything your content calendar needs": "كل ما يحتاجه تقويمك",
    "Ready to show up every week?": "جاهز للظهور كل أسبوع؟",
    "Get the Oak Cre8tive Suite": "احصل على حزمة أوك كرييتف",

    /* ---------- portfolio ---------- */
    "Real websites, built and shipped.": "مواقع حقيقية، مبنية وجاهزة.",
    "Tap to view live site": "اضغط لعرض الموقع",
    "Visit site": "زيارة الموقع",
    "Webstore": "متجر إلكتروني",
    "Company Website": "موقع شركة",
    "WhatsApp Order Webstore": "متجر طلبات واتساب",
    "Moving Company Site": "موقع شركة نقل",
    "E-Commerce Webstore": "متجر إلكتروني كامل",
    "Arabic Clothing Webstore": "متجر أزياء عربي",
    "Consulting Company Site": "موقع شركة استشارات",
    "Pet Food Webstore": "متجر طعام حيوانات",
    "Want a site like this for your business?": "تريد موقعا مثل هذا لأعمالك؟",
    "WhatsApp Us Now": "راسلنا على واتساب",

    /* ---------- calculator ---------- */
    "The Revenue Instrument": "مقياس الإيرادات",
    "Is your website costing you": "هل يكلفك موقعك",
    "customers?": "عملاء؟",
    "Run your numbers": "احسب أرقامك",
    "No spam. This just opens your results below.": "لا رسائل مزعجة. تظهر النتائج أدناه.",
    "Work email": "البريد الإلكتروني",
    "Website monthly visits": "زيارات الموقع شهريا",
    "Average sale value": "متوسط قيمة البيع",
    "Current visitor-to-customer rate": "نسبة تحويل الزائر إلى عميل",
    "Leave blank to use the industry average (1.8%).": "اتركه فارغا لاستخدام متوسط القطاع (1.8%).",
    "Show Me My Results": "اعرض النتائج",
    "Your results will appear here once you run the numbers.": "ستظهر نتائجك هنا بعد الحساب.",
    "Extra money you could gain / year": "مال إضافي سنويا",
    "Extra money you could gain / month": "مال إضافي شهريا",
    "Money isn't the only thing to check": "المال ليس الشيء الوحيد الذي يجب فحصه",
    "Open Lighthouse Audit →": "افتح فحص لايتهاوس ←",
    "Check the technical side": "افحص الجانب التقني",

    /* ---------- academy ---------- */
    "Learn the": "تعلم",
    "high-income": "المهارات",
    "digital skills businesses actually pay for.": "الرقمية التي تدفع الشركات مقابلها فعلا.",
    "Join the Waitlist": "انضم لقائمة الانتظار",
    "See the Programs": "شاهد البرامج",
    "Training tracks": "مسارات التدريب",
    "Pick your track, build a real portfolio": "اختر مسارك وابن أعمالا حقيقية",

    /* ---------- blog ---------- */
    "The Oak Journal": "مجلة أوك",
    "Notes on websites, marketing, and growth": "ملاحظات عن المواقع والتسويق والنمو",
    "Read the post →": "اقرأ المقال ←",
    "No posts in this category yet.": "لا مقالات في هذا التصنيف بعد.",

    /* ---------- page titles ---------- */
    "Big Oak Technologies | Digital Systems That Help Your Business Grow":
      "بيك أوك تكنولوجيز | أنظمة رقمية تساعد أعمالك على النمو",
    "Free Growth Audit | Big Oak Technologies": "تدقيق نمو مجاني | بيك أوك تكنولوجيز",
    "Portfolio | Websites We've Built | Big Oak Technologies": "أعمالنا | مواقع بنيناها | بيك أوك تكنولوجيز",
    "Free Website Calculator | Big Oak Technologies": "حاسبة الموقع المجانية | بيك أوك تكنولوجيز",
    "Oak Presence | Done-for-You Content for Your Brand": "أوك بريزنس | محتوى بإدارة كاملة لعلامتك",
    "Oak Academy | Learn High-Income Digital Skills": "أوك أكاديمي | تعلم مهارات رقمية عالية الدخل",
    "Blog | Big Oak Technologies": "المدونة | بيك أوك تكنولوجيز"
  };

  /* ---------- full-site pass: every remaining visible string ---------- */
  Object.assign(DICT, {
    /* shared chrome */
    "Big Oak Technologies": "بيك أوك تكنولوجيز",
    "Open menu": "افتح القائمة",
    "Chat on WhatsApp": "تحدث على واتساب",
    "Call +974 6649 6866": "اتصل 974 6649 6866",
    "Free Website": "موقع مجاني",
    "›": "‹",
    "› Blog": "‹ المدونة",
    "› Free Growth Audit": "‹ تدقيق النمو المجاني",
    "› Free Calculator": "‹ الحاسبة المجانية",
    "› Speed & Conversion": "‹ السرعة والتحويل",
    "Scanning…": "جار المسح…",
    "Send it on WhatsApp →": "أرسله على واتساب ←",
    "Copied": "تم النسخ",
    "Copy shareable link": "انسخ رابط المشاركة",
    "Copy link": "انسخ الرابط",

    /* homepage additions */
    "The market is small, dense and already buying on WhatsApp.": "سوق صغير وكثيف ويشتري بالفعل عبر واتساب.",
    "Free": "مجاني",
    "Follow-up": "متابعة",
    "QAR": "ر.ق",
    "One page": "صفحة واحدة",
    "Five steps. No discovery theatre.": "خمس خطوات. بلا استعراض اكتشاف.",
    "Orders go straight to WhatsApp, with a full online checkout as the fallback.": "الطلبات تذهب مباشرة إلى واتساب، مع دفع كامل عبر الموقع كخيار بديل.",
    "A company site with WhatsApp and click-to-call built into every screen.": "موقع شركة مع واتساب واتصال بنقرة في كل شاشة.",
    "A delivery catalogue that takes the order on WhatsApp in three taps.": "كتالوج توصيل يستقبل الطلب على واتساب بثلاث نقرات.",
    "WhatsApp order webstore": "متجر طلبات واتساب",
    "Qatar moving company site": "موقع شركة نقل قطرية",
    "Pet food webstore": "متجر طعام حيوانات",
    "Beyond the website": "أبعد من الموقع",
    "Two studios, one standard.": "استوديوهان بمعيار واحد.",
    "Content and skills are the next thing every growing business runs out of. Both already live here.": "المحتوى والمهارات هما ما تنفد منه كل شركة نامية. وكلاهما موجود هنا.",
    "Content that keeps you visible": "محتوى يبقيك ظاهرا",
    "Photos, video, UGC and scheduled posting, produced for you every week.": "صور وفيديو ومحتوى من المستخدمين ونشر مجدول، ينتج لك كل أسبوع.",
    "See Oak Presence": "شاهد أوك بريزنس",
    "Skills your team can actually use": "مهارات يستخدمها فريقك فعلا",
    "Design, development and AI tracks taught on real client work.": "مسارات تصميم وتطوير وذكاء اصطناعي تُدرّس على أعمال عملاء حقيقية.",
    "See Oak Academy": "شاهد أوك أكاديمي",
    "Follow us": "تابعنا",
    "Instagram": "إنستغرام",
    "LinkedIn": "لينكدإن",
    "› [Post Title]": "‹ [عنوان المقال]",
    "A phone on a dark desk inside a small content studio": "هاتف على مكتب داكن داخل استوديو محتوى صغير",
    "A student working at a laptop in a dark studio classroom": "طالب يعمل على حاسوب محمول في قاعة تدريب داكنة",

    /* presence */
    "Whether you're a busy founder with no time to create, or an aspiring creator who needs a team behind you, Oak Cre8tive produces everything your brand needs to stay visible, without you touching a camera or an editing timeline.":
      "سواء كنت مؤسسا مشغولا لا يجد وقتا للإنتاج، أو صانع محتوى ناشئا يحتاج فريقا خلفه، ينتج لك أوك كرييتف كل ما تحتاجه علامتك لتبقى ظاهرة، دون أن تلمس كاميرا أو برنامج مونتاج.",
    "Fully done-for-you: we shoot, generate, write, and design it all": "بإدارة كاملة: نصوّر ونولّد ونكتب ونصمم كل شيء",
    "Built for busy founders and aspiring creators alike": "مصمم للمؤسسين المشغولين وللصناع الناشئين على حد سواء",
    "Consistent visual identity tied to your website and brand": "هوية بصرية متسقة مرتبطة بموقعك وعلامتك",
    "Monitoring & alerts so nothing goes unanswered": "مراقبة وتنبيهات حتى لا يبقى شيء دون رد",
    "Content made for your market, in your customers' language": "محتوى لسوقك، بلغة عملائك",
    "One team, one done-for-you suite, covering every format your brand shows up in.": "فريق واحد وحزمة كاملة نيابة عنك، تغطي كل صيغة تظهر بها علامتك.",
    "Images & Graphics": "الصور والتصاميم",
    "Scroll-stopping photography and branded graphics for every platform.": "تصوير يوقف التمرير وتصاميم بهوية علامتك لكل منصة.",
    "Video Production": "إنتاج الفيديو",
    "Short-form and long-form video, shot, edited, and ready to post.": "فيديو قصير وطويل، مصوّر ومحرر وجاهز للنشر.",
    "AI-Generated Video & Images": "فيديو وصور بالذكاء الاصطناعي",
    "On-brand AI content generated fast, for when you need volume without a shoot.": "محتوى بالذكاء الاصطناعي بهوية علامتك وبسرعة، عندما تحتاج حجما كبيرا دون تصوير.",
    "Ebooks": "الكتب الإلكترونية",
    "Full ebooks written, designed, and packaged as a lead magnet or paid product.": "كتب إلكترونية كاملة، مكتوبة ومصممة وجاهزة كأداة جذب أو منتج مدفوع.",
    "Ebook & Product Covers": "أغلفة الكتب والمنتجات",
    "Professional cover design that makes your digital product look premium.": "تصميم أغلفة احترافي يجعل منتجك الرقمي يبدو فاخرا.",
    "Full Course Builds": "بناء الدورات الكاملة",
    "From curriculum outline to filmed lessons to a hosted, sellable course.": "من مخطط المنهج إلى الدروس المصورة إلى دورة مستضافة قابلة للبيع.",
    "UGC": "محتوى المستخدمين",
    "Authentic, creator-style content that doesn't look like an ad.": "محتوى أصيل بأسلوب صناع المحتوى، لا يبدو كإعلان.",
    "Scheduled Posting": "النشر المجدول",
    "Everything published on time across your channels, with monitoring so nothing goes unanswered.": "كل شيء يُنشر في وقته على قنواتك، مع مراقبة حتى لا يبقى شيء دون رد.",
    "Tell us about your brand on WhatsApp and we'll put together a content plan for your channels.": "أخبرنا عن علامتك على واتساب وسنجهز خطة محتوى لقنواتك.",
    "The Oak Presence ring mark": "شعار حلقة أوك بريزنس",

    /* portfolio */
    "A look at live sites we've built for businesses from the Middle East to Africa and beyond: webstores, company pages, and more. Every preview below is the actual, working website.":
      "نظرة على مواقع حية بنيناها لشركات من الشرق الأوسط إلى أفريقيا وما بعدها: متاجر وصفحات شركات وأكثر. كل معاينة أدناه هي الموقع الفعلي العامل.",
    "Tap any preview to open the live site": "اضغط أي معاينة لفتح الموقع الفعلي",
    "Sends orders straight to WhatsApp, with the option to check out fully online too.": "يرسل الطلبات مباشرة إلى واتساب، مع خيار إتمام الشراء بالكامل عبر الموقع.",
    "A simple company website with WhatsApp and phone contact built right in.": "موقع شركة بسيط مع واتساب واتصال هاتفي مدمج.",
    "A full online store built for browsing products and checking out.": "متجر إلكتروني كامل لتصفح المنتجات وإتمام الشراء.",
    "An e-commerce store built for an Arabic clothing brand.": "متجر إلكتروني لعلامة أزياء عربية.",
    "A simple, professional website for a consulting business.": "موقع بسيط واحترافي لشركة استشارات.",
    "Sends orders straight to WhatsApp for a pet food delivery business.": "يرسل الطلبات مباشرة إلى واتساب لشركة توصيل طعام حيوانات.",
    "Message us on WhatsApp and tell us what you're working with, we'll walk you through it.": "راسلنا على واتساب وأخبرنا بما تعمل عليه، وسنرشدك خطوة بخطوة.",

    /* calculator */
    "Enter a few details below and we'll estimate how much money your business could be making with a better website. Instrument-grade precision, zero obligation, thirty seconds.":
      "أدخل بعض التفاصيل وسنقدر المال الذي يمكن أن تحققه أعمالك بموقع أفضل. دقة عالية، دون أي التزام، في ثلاثين ثانية.",
    "Not sure what is leaking?": "لست متأكدا أين الفاقد؟",
    "Scan your live site first, free, 20 checks →": "افحص موقعك المباشر أولا، مجانا، 20 فحصا ←",
    "LEAKING": "فاقد",
    "OPTIMIZED": "محسّن",
    "USD ($)": "دولار ($)",
    "GBP (£)": "جنيه إسترليني (£)",
    "EUR (€)": "يورو (€)",
    "NGN (₦)": "نيرة نيجيرية (₦)",
    "QAR (QR)": "ريال قطري (ر.ق)",
    "AED": "درهم إماراتي",
    "SAR": "ريال سعودي",
    "INR (₹)": "روبية هندية (₹)",
    "CAD (C$)": "دولار كندي (C$)",
    "AUD (A$)": "دولار أسترالي (A$)",
    "KES (KSh)": "شلن كيني (KSh)",
    "ZAR (R)": "راند جنوب أفريقي (R)",
    "What you're likely making now (monthly)": "ما تحققه الآن على الأرجح (شهريا)",
    "What you could be making (monthly)": "ما يمكن أن تحققه (شهريا)",
    "Current rate used": "النسبة الحالية المستخدمة",
    "Target rate (with a better website)": "النسبة المستهدفة (بموقع أفضل)",
    "Send Me These Numbers on WhatsApp": "أرسل لي هذه الأرقام على واتساب",
    "Slow load times and poor mobile performance quietly lose you customers before they even see your offer. Run your current site through Google's own Lighthouse audit for an honest, technical read.":
      "البطء وضعف أداء الهاتف يفقدانك عملاء بهدوء قبل أن يروا عرضك. افحص موقعك الحالي بفحص لايتهاوس من جوجل للحصول على قراءة تقنية صادقة.",
    "Run a free Google Lighthouse audit": "شغّل فحص لايتهاوس المجاني",
    "Google's PageSpeed Insights tool runs a real Lighthouse audit on your live site and scores performance, accessibility, and SEO in about 20 seconds. No signup required.":
      "تشغّل أداة PageSpeed Insights من جوجل فحص لايتهاوس حقيقيا على موقعك وتقيّم الأداء وسهولة الوصول وتحسين محركات البحث في نحو 20 ثانية، دون تسجيل.",
    "Tell us a bit about your business and we'll come back with a short, honest plan, not a generic pitch deck.": "أخبرنا قليلا عن أعمالك وسنعود بخطة قصيرة وصادقة، لا بعرض عام.",
    "An instrument dial illustrating revenue moving from leaking to optimized": "قرص قياس يوضح انتقال الإيراد من الفاقد إلى المحسّن",
    "Currency": "العملة",
    "Enter your email, monthly visits, and average sale value to see your numbers.": "أدخل بريدك والزيارات الشهرية ومتوسط البيع لعرض أرقامك.",

    /* report page */
    "Growth Audit Report | Big Oak Technologies": "تقرير تدقيق النمو | بيك أوك تكنولوجيز",
    "← Run another audit": "← شغّل تدقيقا آخر",
    "Print / save as PDF": "طباعة / حفظ PDF",
    "Loading report…": "جار تحميل التقرير…",
    "No report reference. Run the audit first.": "لا يوجد مرجع للتقرير. شغّل التدقيق أولا.",
    "This report is not available. It may have been created on a deployment without the audit server running.": "هذا التقرير غير متاح. ربما أنشئ على نسخة لا يعمل عليها خادم التدقيق.",

    /* academy */
    "Hands-on training in design and development, taught by the same team that builds for real, paying clients. No filler, no theory-only courses, just the skills that get you hired or get you freelancing.":
      "تدريب عملي في التصميم والتطوير، يقدمه الفريق نفسه الذي ينفذ مشاريع لعملاء يدفعون. لا حشو ولا دورات نظرية فقط، بل المهارات التي توظفك أو تطلق عملك الحر.",
    "Oak": "أوك",
    "Academy": "أكاديمي",
    "Photoshop": "فوتوشوب",
    "Illustrator": "إليستريتور",
    "MERN Stack": "MERN",
    "AI Engineering": "هندسة الذكاء الاصطناعي",
    "Core training tracks": "مسارات التدريب الأساسية",
    "Project-based curriculum": "منهج قائم على المشاريع",
    "Mentor feedback on real work": "ملاحظات من مرشد على عمل حقيقي",
    "Live": "مباشر",
    "Client-project pathway": "مسار مشاريع العملاء",
    "Every program is built around shipping actual work, not just watching lessons. You leave with a portfolio, not just a certificate.":
      "كل برنامج مبني حول تنفيذ عمل فعلي، لا مجرد مشاهدة دروس. تتخرج بمحفظة أعمال، لا بشهادة فقط.",
    "Design Track": "مسار التصميم",
    "Adobe Photoshop": "أدوبي فوتوشوب",
    "Go from opening the app for the first time to editing, compositing, and producing client-ready graphics.":
      "من فتح البرنامج لأول مرة إلى التحرير والتركيب وإنتاج تصاميم جاهزة للعميل.",
    "Photo retouching, compositing & color grading": "تنقيح الصور والتركيب وتصحيح الألوان",
    "Social media & ad creative templates": "قوالب إعلانات ومحتوى لوسائل التواصل",
    "Layers, masks, and non-destructive workflows": "الطبقات والأقنعة وأساليب العمل غير المدمرة",
    "Building a client-ready portfolio piece": "بناء عمل جاهز لمحفظة أعمالك",
    "Format:": "الصيغة:",
    "Live + self-paced": "مباشر + بالوتيرة الذاتية",
    "Level:": "المستوى:",
    "Beginner friendly": "مناسب للمبتدئين",
    "Adobe Illustrator": "أدوبي إليستريتور",
    "Master vector design for logos, brand identity, and illustration work that scales to any size.":
      "أتقن التصميم المتجهي للشعارات وهوية العلامة والأعمال التوضيحية التي تتوسع لأي حجم.",
    "Logo & brand identity design": "تصميم الشعارات وهوية العلامة",
    "Vector illustration & icon systems": "الرسم المتجهي وأنظمة الأيقونات",
    "Typography & layout for print and web": "الخطوط والتنسيق للطباعة والويب",
    "Development Track": "مسار التطوير",
    "MERN Stack Web Development": "تطوير الويب باستخدام MERN",
    "Build full production web applications with MongoDB, Express, React, and Node, the same stack we use for client projects.":
      "ابن تطبيقات ويب كاملة للإنتاج باستخدام MongoDB وExpress وReact وNode، وهي الحزمة نفسها التي نستخدمها في مشاريع العملاء.",
    "React front-ends & component architecture": "واجهات React وبنية المكونات",
    "Node & Express APIs, authentication & routing": "واجهات Node وExpress والمصادقة والتوجيه",
    "MongoDB data modeling": "نمذجة بيانات MongoDB",
    "Deploying a full-stack app to production": "نشر تطبيق متكامل على بيئة الإنتاج",
    "Some coding helpful": "يفضل خلفية برمجية بسيطة",
    "AI Track": "مسار الذكاء الاصطناعي",
    "AI Prompt Engineering": "هندسة أوامر الذكاء الاصطناعي",
    "Learn to get reliable, high-quality output from AI tools for content, code, images, and automation workflows.":
      "تعلم الحصول على نتائج موثوقة وعالية الجودة من أدوات الذكاء الاصطناعي للمحتوى والبرمجة والصور وسير العمل الآلي.",
    "Prompt structure & reliable output patterns": "بنية الأوامر وأنماط النتائج الموثوقة",
    "AI for content, code, and image generation": "الذكاء الاصطناعي للمحتوى والبرمجة وتوليد الصور",
    "Building simple AI-powered automations": "بناء أتمتة بسيطة مدعومة بالذكاء الاصطناعي",
    "Freelancing & consulting with AI skills": "العمل الحر والاستشارات بمهارات الذكاء الاصطناعي",
    "How it works": "كيف يعمل",
    "Enrollment to portfolio, in five steps": "من التسجيل إلى محفظة الأعمال في خمس خطوات",
    "Join the waitlist": "انضم لقائمة الانتظار",
    "Tell us which track you're interested in and where you're starting from.": "أخبرنا بالمسار الذي يهمك ونقطة البداية عندك.",
    "Onboard": "التسجيل",
    "Get your curriculum, tools, and access to your mentor group.": "استلم المنهج والأدوات والانضمام إلى مجموعة المرشد.",
    "Work through real, client-style projects with 1:1 feedback along the way.": "اعمل على مشاريع حقيقية بأسلوب مشاريع العملاء مع ملاحظات فردية خلال الرحلة.",
    "Ship a portfolio": "سلّم محفظة أعمال",
    "Finish with real work you can show, not just a completion certificate.": "اختم بعمل حقيقي تعرضه، لا بشهادة إتمام فقط.",
    "Get placed": "احصل على فرصة عمل",
    "Strong graduates get a direct path into paid Big Oak client work.": "المتميزون يحصلون على مسار مباشر إلى أعمال مدفوعة لدى عملاء بيك أوك.",
    "Join the Oak Academy waitlist": "انضم لقائمة انتظار أوك أكاديمي",
    "Tell us which track you want and we'll reach out on WhatsApp with enrollment details and the next intake date.":
      "أخبرنا بالمسار الذي تريده وسنتواصل معك على واتساب بتفاصيل التسجيل وموعد الدفعة القادمة.",
    "Which track?": "أي مسار؟",
    "Join the Waitlist on WhatsApp": "انضم لقائمة الانتظار على واتساب",
    "Ready to build a real skill?": "جاهز لبناء مهارة حقيقية؟",
    "Message us on WhatsApp with your track of choice and we'll walk you through enrollment.": "راسلنا على واتساب بالمسار الذي تختاره وسنرشدك خلال التسجيل.",
    "The four Oak Academy training tracks arranged around a ring": "مسارات أوك أكاديمي الأربعة مرتبة حول حلقة",

    /* audit page */
    "Free Growth Audit": "تدقيق النمو المجاني",
    "Revenue Calculator": "حاسبة الإيراد",
    "QR 0": "0 ر.ق",
    ", / month": " / شهر",
    "Modelled conservatively: your traffic, your average sale, a 1.8% baseline conversion rate and a 4.5% achievable one, scaled by how far the score is from 100. It is an estimate to argue with, not a promise.":
      "نموذج متحفظ: زياراتك ومتوسط بيعك ونسبة تحويل أساسية 1.8% وأخرى قابلة للتحقيق 4.5%، مع تعديل بحسب بعد الدرجة عن 100. تقدير قابل للنقاش، وليس وعدا.",
    "We do not sell \"a website\". We install the four things a Qatar business actually needs: a page that loads, a WhatsApp path that answers, a follow-up sequence that does not forget, and a monthly number that proves it.":
      "نحن لا نبيع موقعا. نركب الأشياء الأربعة التي تحتاجها شركة قطرية فعلا: صفحة تفتح، ومسار واتساب يرد، وتسلسل متابعة لا ينسى، ورقم شهري يثبت النتيجة.",
    "01 · 21 days": "01 · 21 يوما",
    "Revenue Recovery Sprint": "سبرنت استعادة الإيراد",
    "QR 9,500": "9,500 ر.ق",
    "fixed": "ثابت",
    "Audit findings fixed, in priority order": "إصلاح نتائج التدقيق حسب الأولوية",
    "WhatsApp-first enquiry path with prefilled service message": "مسار استفسار يبدأ من واتساب برسالة خدمة معدة مسبقا",
    "Speed and mobile rebuild of the pages that sell": "إعادة بناء سريعة ومتوافقة مع الهاتف للصفحات التي تبيع",
    "Google Business Profile + LocalBusiness schema": "ملف جوجل التجاري + بيانات LocalBusiness المنظمة",
    "Consent-logged lead capture, bilingual EN/AR": "التقاط العملاء بتسجيل الموافقة، بعربي وإنجليزي",
    "Outcome: measurable lift in enquiries within 30 days of launch.": "النتيجة: ارتفاع قابل للقياس في الاستفسارات خلال 30 يوما من الإطلاق.",
    "02 · monthly": "02 · شهري",
    "Growth Engine": "محرك النمو",
    "QR 2,500": "2,500 ر.ق",
    "/ month": "/ شهر",
    "Hosting, monitoring and speed upkeep": "الاستضافة والمراقبة وصيانة السرعة",
    "Automated WhatsApp + email follow-up on every enquiry": "متابعة تلقائية على واتساب والبريد لكل استفسار",
    "Review requests after each job": "طلب التقييمات بعد كل عمل",
    "Monthly one-page report: visits, enquiries, bookings, cost per lead": "تقرير شهري من صفحة واحدة: الزيارات والاستفسارات والحجوزات وتكلفة العميل المحتمل",
    "8 bilingual social posts produced for you": "8 منشورات ثنائية اللغة تنتج لك",
    "Cancel any month. We keep the numbers honest.": "إلغاء في أي شهر. ونبقي الأرقام صادقة.",
    "03 · growth": "03 · نمو",
    "Local Demand": "الطلب المحلي",
    "QR 6,000": "6,000 ر.ق",
    "Everything in Growth Engine": "كل ما في محرك النمو",
    "Google and Meta/Snap lead campaigns, managed": "حملات العملاء المحتملين على جوجل وميتا وسناب، بإدارة كاملة",
    "Landing pages per service and per area": "صفحات هبوط لكل خدمة ولكل منطقة",
    "Booking, deposits and no-show reminders": "الحجز والعربون وتذكيرات عدم الحضور",
    "Quarterly strategy call with your actual numbers": "مكالمة استراتيجية ربع سنوية بأرقامك الفعلية",
    "For businesses ready to buy demand, not wait for it.": "لشركات مستعدة لشراء الطلب لا انتظاره.",
    "Every engagement starts from the audit you just ran.": "كل تعاون يبدأ من التدقيق الذي شغلته للتو.",
    "No generic proposal. We bring your score, your leaks and your numbers to the first call, and we quote against the gap we can close.":
      "لا عرض عام. نأتي إلى المكالمة الأولى بدرجتك وفاقدك وأرقامك، ونسعر مقابل الفجوة التي نستطيع إغلاقها.",
    "Book a 20-minute walkthrough": "احجز جولة 20 دقيقة",
    "Model the money in the calculator": "احسب المال في الحاسبة",
    "Built for how Qatar buys": "مبني على طريقة الشراء في قطر",
    "WhatsApp first, Arabic and English, QR pricing, and a phone number that a human answers. Not a template imported from another market.":
      "واتساب أولا، عربي وإنجليزي، تسعير بالريال، ورقم هاتف يرد عليه إنسان. لا قالب مستورد من سوق آخر.",
    "Consent on record": "الموافقة مسجلة",
    "Every enquiry stores a timestamped opt-in, because direct marketing without prior consent is prohibited under Qatar's PDPPL (Law 13/2016).":
      "كل استفسار يحفظ موافقة موقوتة، لأن التسويق المباشر دون موافقة مسبقة محظور بموجب قانون حماية البيانات القطرية (القانون 13/2016).",
    "Numbers you can check": "أرقام يمكنك التحقق منها",
    "Visits, enquiries, bookings and cost per lead, in one page, every month. If a channel does not pay for itself, we say so and stop it.":
      "الزيارات والاستفسارات والحجوزات وتكلفة العميل المحتمل في صفحة واحدة كل شهر. وإن لم تغط قناة تكلفتها نقول ذلك ونوقفها.",
    "yourbusiness.qa": "موقعك.قطر",
    "e.g. Al Sadd Dental": "مثال: عيادة السد للأسنان",
    "First name is fine": "الاسم الأول يكفي",
    "What the audit measures": "ما يقيسه التدقيق",

    /* blog */
    "Practical, no-fluff writing on what actually moves traffic, leads, and sales, for businesses in any market.":
      "كتابة عملية بلا حشو عما يحرك الزيارات والعملاء والمبيعات فعلا، لشركات في أي سوق.",
    "Websites, SEO, and follow-up systems that help businesses get more customers.": "مواقع وتحسين محركات بحث وأنظمة متابعة تساعد الشركات على جذب عملاء أكثر.",
    "Why a 1-Second Delay Can Cost You a Third of Your Leads | Big Oak Technologies Blog": "لماذا تكلفك الثانية الواحدة ثلث عملائك المحتملين | مدونة بيك أوك تكنولوجيز",
    "Conversion": "التحويل",
    "Jul 10, 2026": "10 يوليو 2026",
    "6 min read": "قراءة 6 دقائق",
    "Why a 1-Second Delay Can Cost You a Third of Your Leads": "لماذا تكلفك الثانية الواحدة ثلث عملائك المحتملين",
    "Most site owners think about speed as a technical concern: something the developer handles in the background. It isn't. Load time sits directly on top of your revenue, and the drop-off happens faster than most people expect.":
      "معظم أصحاب المواقع ينظرون إلى السرعة كمسألة تقنية يتولاها المطور في الخلفية. وهذا خطأ. زمن التحميل يقع مباشرة على إيرادك، والانسحاب يحدث أسرع مما يتوقع معظم الناس.",
    "A visitor decides whether your business looks credible within the first couple of seconds a page takes to load. If that page stalls, they don't wait around to find out if you're worth it. They hit back and click the next result instead.":
      "يقرر الزائر إن كانت أعمالك موثوقة خلال أول ثانيتين من تحميل الصفحة. وإن تعطلت الصفحة فلن ينتظر ليعرف إن كنت تستحق. سيعود للخلف وينقر النتيجة التالية.",
    "The gap between \"fast enough\" and actually fast": "الفرق بين «سريع بما يكفي» وسريع فعلا",
    "A lot of sites feel fine to their owners because they're testing on office wi-fi, on a desktop, with an already warmed-up browser cache. They load very differently for a first-time visitor on mobile data, and that gap is where leads quietly disappear before a single word of your offer is read.":
      "كثير من المواقع تبدو جيدة لأصحابها لأنهم يختبرونها على شبكة المكتب، على حاسوب، وبذاكرة متصفح ساخنة. لكنها تتحمل بشكل مختلف تماما لزائر جديد على بيانات الهاتف، وهذه الفجوة هي حيث يختفي العملاء المحتملون بهدوء قبل قراءة كلمة واحدة من عرضك.",
    "Heavy JavaScript frameworks loaded for a page that's mostly static text and images": "أطر جافاسكريبت ثقيلة تُحمّل لصفحة معظمها نص وصور ثابتة",
    "Unoptimized images serving desktop-sized files to a phone screen": "صور غير محسنة ترسل ملفات بحجم الحاسوب إلى شاشة هاتف",
    "Render-blocking scripts and fonts that delay the page becoming visible": "سكربتات وخطوط تعيق العرض وتؤخر ظهور الصفحة",
    "Third-party embeds (chat widgets, trackers, fonts) that each add their own round trip": "تضمينات خارجية (أدوات محادثة وتتبعات وخطوط) يضيف كل منها رحلة ذهاب وعودة",
    "Speed isn't a nice-to-have layered on top of design. It's part of the design.": "السرعة ليست إضافة كمالية فوق التصميم. إنها جزء من التصميم.",
    "How we build around this": "كيف نبني على هذا الأساس",
    "Every site we ship is hand-coded in plain HTML, CSS, and vanilla JavaScript, with no framework overhead and no bundle bloat. That's a deliberate choice, not a limitation: it means the page you launch with is close to the fastest version of itself, rather than something we optimize later.":
      "كل موقع نسلمه مكتوب يدويا بـ HTML وCSS وجافاسكريبت خالصة، دون عبء أطر العمل ودون تضخم الحزم. وهذا خيار مقصود لا قيد: يعني أن الصفحة التي تطلقها قريبة من أسرع نسخة ممكنة منها، لا شيئا نحسنه لاحقا.",
    "Check where your own site stands": "اعرف أين يقف موقعك",
    "You don't need to take our word for it. Run your current site through our": "لا تحتاج أن تأخذ كلامنا. افحص موقعك الحالي عبر",
    "free revenue calculator": "حاسبة الإيراد المجانية",
    "to see the business impact, or jump straight to a technical read with a Google Lighthouse audit. Both take under a minute.":
      "لترى الأثر التجاري، أو انتقل مباشرة إلى قراءة تقنية بفحص لايتهاوس. كلاهما يستغرق أقل من دقيقة.",
    "Want this fixed on your site?": "تريد إصلاح هذا في موقعك؟",
    "Get a free growth audit. We'll show you exactly where you're losing leads.": "احصل على تدقيق نمو مجاني. سنريك بالضبط أين تفقد العملاء المحتملين.",
    "Get a Free Audit": "احصل على تدقيق مجاني",
    "Built to convert.": "مبني للتحويل.",

    /* blog template scaffold */
    "[Post Title] | Big Oak Technologies Blog": "[عنوان المقال] | مدونة بيك أوك تكنولوجيز",
    "[Post Title]": "[عنوان المقال]",
    "[Category]": "[التصنيف]",
    "[Mon DD, YYYY]": "[التاريخ]",
    "[X] min read": "قراءة [X] دقائق",
    "[Opening paragraph.]": "[الفقرة الافتتاحية.]",
    "[Subheading]": "[عنوان فرعي]",
    "[Body copy.]": "[نص المقال.]",
    "[Point one]": "[النقطة الأولى]",
    "[Point two]": "[النقطة الثانية]",
    "[Optional pull quote or key takeaway.]": "[اقتباس أو خلاصة اختيارية.]",

    /* admin pipeline */
    "Pipeline | Big Oak Technologies": "خط المبيعات | بيك أوك تكنولوجيز",
    "Revenue pipeline": "خط الإيراد",
    "Open audit tool": "افتح أداة التدقيق",
    "Refresh": "تحديث",
    "Sign in": "تسجيل الدخول",
    "Enter the admin token to see the pipeline. Set": "أدخل رمز الإدارة لعرض خط المبيعات. اضبط",
    "when you start the server; the local demo default is": "عند تشغيل الخادم؛ والقيمة التجريبية المحلية هي",
    "Open pipeline": "افتح خط المبيعات",
    "Latest enquiries": "أحدث الاستفسارات",
    "When": "الوقت",
    "Name": "الاسم",
    "Business": "النشاط",
    "Phone": "الهاتف",
    "Service": "الخدمة",
    "Score": "الدرجة",
    "Annual gap": "الفجوة السنوية",
    "Stage": "المرحلة",
    "No enquiries yet. Run an audit from the audit page to create one.": "لا استفسارات بعد. شغّل تدقيقا من صفحة التدقيق لإنشاء واحد.",
    "Stages drive the follow-up: new → contacted → audit sent → proposal → won or lost. Every row carries a timestamped consent record when the visitor opted in, which is what PDPPL requires before any marketing message.":
      "المراحل تقود المتابعة: جديد ← تم التواصل ← أُرسل التدقيق ← عرض ← ربح أو خسارة. كل صف يحمل سجل موافقة موقوتا عند اختيار الزائر، وهو ما يطلبه قانون حماية البيانات قبل أي رسالة تسويقية.",
    "Weakest sites scanned": "أضعف المواقع المفحوصة",
    "Site": "الموقع",
    "Report": "التقرير",
    "Admin token": "رمز الإدارة"
  });

  var ATTRS = ["placeholder", "aria-label", "title", "alt"];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1 };
  var originals = new WeakMap();
  var lang = "en";
  var applying = false;
  var toggles = [];

  function norm(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function withSpacing(original, translated) {
    var lead = (original.match(/^\s+/) || [""])[0];
    var tail = (original.match(/\s+$/) || [""])[0];
    return lead + translated + tail;
  }

  function shouldSkip(node) {
    var el = node.parentElement;
    if (!el) return true;
    if (SKIP[el.tagName]) return true;
    if (el.closest("[data-i18n-skip]")) return true;
    if (el.closest(".lang-toggle")) return true;
    return false;
  }

  function translateText(node) {
    if (shouldSkip(node)) return;
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    var source = originals.get(node);
    if (!source || !norm(source)) return;

    if (lang === "ar") {
      var hit = DICT[norm(source)];
      if (hit) node.nodeValue = withSpacing(source, hit);
    } else {
      node.nodeValue = source;
    }
  }

  function translateAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.closest("[data-i18n-skip]") || el.classList.contains("lang-toggle")) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var attr = ATTRS[i];
      if (!el.hasAttribute(attr)) continue;
      var store = "data-i18n-" + attr;
      if (!el.hasAttribute(store)) el.setAttribute(store, el.getAttribute(attr));
      var source = el.getAttribute(store);
      if (lang === "ar" && DICT[norm(source)]) el.setAttribute(attr, DICT[norm(source)]);
      else el.setAttribute(attr, source);
    }
  }

  function walk(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) translateText(node);
    if (root.nodeType === 1) translateAttrs(root);
    var els = root.querySelectorAll ? root.querySelectorAll("*") : [];
    for (var i = 0; i < els.length; i++) translateAttrs(els[i]);
  }

  function apply() {
    applying = true;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    var title = norm(document.title);
    if (!document.documentElement.dataset.i18nTitle) document.documentElement.dataset.i18nTitle = title;
    var baseTitle = document.documentElement.dataset.i18nTitle;
    document.title = lang === "ar" && DICT[baseTitle] ? DICT[baseTitle] : baseTitle;

    walk(document.body);
    for (var i = 0; i < toggles.length; i++) {
      var label = toggles[i].querySelector(".lang-label");
      if (label) label.textContent = lang === "ar" ? "English" : "العربية";
      toggles[i].setAttribute("aria-pressed", lang === "ar" ? "true" : "false");
      toggles[i].setAttribute("aria-label", lang === "ar" ? "Switch to English" : "التبديل إلى اللغة العربية");
      toggles[i].setAttribute("data-lang", lang);
    }
    applying = false;
  }

  function setLang(next) {
    lang = next === "ar" ? "ar" : "en";
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    apply();
    /* Widgets built by script (audit results, report rows) redraw themselves. */
    try { document.dispatchEvent(new CustomEvent("oak:lang", { detail: { lang: lang } })); } catch (e) {}
  }

  function makeToggle() {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-toggle lang-toggle-fixed";
    btn.setAttribute("aria-pressed", lang === "ar" ? "true" : "false");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/>' +
      '<path d="M3 12h18"/>' +
      '<path d="M12 3c2.4 2.4 3.6 5.4 3.6 9s-1.2 6.6-3.6 9c-2.4-2.4-3.6-5.4-3.6-9S9.6 5.4 12 3z"/>' +
      '</svg><span class="lang-label"></span>';
    btn.addEventListener("click", function () {
      setLang(lang === "ar" ? "en" : "ar");
    });
    toggles.push(btn);
    return btn;
  }

  /* One switch, attached to the page rather than to a nav that can be hidden
     at some widths, so it stays reachable on every page and screen size. */
  function mountToggle() {
    if (document.querySelector(".lang-toggle")) return;
    document.body.appendChild(makeToggle());
  }

  function boot() {
    var fromUrl = new URLSearchParams(location.search).get("lang");
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    lang = fromUrl === "ar" || (!fromUrl && saved === "ar") ? "ar" : "en";

    mountToggle();
    apply();

    if (window.MutationObserver) {
      var pending = false;
      var observer = new MutationObserver(function () {
        if (applying || pending) return;
        pending = true;
        requestAnimationFrame(function () {
          pending = false;
          if (lang === "ar") {
            applying = true;
            walk(document.body);
            applying = false;
          }
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  window.OakI18n = { setLang: setLang, get lang() { return lang; }, dictionary: DICT };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
