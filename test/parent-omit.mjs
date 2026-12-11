import { readFileSync } from 'fs';
import { runInContext, createContext } from 'vm';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const dir = dirname(fileURLToPath(import.meta.url));
const ctx = createContext({ console, globalThis: {} });
ctx.window = undefined;
runInContext(readFileSync(join(dir, '../formals-logic.js'), 'utf8'), ctx);
const L = ctx.globalThis.FormalsLogic;
if (!L) throw new Error('FormalsLogic did not load');

const A = L.A;
let failures = 0;
function check(cond, msg) {
  if (!cond) {
    failures++;
    console.error('FAIL ' + msg);
  }
}

function base(over) {
  return L.adopt(Object.assign({
    bride: 'Priya', groom: 'Tom',
    brideMom: 'Anita', brideDad: 'Suresh',
    groomMom: 'Karen', groomDad: 'Paul',
    brideSiblings: ['Maya', 'Dev'],
    groomSiblings: ['Jack'],
    brideGrandparents: ['Lakshmi'],
    groomGrandparents: ['Dorothy'],
    brideExtended: ['Asha'],
    groomExtended: ['Helen'],
    bridesmaids: ['Nina'],
    groomsmen: ['Leo'],
    officiant: 'Owen',
  }, over || {}));
}

function shotsOf(state) {
  return L.buildShots(state);
}

const BAD_PLAIN = /(\+\s*\+)|(^\s*\+)|(\+\s*$)|(\s{2,})|(,,)|(,\s*,)/;
const BAD_LABEL = /(\sand\s*$)|(\swith\s*$)|(\band\s+and\b)|(\s,\s)|(,,)/i;

function audit(state, label) {
  const shots = shotsOf(state);
  const omitted = L.PARENT_KEYS.filter(k => L.isOmitted(state, k));
  const sigs = new Set();
  const allowedPlaceholders = new Set();
  L.PARENT_KEYS.forEach(key => {
    if (omitted.includes(key)) return;
    if (!String(state[key] || '').trim()) allowedPlaceholders.add(L.rolePlain(state, key));
  });
  shots.forEach(s => {
    const sig = (s.members || []).map(m => m.id).sort().join('|');
    check(!sigs.has(sig), `${label} duplicate ${sig} (${s.id} ${s.label})`);
    sigs.add(sig);
    const plain = L.plainShot(s);
    const blob = `${s.label}\n${plain}`;
    check(!BAD_PLAIN.test(plain), `${label} punctuation in "${plain}"`);
    check(!BAD_LABEL.test(s.label), `${label} label punctuation "${s.label}"`);
    omitted.forEach(key => {
      check(!(s.members || []).some(m => m.id === key), `${label} ${s.id} still includes ${key}`);
      const name = String(state[key] || '').trim();
      if (name) check(!blob.toLowerCase().includes(name.toLowerCase()), `${label} leaked ${name} in ${s.id}: ${blob}`);
    });
    plain.split(/\s*\+\s*/).forEach(part => {
      if ((part === 'Mom' || part === 'Dad') && !allowedPlaceholders.has(part)) {
        check(false, `${label} placeholder "${part}" in ${s.id}: ${plain}`);
      }
    });
  });
  ['bride', 'groom'].forEach(side => {
    const present = L.presentParents(state, side).length;
    if (present < 2) {
      shots.filter(s => s.side === side).forEach(s => {
        check(!/both parents/i.test(s.label), `${label} "${s.label}" says both parents`);
      });
    }
  });
  const brideN = L.presentParents(state, 'bride').length;
  const groomN = L.presentParents(state, 'groom').length;
  if (!brideN || !groomN) check(!shots.some(s => s.id === 'a2'), `${label} both-families shot should drop`);
  if (brideN && groomN) check(shots.some(s => s.id === 'a2'), `${label} both-families shot missing`);
  return shots;
}

function subsets(keys) {
  const out = [[]];
  keys.forEach(k => {
    const n = out.length;
    for (let i = 0; i < n; i++) out.push(out[i].concat(k));
  });
  return out;
}

// Caption must not grow a space before the comma.
check(L.progressRight(13, 2) === '13 left, 2 off', 'progress caption');
check(L.progressRight(13, 0) === '13 left', 'progress caption no off');
check(!L.progressRight(13, 2).includes(' ,'), 'no space before comma');

// Legacy events without the new keys behave as nobody omitted.
const legacy = L.adopt({ bride: 'Priya', groom: 'Tom', brideMom: 'Anita', brideDad: 'Suresh', groomMom: 'Karen', groomDad: 'Paul' });
check(!legacy.omittedParents.brideMom && !legacy.done.a1 && legacy.passphrase === '', 'legacy defaults');
const legacyShots = audit(legacy, 'legacy');
check(legacyShots.some(s => s.id === 'b2' && L.plainShot(s).includes('Anita')), 'legacy mom solo');
check(legacyShots.some(s => s.id === 'b4'), 'legacy both parents');
check(legacyShots.some(s => s.id === 'a2'), 'legacy both families');

subsets(L.PARENT_KEYS).forEach(omitted => {
  [true, false].forEach(named => {
    ['together', 'separate'].forEach(status => {
      const names = named
        ? { brideMom: 'Anita', brideDad: 'Suresh', groomMom: 'Karen', groomDad: 'Paul' }
        : { brideMom: '', brideDad: '', groomMom: '', groomDad: '' };
      const flags = {};
      omitted.forEach(k => { flags[k] = true; });
      const state = base(Object.assign({}, names, {
        omittedParents: flags,
        brideParentsStatus: status,
        groomParentsStatus: status,
      }));
      const tag = `${named ? 'named' : 'unnamed'} ${status} omit:${omitted.join('+') || 'none'}`;
      audit(state, tag);
    });
  });
});

// One side separate, the other together, with a single omit on each side.
audit(base({
  omittedParents: { brideDad: true, groomMom: true },
  brideParentsStatus: 'separate',
  groomParentsStatus: 'together',
}), 'mixed status');

// Step-parent paired with an attending mom.
{
  const step = { id: 'sp1', name: 'Victor', pairsWith: 'mom', role: 'Stepdad' };
  const on = audit(base({ brideStepParents: [step] }), 'step mom present');
  check(on.some(s => s.id === 'step_sp1_trio' && L.plainShot(s).includes('Anita') && L.plainShot(s).includes('Victor')), 'trio keeps mom');
  check(on.some(s => s.id === 'step_sp1_couple' && L.plainShot(s).includes('Anita')), 'couple step keeps mom');
  check(on.some(s => s.id === 'step_sp1_solo' && L.plainShot(s) === 'Priya + Victor'), 'step solo');
  const off = audit(base({ brideStepParents: [step], omittedParents: { brideMom: true } }), 'step mom omitted');
  check(!off.some(s => s.id === 'step_sp1_trio'), 'no trio when mom omitted');
  check(off.some(s => s.id === 'step_sp1_solo'), 'solo step remains');
  const couple = off.find(s => s.id === 'step_sp1_couple');
  check(!!couple && !L.plainShot(couple).includes('Anita') && L.plainShot(couple).includes('Victor'), 'couple step drops mom');
  check(!/ and /.test(couple.label), 'couple step label has no dangling and: ' + (couple && couple.label));
}

// Step-parent paired with dad, dad omitted, mom still attending. Groom side too.
{
  const steps = [
    { id: 'bd', name: 'Victor', pairsWith: 'dad', role: 'Stepmom' },
  ];
  const shots = audit(base({
    brideStepParents: steps,
    omittedParents: { brideDad: true },
    groomStepParents: [{ id: 'gm', name: 'Ruth', pairsWith: 'mom', role: 'Stepdad' }],
    omittedParents: { brideDad: true, groomMom: true },
  }), 'steps both sides');
  check(shots.some(s => s.id === 'step_bd_solo' && L.plainShot(s).includes('Victor') && !L.plainShot(s).includes('Suresh')), 'victor solo');
  check(shots.some(s => s.id === 'step_gm_couple' && L.plainShot(s).includes('Ruth') && !L.plainShot(s).includes('Karen')), 'ruth couple');
  check(!shots.some(s => /Mom and|Dad and/.test(s.label) && (s.label.includes('Stepmom') || s.label.includes('Stepdad')) && (L.isOmitted(base({ omittedParents: { brideDad: true } }), 'brideDad'))), 'no and-label for omitted bio');
}

// Step-siblings survive when every parent is omitted, and parent names do not leak.
{
  const shots = audit(base({
    omittedParents: { brideMom: true, brideDad: true, groomMom: true, groomDad: true },
    brideStepSiblings: ['Ivy'],
    groomStepSiblings: ['Ned'],
    brideStepParents: [{ id: 'sp9', name: 'Victor', pairsWith: 'mom', role: 'Stepdad' }],
  }), 'all omitted with steps');
  check(shots.some(s => s.id === 'ss_bride' && L.plainShot(s).includes('Ivy')), 'bride step siblings');
  check(shots.some(s => s.id === 'ss_groom' && L.plainShot(s).includes('Ned')), 'groom step siblings');
  check(shots.some(s => s.id === 'd1' && !/Anita|Suresh/.test(L.plainShot(s)) && L.plainShot(s).includes('Maya')), 'immediate family drops parents');
  check(shots.some(s => s.id === 'g3' && L.plainShot(s).includes('Asha') && !/Anita|Suresh/.test(L.plainShot(s))), 'extended drops parents');
  check(!shots.some(s => s.id === 'a2' || s.id === 'b1' || s.id === 'b2' || s.id === 'b4' || s.id === 'c1'), 'parent-only shots gone');
  check(shots.some(s => s.id === 'a1'), 'couple remains');
  check(shots.some(s => s.id === 'step_sp9_solo'), 'step solo remains with all parents omitted');
}

// Unnamed attending parent still gets a placeholder. Omitted unnamed parent does not.
{
  const open = shotsOf(base({ brideMom: '', brideDad: 'Suresh' }));
  check(open.some(s => L.plainShot(s).split(/\s*\+\s*/).includes('Mom')), 'unnamed mom placeholder stays');
  const shut = shotsOf(base({ brideMom: '', omittedParents: { brideMom: true } }));
  check(!shut.some(s => (s.members || []).some(m => m.id === 'brideMom')), 'omitted unnamed mom has no member');
  check(!shut.some(s => L.plainShot(s).split(/\s*\+\s*/).includes('Mom')), 'omitted unnamed mom adds no Mom token');
}

// Custom role must not leak as a stand-in for an omitted parent.
{
  const shots = shotsOf(base({
    roleLabels: { brideMom: 'Mama' },
    omittedParents: { brideMom: true },
  }));
  check(!shots.some(s => /Mama/.test(s.label + L.plainShot(s))), 'custom role does not stand in');
}

// One parent left: solo and couple shot differ, and the collapsed "both parents" shot is gone.
{
  const shots = shotsOf(base({ omittedParents: { brideDad: true } }));
  const solo = shots.find(s => s.id === 'b2');
  const couple = shots.find(s => s.id === 'b1');
  check(!!solo && L.plainShot(solo) === 'Priya + Anita', 'solo is just Priya and Anita');
  check(!!couple && L.plainShot(couple) === 'Priya + Tom + Anita', 'couple shot is the remaining parent');
  check(solo.sig !== couple.sig, 'solo and couple are not the same people');
  check(!shots.some(s => s.id === 'b3' || s.id === 'b4'), 'dad solo and both-parents dropped');
  const families = shots.find(s => s.id === 'a2');
  check(families && L.plainShot(families).includes('Anita') && !L.plainShot(families).includes('Suresh') && L.plainShot(families).includes('Karen') && L.plainShot(families).includes('Paul'), 'both families keeps the living parent');
}

// Call sheet names drop the couple and never say Mom for a named omitted parent.
{
  const state = base({ omittedParents: { groomDad: true } });
  const shots = shotsOf(state);
  const imm = shots.find(s => s.id === 'e1' || s.id === 'e1m');
  const info = L.callInfo(state, imm);
  check(info.text.includes('Karen') && !info.text.includes('Paul') && !info.text.includes('Tom'), 'call names ' + info.text);
  check(L.progressRight(13, 2) === '13 left, 2 off', 'caption again');
}

// Apostrophe in generated family labels is the typographic one, and the caption has no space before the comma.
{
  const shots = shotsOf(base());
  const imm = shots.find(s => s.id === 'd1');
  check(imm && imm.label === `Couple + Priya${A}s immediate family`, 'label ' + (imm && imm.label));
  const info = L.callInfo(base(), imm);
  check(info.text === 'Anita, Suresh, Maya, Dev', 'immediate call names ' + info.text);
  check(info.people === 6, 'people ' + info.people);
}

if (failures) {
  console.error(failures + ' failure(s)');
  process.exit(1);
}
console.log('parent-omit: all combinations passed');
