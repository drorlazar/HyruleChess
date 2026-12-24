/* game-app.js: install, full screen and mute for every game in ~/Personal/Games (see CLAUDE.md, section 6).
   Copy it into the game and load it as a plain <script> in <head>, before the game: the browser may offer
   the install prompt early, and it is only offered once.

   Logic only, for a game that draws its own buttons:
     GameApp.canInstall            false when already running as an installed app: hide the button
     GameApp.install()             call straight from a click or key press
     GameApp.canFull / isFull / toggleFull()
     GameApp.isDialogOpen / closeDialog()
     GameApp.onChange(fn)          something above changed: redraw

   Ready-made buttons, for a game without its own:
     const bar = GameApp.bar({
       show: ['mute', 'full', 'install'],
       isMuted: () => bool, setMuted: on => {},
       corner: 'top right',                      // also 'top left', 'bottom right', 'bottom left'
       inset: '14px',
       theme: { bg, fg, border, radius, font, accent },
     });
     bar.visible(bool)    show it on the title screen only
     bar.refresh()        the mute state changed somewhere else
*/
(() => {
  'use strict';
  if (window.GameApp) return;
  const D = document, R = D.documentElement, ua = navigator.userAgent;
  const mq = (q) => matchMedia(q).matches;
  const subs = new Set();
  const changed = () => subs.forEach((f) => { try { f(); } catch (e) { console.error(e); } });

  // ---------- full screen ----------
  const ask = R.requestFullscreen || R.webkitRequestFullscreen;
  const quit = D.exitFullscreen || D.webkitExitFullscreen;
  const isFull = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
  const canFull = () => !!ask && !!(D.fullscreenEnabled || D.webkitFullscreenEnabled);
  const toggleFull = () => {
    if (!canFull()) { openDialog('full'); return; }
    try {
      const p = isFull() ? quit.call(D) : ask.call(R, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* old browsers */ }
  };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(n, changed);

  // ---------- install ----------
  let offer = null, justInstalled = false;
  const framed = (() => { try { return window.top !== window; } catch (e) { return true; } })();
  // Read once, while the page cannot be in button-made full screen yet: that also counts as display-mode fullscreen.
  const asApp = navigator.standalone === true || mq('(display-mode: standalone)') || (!isFull() && mq('(display-mode: fullscreen)'));
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; changed(); });
  addEventListener('appinstalled', () => { offer = null; justInstalled = true; closeDialog(); changed(); });
  const canInstall = () => !asApp && !justInstalled;

  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const firefox = /Firefox|FxiOS/.test(ua);
  const edge = /Edg/.test(ua);
  const chromium = /Chrome|Chromium|CriOS|Edg|OPR/.test(ua);
  const macSafari = !ios && /Macintosh/.test(ua) && /Safari/.test(ua) && !chromium && !firefox;

  const steps = () => {
    if (ios) return ['Tap Share. It may be inside the \u2022\u2022\u2022 menu.', 'Choose Add to Home Screen, then Add.', 'Open the game from its new icon.'];
    if (android) return firefox
      ? ['Open the browser menu.', 'Choose Add app to Home screen.', 'Open the game from its new icon.']
      : ['Open the \u22ee menu.', 'Choose Add to Home screen, then Install.', 'Open the game from its new icon.'];
    if (macSafari) return ['Open the File menu.', 'Choose Add to Dock, then Add.', 'Open the game from the Dock.'];
    if (edge) return ['Open the \u2022\u2022\u2022 menu.', 'Choose More tools, then Apps.', 'Choose Install this site as an app.'];
    if (chromium) return ['Open the \u22ee menu.', 'Choose Cast, save and share.', 'Choose Install page as app.'];
    return null;
  };

  const install = async () => {
    if (!canInstall()) return 'installed';
    if (offer && !framed) {
      const e = offer; offer = null; // the browser allows one use of each offer
      try { await e.prompt(); const c = await e.userChoice; changed(); return c.outcome; } catch (err) { /* show the steps instead */ }
    }
    openDialog('install');
    return 'steps';
  };

  // ---------- the dialog with the steps ----------
  let theme = {}, box = null, back = null;
  const CSS = `
    :host{all:initial}
    *{box-sizing:border-box;margin:0}
    [hidden]{display:none!important}
    button,a{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
    .bar{position:fixed;z-index:2147483000;display:flex;gap:10px;font:700 14px/1 var(--font)}
    .bar button{display:flex;align-items:center;justify-content:center;gap:8px;min-width:44px;height:44px;padding:0 11px;border:var(--border);border-radius:var(--radius);background:var(--bg);color:var(--fg);transition:transform .12s ease-out}
    .bar button:active{transform:scale(.95)}
    svg{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
    :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
    .veil{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;overflow:auto;padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:rgba(0,0,0,.62);font:500 16px/1.45 var(--font);color:var(--fg)}
    .card{width:min(400px,100%);padding:22px;border:var(--border);border-radius:min(var(--radius),22px);background:var(--bg);text-align:left}
    h2{font-size:21px;line-height:1.2;margin-bottom:12px}
    ol{padding-left:1.35em;display:grid;gap:8px}
    p{margin-top:12px}
    p:first-of-type{margin-top:0}
    p+ol,ol+p{margin-top:12px!important}
    .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
    .row>*{flex:1;min-height:46px;padding:0 16px;display:grid;place-items:center;border-radius:min(var(--radius),14px);border:var(--border);background:transparent;font-weight:700;text-decoration:none;white-space:nowrap}
    .row .main{background:var(--accent);color:var(--on-accent)}
    @media (prefers-reduced-motion:reduce){.bar button{transition:none}}`;
  const ICON = {
    install: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',
    full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    small: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
    on: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.3a8 8 0 0 1 0 11.4"/>',
    off: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5m0-5-5 5"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  const T = () => ({ bg: '#17171f', fg: '#fff', border: '2px solid rgba(255,255,255,.28)', radius: '14px', font: 'system-ui,sans-serif', accent: '#ffd166', onAccent: '#17171f', ...theme });
  // Its own shadow root: the game's styles cannot reach in, and a strict style policy does not block it.
  const host = (label) => {
    const h = D.createElement('div'), s = h.attachShadow({ mode: 'open' }), t = T();
    const vars = `:host{--bg:${t.bg};--fg:${t.fg};--border:${t.border};--radius:${t.radius};--font:${t.font};--accent:${t.accent};--on-accent:${t.onAccent}}`;
    try { const c = new CSSStyleSheet(); c.replaceSync(CSS + vars); s.adoptedStyleSheets = [c]; }
    catch (e) { const c = D.createElement('style'); c.textContent = CSS + vars; s.append(c); }
    h.dataset.gameApp = label;
    D.body.append(h);
    return [h, s];
  };
  // Many games listen for any press on the page. Presses on these controls are not game input.
  const quiet = (n) => { for (const e of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click']) n.addEventListener(e, (v) => v.stopPropagation()); };

  function closeDialog() {
    if (!box) return;
    box.remove(); box = null; removeEventListener('keydown', keys, true);
    if (back && back.focus) back.focus();
    back = null; changed();
  }
  function keys(e) {
    e.stopImmediatePropagation(); // the game must not react behind the dialog
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
    if (e.key !== 'Tab') return;
    const all = [...box.shadowRoot.querySelectorAll('a,button')], at = all.indexOf(box.shadowRoot.activeElement);
    e.preventDefault(); all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
  }
  function openDialog(why) {
    if (box) return;
    back = D.activeElement && D.activeElement.shadowRoot ? D.activeElement.shadowRoot.activeElement : D.activeElement;
    const [h, s] = host('dialog'), list = steps(), full = why === 'full';
    const veil = D.createElement('div'); veil.className = 'veil';
    const title = full ? 'Play full screen' : 'Install the game';
    let text, main = '';
    if (framed) {
      text = `<p>${full ? 'Full screen is not available here.' : 'A game can only be installed from its own page.'} Open it in a new tab first.</p>`;
      main = '<a class="main" target="_blank" rel="noopener">Open the game</a>';
    } else if (list) {
      text = `${full ? '<p>This browser only allows full screen for installed games.</p>' : ''}<ol>${list.map((x) => `<li>${x}</li>`).join('')}</ol>`;
      if (!ios) text += '<p>Already installed? Open it from your apps.</p>';
    } else text = '<p>This browser cannot install games. Open this page in Chrome, Edge or Safari to install it.</p>';
    veil.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="t"><h2 id="t">${title}</h2>${text}<div class="row">${main}<button type="button"${main ? '' : ' class="main"'}>Close</button></div></div>`;
    const a = veil.querySelector('a'); if (a) a.href = location.href;
    veil.querySelector('button').onclick = closeDialog;
    veil.onclick = (e) => { if (e.target === veil) closeDialog(); };
    s.append(veil); box = h; quiet(h);
    addEventListener('keydown', keys, true);
    veil.querySelector('.main').focus(); changed();
  }

  // ---------- ready-made buttons ----------
  function bar(o) {
    theme = { ...theme, ...o.theme };
    const [h, s] = host('bar'), n = D.createElement('div'), b = {}, inset = o.inset || '14px';
    n.className = 'bar';
    for (const side of (o.corner || 'top right').split(' ')) n.style[side] = `calc(${inset} + env(safe-area-inset-${side}, 0px))`;
    const act = { mute: () => { o.setMuted(!o.isMuted()); draw(); }, full: toggleFull, install };
    for (const k of o.show || ['mute', 'full', 'install']) {
      b[k] = D.createElement('button'); b[k].type = 'button'; b[k].dataset.k = k; b[k].onclick = act[k]; n.append(b[k]);
    }
    const put = (k, icon, label, text) => {
      if (!b[k] || b[k].dataset.s === icon + label) return;
      b[k].dataset.s = icon + label; b[k].innerHTML = svg(icon) + (text ? `<span>${text}</span>` : ''); b[k].setAttribute('aria-label', label); b[k].title = label;
    };
    function draw() {
      if (b.mute) { const m = !!o.isMuted(); put('mute', m ? 'off' : 'on', m ? 'Turn sound on' : 'Mute'); }
      put('full', isFull() ? 'small' : 'full', isFull() ? 'Leave full screen' : 'Full screen');
      put('install', 'install', 'Install the game', o.installText === undefined ? 'Install' : o.installText);
      if (b.full) b.full.hidden = asApp && !canFull();
      if (b.install) b.install.hidden = !canInstall();
    }
    s.append(n); quiet(h); draw(); subs.add(draw);
    return { el: h, refresh: draw, visible: (v) => { h.style.display = v ? '' : 'none'; } };
  }

  window.GameApp = {
    get canInstall() { return canInstall(); }, get canFull() { return canFull(); }, get isFull() { return isFull(); },
    get isDialogOpen() { return !!box; }, asApp, framed, install, toggleFull, closeDialog, bar,
    theme(t) { theme = { ...theme, ...t }; }, onChange(f) { subs.add(f); return () => subs.delete(f); },
  };
})();
