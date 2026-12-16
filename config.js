/*
  ההגדרות של האתר — כאן משנים מחירים, מוצרים, ימי אפייה ופרטי קשר.
  אחרי חיבור לגיליון גוגל (ראו README.md), המוצרים וההגדרות נקראים מהגיליון,
  והרשימה שכאן משמשת רק כגיבוי.
*/
window.SITE = {
  name: 'בית ריבל',
  tagline: 'לחם ומטבוחה מעין זיוון',

  // כתובת ה־Web App של Google Apps Script. ריק = מצב הדגמה (הזמנות נשמרות רק בדפדפן הזה).
  apiUrl: 'https://script.google.com/macros/s/AKfycbz7ZfgizuQ66xI-q3qq9vW703xpjmZ964orgFpK_ti5cm3NZRHFsYx4_yE1prhhQpkxfA/exec',

  // מספר וואטסאפ בפורמט בינלאומי בלי + ובלי מקפים, לדוגמה '972501234567'. ריק = בלי כפתור וואטסאפ.
  whatsapp: '',

  // ימי אפייה: 0=ראשון ... 5=שישי, 6=שבת
  bakeDays: [5],
  // ההזמנות נסגרות X ימים לפני יום האפייה בשעה Y (כאן: רביעי ב־20:00)
  cutoffDaysBefore: 2,
  cutoffHour: 20,
  // כמה תאריכי אפייה קדימה אפשר לבחור
  datesAhead: 3,

  pickup: 'איסוף מהבית שלנו בעין זיוון, ביום האפייה בין 10:00 ל־14:00',
  delivery: 'משלוח עד הבית בתוך עין זיוון, בלי תוספת תשלום',
  payment: 'משלמים בביט, בפייבוקס או במזומן באיסוף',
  area: 'עין זיוון, רמת הגולן',

  // הודעה מיוחדת שמוצגת בראש האתר (למשל "השבוע אין אפייה"). ריק = בלי הודעה.
  notice: '',
  ordersOpen: true,

  // מחירים שמסומנים tmp: true הם זמניים ועדיין לא אושרו
  products: [
    { id: 'challah',   name: 'חלה קלועה',        price: 25, unit: 'חלה',    image: 'images/challah.jpg',   tmp: true,
      desc: 'חלה רכה וזהובה, קלועה ביד ונאפית בבוקר יום האפייה.' },
    { id: 'sourdough', name: 'לחם מחמצת',        price: 22, unit: 'כיכר',   image: 'images/sourdough.jpg',
      desc: 'לחם מחמצת קלאסי, עם קרום פריך ומרקם אוורירי.' },
    { id: 'spelt',     name: 'כוסמין מלא',       price: 25, unit: 'כיכר',   image: 'images/spelt.jpg',
      desc: 'לחם מחמצת מכוסמין מלא עם זרעי חמנייה, עשיר בסיבים, בטעם אגוזי ומזין.' },
    { id: 'olives',    name: 'לחם זיתים',        price: 25, unit: 'כיכר',   image: 'images/olives.jpg',
      desc: 'לחם מחמצת עם זיתים עסיסיים, בארומה ים־תיכונית.' },
    { id: 'sesame',    name: 'בגט שומשום',       price: 12, unit: 'בגט',    image: 'images/sesame.jpg',    tmp: true,
      desc: 'בגט מצופה שומשום, פריך מבחוץ ורך מבפנים.' },
    { id: 'matbucha',  name: 'מטבוחה ביתית',     price: 30, unit: 'צנצנת',  image: 'images/matbucha.jpg',  tmp: true,
      desc: 'פלפלים אדומים, עגבניות והרבה שום, מבושלים לאט על אש קטנה.' }
  ]
};
