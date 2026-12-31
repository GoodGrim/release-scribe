'use strict';

const Scribe = (() => {
  const groups = [
    ['Breaking changes', []],
    ['Features', ['feat']],
    ['Fixes', ['fix']],
    ['Performance', ['perf']],
    ['Documentation', ['docs']],
    ['Maintenance', ['build', 'ci', 'chore', 'refactor', 'style', 'test', 'revert']]
  ];
  const limit = 100;
  const types = groups.flatMap(([, names]) => names);
  const pattern = /^([a-z]+)(?:\(([^()\r\n]+)\))?(!)?:[ \t]+(.+)$/;

  function parseLine(text) {
    const value = text.trim();
    if (value.length > 240) return { error: 'Shorten this line to 240 characters.' };
    const match = pattern.exec(value);
    if (!match) return { error: 'Use type(scope): summary or type: summary.' };
    const [, type, scope, bang, summary] = match;
    if (!types.includes(type)) return { error: 'Unknown type. Try feat, fix or chore.' };
    if (scope !== undefined && !scope.trim()) return { error: 'Enter a scope or remove the parentheses.' };
    const group = bang ? 0 : groups.findIndex(([, names]) => names.includes(type));
    return { type, scope: scope?.trim() || '', summary: summary.trim(), group };
  }

  function compile(source, version) {
    const rows = source.split(/\r\n?|\n/);
    const sections = groups.map(([title]) => ({ title, items: [] }));
    const issues = [];
    let error = '';
    if (!/^v?(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(version.trim()) || version.trim().length > 32) {
      error = 'Enter a release number such as v1.8.0.';
    }
    const count = rows.filter(line => line.trim()).length;
    if (!count) error = 'Paste at least one commit title or load the example.';
    if (count > limit) error = 'Use up to 100 nonblank titles per release.';
    if (count <= limit) {
      rows.forEach((text, index) => {
        if (!text.trim()) return;
        const item = parseLine(text);
        if (item.error) issues.push({ index, text, error: item.error });
        else sections[item.group].items.push(item);
      });
    }
    return {
      error, version: version.trim(), count, issues, breaking: sections[0].items.length,
      sections: sections.filter(section => section.items.length),
      ready: !error && !issues.length
    };
  }

  function edit(source, index, replacement) {
    const rows = source.split(/\r\n?|\n/);
    if (!Number.isInteger(index) || index < 0 || index >= rows.length) throw new RangeError('Line not found.');
    if (replacement === null) rows.splice(index, 1);
    else {
      const result = parseLine(replacement);
      if (result.error || /[\r\n]/.test(replacement)) throw new Error(result.error || 'Enter one title.');
      rows[index] = replacement.trim();
    }
    return rows.join('\n');
  }

  function escapeText(text) {
    return text.replace(/[\\`*_[\]<>~|&]/g, '\\$&');
  }

  function markdown(data) {
    if (data.error) return '';
    const blocks = ['# ' + data.version];
    for (const {title, items} of data.sections) {
      const bullets = items.map(({scope, summary}) => {
        const prefix = scope ? '**' + escapeText(scope) + ':** ' : '';
        return '- ' + prefix + escapeText(summary);
      });
      blocks.push('## ' + title + '\n\n' + bullets.join('\n'));
    }
    return blocks.join('\n\n') + '\n';
  }

  return { compile, edit, markdown, parseLine };
})();
if (typeof module !== 'undefined') module.exports = Scribe;
