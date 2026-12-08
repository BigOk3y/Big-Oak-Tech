// ============================================================
// PIPELINE DASHBOARD, internal
// ============================================================

(function () {
  var gate = document.getElementById('gate');
  var app = document.getElementById('app');
  var tokenInput = document.getElementById('tokenInput');
  var gateBtn = document.getElementById('gateBtn');
  var gateError = document.getElementById('gateError');
  var refreshBtn = document.getElementById('refreshBtn');

  var STAGES = ['new', 'contacted', 'audit_sent', 'proposal', 'won', 'lost'];
  var LABELS = { new: 'New', contacted: 'Contacted', audit_sent: 'Audit sent', proposal: 'Proposal', won: 'Won', lost: 'Lost' };

  var token = sessionStorage.getItem('oak_token') || '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function qr(n) { return 'QR ' + Math.round(n || 0).toLocaleString('en-US'); }
  function when(iso) {
    if (!iso) return ',';
    var d = new Date(iso);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' ' +
      d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'x-admin-token': token, 'content-type': 'application/json' }, opts.headers || {});
    return fetch(path, opts).then(function (r) {
      if (r.status === 401) throw new Error('unauthorised');
      return r.json();
    });
  }

  function unlock() {
    gate.hidden = true;
    app.hidden = false;
    load();
  }

  gateBtn.addEventListener('click', function () {
    token = tokenInput.value.trim();
    if (!token) { gateError.textContent = 'Enter the admin token.'; return; }
    sessionStorage.setItem('oak_token', token);
    gateError.textContent = '';
    api('/api/admin/summary')
      .then(function () { unlock(); })
      .catch(function () {
        gateError.textContent = 'That token was rejected.';
        sessionStorage.removeItem('oak_token');
      });
  });
  tokenInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') gateBtn.click(); });
  if (refreshBtn) refreshBtn.addEventListener('click', load);

  function load() {
    Promise.all([api('/api/admin/summary'), api('/api/admin/leads')])
      .then(function (res) {
        renderKpis(res[0]);
        renderLeads(res[1].leads || []);
        renderAudits(res[0].worst || []);
      })
      .catch(function () {
        gate.hidden = false;
        app.hidden = true;
        gateError.textContent = 'Session expired. Enter the token again.';
      });
  }

  function renderKpis(s) {
    var cells = [
      ['Enquiries', s.leads, s.newLeads + ' still new'],
      ['Audits run', s.audits, 'avg score ' + (s.avgScore == null ? ',' : s.avgScore)],
      ['Won', s.won, 'closed this year'],
      ['Revenue at risk in pipeline', qr(s.pipelineGap), 'annual, across all leads'],
      ['WhatsApp clicks', s.whatsappClicks, 'tracked handoffs']
    ];
    document.getElementById('kpis').innerHTML = cells.map(function (c) {
      return '<div class="dash-kpi"><span>' + esc(c[0]) + '</span><b>' + esc(c[1]) + '</b><i>' + esc(c[2]) + '</i></div>';
    }).join('');
  }

  function renderLeads(leads) {
    var tbody = document.querySelector('#leadTable tbody');
    var empty = document.getElementById('leadEmpty');
    if (!leads.length) {
      tbody.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    tbody.innerHTML = leads.map(function (l) {
      var scoreCls = l.score == null ? '' : l.score >= 70 ? 'high' : l.score >= 45 ? 'mid' : 'low';
      var opts = STAGES.map(function (s) {
        return '<option value="' + s + '"' + (l.stage === s ? ' selected' : '') + '>' + LABELS[s] + '</option>';
      }).join('');
      return '<tr data-id="' + l.id + '">' +
        '<td class="dash-muted">' + esc(when(l.created_at)) + '</td>' +
        '<td>' + esc(l.name || ',') + '</td>' +
        '<td>' + esc(l.business || ',') + '</td>' +
        '<td>' + (l.phone ? '<a class="dash-link" href="https://wa.me/' + esc(String(l.phone).replace(/[^0-9]/g, '')) + '" target="_blank" rel="noopener">' + esc(l.phone) + '</a>' : esc(l.email || ',')) + '</td>' +
        '<td class="dash-muted">' + esc(l.service || ',') + '</td>' +
        '<td class="dash-score ' + scoreCls + '">' + (l.score == null ? ',' : l.score) + '</td>' +
        '<td class="dash-score">' + (l.annual_gap ? qr(l.annual_gap) : ',') + '</td>' +
        '<td><select data-id="' + l.id + '">' + opts + '</select></td>' +
      '</tr>';
    }).join('');

    tbody.querySelectorAll('select').forEach(function (sel) {
      sel.addEventListener('change', function () {
        api('/api/admin/leads/' + sel.getAttribute('data-id'), {
          method: 'POST',
          body: JSON.stringify({ stage: sel.value })
        }).then(function () { load(); });
      });
    });
  }

  function renderAudits(rows) {
    var tbody = document.querySelector('#auditTable tbody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="dash-muted">No audits yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (a) {
      return '<tr>' +
        '<td class="dash-muted">' + esc(when(a.created_at)) + '</td>' +
        '<td>' + esc(String(a.url).replace(/^https?:\/\//, '')) + '</td>' +
        '<td class="dash-score ' + (a.score >= 70 ? 'high' : a.score >= 45 ? 'mid' : 'low') + '">' + a.score + '</td>' +
        '<td><a class="dash-link" href="report.html?r=' + esc(a.slug) + '" target="_blank" rel="noopener">Open</a></td>' +
      '</tr>';
    }).join('');
  }

  if (token) {
    api('/api/admin/summary').then(unlock).catch(function () {
      token = '';
      sessionStorage.removeItem('oak_token');
    });
  }
})();
