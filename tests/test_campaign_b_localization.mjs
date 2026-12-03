// Run from the repository root: node --test tests/test_campaign_b_localization.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const baseline = '77448c935a344c82e5dc88bea319b3e11c22502f';
const old = p => execFileSync('git', ['show', baseline + ':' + p], {cwd:root, encoding:'utf8', maxBuffer:4*1024*1024});
const moduleURL = source => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(source);
const source = read('studio/messages.js');
const url = moduleURL(source);
const m = await import(url);
const inv = JSON.parse(read('docs/campaign-b/evidence/B01-message-inventory.json'));
const studio = read('studio/index.html');
const params = read('studio/params.js');

test('catalog completeness, immutable messages and explicit fallback', () => {
  assert(Object.isFrozen(m.MESSAGES));
  assert.equal(Object.keys(m.MESSAGES).length, inv.entries.length);
  for (const {id, english} of inv.entries) {
    assert(Object.hasOwn(m.MESSAGES, id));
    assert.equal(m.MESSAGES[id], english);
  }
  for (const [,id] of [...studio.matchAll(/data-msg-[\w-]+="([^"]+)"/g),
                         ...studio.matchAll(/(?:message|htmlMessage)\(["']([^"']+)["']/g),
                         ...params.matchAll(/message\(["']([^"']+)["']/g)]) {
    assert(Object.hasOwn(m.MESSAGES,id), id);
  }
  for (const id of ['missing.key','__proto__','constructor','toString']) assert.equal(m.message(id),id);
});

test('interpolation and HTML insertion are separate, nonrecursive operations', () => {
  assert.equal(m.message('studio.saveSuccess',{name:'{error}<img>'}),'Saved configuration for {error}<img>.');
  assert.equal(m.htmlMessage('studio.saveSuccess',{name:'<svg>&"\''}),'Saved configuration for &lt;svg&gt;&amp;&quot;&#39;.');
  assert.equal(m.message('studio.saveSuccess',Object.create({name:'inherited'})),'Saved configuration for {name}.');
  assert.equal(m.message('studio.saveSuccess',{name:'Αθήνα\n李'}),'Saved configuration for Αθήνα\n李.');
  const long = 'a'.repeat(10000);
  assert.equal(m.message('studio.saveSuccess',{name:long}),'Saved configuration for '+long+'.');
  assert.equal(m.htmlMessage('missing',{},'<b>raw</b>'),'&lt;b&gt;raw&lt;/b&gt;');
});

test('display aliases do not change stable IDs or authored names', () => {
  assert.equal(m.displayLabel('person','vet'),'Veterinarian');
  assert.equal(m.displayLabel('pet','black_cat'),'Black cat');
  assert.equal(m.displayLabel('person','new','Νίκος'),'Νίκος');
  assert.equal(m.displayLabel('action','lieOnSide'),'Lie On Side');
});

test('static DOM text and accessibility updates use textContent/setAttribute', () => {
  const title = {textContent:'old',getAttribute:n=>n==='data-msg-text'?'studio.save':null};
  const aria = {attrs:{'data-msg-aria-label':'studio.undo'},
    getAttribute(n){return this.attrs[n]??null;},setAttribute(n,v){this.attrs[n]=v;}};
  const doc = {documentElement:{lang:'vi'},querySelectorAll:s=>s==='[data-msg-text]'?[title]:s==='[data-msg-aria-label]'?[aria]:[]};
  m.applyStaticMessages(doc);
  assert.equal(title.textContent,'Save'); assert.equal(aria.attrs['aria-label'],'Undo'); assert.equal(doc.documentElement.lang,'en');
});

const logicalText = text => text.replace(/\r\n/g, '\n');

test('source comparison permits CRLF only and retains semantic differences', () => {
  assert.equal(logicalText('r => {\r\nreturn r + 1;\r\n}'), 'r => {\nreturn r + 1;\n}');
  assert.notEqual(logicalText('r => {\r\nreturn r + 2;\r\n}'), 'r => {\nreturn r + 1;\n}');
});

function normalize(value,key='') {
  if (typeof value==='function') return logicalText(value.toString());
  if (Array.isArray(value)) return key==='kieu'?value.map(([,config])=>normalize(config)):value.map(v=>normalize(v));
  if (value && typeof value==='object') return Object.fromEntries(Object.entries(value).filter(([k])=>k!=='ten'&&k!=='ghiChu').map(([k,v])=>[k,normalize(v,k)]));
  return value;
}
test('execute parameter definitions and compare all non-presentation values with immutable source', async () => {
  const original = await import(moduleURL(old('studio/params.js')));
  const current = await import(moduleURL(params.replace("'./messages.js'",JSON.stringify(url))));
  assert.deepEqual(normalize(original),normalize(current));
  const mutated = normalize(current);
  const group = Object.values(mutated.NHOM)[0];
  Object.values(group.muc)[0].min += 1;
  assert.notDeepEqual(normalize(original),mutated);
});

test('static IDs, config endpoint and draft key are unchanged; local assets only', () => {
  const head = s=>s.slice(0,s.indexOf('<script type="module">'));
  const identities = s=>[...head(s).matchAll(/\s((?:id|data-[\w-]+|value)="[^"]*")/g)].map(x=>x[1]).filter(x=>!x.startsWith('data-msg-')&&!x.includes('Xin chào')&&!x.includes('Hello, I&#39;m'));
  const original=identities(old('studio/index.html'));
  const current=identities(studio);
  // B11 intentionally adds exactly one new entry point; all legacy identities remain in order.
  const added=original.slice();added.splice(original.indexOf('id="chonNV"')+1,0,'id="ace-foundry-open"');
  assert.deepEqual(current,added);
  assert(studio.includes("'studio-nhan-vat/v2/' + khoa"));
  assert(studio.includes("fetch('/api/character/config/' + key"));
  assert(studio.includes("fetch('/api/character/config/' + k,"));
  assert(studio.includes("const key = khoa, generation = configLoadGeneration"));
  assert(studio.includes("'If-Match':tag") && studio.includes("'If-None-Match':'*'"));
  assert(head(studio).includes('../vendor/gsap-3.15.1.min.js'));
  assert(!/<(?:script|link)[^>]+(?:src|href)="https?:/i.test(head(studio)));
  assert.equal(logicalText(old('tools/check.html').replace('<title>đang kiểm…</title>','<title>Checking…</title>')),logicalText(read('tools/check.html')));
});
