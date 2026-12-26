// Hebrew. The game is written in English; this file turns what reaches the page into Hebrew just before it is painted.
//   HE.tr(text)   one line; unknown text stays as it is      HE.lang      'en' | 'he'      HE.set('he' | 'en')      HE.onChange(fn)
// The English stays in memory, so switching works at once. Nothing here touches what online players send each other: names, codes and
// moves go through as typed. Anything inside translate="no" (names, room codes, move notation, the two developer editors) is left alone.
// scripts/test-hebrew.mjs opens every screen and fails on English that is left.
(function () {
  'use strict';
  const LRM = '\u200e', iso = (s) => `\u2068${s}\u2069`;
  // One word for one thing: Hyrule היירול, Ganon גאנון, move מהלך, room חדר, opponent יריב, resign כניעה, Chronicle יומן הקרב. The player is spoken to in the plural.
  const LINES = {
    // lobby
    Credits: 'קרדיטים', Controller: 'שלט', 'Install the game': 'התקנת המשחק', 'The Battle for the Triforce': 'הקרב על הטרייפורס', 'HYRULE CHESS': 'HYRULE CHESS', 'Hyrule Chess': 'Hyrule Chess',
    'Quick Duel': 'דו־קרב מהיר', 'Local hot-seat': 'שניים על אותו מסך', 'Face Ganon': 'מול גאנון', 'Vs CPU': 'נגד המחשב', 'Play Online': 'משחק ברשת', 'Challenge a friend': 'מזמינים חברים לקרב',
    'Choose Your Trial': 'בחרו את המבחן שלכם', Courage: 'אומץ', Wisdom: 'חוכמה', Power: 'כוח', 'Your name': 'השם שלכם', Link: 'לינק', 'Create Room': 'פתיחת חדר', 'Join Room': 'כניסה לחדר', 'Room code': 'קוד החדר', Join: 'כניסה', 'Resume room': 'חזרה לחדר',
    'Share this code with your friend': 'שלחו את הקוד לחברים', 'Copy code': 'העתקת הקוד', 'Copied!': 'הועתק!', 'Waiting for opponent…': 'ממתינים ליריב…', 'Models:': 'דגמים:', 'v1 Low-Poly': `${LRM}v1 פשוטים`, 'v2 Switch': `${LRM}v2 מפורטים`,
    'Turn sound on (M)': 'הפעלת צליל (M)', 'Mute (M)': 'השתקה (M)', 'Turn sound on': 'הפעלת צליל', Mute: 'השתקה', 'Mute toggle': 'השתקה והפעלה', 'Mute / Unmute': 'השתקה / הפעלה', 'Mute / Unmute (M)': 'השתקה / הפעלה (M)', 'Master volume': 'עוצמת הצליל', 'Leave full screen': 'יציאה ממסך מלא', 'Full screen': 'מסך מלא',
    // credits
    'Created by': 'נוצר בידי', 'Dror Lazar': 'דרור לזר', 'drorlazar.vercel.app': 'drorlazar.vercel.app', Close: 'סגירה',
    'A non-commercial fan game. The Legend of Zelda and its characters belong to Nintendo, which has no part in this game.': 'משחק מעריצים לא מסחרי. The Legend of Zelda והדמויות שלו שייכים ל-Nintendo, שאין לה חלק במשחק הזה.',
    'Built with three.js (MIT). Font: Cinzel (Open Font License).': 'נבנה עם three.js (MIT). גופנים: Cinzel, ולעברית Suez One ו-Frank Ruhl Libre (Open Font License).',
    // the match
    CHECKMATE: 'שח מט', Hyrule: 'היירול', Ganon: 'גאנון', You: 'אתם', Player: 'שחקן/ית', Opponent: 'היריב', "Hyrule's Turn": 'התור של היירול', "Ganon's Turn": 'התור של גאנון', "Hyrule's turn": 'עכשיו התור של היירול', "Ganon's turn": 'עכשיו התור של גאנון', 'Your Turn': 'התור שלכם', 'Your turn': 'התור שלכם',
    '● Active': '● בתור', 'Waiting…': 'ממתין…', Captured: 'נלכדו', '⚜ GAME ⚜': '⚜ המשחק ⚜', Chronicle: 'יומן הקרב', '↻ New': '↻ חדש', '◆ Menu': '◆ תפריט', '⚑ Resign': '⚑ כניעה', Resign: 'כניעה', Menu: 'תפריט', Move: 'מהלך', 'New Game': 'משחק חדש', 'New game': 'משחק חדש', 'Pause (Esc or P)': 'הפסקה (Esc או P)', Pause: 'הפסקה',
    'Begin the duel.': 'הקרב מתחיל.', 'Ganon is thinking...': 'גאנון חושב...', 'Summoning the armies of Hyrule...': 'מזמנים את צבאות היירול...', 'Choose Promotion': 'לאיזה כלי מכתירים?', Queen: 'מלכה', Rook: 'צריח', Bishop: 'רץ', Knight: 'פרש',
    // the end
    'Victory!': 'ניצחון!', 'Hyrule has prevailed!': 'היירול ניצחה!', 'Draw!': 'תיקו!', 'The battle ends in a stalemate.': 'הקרב נגמר בלי הכרעה.', 'Hyrule Prevails!': 'היירול ניצחה!', 'You have defeated Ganon!': 'הבסתם את גאנון!', 'Hyrule forces are victorious!': 'כוחות היירול ניצחו!', 'Ganon Triumphs!': 'גאנון ניצח!', 'The darkness has won...': 'החושך ניצח...', "Ganon's forces are victorious!": 'הכוחות של גאנון ניצחו!', 'Play Again': 'עוד קרב', 'Main Menu': 'תפריט ראשי', 'Main menu': 'תפריט ראשי',
    // pause
    Paused: 'הפסקה', Resume: 'ממשיכים', Sound: 'צליל', 'Sound: off': 'צליל: כבוי', 'Sound: on': 'צליל: פועל', 'Resign the match?': 'בטוח להיכנע?', 'Ask for a rematch': 'הצעה לקרב חוזר', 'Language: English': 'שפה: עברית', Done: 'סיום', Delete: 'מחיקה', Space: 'רווח',
    // online
    'Opponent left': 'היריב עזב', 'Rematch requested…': 'הצעתם קרב חוזר…', 'Network error: move not sent': 'שגיאת רשת: המהלך לא נשלח', 'Network error: promotion not sent': 'שגיאת רשת: ההכתרה לא נשלחה', 'Online play not configured. Edit FIREBASE_CONFIG in net.js — see README.': 'המשחק ברשת לא זמין כרגע.', 'Enter your name first': 'קודם כתבו את השם שלכם', 'Enter a room code': 'כתבו את קוד החדר',
    'Firebase init failed — check console for details': 'החיבור לשרת נכשל. נסו שוב עוד מעט.', 'Could not allocate room code — please retry': 'לא הצלחנו לפתוח חדר. נסו שוב.', 'Invalid room code': 'קוד החדר לא תקין', 'That room has already ended': 'הקרב בחדר הזה כבר נגמר', 'Room is full': 'החדר מלא', 'Room expired': 'תוקף החדר פג', 'Room already ended': 'הקרב בחדר הזה כבר נגמר', 'Slot no longer belongs to you — join as a new player': 'המקום שלכם נתפס. היכנסו לחדר מחדש.', 'Resume failed': 'החזרה לחדר נכשלה', 'Not in a room': 'אתם לא בחדר',
    'Reconnecting…': 'מתחברים מחדש…', Reconnected: 'התחברתם מחדש', 'Reconnecting to your match': 'חוזרים לקרב שלכם', 'Contacting Firebase…': 'יוצרים קשר עם השרת…', Cancel: 'ביטול', 'Signing in…': 'נכנסים…', 'Reading room state…': 'בודקים מה קורה בחדר…', 'Reclaiming your seat…': 'תופסים את המקום שלכם…', 'Replaying moves…': 'משחזרים את המהלכים…', 'Entering the arena…': 'נכנסים לזירה…', 'Could not reconnect': 'לא הצלחנו להתחבר מחדש', 'Unknown error': 'שגיאה לא ידועה',
    // controller (game-pad.js)
    'Next square': 'המשבצת הבאה', Choose: 'בחירה', 'Next piece': 'הכלי הבא', 'Reset view': 'איפוס המבט', 'Choose and move': 'בחירה והזזה', 'Previous piece or square': 'הכלי או המשבצת הקודמים', 'Next piece or square': 'הכלי או המשבצת הבאים', 'Zoom out': 'התרחקות', 'Zoom in': 'התקרבות',
    'Controller connected': 'השלט חובר', 'Controller disconnected': 'השלט התנתק', 'Press a button': 'לחצו על כפתור', Rumble: 'רטט', On: 'פועל', Off: 'כבוי', 'Reset buttons': 'איפוס הכפתורים', 'Connect a controller and press any button on it.': 'חברו שלט ולחצו על כפתור כלשהו בו.', 'The browser needs a click or a tap for full screen.': 'כדי לעבור למסך מלא הדפדפן צריך לחיצה או הקשה.',
    'Left stick': 'סטיק שמאלי', 'Right stick': 'סטיק ימני', 'D-pad up': 'חץ למעלה', 'D-pad down': 'חץ למטה', 'D-pad left': 'חץ שמאלה', 'D-pad right': 'חץ ימינה', Cross: 'איקס', Circle: 'עיגול', Square: 'ריבוע', Triangle: 'משולש',
    // full screen and install (game-app.js)
    'Hold Esc to leave full screen': 'לחיצה ארוכה על Esc יוצאת ממסך מלא', 'Play full screen': 'משחקים במסך מלא', 'Full screen is not available here. Open it in a new tab first.': 'אי אפשר לעבור כאן למסך מלא. קודם פתחו את המשחק בלשונית חדשה.', 'A game can only be installed from its own page. Open it in a new tab first.': 'אפשר להתקין משחק רק מהדף שלו. קודם פתחו אותו בלשונית חדשה.', 'Open the game': 'פתיחת המשחק', 'This browser only allows full screen for installed games.': 'בדפדפן הזה מסך מלא עובד רק במשחקים מותקנים.', 'Already installed? Open it from your apps.': 'כבר מותקן? פתחו אותו מהאפליקציות שלכם.', 'This browser cannot install games. Open this page in Chrome, Edge or Safari to install it.': 'הדפדפן הזה לא יכול להתקין משחקים. כדי להתקין, פתחו את הדף ב-Chrome, ב-Edge או ב-Safari.',
    'Tap Share. It may be inside the ••• menu.': 'הקישו על שיתוף. ייתכן שהוא בתוך תפריט •••.', 'Choose Add to Home Screen, then Add.': 'בחרו "הוספה למסך הבית" ואז "הוספה".', 'Open the game from its new icon.': 'פתחו את המשחק מהסמל החדש שלו.', 'Open the browser menu.': 'פתחו את תפריט הדפדפן.', 'Choose Add app to Home screen.': 'בחרו "הוספת האפליקציה למסך הבית".', 'Open the ⋮ menu.': 'פתחו את תפריט ⋮.', 'Choose Add to Home screen, then Install.': 'בחרו "הוספה למסך הבית" ואז "התקנה".', 'Open the File menu.': 'פתחו את תפריט "קובץ".', 'Choose Add to Dock, then Add.': 'בחרו "הוספה ל-Dock" ואז "הוספה".', 'Open the game from the Dock.': 'פתחו את המשחק מה-Dock.', 'Open the ••• menu.': 'פתחו את תפריט •••.', 'Choose More tools, then Apps.': 'בחרו "כלים נוספים" ואז "אפליקציות".', 'Choose Install this site as an app.': 'בחרו "התקנת האתר הזה כאפליקציה".', 'Choose Cast, save and share.': 'בחרו "העברה, שמירה ושיתוף".', 'Choose Install page as app.': 'בחרו "התקנת הדף כאפליקציה".',
  };
  const PATTERNS = [
    [/^Move (\d+)$/, (m) => `מהלך ${m[1]}`],
    [/^Resume room (.+)$/, (m) => `חזרה לחדר ${iso(m[1])}`],
    [/^Reconnected to (.+)$/, (m) => `חזרתם לחדר ${iso(m[1])}`],
    [/^Room not found: (.+)$/, (m) => `לא נמצא חדר עם הקוד ${iso(m[1])}`],
    [/^No resume data for (.+)$/, (m) => `אי אפשר לחזור לחדר ${iso(m[1])}`],
    [/^Reconnecting \(attempt (\d+)\/(\d+)\)…$/, (m) => `מתחברים מחדש (ניסיון ${m[1]} מתוך ${m[2]})…`],
    [/^(.+) joined$/, (m) => `${iso(m[1])} כאן! מתחילים`],
    [/^(.+)'s Turn$/, (m) => `התור של ${iso(m[1])}`],
    [/^(You|Hyrule|Ganon|Player|Opponent): (\S+)$/, (m) => `${LINES[m[1]]}: ${iso(m[2])}`],
    [/^([^:]+): ([KQRBNa-hO][\w+#=x-]*)$/, (m) => `${iso(m[1])}: ${iso(m[2])}`],
    [/^((?:A|B|X|Y|LB|RB|LT|RT|View|Menu|Home|L[123]|R[123]|Create|Options|PS|Cross|Circle|Square|Triangle)(?: |$)){1,2}$/, (m) => m[0].split(' ').map((k) => (/^(Cross|Circle|Square|Triangle)$/.test(k) ? LINES[k] : k)).join(' ')],
  ];
  const KEY = 'hyruleChess.lang', ATTR = ['aria-label', 'title', 'placeholder', 'alt'], R = document.documentElement;
  const MAP = new Map(Object.entries(LINES)), BACK = new Map([...MAP].map(([a, b]) => [b, a])), was = new WeakMap(), roots = new Set(), subs = new Set(), missing = new Set();
  let L = 'en';
  function tr(text) {
    if (L === 'en' || typeof text !== 'string') return text;
    const s = text.replace(/\s+/g, ' ').trim(); if (!/[A-Za-z]/.test(s)) return text;
    let r = MAP.get(s);
    if (r === undefined) for (const [re, f] of PATTERNS) { const m = re.exec(s); if (m) { r = f(m); break; } }
    if (r === undefined) { missing.add(s); return text; }
    return (/^\s/.test(text) ? ' ' : '') + r + (/\s$/.test(text) ? ' ' : '');
  }
  function turn(n, k, now, set) {
    if (!now) return; let o = was.get(n); if (!o) was.set(n, o = {});
    // code that reads a label and later puts it back hands over Hebrew: BACK finds the English again
    const en = o[k] && o[k][1] === now ? o[k][0] : BACK.get(now) || now, out = tr(en); o[k] = [en, out]; if (out !== now) set(out);
  }
  const leave = (e) => !e || /^(STYLE|SCRIPT|NOSCRIPT|TITLE)$/.test(e.nodeName) || (e.closest && !!e.closest('[translate=no]'));
  const key = (n) => n.parentNode && n.parentNode.nodeName === 'B' && /^(Menu|View|Home|Create|Options)$/.test(n.nodeValue); // the name printed on a controller's button
  const text = (n) => { if (!leave(n.parentNode) && !key(n)) turn(n, '#', n.nodeValue, (v) => { n.nodeValue = v; }); };
  const label = (e, a) => { if (!leave(e)) turn(e, a, e.getAttribute(a), (v) => e.setAttribute(a, v)); };
  function all(root) {
    if (root.nodeType === 3) { text(root); return; } if (root.nodeType !== 1 && root.nodeType !== 11) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = root; n; n = w.nextNode()) if (n.nodeType === 3) text(n); else if (n.nodeType === 1) { for (const a of ATTR) if (n.hasAttribute(a)) label(n, a); if (n.shadowRoot) watch(n.shadowRoot); }
  }
  function watch(root) {
    if (roots.has(root)) return; for (const r of roots) if (r.host && !r.host.isConnected) roots.delete(r); roots.add(root);
    new MutationObserver((l) => {
      if (L === 'en') { for (const m of l) for (const n of m.addedNodes) if (n.shadowRoot) watch(n.shadowRoot); return; }
      for (const m of l) { if (m.type === 'childList') m.addedNodes.forEach(all); else if (m.type === 'characterData') text(m.target); else label(m.target, m.attributeName); }
    }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    if (L !== 'en') all(root);
  }
  function set(l, keep) {
    L = l === 'he' ? 'he' : 'en'; R.lang = L; R.dir = L === 'he' ? 'rtl' : 'ltr';
    if (keep !== false) try { localStorage.setItem(KEY, L); } catch (e) { /* blocked: it lasts for the visit */ }
    roots.forEach(all); subs.forEach((f) => f(L));
  }
  let l = (/^(he|en)$/.exec(new URLSearchParams(location.search).get('lang')) || [])[0]; /* ?lang=he or en in the address, from Ding!, comes first */ if (!l) try { l = localStorage.getItem(KEY); } catch (e) { /* blocked */ }
  set(l || (/^(he|iw)\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'he' : 'en'), false);
  watch(R);
  window.HE = { tr, set, missing, onChange: (f) => { subs.add(f); f(L); }, toggle: () => set(L === 'he' ? 'en' : 'he'), get lang() { return L; }, KNOWN: ['You', 'Hyrule', 'Ganon', 'Player', 'Opponent'] };
})();
