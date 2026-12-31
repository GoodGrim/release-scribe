const test = require('node:test');
const assert = require('node:assert/strict');
const { parseLine, compile, edit, markdown } = require('./core.js');
const draft = text => compile(text, 'v1.8.0');

test('plain and scoped titles', () => {
  assert.equal(parseLine('feat: save drafts').summary, 'save drafts');
  assert.equal(parseLine('fix(task-list): keep focus').scope, 'task-list');
});
test('breaking titles appear exactly once, ahead of other sections', () => {
  const d = draft('fix: align columns\nfeat(api)!: remove v1\nchore!: drop a runtime');
  assert.equal(d.breaking, 2);
  assert.deepEqual(d.sections.map(s => s.title), ['Breaking changes','Fixes']);
  assert.equal(d.sections[0].items[0].scope, 'api');
});
test('same-category titles keep input order', () => {
  const d = draft('feat: b\nfix: c\nfeat: a');
  assert.deepEqual(d.sections[0].items.map(i => i.summary), ['b','a']);
});
test('rejects unknown types, blank scopes and empty summaries', () => {
  for (const line of ['xyz: typo','fix( ): test','fix:  ','feat:test','feat(): test','fix: ' + 'x'.repeat(236)]) {
    assert.ok(parseLine(line).error);
  }
});
test('preserves line numbers past blank lines and Windows line endings', () => {
  const d = draft('feat: test\r\n\r\nbad\r\n');
  assert.equal(d.count, 2);
  assert.equal(d.issues[0].index, 2);
  assert.equal(d.ready, false);
});
test('correct or exclude individual lines even with duplicate text', () => {
  const sample = 'bad\nfix: crash\nbad';
  const corrected = edit(sample, 2, 'docs: add examples');
  const final = edit(corrected, 0, null);
  assert.equal(final,'fix: crash\ndocs: add examples');
  assert.ok(draft(final).ready);
});
test('invalid edits cannot silently change the draft', () => {
  assert.throws(() => edit('bad', 1, null));
  assert.throws(() => edit('bad', 0, 'bad again'));
  assert.throws(() => edit('bad', 0, 'fix: one\nfix: two'));
});
test('requires a plain numeric version with optional v', () => {
  for (const version of ['','01.1.0','1.2','v2.1.3-beta','../../tmp']) {
    assert.equal(compile('feat: test', version).ready, false);
  }
  assert.ok(compile('feat: test', '0.1.0').ready);
});
test('empty and over-limit drafts cannot export', () => {
  assert.equal(draft('  \n').ready, false);
  assert.equal(draft('fix: sample\n'.repeat(101)).ready, false);
  assert.equal(draft('fix: sample\n'.repeat(100)).ready, true);
});
test('Markdown literals escape links, markup and HTML tags', () => {
  const md = markdown(draft('fix(ui): [task](link) <a> *bold*'));
  assert.equal(md, '# v1.8.0\n\n## Fixes\n\n- **ui:** \\[task\\](link) \\<a\\> \\*bold\\*\n');
});
test('performance and maintenance stay separate', () => {
  const d = draft('build: update tools\nperf: cache exports\ntest: add coverage');
  assert.deepEqual(d.sections.map(s => s.items.length), [1,2]);
});
