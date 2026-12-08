// ============================================================
// GROWTH AUDIT, front end
// Talks to /api/audit. If the site is hosted statically (no server),
// it degrades to a WhatsApp handoff instead of breaking.
// Every string the scanner returns goes through OakAuditText, so an
// Arabic visitor reads the whole result in Arabic.
// ============================================================

(function () {
  var form = document.getElementById('auditForm');
  if (!form) return;

  var A = window.OakAuditText || null;

  function isAr() { return !!(A && A.isAr && A.isAr()); }
  function t(en, ar) { return isAr() ? ar : en; }

  var statusEl = document.getElementById('auditStatus');
  var btn = document.getElementById('auditBtn');
  var mobileBtn = document.querySelector('.audit-btn-mobile');
  var resultsSection = document.getElementById('resultsSection');
  var last = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    var value = Math.round(n || 0).toLocaleString('en-US');
    return isAr() ? value + ' ر.ق' : 'QR ' + value;
  }
  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.style.display = msg ? 'block' : 'none';
    statusEl.classList.toggle('is-error', !!isError);
  }
  function busy(on) {
    var label = on ? t('Scanning…', 'جار المسح…') : t('Run my free audit', 'شغّل تدقيقي المجاني');
    if (btn) { btn.disabled = on; btn.textContent = label; }
    if (mobileBtn) { mobileBtn.disabled = on; mobileBtn.textContent = label; }
  }

  // Prefill from ?url= so an outbound message can carry a tracked link.
  var qs = new URLSearchParams(location.search);
  if (qs.get('url')) document.getElementById('siteUrl').value = qs.get('url');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var payload = {
      url: document.getElementById('siteUrl').value.trim(),
      vertical: document.getElementById('vertical').value,
      phone: document.getElementById('phone').value.trim(),
      business: document.getElementById('business').value.trim(),
      name: document.getElementById('name').value.trim(),
      consent: document.getElementById('consent').checked,
      visits: qs.get('visits') || undefined,
      avgSale: qs.get('avgSale') || undefined
    };

    if (!payload.url) {
      setStatus(t('Enter your website address so we know what to scan.', 'أدخل عنوان موقعك لنعرف ما نفحصه.'), true);
      return;
    }
    if (!payload.phone) {
      setStatus(t('Add a WhatsApp number so we can send you the report.', 'أضف رقم واتساب لنرسل لك التقرير.'), true);
      return;
    }

    busy(true);
    setStatus(t('Reading the live page, timing it like a phone would…', 'نقرأ الصفحة المباشرة ونقيسها كما يفعل الهاتف…'), false);

    fetch('/api/audit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        busy(false);
        if (!res.ok || !res.d.ok) {
          setStatus(
            (A && A.error ? A.error(res.d.error) : res.d.error) || t('The audit could not run on that address.', 'لم يعمل التدقيق على ذلك العنوان.'),
            true
          );
          return;
        }
        last = res.d;
        setStatus('', false);
        render(res.d);
        track('audit_view', res.d.slug);
        resultsSection.hidden = false;
        setTimeout(function () {
          resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      })
      .catch(function () {
        busy(false);
        // Static hosting or offline: hand the visitor to WhatsApp with what we have.
        var text = 'Hi Big Oak, I tried to run the Growth Audit for ' + payload.url +
          ' but the scanner is not available on this deployment. Can you send me the report?';
        setStatus(t(
          'The scanner is not running on this deployment. Send us the address on WhatsApp and we will run it for you.',
          'الماسح لا يعمل على هذه النسخة. أرسل لنا العنوان على واتساب ونشغّل الفحص لك.'
        ), true);
        var wa = document.querySelector('#auditStatus');
        var a = document.createElement('a');
        a.href = 'https://wa.me/97466496866?text=' + encodeURIComponent(text);
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = t(' Send it on WhatsApp →', ' أرسله على واتساب ←');
        a.style.color = '#E3C79B';
        wa.appendChild(a);
      });
  });

  function track(type, slug) {
    try {
      fetch('/api/event', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: type, slug: slug, path: '/audit.html' })
      });
    } catch (e) {}
  }

  function verdictEn(score) {
    if (score >= 85) return 'Strong, little money leaking';
    if (score >= 70) return 'Good, with gaps worth money';
    if (score >= 55) return 'Leaking enquiries';
    if (score >= 40) return 'Losing customers quietly';
    return 'Costing you money every day';
  }

  function render(data) {
    var a = data.audit, rev = data.revenue;
    var m = a.metrics || {};

    // ---- score ring ----
    var circle = 2 * Math.PI * 52;
    var ring = document.getElementById('ringValue');
    ring.style.strokeDasharray = circle.toFixed(2);
    ring.style.strokeDashoffset = circle.toFixed(2);
    document.getElementById('scoreNum').textContent = a.score;
    document.getElementById('scoreGrade').textContent = a.grade;
    document.getElementById('scoreVerdict').textContent = A ? A.verdict(a.score) : verdictEn(a.score);
    ring.style.stroke = a.score >= 70 ? '#5E7C63' : a.score >= 45 ? '#9E5A43' : '#B4553D';
    requestAnimationFrame(function () {
      ring.style.strokeDashoffset = (circle * (1 - a.score / 100)).toFixed(2);
    });

    // ---- header ----
    var urlEl = document.getElementById('resultUrl');
    urlEl.textContent = a.finalUrl.replace(/^https?:\/\//, '');
    urlEl.dir = 'ltr';
    var scannedAt = new Date(a.fetchedAt).toLocaleString(
      isAr() ? 'ar-QA-u-nu-latn' : 'en-GB',
      isAr()
        ? { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }
        : { dateStyle: 'medium', timeStyle: 'short' }
    );
    document.getElementById('resultSummary').textContent =
      (isAr() ? 'تم الفحص ' : 'Scanned ') + scannedAt + '. ' +
      (a.score < 70
        ? t(
            'Below the standard a Qatar customer expects on a phone, and below where the money is.',
            'أقل من المعيار الذي يتوقعه العميل في قطر على الهاتف، وأقل من حيث يكون المال.'
          )
        : t(
            'Above average. The remaining fixes are about squeezing the last points out.',
            'أعلى من المتوسط. الإصلاحات المتبقية تخص استخراج آخر النقاط.'
          ));

    var chips = [
      [t('Load', 'التحميل'), m.ttfbMs + (isAr() ? ' مللي ثانية' : ' ms')],
      [t('Page', 'الصفحة'), Math.round(m.htmlBytes / 1024) + (isAr() ? ' كيلوبايت' : ' KB')],
      [t('Scripts', 'السكربتات'), m.scripts],
      [t('WhatsApp', 'واتساب'), m.hasWhatsapp ? t('yes', 'نعم') : t('missing', 'مفقود')],
      [t('Arabic', 'العربية'), m.hasArabic ? t('yes', 'نعم') : t('no', 'لا')],
      [t('Google data', 'بيانات جوجل'), a.checks.filter(function (c) { return c.id === 'schema'; })[0].status === 'pass' ? t('yes', 'نعم') : t('no', 'لا')]
    ];
    if (m.stack && m.stack.length) chips.push([t('Built on', 'مبني على'), m.stack.join(' + ')]);
    if (m.pixels && m.pixels.length) chips.push([t('Tracking', 'التتبع'), m.pixels.join(', ')]);
    document.getElementById('resultMetrics').innerHTML = chips.map(function (c) {
      return '<span class="audit-chip">' + esc(c[0]) + ': <b>' + esc(c[1]) + '</b></span>';
    }).join('');

    // ---- money ----
    var moneyEl = document.getElementById('auditMoney');
    moneyEl.hidden = false;
    document.getElementById('gapAnnual').textContent = money(rev.annualGap);
    document.getElementById('gapMonthly').textContent = money(rev.monthlyGap) + t(' / month', ' / شهر');
    document.getElementById('rateNow').textContent = rev.currentRate + '%';
    document.getElementById('rateTarget').textContent = rev.targetRate + '%';
    document.getElementById('moneyNote').textContent =
      t('Modelled on ', 'مبني على ') + rev.visits.toLocaleString('en-US') +
      t(' visits a month and an average sale of ', ' زيارة شهريا ومتوسط بيع ') + money(rev.avgSale) +
      t('. Change the numbers on the calculator if those are not yours.', '. غيّر الأرقام في الحاسبة إن لم تكن أرقامك.');

    // ---- group bars ----
    var groups = ['Conversion', 'Speed', 'Search', 'Mobile', 'Trust'];
    var byGroup = {};
    a.checks.forEach(function (c) {
      byGroup[c.group] = byGroup[c.group] || { earned: 0, total: 0 };
      byGroup[c.group].earned += c.weight - c.value;
      byGroup[c.group].total += c.weight;
    });
    document.getElementById('auditGroups').innerHTML = groups.map(function (g) {
      var d = byGroup[g] || { earned: 0, total: 1 };
      var pct = Math.round((d.earned / d.total) * 100);
      var cls = pct >= 80 ? 'is-strong' : pct < 50 ? 'is-weak' : '';
      return '<div class="audit-group ' + cls + '">' +
        '<div class="audit-group-top"><span>' + esc(A ? A.group(g) : g) + '</span>' +
        '<b dir="ltr">' + Math.round(d.earned) + '/' + d.total + '</b></div>' +
        '<div class="audit-group-bar"><i style="width:' + pct + '%"></i></div>' +
        '</div>';
    }).join('');

    // ---- quick wins ----
    document.getElementById('winList').innerHTML = a.quickWins.map(function (c) {
      var x = A ? A.check(c, a) : c;
      var pill = c.status === 'fail' ? t('missing', 'مفقود') : t('weak', 'ضعيف');
      return '<li class="audit-win">' +
        '<div class="audit-win-n"></div>' +
        '<div class="audit-win-body">' +
          '<h4>' + esc(x.label) + ' <span class="status-pill ' + c.status + '">' + esc(pill) + '</span></h4>' +
          '<p>' + esc(x.detail) + '</p>' +
          '<p class="audit-win-fix"><b>' + esc(t('Do this:', 'افعل هذا:')) + '</b> ' + esc(x.fix) + '</p>' +
        '</div>' +
        '<div class="audit-win-pts">+' + Math.round(c.value) + ' ' + esc(t('pts', 'نقطة')) + '</div>' +
      '</li>';
    }).join('');

    // ---- all checks ----
    var total = a.checks.length;
    var summary = document.querySelector('.audit-all summary');
    if (summary) {
      summary.innerHTML = esc(t('See all ' + total + ' checks', 'عرض كل الفحوصات')) +
        ' <span id="checkCount">(' + total + ')</span>';
    }
    var order = ['Speed', 'Mobile', 'Conversion', 'Trust', 'Search'];
    var pillLabel = { pass: t('pass', 'سليم'), warn: t('weak', 'ضعيف'), fail: t('missing', 'مفقود') };
    document.getElementById('allChecks').innerHTML = order.map(function (g) {
      var items = a.checks.filter(function (c) { return c.group === g; });
      if (!items.length) return '';
      return '<div class="audit-check-group"><h5>' + esc(A ? A.group(g) : g) + '</h5>' + items.map(function (c) {
        var x = A ? A.check(c, a) : c;
        return '<div class="audit-check">' +
          '<span class="status-pill ' + c.status + '">' + esc(pillLabel[c.status] || c.status) + '</span>' +
          '<span><b>' + esc(x.label) + '</b> <span class="d">' + esc(x.detail) + '</span></span>' +
          '<span class="pts">' + (c.weight - c.value) + '/' + c.weight + '</span>' +
        '</div>';
      }).join('') + '</div>';
    }).join('');

    // ---- ctas ----
    var wa = document.getElementById('waReport');
    wa.href = data.whatsapp;
    wa.onclick = function () { track('whatsapp_click', data.slug); };

    var printBtn = document.getElementById('printReport');
    printBtn.href = 'report.html?r=' + data.slug;
    if (isAr()) printBtn.href += '&lang=ar';

    var shareUrl = location.origin + location.pathname.replace(/audit\.html$/, '') + 'report.html?r=' + data.slug;
    var copyBtn = document.getElementById('copyLink');
    var shareNote = document.getElementById('shareNote');
    shareNote.textContent = shareUrl;
    copyBtn.textContent = t('Copy shareable link', 'انسخ رابط المشاركة');
    copyBtn.onclick = function () {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl).then(function () {
          copyBtn.textContent = t('Copied', 'تم النسخ');
          setTimeout(function () {
            copyBtn.textContent = t('Copy shareable link', 'انسخ رابط المشاركة');
          }, 1800);
        });
      }
    };
  }

  // Results are built by this file, so a language switch redraws them.
  document.addEventListener('oak:lang', function () {
    if (!last) return;
    render(last);
    busy(false);
  });
})();
