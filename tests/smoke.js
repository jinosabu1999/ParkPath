/* ParkPath jsdom smoke test — no browser needed.
 * Run: npm test   (CI runs this on every push)
 * Covers: boot, settings revamp, car profiles, instant slide→ticket,
 * Find HUD v2, proximity arc, arrival-feature removal, image busy state.
 */
'use strict';
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) =>
  errors.push(String((e.detail && e.detail.stack) || e.message).split('\n').slice(0, 4).join(' | '))
);

// watch fires twice: park here, then the user walks ~10 m north
const geo = {
  watchPosition(ok) {
    setTimeout(() => ok({ coords: { latitude: 8.5244, longitude: 76.9366, accuracy: 10, speed: null, heading: null } }), 30);
    setTimeout(() => ok({ coords: { latitude: 8.52449, longitude: 76.9366, accuracy: 8, speed: 1.2, heading: 0 } }), 1500);
    return 1;
  },
  getCurrentPosition(ok) {
    setTimeout(() => ok({ coords: { latitude: 8.5244, longitude: 76.9366, accuracy: 10 } }), 20);
  },
  clearWatch() {},
};

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://example.github.io/ParkPath/',
  virtualConsole: vc,
  beforeParse(w) {
    w.navigator.geolocation = geo;
    w.navigator.permissions = { query: async () => ({ state: 'granted', onchange: null }) };
    w.HTMLCanvasElement.prototype.getContext = () => null;
    w.speechSynthesis = { cancel() {}, speak() {} };
    w.SpeechSynthesisUtterance = function () {};
    w.confirm = () => true;
  },
});

const w = dom.window;
const d = w.document;
let pass = 0;
let fail = 0;
const t = (name, ok) => {
  ok ? pass++ : fail++;
  console.log(`${ok ? '  OK   ' : '  FAIL '} ${name}`);
};
const click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

setTimeout(() => {
  console.log('- boot -');
  t('no jsdom errors', errors.length === 0);
  t('GPS chip present (no accuracy noise)', !!d.querySelector('#gpsChip'));
  t('car chip present', d.querySelector('#carChipName').textContent === 'My car');

  console.log('- arrival auto-detect fully removed -');
  t('no #setArrival switch', !d.querySelector('#setArrival'));
  t('no autoArrival in settings defaults', !/autoArrival/.test(html));
  t('no arriveSince anywhere', !/arriveSince/.test(html));

  console.log('- settings revamp -');
  click(d.querySelector('#btnSettings'));
  t('settings open', !d.querySelector('#settings').hidden);
  t('4 section labels', d.querySelectorAll('.set-label').length === 4);
  t('notify toggle ON by default', d.querySelector('#setNotify').checked);
  t('compass toggle present', !!d.querySelector('#setCompass'));
  t('no emoji chrome in settings', !/[\u{1F9ED}\u{1F50A}\u{1F4F7}]/u.test(d.querySelector('#settings').innerHTML));

  console.log('- car picker -');
  click(d.querySelector('#btnCars'));
  t('picker opens', !d.querySelector('#carPick').hidden);
  click(d.querySelector('#btnCarAddOpen'));
  d.querySelector('#carNameIn').value = 'Activa';
  click(d.querySelectorAll('#emojiPicks button')[1]);
  click(d.querySelector('#carAddSave'));
  t('second car added + chip switched', d.querySelector('#carChipName').textContent === 'Activa');
  t('picker closed after add', d.querySelector('#carPick').hidden);

  console.log('- slide → ticket (instant, same tick) -');
  click(d.querySelector('button[data-view="park"]'));
  d.querySelector('#slideKnob').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  t('ticket open in the SAME tick', !d.querySelector('#sheet').hidden);
  t('delete in header, dock has 3 svg buttons', !!d.querySelector('.ticket-head #btnDelete') && d.querySelectorAll('.dock-btn').length === 3);
  t('image button busy on tap', (() => { click(d.querySelector('#btnExportImg')); return d.querySelector('#btnExportImg').classList.contains('busy'); })());

  console.log('- save → Find HUD v2 -');
  click(d.querySelector('#btnSave'));
  setTimeout(() => {
    t('find view active', d.querySelector('.view.active').id === 'viewFind');
    t('HUD structure (canvas + arc + core + tape)', !!d.querySelector('#findHud #radar') && !!d.querySelector('.hud-arc-fill') && !!d.querySelector('#tapeWrap.hud-tape'));
    t('spot card + thumb deck', !!d.querySelector('.spot-card #spotName') && d.querySelectorAll('.tool-btn').length === 2 && !!d.querySelector('#btnFound'));
    t('distance rendered', d.querySelector('#distVal').textContent !== '–');

    setTimeout(() => {
      t('proximity arc driven', d.querySelector('#findHud').style.getPropertyValue('--prog') !== '');
      t('near state at ~10 m', d.querySelector('#distBox').classList.contains('near'));
      t('image busy cleared', !d.querySelector('#btnExportImg').classList.contains('busy'));
      t('no jsdom errors (final)', errors.length === 0);
      if (errors.length) console.log('   ', errors.join(' ;; '));
      console.log(`\nsmoke: ${pass} passed, ${fail} failed`);
      process.exit(fail ? 1 : 0);
    }, 1100);
  }, 650);
}, 450);
