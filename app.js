/* האתר: מוצרים, סל, וטופס הזמנה */
{
  const S = window.SITE, { esc, money, fmtDate, fmtCutoff, upcomingDates, live, apiGet, apiPost, demoLoad, demoSave, waLink } = window.R;
  const $ = id => document.getElementById(id);
  const ME = 'rivel-customer';

  let products = S.products.slice();
  let settings = { ...S };
  let sold = {};              // { 'YYYY-MM-DD': { productId: qty } } כשמחוברים לגיליון
  let cart = {};              // { productId: qty }
  let dates = [];

  // ---------- טקסטים קבועים מההגדרות ----------
  function texts() {
    $('pickupTxt').textContent = settings.pickup;
    $('deliveryTxt').textContent = settings.delivery;
    // בלי טקסט משלוח בהגדרות = רק איסוף
    const noDel = !String(settings.delivery || '').trim();
    $('fDelivery').closest('.opt').hidden = noDel;
    if (noDel) { $('fPickup').checked = true; $('addrWrap').hidden = true; }
    $('howPickup').textContent = settings.pickup + '.';
    $('howPay').textContent = settings.payment + '.';
    $('payTxt').textContent = settings.payment + '. נאשר את ההזמנה בהודעה.';
    $('footArea').textContent = settings.area;
    const fc = $('footContact');
    fc.innerHTML = settings.whatsapp
      ? `<a class="btn ghost sm" href="${waLink(settings.whatsapp, 'היי, יש לי שאלה על הלחם')}" target="_blank" rel="noopener">כתבו לנו בוואטסאפ</a>`
      : '';
    if (settings.notice) { $('notice').textContent = settings.notice; $('notice').hidden = false; }
    else if (!live()) { $('notice').textContent = 'גרסת טעימה: ההזמנות עדיין לא נשלחות אלינו, ונשמרות רק במכשיר הזה.'; $('notice').hidden = false; }
  }

  // ---------- תאריכים ----------
  function renderDates() {
    dates = settings.ordersOpen === false ? [] : upcomingDates(settings);
    const sel = $('bakeDate'), prev = sel.value;
    sel.innerHTML = dates.length
      ? dates.map(d => `<option value="${d.date}">${esc(fmtDate(d.date))} (מזמינים עד ${esc(fmtCutoff(d.cutoff))})</option>`).join('')
      : '<option value="">אין כרגע תאריכים פתוחים להזמנה</option>';
    if (dates.some(d => d.date === prev)) sel.value = prev;
    const n = dates[0];
    $('nextBake').innerHTML = n
      ? `האפייה הקרובה: <b>${esc(fmtDate(n.date))}</b> · מזמינים עד ${esc(fmtCutoff(n.cutoff))}`
      : 'ההזמנות סגורות כרגע. נחזור בקרוב!';
    $('howCutoff').textContent = n
      ? `בוחרים מוצרים ותאריך אפייה. ההזמנות נסגרות ${S.cutoffDaysBefore} ימים לפני האפייה, ב־${S.cutoffHour}:00.`
      : 'בוחרים מוצרים ותאריך אפייה, ושולחים הזמנה.';
  }

  // כמה נשאר מכל מוצר לתאריך הנבחר (רק אם הוגדרה כמות מקסימלית בגיליון)
  const left = p => p.max ? Math.max(0, Number(p.max) - ((sold[$('bakeDate').value] || {})[p.id] || 0)) : Infinity;

  // ---------- מוצרים ----------
  function renderProducts() {
    const list = products.filter(p => p.active !== false);
    $('grid').innerHTML = list.map(p => {
      const q = cart[p.id] || 0, l = left(p), out = l === 0;
      return `<article class="card${out ? ' out' : ''}${q ? ' picked' : ''}" data-id="${esc(p.id)}">
        <img src="${esc(p.image || 'images/challah.jpg')}" alt="${esc(p.name)}" loading="lazy" width="960" height="720">
        <div class="body">
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.desc)}</p>
          ${out ? '<span class="tag">אזל לתאריך הזה</span>' : (l < 6 ? `<span class="tag">נשארו ${l}</span>` : '')}
          <div class="row">
            <span class="price">${money(p.price)}${p.tmp ? '*' : ''} <small>ל${esc(p.unit || 'יחידה')}</small></span>
            <div class="qty" role="group" aria-label="כמות ${esc(p.name)}">
              <button type="button" data-d="1" aria-label="להוסיף" ${q >= l ? 'disabled' : ''}>+</button>
              <output aria-live="polite">${q}</output>
              <button type="button" data-d="-1" aria-label="להוריד" ${q ? '' : 'disabled'}>−</button>
            </div>
          </div>
        </div>
      </article>`;
    }).join('');
    $('tmpNote').hidden = !list.some(p => p.tmp);
  }

  // ---------- סל ----------
  const lines = () => products.filter(p => cart[p.id] > 0).map(p => ({ id: p.id, name: p.name, price: Number(p.price), qty: cart[p.id] }));
  const total = () => lines().reduce((s, l) => s + l.price * l.qty, 0);

  function renderCart() {
    const ls = lines(), count = ls.reduce((s, l) => s + l.qty, 0);
    $('cartList').innerHTML = ls.length
      ? ls.map(l => `<div class="cart-line"><span>${esc(l.name)} × ${l.qty}</span><span>${money(l.price * l.qty)}</span></div>`).join('')
      : '<p class="empty">הסל עדיין ריק. בחרו מוצרים למעלה.</p>';
    $('cartTotal').textContent = money(total());
    $('cartbar').hidden = !count || !$('done').hidden;
    $('cartbarCount').textContent = `${count} פריטים`;
    $('cartbarTotal').textContent = money(total());
    snap();
  }

  $('grid').addEventListener('click', e => {
    const b = e.target.closest('button[data-d]'); if (!b) return;
    const id = b.closest('.card').dataset.id, p = products.find(x => x.id === id);
    cart[id] = Math.min(left(p), Math.max(0, (cart[id] || 0) + Number(b.dataset.d)));
    if (!cart[id]) delete cart[id];
    renderProducts(); renderCart();
  });

  // הסל הצף נעלם כשהטופס על המסך
  const io = new IntersectionObserver(es => { $('cartbar').style.visibility = es[0].isIntersecting ? 'hidden' : ''; });
  io.observe($('order'));

  // ---------- טופס ----------
  const fulfil = () => $('fDelivery').checked ? 'משלוח' : 'איסוף';
  document.querySelectorAll('input[name=fulfil]').forEach(r => r.addEventListener('change', () => { $('addrWrap').hidden = fulfil() !== 'משלוח'; snap(); }));
  $('bakeDate').addEventListener('change', () => {
    products.forEach(p => { if (cart[p.id] > left(p)) cart[p.id] = left(p); });
    renderProducts(); renderCart();
  });
  ['name', 'phone', 'address', 'notes'].forEach(id => $(id).addEventListener('input', snap));

  function fail(msg, el) { $('err').textContent = msg; if (el) el.focus(); return false; }
  function check() {
    $('err').textContent = '';
    if (!lines().length) return fail('הסל ריק. בחרו לפחות מוצר אחד.');
    if (!$('bakeDate').value) return fail('אין כרגע תאריך אפייה פתוח.');
    if ($('name').value.trim().length < 2) return fail('מה השם?', $('name'));
    if ($('phone').value.replace(/\D/g, '').length < 9) return fail('נראה שמספר הטלפון חסר או לא תקין.', $('phone'));
    if (fulfil() === 'משלוח' && $('address').value.trim().length < 3) return fail('לאן להביא? כתבו כתובת למשלוח.', $('address'));
    return true;
  }

  $('form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!check()) return;
    const order = {
      bakeDate: $('bakeDate').value,
      name: $('name').value.trim(),
      phone: $('phone').value.trim(),
      fulfil: fulfil(),
      address: fulfil() === 'משלוח' ? $('address').value.trim() : '',
      notes: $('notes').value.trim(),
      items: lines(),
      total: total()
    };
    const btn = $('send'); btn.disabled = true; btn.textContent = 'שולחים…';
    try {
      let id;
      if (live()) {
        id = (await apiPost({ action: 'order', order })).id;
      } else {
        const list = demoLoad();
        id = 'D' + String(list.length + 101);
        list.push({ ...order, id, created: new Date().toISOString(), paid: false, collected: false });
        demoSave(list);
      }
      try { localStorage.setItem(ME, JSON.stringify({ name: order.name, phone: order.phone, address: order.address })); } catch {}
      showDone(id, order);
    } catch (err) {
      fail(err.message || 'משהו השתבש בשליחה. נסו שוב, או כתבו לנו.');
      if (live()) loadCatalog().then(() => { renderProducts(); renderCart(); }).catch(() => {});
    } finally {
      btn.disabled = false; btn.textContent = 'שליחת ההזמנה';
    }
  });

  function showDone(id, o) {
    $('formFields').hidden = true; $('done').hidden = false;
    $('doneTitle').textContent = `הזמנה מספר ${id} התקבלה`;
    $('doneText').textContent = `נתראה ב${fmtDate(o.bakeDate)}. ${o.fulfil === 'משלוח' ? 'נביא עד הבית: ' + o.address : settings.pickup}.`;
    $('doneSummary').innerHTML = o.items.map(l => `<div class="cart-line"><span>${esc(l.name)} × ${l.qty}</span><span>${money(l.price * l.qty)}</span></div>`).join('') +
      `<div class="total"><span>סה״כ</span><strong>${money(o.total)}</strong></div>`;
    if (settings.whatsapp) {
      const txt = `היי, זו ${o.name}. שלחתי הזמנה מספר ${id} ל${fmtDate(o.bakeDate)}:\n` +
        o.items.map(l => `${l.name} × ${l.qty}`).join('\n') + `\nסה״כ ${money(o.total)} · ${o.fulfil}`;
      $('doneWa').href = waLink(settings.whatsapp, txt); $('doneWa').hidden = false;
    }
    cart = {}; $('notes').value = '';
    renderProducts(); renderCart();
    $('order').scrollIntoView({ block: 'start' });
  }
  $('again').addEventListener('click', () => {
    $('formFields').hidden = false; $('done').hidden = true; $('doneWa').hidden = true;
    $('products').scrollIntoView({ block: 'start' });
  });

  // ---------- רצועת תמונות ----------
  const reel = $('reel');
  const step = dir => reel.scrollBy({ left: dir * reel.clientWidth * 0.8, behavior: 'smooth' });
  $('next').addEventListener('click', () => step(-1));   // RTL: "הבא" נע שמאלה
  $('prev').addEventListener('click', () => step(1));
  reel.tabIndex = 0;
  reel.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });

  // ---------- שמירת מצב בעת עדכון גרסה (בתצוגה המקדימה של Claude) ----------
  function snap() {
    window.claude?.hot?.snapshot?.(() => ({
      cart, bakeDate: $('bakeDate').value, name: $('name').value, phone: $('phone').value,
      address: $('address').value, notes: $('notes').value, fulfil: fulfil()
    }));
  }
  function restore(d) {
    if (!d) return;
    if (d.cart) cart = d.cart;
    ['name', 'phone', 'address', 'notes'].forEach(k => { if (d[k]) $(k).value = d[k]; });
    if (d.fulfil === 'משלוח') { $('fDelivery').checked = true; $('addrWrap').hidden = false; }
    if (d.bakeDate && dates.some(x => x.date === d.bakeDate)) $('bakeDate').value = d.bakeDate;
  }

  // ---------- טעינה ----------
  async function loadCatalog() {
    const j = await apiGet({ action: 'catalog' });
    if (Array.isArray(j.products) && j.products.length) products = j.products;
    if (j.settings) settings = { ...settings, ...j.settings };
    sold = j.sold || {};
  }

  function start(saved) {
    try { const me = JSON.parse(localStorage.getItem(ME)); if (me) { $('name').value = me.name || ''; $('phone').value = me.phone || ''; $('address').value = me.address || ''; } } catch {}
    texts(); renderDates(); restore(saved); renderProducts(); renderCart();
    if (live()) loadCatalog().then(() => { texts(); renderDates(); renderProducts(); renderCart(); })
      .catch(() => { $('notice').textContent = 'לא הצלחנו לטעון את המלאי העדכני. אפשר עדיין להזמין.'; $('notice').hidden = false; });
  }
  const h = window.claude?.hot;
  if (h?.ready) h.ready(d => start(d)); else start(h?.data);
}
