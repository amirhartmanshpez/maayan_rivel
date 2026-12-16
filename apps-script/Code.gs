/**
 * בית ריבל — השרת הקטן של ההזמנות, בתוך Google Sheets.
 * הוראות התקנה מלאות ב־README.md (בעברית).
 *
 * גיליונות:
 *   מוצרים  — מה מוצג באתר (אפשר לערוך חופשי)
 *   הזמנות — כל הזמנה שנכנסת מהאתר
 *   הגדרות — סיסמת ניהול, מייל להתראות, הודעה לאתר, פתיחה/סגירה של הזמנות
 */

const SH_PRODUCTS = 'מוצרים';
const SH_ORDERS = 'הזמנות';
const SH_SETTINGS = 'הגדרות';

const P_HEAD = ['מזהה', 'שם', 'תיאור', 'מחיר', 'יחידה', 'תמונה', 'פעיל', 'מקסימום לאפייה'];
const O_HEAD = ['מספר', 'נוצר', 'תאריך אפייה', 'שם', 'טלפון', 'קבלה', 'כתובת', 'הערות', 'פריטים', 'סה״כ', 'שולם', 'נאסף', 'נתונים'];
const S_ROWS = [
  ['סיסמת ניהול', 'לשנות-אותי', 'הסיסמה לעמוד הניהול באתר'],
  ['מייל להתראות', '', 'לאן לשלוח מייל על כל הזמנה חדשה (אפשר כמה, מופרדים בפסיק)'],
  ['הזמנות פתוחות', 'כן', 'כן / לא — "לא" סוגר את ההזמנות באתר'],
  ['הודעה באתר', '', 'טקסט שיופיע בראש האתר, למשל "השבוע אין אפייה"'],
  ['ימי אפייה', '5', 'מספרי ימים מופרדים בפסיק: 0=ראשון ... 5=שישי'],
  ['ימים לפני סגירה', '2', 'כמה ימים לפני האפייה נסגרות ההזמנות'],
  ['שעת סגירה', '20', 'באיזו שעה נסגרות ההזמנות (0–23)'],
  ['איסוף', 'איסוף מהבית שלנו בעין זיוון, ביום האפייה בין 10:00 ל־14:00', ''],
  ['משלוח', 'משלוח עד הבית בתוך עין זיוון, בלי תוספת תשלום', ''],
  ['תשלום', 'משלמים בביט, בפייבוקס או במזומן באיסוף', '']
];
const SEED = [
  ['challah', 'חלה קלועה', 'חלה רכה וזהובה, קלועה ביד ונאפית בבוקר יום האפייה.', 25, 'חלה', 'images/challah.jpg', 'כן', ''],
  ['sourdough', 'לחם מחמצת', 'לחם מחמצת קלאסי, עם קרום פריך ומרקם אוורירי.', 22, 'כיכר', 'images/sourdough.jpg', 'כן', ''],
  ['spelt', 'כוסמין מלא', 'לחם מחמצת מכוסמין מלא עם זרעי חמנייה, עשיר בסיבים, בטעם אגוזי ומזין.', 25, 'כיכר', 'images/spelt.jpg', 'כן', ''],
  ['olives', 'לחם זיתים', 'לחם מחמצת עם זיתים עסיסיים, בארומה ים־תיכונית.', 25, 'כיכר', 'images/olives.jpg', 'כן', ''],
  ['sesame', 'בגט שומשום', 'בגט מצופה שומשום, פריך מבחוץ ורך מבפנים.', 12, 'בגט', 'images/sesame.jpg', 'כן', ''],
  ['matbucha', 'מטבוחה ביתית', 'פלפלים אדומים, עגבניות והרבה שום, מבושלים לאט על אש קטנה.', 30, 'צנצנת', 'images/matbucha.jpg', 'כן', '']
];

/** להריץ פעם אחת: יוצר את הגיליונות עם כותרות ומוצרים התחלתיים */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const make = (name, head, rows) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(head);
      if (rows && rows.length) sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
      sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#e9e1cf');
      sh.setFrozenRows(1);
      sh.setRightToLeft(true);
    }
    return sh;
  };
  make(SH_PRODUCTS, P_HEAD, SEED);
  const o = make(SH_ORDERS, O_HEAD, []);
  o.hideColumns(O_HEAD.length);   // עמודת "נתונים" טכנית
  make(SH_SETTINGS, ['הגדרה', 'ערך', 'הסבר'], S_ROWS);
}

// ---------- עזרים ----------
const out = obj => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
const yes = v => v === true || /^(כן|yes|true|1)$/i.test(String(v).trim());
const TZ = 'Asia/Jerusalem';
const dstr = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || '').trim();
const pad2 = n => String(n).padStart(2, '0');

function settings() {
  const rows = SpreadsheetApp.getActive().getSheetByName(SH_SETTINGS).getDataRange().getValues().slice(1);
  return Object.fromEntries(rows.map(r => [String(r[0]).trim(), r[1]]));
}

function products() {
  const rows = SpreadsheetApp.getActive().getSheetByName(SH_PRODUCTS).getDataRange().getValues().slice(1);
  return rows.filter(r => r[0] && r[1]).map(r => ({
    id: String(r[0]).trim(), name: String(r[1]), desc: String(r[2] || ''), price: Number(r[3]) || 0,
    unit: String(r[4] || ''), image: String(r[5] || ''), active: yes(r[6]), max: Number(r[7]) || 0
  }));
}

function orderRows() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SH_ORDERS);
  const vals = sh.getDataRange().getValues();
  return vals.slice(1).map((r, i) => {
    let data = {};
    try { data = JSON.parse(r[12] || '{}'); } catch (e) {}
    return {
      row: i + 2, id: String(r[0]), created: r[1] instanceof Date ? r[1].toISOString() : String(r[1]),
      bakeDate: dstr(r[2]), name: String(r[3]), phone: String(r[4]), fulfil: String(r[5]), address: String(r[6]),
      notes: String(r[7]), items: data.items || [], total: Number(r[9]) || 0, paid: yes(r[10]), collected: yes(r[11])
    };
  });
}

function soldByDate(orders) {
  const m = {};
  orders.forEach(o => {
    m[o.bakeDate] = m[o.bakeDate] || {};
    o.items.forEach(l => { m[o.bakeDate][l.id] = (m[o.bakeDate][l.id] || 0) + Number(l.qty); });
  });
  return m;
}

function publicSettings(s) {
  return {
    ordersOpen: yes(s['הזמנות פתוחות']),
    notice: String(s['הודעה באתר'] || ''),
    bakeDays: String(s['ימי אפייה'] || '5').split(',').map(x => Number(x.trim())).filter(x => !isNaN(x)),
    cutoffDaysBefore: Number(s['ימים לפני סגירה'] || 2),
    cutoffHour: Number(s['שעת סגירה'] || 20),
    pickup: String(s['איסוף'] || ''),
    delivery: String(s['משלוח'] || ''),
    payment: String(s['תשלום'] || '')
  };
}

// ---------- GET: קטלוג לאתר / הזמנות לניהול ----------
function doGet(e) {
  try {
    const p = e.parameter || {};
    const s = settings();
    if (p.action === 'catalog') {
      return out({ products: products(), settings: publicSettings(s), sold: soldByDate(orderRows()) });
    }
    if (p.action === 'orders') {
      if (String(p.key || '') !== String(s['סיסמת ניהול'])) return out({ error: 'unauthorized' });
      return out({ orders: orderRows().map(o => { delete o.row; return o; }) });
    }
    return out({ ok: true });
  } catch (err) {
    return out({ error: String(err.message || err) });
  }
}

// ---------- POST: הזמנה חדשה / עדכון סטטוס ----------
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    const s = settings();
    if (body.action === 'order') return out(newOrder(body.order, s));
    if (body.action === 'update') {
      if (String(body.key || '') !== String(s['סיסמת ניהול'])) return out({ error: 'unauthorized' });
      const o = orderRows().find(x => x.id === String(body.id));
      if (!o) return out({ error: 'ההזמנה לא נמצאה' });
      const col = body.field === 'paid' ? 11 : body.field === 'collected' ? 12 : 0;
      if (!col) return out({ error: 'שדה לא מוכר' });
      SpreadsheetApp.getActive().getSheetByName(SH_ORDERS).getRange(o.row, col).setValue(body.value === true);
      return out({ ok: true });
    }
    return out({ error: 'פעולה לא מוכרת' });
  } catch (err) {
    return out({ error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function newOrder(o, s) {
  if (!yes(s['הזמנות פתוחות'])) throw new Error('ההזמנות סגורות כרגע');
  if (!o || !o.name || !o.phone || !o.bakeDate || !Array.isArray(o.items) || !o.items.length) throw new Error('חסרים פרטים בהזמנה');

  // בדיקת מועד סגירה, תמיד לפי שעון ישראל
  const ps = publicSettings(s);
  const [y, m, d] = String(o.bakeDate).split('-').map(Number);
  if (!y || !m || !d) throw new Error('תאריך לא תקין');
  const day = new Date(Date.UTC(y, m - 1, d));
  const cut = new Date(Date.UTC(y, m - 1, d - ps.cutoffDaysBefore));
  const cutoffStr = Utilities.formatDate(cut, 'UTC', 'yyyy-MM-dd') + ' ' + pad2(ps.cutoffHour) + ':00';
  const nowStr = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  if (!ps.bakeDays.includes(day.getUTCDay())) throw new Error('התאריך הזה אינו יום אפייה');
  if (nowStr >= cutoffStr) throw new Error('ההזמנות לתאריך הזה כבר נסגרו');
  o.bakeDate = Utilities.formatDate(day, 'UTC', 'yyyy-MM-dd');

  // המחירים נלקחים מהגיליון, לא מהדפדפן
  const cat = Object.fromEntries(products().map(p => [p.id, p]));
  const sold = soldByDate(orderRows())[o.bakeDate] || {};
  const items = o.items.map(l => {
    const p = cat[l.id];
    const qty = Math.floor(Number(l.qty));
    if (!p || !p.active) throw new Error('אחד המוצרים כבר לא זמין. רעננו את העמוד.');
    if (!(qty > 0 && qty < 100)) throw new Error('כמות לא תקינה');
    if (p.max && (sold[p.id] || 0) + qty > p.max) {
      const left = Math.max(0, p.max - (sold[p.id] || 0));
      throw new Error(left ? `${p.name}: נשארו רק ${left} לתאריך הזה` : `${p.name} אזל לתאריך הזה`);
    }
    return { id: p.id, name: p.name, price: p.price, qty };
  });
  const total = items.reduce((t, l) => t + l.price * l.qty, 0);

  const sh = SpreadsheetApp.getActive().getSheetByName(SH_ORDERS);
  const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => Number(r[0]) || 0) : [];
  const id = String(Math.max(100, ...ids) + 1);   // 101, 102, ...
  const clean = v => String(v || '').slice(0, 500).replace(/^[=+\-@]/, "'$&");   // בלי נוסחאות מהאינטרנט
  sh.appendRow([
    id, new Date(), "'" + o.bakeDate, clean(o.name), "'" + String(o.phone).slice(0, 30), clean(o.fulfil), clean(o.address), clean(o.notes),
    items.map(l => `${l.name} × ${l.qty}`).join(', '), total, false, false, JSON.stringify({ items })
  ]);

  // מייל התראה
  const to = String(s['מייל להתראות'] || '').trim();
  if (to) {
    try {
      MailApp.sendEmail({
        to, subject: `הזמנה חדשה ${id} · ${o.name} · ${o.bakeDate}`,
        body: `${o.name} (${o.phone})\nתאריך אפייה: ${o.bakeDate}\n${o.fulfil}${o.address ? ': ' + o.address : ''}\n\n` +
          items.map(l => `${l.name} × ${l.qty}`).join('\n') + `\n\nסה״כ: ${total} ₪` + (o.notes ? `\nהערות: ${o.notes}` : '')
      });
    } catch (err) { /* אם המייל נכשל, ההזמנה עדיין נשמרת */ }
  }
  return { ok: true, id, total };
}
