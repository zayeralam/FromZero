const assert = require('node:assert/strict');
const { parse, detectLanguage, languages } = require('./data-parser.js');

const sample = [
  '# Build Your Own X',
  '## Tutorials',
  '#### Build your own Database',
  '* [**Go**: _Build Your Own Database from Scratch_](https://db.test/)',
  '* [**C++**: _Simple Database_](https://cpp.test/)',
  '#### Build your own Shell',
  '* [**Bash**: _Build a shell_](https://shell.test/)',
  '#### Build your own AI Model',
  '* [**Python**: _A Large Language Model_](https://ai.test/)',
  '## Contribute',
  '[issue](https://issues.test)'
].join('\n');

const parsed = parse(sample);
assert.equal(parsed.length, 3);
assert.equal(parsed[0].name, 'Build your own Database');
assert.equal(parsed[0].items.length, 2);
assert.equal(parsed[0].items[0].language, 'Go');
assert.equal(parsed[0].items[1].language, 'C++');
assert.equal(parsed[1].items[0].language, 'Bash');
assert.equal(parsed[2].items[0].language, 'Python');
assert.equal(parsed[0].items[0].url, 'https://db.test/');

const languageCases = [
  ['TypeScript build', 'TypeScript'],
  ['Build with Java', 'Java'],
  ['golang service', 'Go'],
  ['cpp project', 'C++'],
  ['Rust project', 'Rust'],
  ['bash script', 'Bash'],
  ['Node.js app', 'Node.js'],
  ['Objective-C library', 'Objective-C'],
  ['C# compiler', 'C#'],
  ['A language-neutral project', 'Not specified']
];

for (const [input, expected] of languageCases) {
  assert.equal(detectLanguage(input), expected, input);
}

assert.ok(languages.length >= 50, 'language coverage should remain broad');
assert.equal(parse('[outside heading](https://x.test)').length, 0);
assert.equal(parse('## Contribute\n[issue](https://issues.test)').length, 0);
assert.equal(
  parse('#### Build X\n[first](https://same.test)\n#### Build Y\n[second](https://same.test)').length,
  1,
  'duplicate URLs should not be duplicated across categories'
);
assert.equal(
  parse('#### Build X\n[unsafe](javascript:alert(1))').length,
  0,
  'non-HTTP links must be rejected'
);
assert.equal(
  parse('#### Build X\n[empty](https://x.test)\n#### Empty category\n').length,
  1,
  'empty categories must be omitted'
);
assert.equal(detectLanguage('JavaScript'), 'JavaScript');
assert.equal(detectLanguage('C++'), 'C++');
assert.equal(detectLanguage('C#'), 'C#');

console.log('Parser tests passed');
