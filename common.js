/* כלים משותפים לאתר ולעמוד הניהול */
(function () {
  const S = window.SITE;
  const DEMO_KEY = 'rivel-demo-orders';

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => `${Number(n || 0).toLocaleString('he-IL')} ₪`;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (s, opt) => parseYmd(s).toLocaleDateString('he-IL',
    opt || { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtCutoff = c => c.toLocaleDateString('he-IL', { weekday: 'long' }) +
    ` ב־${pad(c.getHours())}:${pad(c.getMinutes())}`;

  function israelNow() {
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).map(x => [x.type, x.value]));
      return new Date(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    } catch { return new Date(); }
  }

  // תאריכי האפייה הקרובים שעוד אפשר להזמין אליהם
  function upcomingDates(cfg) {
    cfg = cfg || S;
    // תמיד לפי שעון ישראל, גם אם הדפדפן מכוון לאזור זמן אחר
    const out = [], now = israelNow();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let i = 0; i < 60 && out.length < (cfg.datesAhead || 2); i++) {
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
      if (!(cfg.bakeDays || []).map(Number).includes(day.getDay())) continue;
      const cutoff = new Date(day.getFullYear(), day.getMonth(),
        day.getDate() - Number(cfg.cutoffDaysBefore || 0), Number(cfg.cutoffHour || 0));
      if (now < cutoff) out.push({ date: ymd(day), cutoff });
    }
    return out;
  }

  // תקשורת עם Google Apps Script (או מצב הדגמה)
  const live = () => !!S.apiUrl;
  async function apiGet(params) {
    const r = await fetch(S.apiUrl + '?' + new URLSearchParams(params));
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j;
  }
  async function apiPost(body) {
    // text/plain כדי להימנע מבקשת preflight שגוגל לא תומך בה
    const r = await fetch(S.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j;
  }
  const demoLoad = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || []; } catch { return []; } };
  const demoSave = list => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(list)); } catch {} };

  const waLink = (num, text) => `https://wa.me/${String(num).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  const intlPhone = p => { const d = String(p).replace(/\D/g, ''); return d.startsWith('0') ? '972' + d.slice(1) : d; };

  window.R = { esc, money, ymd, parseYmd, fmtDate, fmtCutoff, upcomingDates, live, apiGet, apiPost, demoLoad, demoSave, waLink, intlPhone };
})();
