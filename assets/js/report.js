// ============================================================
// Printable audit report, reads /api/report/:slug
// Uses the same Arabic strings as the on-screen results.
// ============================================================

(function () {
  var sheet = document.getElementById('reportSheet');
  var A = window.OakAuditText || null;
  var slug = new URLSearchParams(location.search).get('r');
  var printBtn = document.getElementById('printBtn');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
  if (A && A.applyDirection) A.applyDirection();

  function isAr() { return !!(A && A.isAr && A.isAr()); }
  function t(en, ar) { return isAr() ? ar : en; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    var value = Math.round(n || 0).toLocaleString('en-US');
    return isAr() ? value + ' ر.ق' : 'QR ' + value;
  }
  function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }

  if (!slug) {
    sheet.innerHTML = '<p class="report-loading">' +
      esc(t('No report reference. Run the audit first.', 'لا يوجد مرجع للتقرير. شغّل التدقيق أولا.')) + '</p>';
    return;
  }

  fetch('/api/report/' + encodeURIComponent(slug))
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.ok) throw new Error('not found');
      render(data);
    })
    .catch(function () {
      sheet.innerHTML = '<p class="report-loading">' + esc(t(
        'This report is not available. It may have been created on a deployment without the audit server running.',
        'هذا التقرير غير متاح. ربما أنشئ على نسخة لا يعمل عليها خادم التدقيق.'
      )) + '</p>';
    });

  function render(rec) {
    var a = rec.audit, rev = rec.revenue;
    var groups = ['Speed', 'Mobile', 'Conversion', 'Trust', 'Search'];
    var byGroup = {};
    a.checks.forEach(function (c) {
      byGroup[c.group] = byGroup[c.group] || { earned: 0, total: 0 };
      byGroup[c.group].earned += c.weight - c.value;
      byGroup[c.group].total += c.weight;
    });
    var date = new Date(a.fetchedAt || rec.createdAt).toLocaleDateString(isAr() ? 'ar' : 'en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    var groupRows = groups.map(function (g) {
      var d = byGroup[g] || { earned: 0, total: 1 };
      return '<tr><td><b>' + esc(A ? A.group(g) : g) + '</b></td><td dir="ltr">' + Math.round(d.earned) + ' / ' + d.total +
        '</td><td class="tight">' + pct(d.earned, d.total) + '%</td></tr>';
    }).join('');

    var checkRows = a.checks.map(function (c) {
      var x = A ? A.check(c, a) : c;
      return '<tr>' +
        '<td class="tight"><span class="rep-dot ' + c.status + '"></span>' + esc(A ? A.group(c.group) : c.group) + '</td>' +
        '<td><b>' + esc(x.label) + '</b><br><span style="color:#6E625A">' + esc(x.detail) + '</span></td>' +
        '<td class="tight" dir="ltr">' + (c.weight - c.value) + '/' + c.weight + '</td>' +
      '</tr>';
    }).join('');

    var winRows = a.quickWins.map(function (c) {
      var x = A ? A.check(c, a) : c;
      return '<div class="rep-win"><div><h4>' + esc(x.label) + '</h4>' +
        '<p>' + esc(x.detail) + '</p>' +
        '<p class="fix"><b>' + esc(t('Fix:', 'الإصلاح:')) + '</b> ' + esc(x.fix) + '</p></div></div>';
    }).join('');

    sheet.innerHTML =
      '<div class="rep-head">' +
        '<div class="rep-brand"><img src="assets/img/logo-black.svg" alt="Big Oak Technologies">' +
        '<span>' + esc(t('Growth Audit · Doha, Qatar', 'تدقيق النمو · الدوحة، قطر')) + '</span></div>' +
        '<div class="rep-meta"><b>' + esc(date) + '</b>' + esc(t('Report', 'تقرير')) + ' ' + esc(rec.slug) +
          '<br>+974 6649 6866<br>hello@bigoaktechnologies.com</div>' +
      '</div>' +

      '<div class="rep-title">' +
        '<span class="kicker">' + esc(t('Website growth audit', 'تدقيق نمو الموقع')) + '</span>' +
        '<h1 dir="ltr" style="text-align:' + (isAr() ? 'right' : 'left') + '">' +
          esc(a.finalUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</h1>' +
        '<p>' + t(
          a.checks.length + ' checks against the live page: speed, mobile, conversion paths, trust and search readiness.',
          a.checks.length + ' فحصا على الصفحة المباشرة: السرعة والهاتف ومسارات التحويل والثقة والجاهزية للبحث.'
        ) + '</p>' +
      '</div>' +

      '<div class="rep-scoreband">' +
        '<div class="rep-score"><b>' + a.score + '</b><span>' + esc(t('out of 100', 'من 100')) + '</span>' +
          '<em>' + esc(t('Grade ', 'التقدير ')) + esc(a.grade) + '</em></div>' +
        '<div class="rep-money">' +
          '<div><span>' + esc(t('Annual revenue at risk', 'إيراد سنوي معرض للخطر')) + '</span><b>' + money(rev.annualGap) + '</b></div>' +
          '<div><span>' + esc(t('Monthly', 'شهريا')) + '</span><b>' + money(rev.monthlyGap) + '</b></div>' +
          '<div><span>' + esc(t('Conversion today → target', 'نسبة التحويل: اليوم والمستهدف')) + '</span><b dir="ltr">' +
            rev.currentRate + '% / ' + rev.targetRate + '%</b></div>' +
        '</div>' +
      '</div>' +

      '<h2 class="rep-h2">' + esc(t('Where the score is lost', 'أين تُفقد الدرجة')) + '</h2>' +
      '<table class="rep-table"><thead><tr><th>' + esc(t('Area', 'المجال')) + '</th><th>' + esc(t('Points', 'النقاط')) +
        '</th><th>' + esc(t('Score', 'الدرجة')) + '</th></tr></thead><tbody>' +
        groupRows + '</tbody></table>' +

      '<h2 class="rep-h2">' + esc(t('Fix these first', 'أصلح هذه أولا')) + '</h2>' +
      '<div class="rep-wins">' + winRows + '</div>' +

      '<h2 class="rep-h2">' + esc(t('All checks', 'كل الفحوصات')) + '</h2>' +
      '<table class="rep-table"><thead><tr><th>' + esc(t('Area', 'المجال')) + '</th><th>' + esc(t('Check', 'الفحص')) +
        '</th><th>' + esc(t('Pts', 'نقاط')) + '</th></tr></thead><tbody>' +
        checkRows + '</tbody></table>' +

      '<h2 class="rep-h2">' + esc(t('The route back', 'طريق العودة')) + '</h2>' +
      '<div class="rep-two">' +
        '<div class="rep-box"><h4>' + esc(t('Revenue Recovery Sprint', 'سبرنت استعادة الإيراد')) + '</h4>' +
          '<p class="price">' + esc(t('QR 9,500 · 21 days', '9,500 ر.ق · 21 يوما')) + '</p>' +
          '<ul>' +
            '<li>' + esc(t('Every fix above, done in priority order', 'كل إصلاح أعلاه، حسب الأولوية')) + '</li>' +
            '<li>' + esc(t('WhatsApp-first enquiry path', 'مسار استفسار يبدأ من واتساب')) + '</li>' +
            '<li>' + esc(t('Speed and mobile rebuild of the selling pages', 'إعادة بناء سريعة ومتوافقة مع الهاتف للصفحات التي تبيع')) + '</li>' +
            '<li>' + esc(t('Google Business Profile + schema', 'ملف جوجل التجاري + البيانات المنظمة')) + '</li>' +
            '<li>' + esc(t('Bilingual, consent-logged lead capture', 'التقاط العملاء بعربي وإنجليزي مع تسجيل الموافقة')) + '</li>' +
          '</ul></div>' +
        '<div class="rep-box"><h4>' + esc(t('Growth Engine', 'محرك النمو')) + '</h4>' +
          '<p class="price">' + esc(t('QR 2,500 / month', '2,500 ر.ق / شهر')) + '</p>' +
          '<ul>' +
            '<li>' + esc(t('Hosting, monitoring, speed upkeep', 'الاستضافة والمراقبة وصيانة السرعة')) + '</li>' +
            '<li>' + esc(t('Automatic WhatsApp and email follow-up', 'متابعة تلقائية على واتساب والبريد')) + '</li>' +
            '<li>' + esc(t('Review requests after each job', 'طلب التقييمات بعد كل عمل')) + '</li>' +
            '<li>' + esc(t('One-page monthly report you can verify', 'تقرير شهري من صفحة واحدة يمكنك التحقق منه')) + '</li>' +
            '<li>' + esc(t('8 bilingual posts, produced', '8 منشورات ثنائية اللغة تنتج لك')) + '</li>' +
          '</ul></div>' +
      '</div>' +

      '<p class="rep-note">' + esc(t(
        'The revenue figure is a model, not a promise. It uses ' + rev.visits.toLocaleString('en-US') +
          ' monthly visits, an average sale of ' + money(rev.avgSale) + ', a ' + rev.currentRate +
          '% baseline and a ' + rev.targetRate + '% achievable conversion rate, scaled by the distance between the score and 100 (' +
          Math.round(rev.leakFactor * 100) + '% of the theoretical gap). Your own analytics will refine it.',
        'رقم الإيراد نموذج لا وعد. يستخدم ' + rev.visits.toLocaleString('en-US') +
          ' زيارة شهريا ومتوسط بيع ' + money(rev.avgSale) + '، ونسبة تحويل أساسية ' + rev.currentRate +
          '% وأخرى قابلة للتحقيق ' + rev.targetRate + '%، مع تعديل بحسب بعد الدرجة عن 100 (' +
          Math.round(rev.leakFactor * 100) + '% من الفجوة النظرية). تحليلاتك الخاصة ستدققه.'
      )) + '</p>' +

      '<div class="rep-foot">' +
        '<div><b>Big Oak Technologies</b><br>' +
          esc(t('Websites, follow-up and local demand for Qatar business.', 'مواقع ومتابعة وطلب محلي للشركات في قطر.')) + '</div>' +
        '<div class="rep-foot-right" dir="ltr">wa.me/97466496866<br>bigoaktechnologies.com</div>' +
      '</div>';
  }
})();
