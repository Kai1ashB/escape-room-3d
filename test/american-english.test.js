// Everything in the repo is written in American English: player-facing text, docs and code.
// This test reads every tracked text file and fails on British spellings and words, so new
// text can't slip back. The words below are built from pieces so this file doesn't trip itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEXT = /\.(js|cjs|mjs|css|html|md|json|yml|yaml|txt|py)$/;
const SKIP = /(^|\/)package-lock\.json$/;

// [pattern, the American word to use]
const our = (stem) => new RegExp(`${stem}our`, 'i');
const BANNED = [
  [our('col'), 'color'], [our('fav'), 'favor / favorite'], [our('hon'), 'honor'], [our('neighb'), 'neighbor'],
  [our('behavi'), 'behavior'], [our('lab'), 'labor'], [our('harb'), 'harbor'], [our('flav'), 'flavor'],
  [our('arm'), 'armor'], [our('rum'), 'rumor'], [our('hum'), 'humor'], [our('vap'), 'vapor'],
  [our('parl'), 'parlor'], [our('od'), 'odor'], [our('splend'), 'splendor'], [/glamourous/i, 'glamorous'], [new RegExp('mou' + 'stache', 'i'), 'mustache'],
  [new RegExp('(?<!ale)' + 'gr' + 'ey', 'i'), 'gray'],
  [new RegExp('cent' + 're', 'i'), 'center'], [new RegExp('met' + 're', 'i'), 'meter'],
  [new RegExp('lit' + 're\\b', 'i'), 'liter'], [new RegExp('theat' + 're', 'i'), 'theater'],
  [new RegExp('fib' + 're', 'i'), 'fiber'], [new RegExp('somb' + 're', 'i'), 'somber'],
  [new RegExp('ochr' + 'e', 'i'), 'ocher'], [new RegExp('lust' + 're', 'i'), 'luster'],
  [new RegExp('stor' + 'ey', 'i'), 'story / stories'],
  [new RegExp('tor' + 'ch', 'i'), 'flashlight'],
  [new RegExp('\\b(real|organ|recogn|apolog|memor|special|civil|sanit|minim|maxim|optim|categor|summar|emphas|visual|final|normal)is(e|ed|es|ing|ation)\\b', 'i'), '-ize'],
  [new RegExp('\\b(anal|paral)ys(e|ed|es|ing|er|ers)\\b', 'i'), '-yze'],
  [new RegExp('\\b(trav|canc|lab|mod|lev|fu|jew|tunn|quarr|marv|chann|pan|du|shov|grov)ell(ed|ing|er|ers)\\b', 'i'), 'one l (traveled, labeled...)'],
  [new RegExp('\\b(sign|dia|equ|riv|tot|ped|med)all(ed|ing)\\b', 'i'), 'one l (signaled, dialed, totaled...)'],
  [new RegExp('\\b(penc|stenc)ill(ed|ing)\\b', 'i'), 'one l (penciled, stenciled)'],
  [new RegExp('marvell' + 'ous', 'i'), 'marvelous'], [new RegExp('catalo' + 'gue', 'i'), 'catalog'], [new RegExp('\\bche' + 'que', 'i'), 'check'],
  [new RegExp('\\bty' + 're', 'i'), 'tire'], [new RegExp('alumin' + 'ium', 'i'), 'aluminum'],
  [new RegExp('progr' + 'amme', 'i'), 'program'], [new RegExp('\\b(lic|def|off)' + 'ence\\b', 'i'), '-ense'],
  [new RegExp('\\bmou' + 'ld', 'i'), 'mold'], [new RegExp('\\bplou' + 'gh', 'i'), 'plow'],
  [new RegExp('\\bpyja' + 'ma', 'i'), 'pajama'], [new RegExp('\\baero' + 'plane', 'i'), 'airplane'],
  [new RegExp('\\bwhil' + 'st\\b', 'i'), 'while'], [new RegExp('\\bamong' + 'st\\b', 'i'), 'among'],
  [new RegExp('\\bscep' + 'tic', 'i'), 'skeptic'], [new RegExp('man' + 'oeuvr', 'i'), 'maneuver'],
  [new RegExp('\\bco' + 'sy\\b', 'i'), 'cozy'], [new RegExp('sulph' + 'ur', 'i'), 'sulfur'],
  [new RegExp('judg' + 'ement', 'i'), 'judgment'], [new RegExp('\\bage' + 'ing\\b', 'i'), 'aging'],
  [new RegExp('\\btoward' + 's\\b', 'i'), 'toward'], [new RegExp('\\bafterward' + 's\\b', 'i'), 'afterward'],
  [new RegExp('\\bmu' + 'm\\b', 'i'), 'mom'], [new RegExp('\\bco' + 't\\b', 'i'), 'crib'],
  [new RegExp('\\bpost' + 'man\\b', 'i'), 'mailman'], [new RegExp('\\btrol' + 'ley', 'i'), 'cart'],
  [new RegExp('\\bpave' + 'ment\\b', 'i'), 'sidewalk'], [new RegExp('\\brubb' + 'ish\\b', 'i'), 'garbage / trash'],
  [new RegExp('\\blorr' + 'y', 'i'), 'truck'], [new RegExp('\\bpet' + 'rol\\b', 'i'), 'gas'],
  [new RegExp('\\bmat' + 'hs\\b', 'i'), 'math'], [new RegExp('\\bgoods li' + 'ft', 'i'), 'freight elevator'],
  [new RegExp('\\b(Mr|Mrs|Dr|Ms)(?= [A-Z])'), 'a period after the title (Mr.)'],
];

// Real names that must stay as they are (web APIs, HTML attributes, fonts), and American words with a British one inside
const ALLOWED = [/createAnalyser/g, /AnalyserNode/g, /aria-labelledby/gi, /labelledby/gi, /Alegreya/g, /programme(?=r|d)/gi];

function trackedTextFiles() {
  return execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter((f) => f && TEXT.test(f) && !SKIP.test(f) && !f.endsWith('american-english.test.js'));
}

test('every tracked text file is in American English', () => {
  const found = [];
  for (const file of trackedTextFiles()) {
    let text;
    try { text = readFileSync(join(ROOT, file), 'utf8'); } catch { continue; }
    for (const a of ALLOWED) text = text.replace(a, '');
    text.split('\n').forEach((line, i) => {
      for (const [re, use] of BANNED) {
        const m = line.match(re);
        if (m) found.push(`${file}:${i + 1}: "${m[0]}" (use ${use})`);
      }
    });
  }
  assert.deepEqual(found, [], `British English found:\n${found.join('\n')}`);
});
