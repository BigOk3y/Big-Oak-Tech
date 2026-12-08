/* =========================================================
   BIG OAK: ARABIC FOR THE GROWTH AUDIT RESULTS
   The scanner answers in English: label, measured detail and
   fix for each check id. This module maps those ids to Arabic
   and rebuilds the measured sentence from the numbers, so a
   result screen reads in one language instead of two.
   ========================================================= */
(function () {
  "use strict";

  function isAr() {
    if (window.OakI18n && typeof window.OakI18n.lang === "string") return window.OakI18n.lang === "ar";
    var fromUrl = new URLSearchParams(location.search).get("lang");
    if (fromUrl === "ar") return true;
    if (fromUrl === "en") return false;
    try {
      if (localStorage.getItem("oak-lang") === "ar") return true;
    } catch (e) {}
    return false;
  }

  function t(en, ar) {
    return isAr() ? ar : en;
  }

  var GROUPS = {
    Conversion: "التحويل",
    Speed: "السرعة",
    Search: "البحث",
    Mobile: "الهاتف",
    Trust: "الثقة"
  };

  var CHECKS = {
    ttfb: {
      label: "زمن استجابة الخادم",
      fix: "انتقل إلى استضافة ثابتة سريعة أو حافة CDN. كل ثانية إضافية في التحميل تكلف نحو 7% من التحويلات.",
      detail: function (m) {
        return (m.ttfbMs || 0) + " مللي ثانية حتى أول بايت.";
      }
    },
    weight: {
      label: "وزن الصفحة",
      fix: "اضغط الصور إلى WebP، واحذف السكربتات غير المستخدمة، وارسل ورقة أنماط واحدة بدل كومة إضافات.",
      detail: function (m) {
        return Math.round((m.htmlBytes || 0) / 1024) + " كيلوبايت من HTML.";
      }
    },
    scripts: {
      label: "عدد السكربتات الخارجية",
      fix: "كل سكربت خارجي هو انقطاع شركة أخرى في صفحتك الرئيسية. احذف كل ما لا ينتج استفسارا أو بيعا.",
      detail: function (m) {
        return (m.scripts || 0) + " وسم سكربت.";
      }
    },
    compression: {
      label: "الضغط والتخزين المؤقت",
      fix: "فعّل Brotli أو gzip وأعط الملفات الثابتة عمر تخزين طويلا. عادة إعداد استضافة لا إعادة بناء.",
      detail: function (m, c) {
        if (c.status === "pass") return "الضغط مفعّل.";
        if (c.status === "fail") return "الخادم لا يضغط الصفحة.";
        return "الضغط أو التخزين المؤقت غير مكتمل.";
      }
    },
    viewport: {
      label: "عرض الهاتف",
      fix: "معظم زيارات قطر هاتف على بيانات الهاتف. بدون وسم viewport تظهر الصفحة مصغرة وغير قابلة للاستخدام.",
      detail: function (m, c) {
        return c.status === "pass" ? "معلن عبر width=device-width." : "لا يوجد وسم viewport للهاتف.";
      }
    },
    responsive: {
      label: "صور متجاوبة",
      fix: "أرسل صورا أصغر للهواتف. إنها أكبر مكسب سرعة على الهاتف لمعظم المواقع المحلية.",
      detail: function (m, c) {
        return c.status === "pass" ? "يستخدم srcset أو picture." : "حجم صورة واحد لكل الشاشات.";
      }
    },
    tap: {
      label: "تواصل بنقرة واحدة",
      fix: "ضع زر واتساب واتصال في شريط ثابت أسفل شاشة الهاتف. في قطر هذا هو نقطة البيع.",
      detail: function (m) {
        if (m.hasWhatsapp) return "يوجد مسار واتساب.";
        if (m.hasPhone) return "يوجد رابط اتصال مباشر.";
        return "لا يوجد رابط تواصل بنقرة واحدة.";
      }
    },
    whatsapp: {
      label: "مسار استفسار واتساب",
      fix: "واتساب هو طريقة الشراء في قطر. أضف رابطا مباشرا مع اسم الخدمة ليكون نص الرسالة جاهزا.",
      detail: function (m, c) {
        return c.status === "pass" ? "وجدنا رابط واتساب أو تضمينا له." : "لا يوجد مسار واتساب.";
      }
    },
    form: {
      label: "نموذج استفسار",
      fix: "ثلاثة حقول كحد أقصى: الاسم والهاتف وما يحتاجه. كل حقل إضافي يكلفك نحو 10% من الإرسالات.",
      detail: function (m, c) {
        return c.status === "pass" ? "يوجد عنصر نموذج في الصفحة." : "لا يوجد نموذج استفسار.";
      }
    },
    phone: {
      label: "اتصال مباشر",
      fix: "المشترون الأكبر سنا ما زالوا يتصلون. اجعل الرقم رابط tel وضعه في ترويسة الصفحة.",
      detail: function (m, c) {
        return c.status === "pass" ? "يوجد رقم هاتف أو رابط tel." : "لا يوجد رقم هاتف في الصفحة.";
      }
    },
    h1: {
      label: "وعد الصفحة الواضح",
      fix: "جملة واحدة تقول ماذا تفعل ولمن وأين. ليست اسم الشركة.",
      detail: function (m, c) {
        return c.status === "pass" ? "يوجد عنوان H1." : "لا يوجد عنوان H1 في الصفحة.";
      }
    },
    cta: {
      label: "دعوات الإجراء",
      fix: "سمِّ الخطوة التالية في كل زر. احجز موعدا اليوم أفضل من إرسال.",
      detail: function () {
        return "وجدنا لغة إجراء في نص الصفحة.";
      }
    },
    https: {
      label: "HTTPS",
      fix: "المتصفحات تعلم HTTP العادي بأنه غير آمن. هذا وحده يقتل الاستفسارات.",
      detail: function (m, c) {
        return c.status === "pass" ? "يقدم الموقع عبر HTTPS." : "الموقع لا يقدم عبر HTTPS.";
      }
    },
    schema: {
      label: "بيانات منظمة لجوجل",
      fix: "أضف بيانات LocalBusiness مع العنوان والهاتف وساعات العمل ونطاق السعر ليظهرك جوجل في نتائج الخريطة.",
      detail: function (m, c) {
        if (c.status !== "pass") return "لا توجد بيانات JSON-LD.";
        var found = String(c.detail || "").match(/\(([^)]+)\)/);
        return found ? "وُجد JSON-LD (" + found[1] + ")." : "وُجد JSON-LD.";
      }
    },
    og: {
      label: "صورة معاينة الرابط",
      fix: "معظم روابطك تشارك داخل واتساب. بدون صورة تبدو المعاينة كرسالة مزعجة.",
      detail: function (m, c) {
        return c.status === "pass" ? "og:image موجود." : "لا يوجد og:image.";
      }
    },
    contact: {
      label: "عنوان وتواصل ظاهر",
      fix: "المشتري القطري يتحقق أنك مكان حقيقي. ضع المنطقة والمبنى والساعات في تذييل الصفحة.",
      detail: function () {
        return "تم فحص رقم الهاتف والعنوان الفعلي في نص الصفحة.";
      }
    },
    title: {
      label: "عنوان الصفحة",
      fix: "اكتب الخدمة والمنطقة: عيادة أسنان في السد، الدوحة | مواعيد في نفس اليوم.",
      detail: function (m, c) {
        var title = String(m.title || "");
        if (!title) return "لا يوجد وسم عنوان للصفحة.";
        return "عدد الأحرف " + title.length + ': "' + title.slice(0, 90) + '"';
      }
    },
    desc: {
      label: "وصف ميتا",
      fix: "هذا نص الإعلان الذي يعرضه جوجل مجانا. اجعله عرضا لا ملخصا.",
      detail: function (m, c) {
        var desc = String(m.description || "");
        return desc ? "عدد الأحرف " + desc.length + "." : "لا يوجد وصف ميتا.";
      }
    },
    lang: {
      label: "لغة معلنة",
      fix: "أعلن lang وقدم نسخة عربية. حركة البحث العربية في الدوحة أقل خدمة وأرخص كسبا.",
      detail: function (m) {
        return m.hasArabic ? "تم رصد محتوى عربي." : "لا يوجد وسم lang على عنصر html.";
      }
    },
    canonical: {
      label: "وسم canonical",
      fix: "يمنع النسخ المكررة من الصفحة من تقسيم ترتيبك.",
      detail: function (m, c) {
        return c.status === "pass" ? "وسم canonical موجود." : "لا يوجد وسم canonical.";
      }
    }
  };

  function verdict(score) {
    if (score >= 85) return t("Strong, little money leaking", "قوي، والمال الذي يهرب منه قليل");
    if (score >= 70) return t("Good, with gaps worth money", "جيد، مع فجوات تساوي مالا");
    if (score >= 55) return t("Leaking enquiries", "يسرّب الاستفسارات");
    if (score >= 40) return t("Losing customers quietly", "يفقد عملاء بهدوء");
    return t("Costing you money every day", "يكلفك مالا كل يوم");
  }

  var ERRORS = [
    [/^You have run several audits in a row/i, "شغّلت عدة تدقيقات متتالية. راسلنا على واتساب ونرسل لك التقرير الكامل."],
    [/^Only http and https addresses can be audited/i, "يمكن تدقيق عناوين http وhttps فقط."],
    [/^That address is not a public website/i, "هذا العنوان ليس موقعا عاما."],
    [/^Enter a website address to audit/i, "أدخل عنوان موقع لتدقيقه."],
    [/^Only standard web ports can be audited/i, "يمكن تدقيق المنافذ القياسية فقط."],
    [/^That does not look like a website address/i, "هذا لا يبدو عنوان موقع."],
    [/^That site redirected somewhere that cannot be read/i, "ذلك الموقع يحوّل إلى عنوان لا يمكن قراءته."],
    [/^The audit could not be completed/i, "لم يكتمل التدقيق. تحقق من العنوان وحاول مرة أخرى."],
    [/^The site took longer than 15 seconds to answer/i, "الموقع استغرق أكثر من 15 ثانية للرد."],
    [/^Invalid request/i, "طلب غير صالح."],
    [/^Report not found/i, "التقرير غير موجود."],
    [/^Unauthorised/i, "غير مصرح بالدخول."],
    [/^Too many submissions/i, "محاولات كثيرة في وقت قصير. راسلنا على واتساب."],
    [/^A phone number or email is required/i, "رقم الهاتف أو البريد مطلوب."]
  ];

  /** Server errors are English strings; known ones are shown in Arabic. */
  function error(msg) {
    var s = String(msg || "");
    if (!isAr()) return s;
    var missing = s.match(/^Could not find (.+)\. Check the address and try again\.$/i);
    if (missing) return "لم نجد " + missing[1] + ". تحقق من العنوان وحاول مرة أخرى.";
    var reach = s.match(/^Could not reach (.+)\./i);
    if (reach) {
      return /15 seconds/i.test(s)
        ? "تعذر الوصول إلى " + reach[1] + ". الموقع استغرق أكثر من 15 ثانية للرد."
        : "تعذر الوصول إلى " + reach[1] + ". تحقق من العنوان وحاول مرة أخرى.";
    }
    for (var i = 0; i < ERRORS.length; i++) {
      if (ERRORS[i][0].test(s)) return ERRORS[i][1];
    }
    return s;
  }

  /** Swaps the three English strings of one check for their Arabic set. */
  function check(c, audit) {
    if (!isAr()) return { label: c.label, detail: c.detail, fix: c.fix };
    var ar = CHECKS[c.id];
    if (!ar) return { label: c.label, detail: c.detail, fix: c.fix };
    var m = (audit && audit.metrics) || {};
    var detail = "";
    try {
      detail = typeof ar.detail === "function" ? ar.detail(m, c) : ar.detail || "";
    } catch (e) {
      detail = "";
    }
    return {
      label: ar.label || c.label,
      detail: detail || c.detail,
      fix: ar.fix || c.fix
    };
  }

  function group(name) {
    return isAr() ? GROUPS[name] || name : name;
  }

  /** The printable report has no language switch, so it sets direction itself. */
  function applyDirection() {
    if (!isAr()) return;
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
  }

  window.OakAuditText = {
    isAr: isAr,
    t: t,
    group: group,
    check: check,
    verdict: verdict,
    error: error,
    applyDirection: applyDirection,
    dict: CHECKS
  };

  applyDirection();
})();
