'use strict';

const $ = id => document.getElementById(id);
const source = $('source');
const version = $('version');
const example = [
  'feat(board): save custom views',
  'fix(search): match accented words',
  'feat(api)!: require a workspace ID for exports',
  'perf(sync): cache unchanged cards',
  'feat: duplicate a project template',
  'improve labels on empty boards',
  'docs: explain keyboard shortcuts',
  'fix(editor): keep focus after saving'
].join('\n');

function node(tag, label, style) {
  const item = document.createElement(tag);
  item.textContent = label;
  if (style) item.className = style;
  return item;
}

function renderNotes(data) {
  $('notes').replaceChildren();
  $('markdown').textContent = Scribe.markdown(data);
  if (data.error) return;
  $('notes').append(node('h2', data.version));
  for (const {title, items} of data.sections) {
    const list = node('ul', '');
    for (const {scope, summary} of items) {
      const row = node('li', '');
      if (scope) row.append(node('b', scope + ': '));
      row.append(summary);
      list.append(row);
    }
    $('notes').append(node('h3', title), list);
  }
}

function reviewRow(issue, drafts) {
  const form = node('form', '');
  const name = 'Line ' + (issue.index + 1);
  const title = node('label', name);
  const input = node('input', '');
  input.id = 'issue-' + issue.index;
  title.htmlFor = input.id;
  input.dataset.index = issue.index;
  input.value = drafts.get(issue.index) ?? issue.text;
  const error = node('p', issue.error);
  error.setAttribute('role', 'alert');
  const apply = node('button', 'Apply fix', 'apply');
  const exclude = node('button', 'Exclude', 'exclude');
  exclude.type = 'button';
  function update(value) {
    const keep = new Map();
    for (const field of $('review').querySelectorAll('input')) {
      const pos = Number(field.dataset.index);
      if (pos !== issue.index) keep.set(value === null && pos > issue.index ? pos - 1 : pos, field.value);
    }
    try {
      source.value = Scribe.edit(source.value, issue.index, value);
      render(keep);
      ($('review').querySelector('input') || ($('download').disabled ? source : $('download'))).focus({preventScroll: true});
    } catch (e) {
      error.textContent = e.message;
      input.focus();
    }
  }
  form.onsubmit = event => {
    event.preventDefault();
    update(input.value);
  };
  exclude.onclick = () => update(null);
  form.append(title, input, error, apply, exclude);
  return form;
}

function render(drafts = new Map(), rebuild = true) {
  const data = Scribe.compile(source.value, version.value);
  $('download').disabled = !data.ready;
  $('stats').replaceChildren(
    node('span', data.count + (data.count === 1 ? ' title' : ' titles')),
    node('span', data.breaking + ' breaking'),
    node('span', data.issues.length + ' to review', data.issues.length ? 'warning' : 'done')
  );
  $('message').textContent = data.error || (data.issues.length ? 'Fix or exclude flagged lines before downloading. Only valid entries appear below.' : '');
  if (rebuild) {
    $('review').replaceChildren();
    if (data.issues.length) $('review').append(node('h3', 'Needs review'));
    for (const issue of data.issues) $('review').append(reviewRow(issue, drafts));
  }
  renderNotes(data);
}

function toggle(raw) {
  $('raw').setAttribute('aria-pressed', String(raw));
  $('preview').setAttribute('aria-pressed', String(!raw));
  $('markdown').hidden = !raw;
  $('notes').hidden = raw;
}

function load() {
  source.value = example;
  version.value = 'v1.8.0';
  toggle(false);
  render();
}

$('demo').onclick = () => {
  if (confirm('Replace the current draft with the example?')) load();
};
source.oninput = () => render();
version.oninput = () => render(undefined, false);
$('raw').onclick = () => toggle(true);
$('preview').onclick = () => toggle(false);
$('download').onclick = () => {
  const data = Scribe.compile(source.value, version.value);
  if (!data.ready) return;
  const file = new Blob([Scribe.markdown(data)], { type: 'text/markdown;charset=utf-8' });
  const a = node('a', '');
  a.href = URL.createObjectURL(file);
  a.download = 'release-' + data.version + '.md';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
load();
