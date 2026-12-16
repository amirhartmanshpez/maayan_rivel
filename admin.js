/* עמוד הניהול: רשימת אפייה והזמנות */
{
  const S = window.SITE, { esc, money, fmtDate, upcomingDates, ymd, live, apiGet, apiPost, demoLoad, demoSave, waLink, intlPhone } = window.R;
  const $ = id => document.getElementById(id);
  const KEY = 'rivel-admin-key';
  let key = '';
  let orders = [];

  // ---------- הזמנות לדוגמה (רק במצב הדגמה) ----------
  function samples() {
    const d = (upcomingDates()[0] || { date: ymd(new Date()) }).date;
    const P = Object.fromEntries(S.products.map(p => [p.id, p]));
    const it = (id, qty) => P[id] ? { id, name: P[id].name, price: P[id].price, qty } : null;
    const mk = (id, name, phone, fulfil, address, notes, items, paid, collected) =>
      ({ id, bakeDate: d, name, phone, fulfil, address, notes, items: items = items.filter(Boolean), total: items.reduce((s, l) => s + l.price * l.qty, 0), paid, collected, sample: true });
    return [
      mk('S1', 'נועה לוי', '050-555-0101', 'איסוף', '', 'חלה אחת בלי שומשום', [it('challah', 2), it('matbucha', 1)], true, false),
      mk('S2', 'יואב כהן', '052-555-0144', 'איסוף', '', '', [it('half', 1), it('spelt', 1)], false, false),
      mk('S3', 'מיכל אברהם', '054-555-0170', 'איסוף', '', '', [it('challah', 1), it('olives', 1), it('onion', 2)], false, false),
      mk('S4', 'דני ושירה', '053-555-0122', 'איסוף', '', 'נגיע בסביבות 12', [it('challah', 3), it('matbucha', 2)], true, true),
      mk('S5', 'רותם בן דוד', '058-555-0188', 'איסוף', '', '', [it('spelt', 2), it('half', 1)], true, false)
    ];
  }

  // ---------- טעינה ----------
  async function load() {
    if (live()) {
      orders = (await apiGet({ action: 'orders', key })).orders || [];
    } else {
      orders = [...samples(), ...demoLoad()];
    }
    renderDays(); render();
  }

  function renderDays() {
    const sel = $('day'), prev = sel.value;
    const set = new Set(orders.map(o => o.bakeDate));
    upcomingDates().forEach(d => set.add(d.date));
    const today = ymd(new Date());
    const days = [...set].filter(Boolean).sort();
    sel.innerHTML = days.map(d => `<option value="${esc(d)}">${esc(fmtDate(d))}${d < today ? ' (עבר)' : ''}</option>`).join('');
    sel.value = days.includes(prev) ? prev : (days.find(d => d >= today) || days[days.length - 1] || '');
  }

  // ---------- תצוגה ----------
  function render() {
    const day = $('day').value, q = $('q').value.trim();
    const dayOrders = orders.filter(o => o.bakeDate === day);
    const shown = dayOrders.filter(o => !q || String(o.name).includes(q) || String(o.phone).replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§'));

    // מספרים עיקריים
    const sum = dayOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const unpaid = dayOrders.filter(o => !o.paid).reduce((s, o) => s + Number(o.total || 0), 0);
    const toCollect = dayOrders.filter(o => !o.collected).length;
    $('figs').innerHTML = [
      ['הזמנות', dayOrders.length, ''],
      ['סה״כ הכנסות', money(sum), ''],
      ['עוד לא שולם', money(unpaid), unpaid ? 'warn' : ''],
      ['ממתינות לאיסוף', toCollect, '']
    ].map(([l, v, c]) => `<div class="fig ${c}"><b>${esc(v)}</b>${esc(l)}</div>`).join('');

    // רשימת אפייה
    const tot = {};
    dayOrders.forEach(o => (o.items || []).forEach(l => { tot[l.name] = (tot[l.name] || 0) + Number(l.qty); }));
    const rows = Object.entries(tot).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...rows.map(r => r[1]));
    $('bake').innerHTML = rows.length
      ? rows.map(([n, q]) => `<div class="brow"><span>${esc(n)}</span><div class="track"><div class="fill" style="width:${(q / max) * 100}%"></div></div><strong>${q}</strong></div>`).join('')
      : '<p class="empty">אין עדיין הזמנות לתאריך הזה.</p>';

    // כרטיסי הזמנות: קודם מה שעוד לא נאסף
    shown.sort((a, b) => (a.collected - b.collected) || String(a.name).localeCompare(String(b.name), 'he'));
    $('orders').innerHTML = shown.length ? shown.map(o => `
      <article class="o${o.collected ? ' done' : ''}" data-id="${esc(o.id)}">
        <div class="top-l"><h3>${esc(o.name)}</h3><strong class="price">${money(o.total)}</strong></div>
        <div class="meta">מספר ${esc(o.id)} · ${esc(o.fulfil)}${o.address ? ' · ' + esc(o.address) : ''} · <span dir="ltr">${esc(o.phone)}</span></div>
        <ul>${(o.items || []).map(l => `<li>${esc(l.name)} × ${esc(l.qty)}</li>`).join('')}</ul>
        ${o.notes ? `<div class="note">${esc(o.notes)}</div>` : ''}
        <div class="acts">
          <button type="button" class="tog" data-f="paid" aria-pressed="${!!o.paid}">${o.paid ? 'שולם' : 'לסמן ששולם'}</button>
          <button type="button" class="tog" data-f="collected" aria-pressed="${!!o.collected}">${o.collected ? (o.fulfil === 'משלוח' ? 'נמסר' : 'נאסף') : (o.fulfil === 'משלוח' ? 'לסמן שנמסר' : 'לסמן שנאסף')}</button>
          <a class="lnk" href="${waLink(intlPhone(o.phone), `היי ${o.name}, ההזמנה שלך מוכנה! 🍞`)}" target="_blank" rel="noopener">וואטסאפ</a>
        </div>
      </article>`).join('') : '<p class="empty">אין הזמנות להצגה.</p>';
  }

  // ---------- סימון שולם / נאסף ----------
  $('orders').addEventListener('click', async e => {
    const b = e.target.closest('.tog'); if (!b) return;
    const id = b.closest('.o').dataset.id, f = b.dataset.f, o = orders.find(x => String(x.id) === id);
    const val = !o[f]; o[f] = val; render();
    try {
      if (live()) await apiPost({ action: 'update', key, id, field: f, value: val });
      else if (!o.sample) { const list = demoLoad(); const d = list.find(x => x.id === id); if (d) { d[f] = val; demoSave(list); } }
    } catch (err) {
      o[f] = !val; render(); note('השינוי לא נשמר: ' + err.message);
    }
  });

  $('day').addEventListener('change', render);
  $('q').addEventListener('input', render);
  $('refresh').addEventListener('click', () => load().catch(err => note(err.message)));
  if (window.self !== window.top) $('print').hidden = true;   // בתצוגה מקדימה אין הדפסה
  $('print').addEventListener('click', () => window.print());

  function note(t) { $('notice').textContent = t; $('notice').hidden = !t; }

  // ---------- כניסה ----------
  async function enter() {
    $('login').hidden = true; $('app').hidden = false;
    await load();
  }
  $('login').addEventListener('submit', async e => {
    e.preventDefault();
    key = $('key').value; $('loginErr').textContent = '';
    try { await apiGet({ action: 'orders', key }); try { sessionStorage.setItem(KEY, key); } catch {} await enter(); }
    catch (err) { $('loginErr').textContent = err.message === 'unauthorized' ? 'הסיסמה לא נכונה' : 'אין חיבור לגיליון: ' + err.message; }
  });

  if (!live()) {
    $('sampleNote').hidden = false;
    note('מצב הדגמה: עוד לא חיברנו את הגיליון של גוגל.');
    enter();
  } else {
    try { key = sessionStorage.getItem(KEY) || ''; } catch {}
    if (key) enter().catch(() => { $('app').hidden = true; $('login').hidden = false; });
    else $('login').hidden = false;
  }
}
