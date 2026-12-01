// Browser-free tests for the engine's keyboard handling and for the game outcome rules.
// The real scripts are run in a tiny fake browser (vm) - no extra libraries needed.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
let n = 0;
function t(name, fn) { fn(); n++; console.log('ok  ' + name); }

const I18N = require('../js/i18n.js');
const noop = () => {};
const ctxProxy = new Proxy({}, { get: () => noop, set: () => true });

function makeBrowser(files, opts) {
  opts = opts || {};
  const handlers = {}, docHandlers = {}, store = Object.assign({}, opts.store), els = Object.assign({}, opts.elements);
  const canvas = { tagName: 'CANVAS', getContext: () => ctxProxy, addEventListener: noop, focus: noop,
                   getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 272 }) };
  const sb = {
    console, Math, JSON, Object, Array, String, Number, Date, Error, Set, Proxy,
    setInterval: () => 0, clearInterval: noop, setTimeout: () => 0, requestAnimationFrame: () => 0,
    performance: { now: () => 0 },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } },
    document: {
      getElementById: id => (id === 'game' ? canvas : id === 'status' ? (els.status = els.status || { textContent: '' }) : (els[id] || null)),
      querySelectorAll: sel => (opts.queryAll ? opts.queryAll(sel) : []), querySelector: () => null,
      addEventListener: (type, fn) => { (docHandlers[type] = docHandlers[type] || []).push(fn); }, hidden: false,
      createElement: () => ({ getContext: () => ctxProxy, width: 0, height: 0 })
    }
  };
  if (opts.AudioContext) sb.AudioContext = opts.AudioContext;
  sb.window = sb; sb.addEventListener = (type, fn) => { (handlers[type] = handlers[type] || []).push(fn); };
  vm.createContext(sb);
  files.forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sb, { filename: f }));
  const key = (type, code, target) => {
    let prevented = false;
    (handlers[type] || []).forEach(h => h({ code, target, repeat: false, ctrlKey: false, metaKey: false, altKey: false,
                                            preventDefault() { prevented = true; } }));
    return prevented;
  };
  const fire = (type, ev) => (handlers[type] || []).concat(docHandlers[type] || []).forEach(h => h(ev || {}));
  return { sb, store, els, key, fire, docHandlers, CQ: sb.CQ };
}

const ENGINE = ['js/logic.js', 'js/levels.js', 'js/i18n.js', 'js/engine.js'];

t('gameKeyAllowed: form controls keep their keys, canvas and page do not', () => {
  const L = require('../js/logic.js');
  ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A', 'button'].forEach(tag =>
    assert.strictEqual(L.gameKeyAllowed({ tagName: tag }), false, tag));
  assert.strictEqual(L.gameKeyAllowed({ tagName: 'DIV', isContentEditable: true }), false);
  ['CANVAS', 'BODY', 'DIV'].forEach(tag => assert.strictEqual(L.gameKeyAllowed({ tagName: tag }), true, tag));
  assert.strictEqual(L.gameKeyAllowed(null), true);
});

t('keys on Restart / Sound / slider are NOT captured; keys on the game are', () => {
  const b = makeBrowser(ENGINE);
  let resets = 0;
  b.CQ.boot({ reset: () => { resets++; }, update: noop, draw: noop, ended: () => false });
  const base = resets;                                    // boot calls reset() once
  ['ArrowRight', 'ArrowLeft', 'Space', 'Enter', 'ArrowUp'].forEach(code => {
    ['BUTTON', 'INPUT'].forEach(tag => {
      assert.strictEqual(b.key('keydown', code, { tagName: tag }), false, code + ' on ' + tag + ' must not be prevented');
    });
  });
  let inp = b.CQ.input.read();
  assert.ok(!inp.left && !inp.right && !inp.jumpHeld && !inp.jumpPressed && !inp.actionPressed, 'no input from controls');
  b.key('keydown', 'KeyR', { tagName: 'BUTTON' });
  assert.strictEqual(resets, base, 'R on a button must not restart');

  // same keys on the canvas drive the game and are prevented (no page scroll)
  assert.strictEqual(b.key('keydown', 'ArrowRight', { tagName: 'CANVAS' }), true);
  assert.strictEqual(b.key('keydown', 'Space', { tagName: 'CANVAS' }), true);
  inp = b.CQ.input.read();
  assert.ok(inp.right && inp.jumpHeld && inp.jumpPressed);
  b.key('keyup', 'ArrowRight', { tagName: 'CANVAS' }); b.key('keyup', 'Space', { tagName: 'CANVAS' });
  assert.ok(!b.CQ.input.read().right);
  b.key('keydown', 'KeyR', { tagName: 'BODY' });
  assert.strictEqual(resets, base + 1, 'R on the page restarts');
});

// ---- one outcome only: last life lost in the same frame as the flag ----
const ROWS = ['..............', '..............', '..P..Fe.......', '##############'];
// player (10x14) at x=90 overlaps the flag (x 80-96) AND the slime (x ~97-111) at the same time
function outcome(gameFile, lives, prepare) {
  const b = makeBrowser(ENGINE.concat(['js/world.js']));
  const CQ = b.CQ; let game = null, world = null;
  CQ.boot = g => { game = g; };
  const create = CQ.createWorld;
  CQ.createWorld = (d, o) => { world = create(d, o); return world; };
  b.sb.CQLevels.level3 = { rows: ROWS }; b.sb.CQLevels.level5 = { rows: ROWS };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', gameFile), 'utf8'), b.sb, { filename: gameFile });
  game.reset();
  if (prepare) prepare(game);
  world.state.lives = lives;
  world.player.x = 90; world.player.y = 34;
  const idle = { left: false, right: false, jumpHeld: false, jumpPressed: false, actionPressed: false };
  for (let i = 0; i < 5; i++) game.update(1 / 60, idle);
  return { status: b.els.status.textContent, done: b.store['cq:done'], world, game };
}
function startFromMenu(game) {                            // level 5 begins on the menu scene
  const idle = { left: false, right: false, jumpHeld: false, jumpPressed: false, actionPressed: false };
  for (let i = 0; i < 40; i++) game.update(1 / 60, idle);
  game.update(1 / 60, Object.assign({}, idle, { actionPressed: true }));
}

['js/game3.js', 'js/game5.js'].forEach(file => {
  const prep = file.endsWith('5.js') ? startFromMenu : null;
  t(file + ': last life + flag in the same frame -> game over only', () => {
    const r = outcome(file, 1, prep);
    assert.strictEqual(r.status, I18N.t('game_over', null, 'pt'));
    assert.strictEqual(r.done, undefined, 'no level completion saved');
    assert.ok(!r.world.won, 'flag must not count');
    assert.ok(r.world.frozen);
  });
  t(file + ': with lives left, hurt + flag in the same frame still wins', () => {
    const r = outcome(file, 3, prep);
    assert.strictEqual(r.status, I18N.t(file.endsWith('5.js') ? 'you_win' : 'level_complete', null, 'pt'));
    assert.ok(r.done, 'completion saved');
  });
});

// ---- audio must fail gracefully ----
const bootGame = b => { b.CQ.boot({ reset: noop, update: noop, draw: noop, ended: () => false }); return b.CQ; };
function allSounds(a) {
  ['jump', 'land', 'coin', 'stomp', 'hurt', 'click', 'tick', 'win', 'lose', 'musicStart', 'musicStop', 'unlock'].forEach(k => a[k]());
}

t('audio: no AudioContext at all -> silent, no throw, marked unavailable', () => {
  const b = makeBrowser(ENGINE);
  let told = 0;
  const CQ = bootGame(b); CQ.audio.onBroken = () => { told++; };
  assert.doesNotThrow(() => allSounds(CQ.audio));
  assert.strictEqual(CQ.audio.broken, true);
  assert.strictEqual(told, 1, 'told the page exactly once');
});

t('audio: AudioContext constructor throws -> silent, no throw', () => {
  const b = makeBrowser(ENGINE, { AudioContext: function () { throw new Error('blocked by policy'); } });
  const CQ = bootGame(b);
  assert.doesNotThrow(() => allSounds(CQ.audio));
  assert.strictEqual(CQ.audio.broken, true);
});

function fakeAudio(over) {
  const node = () => ({ connect: noop, start: noop, stop: noop, frequency: { setValueAtTime: noop, exponentialRampToValueAtTime: noop },
                        gain: { value: 0, setValueAtTime: noop, exponentialRampToValueAtTime: noop } });
  return function () {
    Object.assign(this, { state: 'running', currentTime: 0, destination: {}, createGain: node, createOscillator: node, resume: noop }, over);
  };
}

t('audio: suspended context + resume() refused -> promise rejection is handled', () => {
  let caught = 0, resumes = 0;
  const b = makeBrowser(ENGINE, { AudioContext: fakeAudio({ state: 'suspended',
    resume() { resumes++; return { catch(fn) { caught++; fn(new Error('NotAllowedError')); return this; } }; } }) });
  const CQ = bootGame(b);
  assert.doesNotThrow(() => { CQ.audio.unlock(); CQ.audio.jump(); });
  assert.ok(resumes >= 1 && caught === resumes, 'every resume() has a catch handler');
  assert.strictEqual(CQ.audio.broken, false, 'blocked is not broken: it retries on the next tap/key');
});

t('audio: oscillator creation throws mid-game -> no throw, game continues', () => {
  const b = makeBrowser(ENGINE, { AudioContext: fakeAudio({ createOscillator() { throw new Error('boom'); } }) });
  const CQ = bootGame(b);
  assert.doesNotThrow(() => allSounds(CQ.audio));
});

t('audio: muted -> no context is created', () => {
  let made = 0;
  const b = makeBrowser(ENGINE, { store: { 'cq:muted': 'true' }, AudioContext: function () { made++; } });
  const CQ = bootGame(b);
  allSounds(CQ.audio);
  assert.strictEqual(made, 0);
});

t('mute button: shows PT by default, EN after the language changes, "unavailable" when audio is broken', () => {
  const mute = { textContent: '', attrs: {}, addEventListener: noop, setAttribute(k, v) { this.attrs[k] = v; } };
  const b = makeBrowser(ENGINE, { elements: { mute } });
  const CQ = bootGame(b);
  assert.strictEqual(mute.textContent, 'Som: ligado');
  b.sb.CQI18N.set('en');
  assert.strictEqual(mute.textContent, 'Sound: On');
  b.sb.CQI18N.set('pt');
  CQ.audio.unlock();                                       // no AudioContext in this fake browser
  assert.strictEqual(mute.textContent, 'Som: indisponível');
  assert.strictEqual(mute.attrs['aria-pressed'], 'true');
  assert.ok(b.els.status.textContent.length > 0, 'a status message tells screen-reader users');
});

// ---- touch buttons ----
function fakeButton(act) {
  const hs = {}, classes = new Set();
  return { act, hs, classes, captured: [], _pid: null,
    getAttribute: k => (k === 'data-act' ? act : null),
    addEventListener(type, fn) { hs[type] = fn; },
    setPointerCapture(id) { this.captured.push(id); },
    classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) } };
}
function touchBrowser() {
  const btns = ['left', 'right', 'jump'].map(fakeButton);
  const b = makeBrowser(ENGINE, { queryAll: sel => (sel === '[data-act]' ? btns : sel === '[data-act].on' ? btns.filter(x => x.classes.has('on')) : []) });
  bootGame(b);
  const ev = (id) => ({ pointerId: id, preventDefault: noop });
  return { b, btns, left: btns[0], jump: btns[2], ev };
}

t('touch: press and release a button; jump registers once per press', () => {
  const T = touchBrowser();
  T.left.hs.pointerdown(T.ev(1));
  assert.ok(T.b.CQ.input.read().left && T.left.classes.has('on'));
  T.left.hs.pointerup(T.ev(1));
  assert.ok(!T.b.CQ.input.read().left && !T.left.classes.has('on'));
  T.jump.hs.pointerdown(T.ev(2));
  let r = T.b.CQ.input.read(); assert.ok(r.jumpHeld && r.jumpPressed);
  T.b.CQ.input.endFrame();
  r = T.b.CQ.input.read(); assert.ok(r.jumpHeld && !r.jumpPressed, 'held, but no second press');
  T.jump.hs.pointerup(T.ev(2));
});

t('touch: a second finger lifting does not release a button another finger holds', () => {
  const T = touchBrowser();
  T.left.hs.pointerdown(T.ev(1));
  T.left.hs.pointerdown(T.ev(2));                           // second finger on the same button: ignored
  T.left.hs.pointerup(T.ev(2));
  assert.ok(T.b.CQ.input.read().left, 'still held by finger 1');
  T.left.hs.pointerup(T.ev(1));
  assert.ok(!T.b.CQ.input.read().left);
});

t('touch: lostpointercapture / pointercancel release the button (no stuck movement)', () => {
  const T = touchBrowser();
  T.left.hs.pointerdown(T.ev(1)); T.left.hs.pointercancel(T.ev(1));
  assert.ok(!T.b.CQ.input.read().left);
  T.left.hs.pointerdown(T.ev(3)); T.left.hs.lostpointercapture(T.ev(3));
  assert.ok(!T.b.CQ.input.read().left);
});

t('touch: hiding the tab or losing window focus releases every button and its highlight', () => {
  ['blur', 'visibilitychange'].forEach(kind => {
    const T = touchBrowser();
    T.left.hs.pointerdown(T.ev(1)); T.jump.hs.pointerdown(T.ev(2));
    T.b.sb.document.hidden = true;
    T.b.fire(kind);
    const r = T.b.CQ.input.read();
    assert.ok(!r.left && !r.jumpHeld, kind + ': input cleared');
    assert.ok(!T.left.classes.has('on') && !T.jump.classes.has('on'), kind + ': highlight cleared');
    T.b.sb.document.hidden = false;
  });
});

console.log('\n' + n + ' engine tests passed');
