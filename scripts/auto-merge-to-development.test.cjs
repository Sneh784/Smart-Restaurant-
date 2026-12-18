const assert = require('node:assert/strict');
const test = require('node:test');
const { runPromotion } = require('./auto-merge-to-development.cjs');

const quietLog = () => {};
const validPr = JSON.stringify({
  headRefName: 'dev-feature',
  baseRefName: 'development',
});

test('rejects branches outside dev-* without calling GitHub CLI', () => {
  let ghCalled = false;

  assert.throws(
    () =>
      runPromotion({
        branch: 'development',
        ghCommand: () => {
          ghCalled = true;
        },
        log: quietLog,
      }),
    { message: 'Only dev-* branches can be promoted to development.' },
  );
  assert.equal(ghCalled, false);
});

test('auto-merges an existing PR only after verifying its source and target', () => {
  const calls = [];
  const ghCommand = (args) => {
    calls.push(args);
    if (args[0] === 'pr' && args[1] === 'list') return '123\n';
    if (args[0] === 'pr' && args[1] === 'view') return validPr;
    return '';
  };

  assert.equal(
    runPromotion({ branch: 'dev-feature', ghCommand, log: quietLog }),
    '123',
  );
  assert.deepEqual(calls[0].slice(0, 7), [
    'pr',
    'list',
    '--head',
    'dev-feature',
    '--base',
    'development',
    '--state',
  ]);
  assert.deepEqual(calls[2], ['pr', 'merge', '123', '--auto', '--squash']);
});

test('creates a development PR if needed and enables auto-merge', () => {
  const calls = [];
  const ghCommand = (args) => {
    calls.push(args);
    if (args[0] === 'pr' && args[1] === 'list') {
      return calls.filter((call) => call[1] === 'list').length === 1
        ? ''
        : '456\n';
    }
    if (args[0] === 'pr' && args[1] === 'view') return validPr;
    return '';
  };

  assert.equal(
    runPromotion({ branch: 'dev-feature', ghCommand, log: quietLog }),
    '456',
  );
  assert.deepEqual(calls[1].slice(0, 6), [
    'pr',
    'create',
    '--base',
    'development',
    '--head',
    'dev-feature',
  ]);
  assert.deepEqual(calls[4], ['pr', 'merge', '456', '--auto', '--squash']);
});

test('refuses to merge a PR whose base is main', () => {
  const calls = [];
  const ghCommand = (args) => {
    calls.push(args);
    if (args[0] === 'pr' && args[1] === 'list') return '789\n';
    if (args[0] === 'pr' && args[1] === 'view') {
      return JSON.stringify({ headRefName: 'dev-feature', baseRefName: 'main' });
    }
    return '';
  };

  assert.throws(
    () => runPromotion({ branch: 'dev-feature', ghCommand, log: quietLog }),
    { message: 'Promotion PR must target development from the requested dev-* branch.' },
  );
  assert.equal(calls.some((args) => args[1] === 'merge'), false);
});

test('fails if a development PR cannot be found after creation', () => {
  assert.throws(
    () =>
      runPromotion({
        branch: 'dev-feature',
        ghCommand: () => '',
        log: quietLog,
      }),
    { message: 'Unable to find or create development promotion PR.' },
  );
});
