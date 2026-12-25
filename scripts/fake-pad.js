/* A pretend controller for tests: load it in the page before the game (Playwright: context.addInitScript({ path })).
     fakePad.connect(0, 'Xbox')   fakePad.down(0, button)   fakePad.up(0, button)   fakePad.axes(0, [x, y, x2, y2])   fakePad.drop(0)
     await fakePad.tap(0, button)      fakePad.rumbles   the rumble calls so far */
(() => {
  const pads = [null, null, null, null], rumbles = [];
  const list = () => pads.map((p) => p && { ...p, axes: [...p.axes], buttons: p.buttons.map((b) => ({ ...b })) });
  Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value: list });
  const press = (i, b, v) => { pads[i].buttons[b] = { pressed: v > 0.5, touched: v > 0, value: v }; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.fakePad = {
    rumbles,
    connect(i = 0, id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)') {
      pads[i] = { id, index: i, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: { playEffect(kind, o) { rumbles.push({ i, ...o }); return Promise.resolve('complete'); } } };
      dispatchEvent(new Event('gamepadconnected'));
    },
    drop(i = 0) { pads[i] = null; dispatchEvent(new Event('gamepaddisconnected')); },
    down(i, b, v = 1) { press(i, b, v); }, up(i, b) { press(i, b, 0); }, axes(i, a) { pads[i].axes = a; },
    async tap(i, b, ms = 90) { press(i, b, 1); await wait(ms); press(i, b, 0); await wait(ms); },
  };
})();
