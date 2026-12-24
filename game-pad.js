/* game-pad.js: game controller support for every game in ~/Personal/Games (see CLAUDE.md, section 1).
   Copy it into the game and load it as a plain <script> before the game's own code.

     const pad = GamePad.setup({
       id: 'my-game',                         // where the player's choices are saved
       actions: [                             // the buttons a player can change
         { id: 'fire', label: 'Fire', button: 0 },
         { id: 'pause', label: 'Pause', button: 9 },
       ],
       players: () => 1,                      // 2 in local two-player: each player gets their own controller
       menu: () => element or null,           // the open menu, or null while playing
       first: '.play',                        // what to select first in a menu (optional selector)
       back: () => {},                        // B in a menu, when no dialog is open
       press: (action, player) => {},         // while playing
       release: (action, player) => {},
       frame: (dt) => {},                     // every frame while playing, after the presses (sticks: pad.stick)
       lost: (player) => {},                  // a controller went away while playing: pause here
       toast: (text) => {},                   // optional: the game's own message style
       text: { connected: '...' },            // optional: translations, keys as in TEXT below
       theme: { bg, fg, border, radius, font, accent, onAccent },
     });

     pad.held(action, player = 0)     true while down
     pad.value(action, player = 0)    0..1, for triggers
     pad.stick(player = 0, side = 'left')   { x, y } with a dead zone; the left one includes the d-pad
     pad.rumble(strength 0..1, ms, player = 0)
     pad.name(action, player = 0)     what is printed on the button: 'A', 'Cross', 'LT', 'R2'
     pad.count                        controllers connected
     pad.active                       the last input came from a controller: show button hints
     pad.onActive(fn)
     pad.settings()                   opens the panel to change buttons and switch rumble off

   In menus: d-pad or left stick moves, A selects, B goes back, left and right change a slider.
   A press that closes a menu is not also a press in the game. Standard button numbers: 0 A, 1 B, 2 X, 3 Y,
   4 LB, 5 RB, 6 LT, 7 RT, 8 Back, 9 Start, 10 LS, 11 RS, 12 up, 13 down, 14 left, 15 right. */
(() => {
  'use strict';
  if (window.GamePad) return;
  const D = document;
  const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick', 'Right stick', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home'];
  const SONY = ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'PS'];
  const TEXT = {
    connected: 'Controller connected', disconnected: 'Controller disconnected', title: 'Controller', player: 'Player',
    press: 'Press a button', rumble: 'Rumble', on: 'On', off: 'Off', reset: 'Reset buttons', close: 'Close',
    none: 'Connect a controller and press any button on it.', click: 'The browser needs a click or a tap for full screen.',
  };
  const DEAD = 0.22, FIRST = 380, NEXT = 130, DOWN = 0.5;
  const raw = () => { try { return [...navigator.getGamepads()].filter((g) => g && g.connected && g.buttons.length); } catch (e) { return []; } };
  const down = (b) => !!b && (b.pressed || b.value > DOWN);

  function setup(o) {
    const text = { ...TEXT, ...o.text }, KEY = `gamepad.${o.id}`, acts = o.actions || [];
    const theme = { bg: '#17171f', fg: '#fff', border: '2px solid rgba(255,255,255,.28)', radius: '14px', font: 'system-ui,sans-serif', accent: '#ffd166', onAccent: '#17171f', ...o.theme };
    const fresh = () => Object.fromEntries(acts.map((a) => [a.id, a.button]));
    let save = { rumble: true, bind: [fresh(), fresh()] };
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s) save = { rumble: s.rumble !== false, bind: [0, 1].map((p) => { const f = fresh(); for (const k in f) if (Number.isInteger(s.bind?.[p]?.[k])) f[k] = s.bind[p][k]; return f; }) };
    } catch (e) { /* private window or old data */ }
    const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* not saved */ } };

    const players = () => (o.players ? o.players() : 1);
    // One player: every controller plays. Two: the first connected is player 1, the second player 2.
    const of = (p) => { const l = raw(); return players() < 2 ? l : l[p] ? [l[p]] : []; };
    const was = new Map(), eaten = new Map(); // by controller: buttons down last frame; buttons a menu already used
    const set = (m, i) => { if (!m.has(i)) m.set(i, new Set()); return m.get(i); };
    const live = (g, b) => down(g.buttons[b]) && !set(eaten, g.index).has(b);
    const held = (a, p = 0) => of(p).some((g) => live(g, save.bind[players() < 2 ? 0 : p][a]));
    const value = (a, p = 0) => Math.max(0, ...of(p).map((g) => { const b = save.bind[players() < 2 ? 0 : p][a]; return set(eaten, g.index).has(b) ? 0 : g.buttons[b]?.value || 0; }));
    const axis = (g, side) => {
      const k = side === 'right' ? 2 : 0, x = g.axes[k] || 0, y = g.axes[k + 1] || 0, m = Math.hypot(x, y);
      if (m < DEAD) return { x: 0, y: 0 };
      const n = Math.min(1, (m - DEAD) / (1 - DEAD)) / m; return { x: x * n, y: y * n };
    };
    const cross = (g, eat) => { const b = (i) => (eat ? live(g, i) : down(g.buttons[i])) ? 1 : 0; return { x: b(15) - b(14), y: b(13) - b(12) }; };
    const stick = (p = 0, side = 'left') => {
      let best = { x: 0, y: 0 };
      for (const g of of(p)) for (const v of side === 'left' ? [axis(g, side), cross(g, true)] : [axis(g, side)]) if (Math.hypot(v.x, v.y) > Math.hypot(best.x, best.y)) best = v;
      return best;
    };
    const rumble = (s, ms = 120, p = 0) => {
      if (!save.rumble || (!active && players() < 2)) return;
      const k = Math.max(0, Math.min(1, s));
      for (const g of of(p)) { try { g.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * 0.7 })?.catch?.(() => {}); } catch (e) { /* no motors */ } }
    };
    const label = (b, p = 0) => { const g = of(p)[0] || raw()[0]; return ((g && /054c|dualshock|dualsense|playstation|^wireless controller/i.test(g.id) ? SONY : XBOX)[b]) || `Button ${b + 1}`; };
    const name = (a, p = 0) => label(save.bind[players() < 2 ? 0 : p][a], p);

    // ---------- controller or something else in use ----------
    let active = false; const subs = new Set();
    const use = (v) => { if (v === active) return; active = v; D.documentElement.toggleAttribute('data-pad', v); if (!v) unmark(); subs.forEach((f) => f(v)); };
    for (const n of ['pointerdown', 'keydown', 'mousemove']) addEventListener(n, (e) => { if (e.isTrusted && (n !== 'mousemove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 3)) use(false); }, { capture: true, passive: true });

    // ---------- messages ----------
    const CSS = `:host{all:initial}*{box-sizing:border-box;margin:0}
      .say{position:fixed;z-index:2147483002;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translateX(-50%);max-width:calc(100% - 32px);padding:12px 18px;pointer-events:none}
      .say,.card{background:${theme.bg};color:${theme.fg};border:${theme.border};border-radius:min(${theme.radius},20px);font:700 16px/1.4 ${theme.font}}
      .veil{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;overflow:auto;padding:16px;background:rgba(0,0,0,.66)}
      .card{width:min(430px,100%);max-height:100%;overflow:auto;padding:20px;font-weight:500}
      h2{font-size:22px;line-height:1.2;margin-bottom:10px}h3{font-size:16px;margin:14px 0 4px}p{margin-bottom:6px}
      button{font:700 16px ${theme.font};color:inherit;min-height:46px;padding:0 14px;border:${theme.border};border-radius:min(${theme.radius},14px);background:transparent;cursor:pointer;touch-action:manipulation}
      .row{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;margin-top:8px;text-align:start}
      .row.on,.main{background:${theme.accent};color:${theme.onAccent}}
      .end{display:flex;gap:10px;margin-top:16px}.end button{flex:1}
      :focus-visible,.pad{outline:3px solid ${theme.accent};outline-offset:3px}`;
    const host = (tag) => { const h = D.createElement('div'), s = h.attachShadow({ mode: 'open' }); h.dataset.gamePad = tag; h.dir = D.documentElement.dir || 'ltr'; try { const c = new CSSStyleSheet(); c.replaceSync(CSS); s.adoptedStyleSheets = [c]; } catch (e) { const c = D.createElement('style'); c.textContent = CSS; s.append(c); } D.body.append(h); return [h, s]; };
    let said = null, sayT = 0;
    const say = (t) => {
      if (o.toast) { o.toast(t); return; }
      said?.remove(); clearTimeout(sayT); const [h, s] = host('message'), d = D.createElement('div'); d.className = 'say'; d.setAttribute('role', 'status'); d.textContent = t; s.append(d); said = h; sayT = setTimeout(() => h.remove(), 2600);
    };

    // ---------- moving around menus ----------
    let mark = null, clicked = -9999;
    const ring = (() => { try { const c = new CSSStyleSheet(); c.replaceSync(`[data-pad-on]{outline:3px solid ${theme.accent}!important;outline-offset:3px!important}`); D.adoptedStyleSheets = [...D.adoptedStyleSheets, c]; return true; } catch (e) { return false; } })();
    function unmark() { if (mark) { mark.removeAttribute('data-pad-on'); mark.classList.remove('pad'); if (!ring) mark.style.outline = ''; } mark = null; }
    const go = (e) => { unmark(); mark = e; e.setAttribute('data-pad-on', ''); if (e.getRootNode() !== D) e.classList.add('pad'); else if (!ring) e.style.outline = `3px solid ${theme.accent}`; e.focus({ preventScroll: true, focusVisible: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    const top = () => {
      if (panel) return panel.shadowRoot;
      const g = D.querySelector('[data-game-app=dialog]'); if (g) return g.shadowRoot;
      const d = [...D.querySelectorAll('dialog[open]')].pop(); if (d) return d;
      return o.menu ? o.menu() : null;
    };
    const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && !e.closest('[inert],[aria-hidden=true]') && (e.checkVisibility ? e.checkVisibility({ visibilityProperty: true }) : true) && getComputedStyle(e).pointerEvents !== 'none'; };
    const SEL = 'button,a[href],input:not([type=hidden]),select,[role=button],[role=switch],[role=slider],[tabindex]:not([tabindex="-1"]),[data-pad]:not(html)';
    const list = (root) => {
      const l = [...root.querySelectorAll(SEL)];
      const bar = root.nodeType === 1 && !(root instanceof HTMLDialogElement) && D.querySelector('[data-game-app=bar]');
      if (bar && getComputedStyle(bar).display !== 'none') l.push(...bar.shadowRoot.querySelectorAll('button'));
      return [...new Set(l)].filter(seen);
    };
    const start = (l, root) => (panel && root === panel.shadowRoot && l[0]) || l.find((e) => e.matches('[data-first]')) || (o.first && l.find((e) => e.matches(o.first))) || l.find((e) => e.matches('.main')) || l[0];
    function step(root, x, y) {
      const l = list(root); if (!l.length) { scroll(root, y); return; }
      if (!mark || !l.includes(mark)) { const e = start(l, root); if (e) go(e); return; }
      if (x && mark.matches('input[type=range]')) {
        const a = mark, s = parseFloat(a.step) || (a.max - a.min) / 20, n = Math.max((a.max - a.min) / 20, s); a.value = parseFloat(a.value) + x * Math.round(n / s) * s;
        for (const n2 of ['input', 'change']) a.dispatchEvent(new Event(n2, { bubbles: true })); return;
      }
      const a = mark.getBoundingClientRect(); let best = null, score = Infinity, level = false;
      for (const e of l) {
        if (e === mark) continue; const b = e.getBoundingClientRect();
        const ahead = x ? x * (b.left + b.right - a.left - a.right) / 2 : y * (b.top + b.bottom - a.top - a.bottom) / 2; if (ahead < 4) continue;
        const gap = x ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
        const side = x ? Math.abs(b.top + b.bottom - a.top - a.bottom) / 2 : Math.abs(b.left + b.right - a.left - a.right) / 2;
        if (gap > ahead * 2 && x) continue; // sideways never jumps to a far row
        if (x && level && gap) continue; // something in the same row wins
        const v = ahead + gap * 3 + side * 0.4; if (v < score || (x && !gap && !level)) { score = v; best = e; level = !gap; }
      }
      if (best) go(best); else scroll(mark, y);
    }
    function scroll(e, y) { if (!y) return; for (let n = e; n && n !== D; n = n.parentNode || n.host) if (n.scrollHeight > n.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { n.scrollBy({ top: y * 90 }); return; } }
    function select(root) { const l = list(root); if (!mark || !l.includes(mark)) { const e = start(l, root); if (e) go(e); return; } clicked = performance.now(); mark.click(); }
    function back() {
      if (panel) { shut(); return; }
      if (window.GameApp?.isDialogOpen) { GameApp.closeDialog(); return; }
      const d = [...D.querySelectorAll('dialog[open]')].pop(); if (d) { d.close(); return; }
      o.back?.();
    }
    for (const n of ['fullscreenerror', 'webkitfullscreenerror']) D.addEventListener(n, () => { if (performance.now() - clicked < 1500) say(text.click); });

    // ---------- the panel to change buttons ----------
    let panel = null, wait = null, prev = null;
    function shut() { if (!panel) return; panel.remove(); panel = null; wait = null; unmark(); prev?.focus?.(); prev = null; removeEventListener('keydown', esc, true); }
    function esc(e) { e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); if (wait) { wait = null; draw(); } else shut(); } }
    function settings() {
      if (panel) return; prev = D.activeElement; const [h, s] = host('settings'); panel = h;
      const v = D.createElement('div'); v.className = 'veil'; v.innerHTML = '<div class="card" role="dialog" aria-modal="true"></div>'; v.onclick = (e) => { if (e.target === v) shut(); }; s.append(v);
      for (const n of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'touchmove', 'click']) h.addEventListener(n, (e) => e.stopPropagation());
      addEventListener('keydown', esc, true); draw(); s.querySelector('button').focus();
    }
    function draw() {
      const c = panel.shadowRoot.querySelector('.card'), at = mark?.dataset.k; unmark(); c.replaceChildren(); c.setAttribute('aria-label', text.title);
      const add = (t, cls, body, to = c) => { const e = D.createElement(t); if (cls) e.className = cls; if (body) e.textContent = body; to.append(e); return e; };
      const row = (k, a, b, f) => { const e = add('button', 'row'); e.type = 'button'; e.dataset.k = k; add('span', '', a, e); add('b', '', b, e); e.onclick = f; return e; };
      add('h2', '', text.title); if (!raw().length) add('p', '', text.none);
      const two = (o.maxPlayers || players()) > 1;
      for (let p = 0; p < (two ? 2 : 1); p++) {
        if (two) add('h3', '', `${text.player} ${p + 1}`);
        for (const a of acts) { const on = wait && wait.a === a.id && wait.p === p, e = row(`${p}${a.id}`, a.label, on ? text.press : label(save.bind[p][a.id], p), () => { wait = { a: a.id, p }; draw(); }); if (on) e.classList.add('on'); }
      }
      row('rumble', text.rumble, save.rumble ? text.on : text.off, () => { save.rumble = !save.rumble; store(); draw(); rumble(0.6, 160); });
      const end = add('div', 'end'), r = add('button', '', text.reset, end), x = add('button', 'main', text.close, end); r.dataset.k = 'reset'; x.dataset.k = 'close';
      r.onclick = () => { save.bind = [fresh(), fresh()]; store(); draw(); }; x.onclick = shut;
      const e = at && c.querySelector(`[data-k="${at}"]`); if (e && active) go(e); else if (e) e.focus();
    }
    const take = (b) => { const m = save.bind[wait.p], other = Object.keys(m).find((k) => m[k] === b && k !== wait.a); if (other) m[other] = m[wait.a]; m[wait.a] = b; wait = null; store(); draw(); };

    // ---------- every frame ----------
    let known = new Map(), move = { x: 0, y: 0, t: 0 }, last = 0, begun = false, inMenu = null, wake = false;
    function look(now) {
      const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
      const pads = raw(), ids = new Map(pads.map((g, i) => [g.index, i]));
      for (const g of pads) if (!known.has(g.index)) { const on = g.buttons.flatMap((b, i) => (down(b) ? [i] : [])); was.set(g.index, new Set(on)); eaten.set(g.index, new Set(on)); if (on.length) { use(true); wake = true; } say(text.connected); if (panel) draw(); }
      for (const [i, p] of known) if (!ids.has(i)) { was.delete(i); eaten.delete(i); say(text.disconnected); if (!pads.length) use(false); if (!top() && begun) o.lost?.(p); if (panel) draw(); }
      known = ids; if (!pads.length) return;
      if (D.hidden) { for (const g of pads) g.buttons.forEach((b, i) => { if (down(b)) { set(was, g.index).add(i); set(eaten, g.index).add(i); } }); return; }
      const presses = [], ups = []; let mx = 0, my = 0;
      pads.forEach((g, n) => {
        const w = set(was, g.index), z = set(eaten, g.index);
        g.buttons.forEach((b, i) => { if (down(b)) { if (!w.has(i)) { w.add(i); presses.push([g, i, n]); } } else if (w.has(i)) { w.delete(i); if (!z.delete(i)) ups.push([i, n]); } });
        const a = axis(g, 'left'), c = cross(g); mx = mx || c.x || (Math.abs(a.x) > 0.5 && Math.abs(a.x) > Math.abs(a.y) ? Math.sign(a.x) : 0); my = my || c.y || (Math.abs(a.y) > 0.5 && Math.abs(a.y) >= Math.abs(a.x) ? Math.sign(a.y) : 0);
        const r = axis(g, 'right'); if (a.x || a.y || r.x || r.y) use(true);
      });
      if (presses.length) { use(true); begun = true; }
      const root = top();
      if (root !== inMenu) { // what is held across the change belongs to the old screen
        inMenu = root; if (!root || !mark?.isConnected) unmark();
        for (const g of pads) g.buttons.forEach((b, i) => { if (down(b) && !presses.some((q) => q[0] === g && q[1] === i)) set(eaten, g.index).add(i); });
        move = { x: mx, y: my, t: now + FIRST }; if (root && active && !wait) { const l = list(root); if (!l.includes(mark)) { const e = start(l, root); if (e) go(e); } }
      }
      if (wake) { wake = false; if (root && !presses.length && !mark) { const e = start(list(root), root); if (e) go(e); } }
      if (root) {
        for (const [g, i] of presses) set(eaten, g.index).add(i);
        if (wait) { const q = presses[0]; if (q && q[1] < 12) take(q[1]); return; }
        if (mx !== move.x || my !== move.y) { move = { x: mx, y: my, t: now + FIRST }; if (mx || my) step(root, my ? 0 : mx, my); } else if ((mx || my) && now > move.t) { move.t = now + NEXT; step(root, my ? 0 : mx, my); }
        for (const [, i] of presses) { if (i === 0) { select(root); break; } if (i === 1 || (i === 9 && !o.startInMenu)) { back(); break; } }
        return;
      }
      const two = players() > 1, act = (b, n) => { const p = two ? n : 0; if (p > 1) return []; return acts.filter((a) => save.bind[p][a.id] === b).map((a) => [a.id, p]); };
      for (const [i, n] of ups) for (const q of act(i, n)) o.release?.(...q);
      for (const [g, i, n] of presses) for (const q of act(i, n)) { o.press?.(...q); if (top()) { set(eaten, g.index).add(i); return; } }
      o.frame?.(dt);
    }
    const loop = (t) => { try { look(t); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);

    return { held, value, stick, rumble, name, settings, say, get count() { return raw().length; }, get active() { return active; }, onActive(f) { subs.add(f); return () => subs.delete(f); }, get isSettingsOpen() { return !!panel; }, closeSettings: shut };
  }
  window.GamePad = { setup };
})();
