const assert = require('node:assert/strict');
const test = require('node:test');
const { runDeployment } = require('./manual-deploy.cjs');

const quietLog = () => {};

test('rejects an incorrect confirmation without calling GitHub CLI', () => {
  let ghCalled = false;

  assert.throws(
    () =>
      runDeployment({
        confirmation: 'deploy',
        ghCommand: () => {
          ghCalled = true;
        },
        log: quietLog,
      }),
    { message: 'Invalid confirmation. Deployment cancelled.' },
  );
  assert.equal(ghCalled, false);
});

test('rejects production deployment dispatched from a branch other than main', () => {
  let ghCalled = false;

  assert.throws(
    () =>
      runDeployment({
        confirmation: 'DEPLOY',
        deploymentRef: 'refs/heads/dev-feature',
        ghCommand: () => {
          ghCalled = true;
        },
        log: quietLog,
      }),
    { message: 'Production deployment must be run from the main branch.' },
  );
  assert.equal(ghCalled, false);
});

test('enables merge for an existing open development-to-main PR', () => {
  const calls = [];
  const ghCommand = (args) => {
    calls.push(args);
    return calls.length === 1 ? '123\n' : '';
  };

  const prNumber = runDeployment({
    confirmation: 'DEPLOY',
    ghCommand,
    log: quietLog,
  });

  assert.equal(prNumber, '123');
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1], ['pr', 'merge', '123', '--auto', '--merge']);
});

test('creates a deployment PR when none is open, then enables auto-merge', () => {
  const calls = [];
  const ghCommand = (args) => {
    calls.push(args);
    if (args[0] === 'pr' && args[1] === 'list') {
      return calls.filter((call) => call[1] === 'list').length === 1
        ? ''
        : '456\n';
    }
    return '';
  };

  const prNumber = runDeployment({
    confirmation: 'DEPLOY',
    ghCommand,
    log: quietLog,
  });

  assert.equal(prNumber, '456');
  assert.equal(calls[1][1], 'create');
  assert.deepEqual(calls[2], calls[0]);
  assert.deepEqual(calls[3], ['pr', 'merge', '456', '--auto', '--merge']);
});

test('fails if a deployment PR cannot be found after creation', () => {
  assert.throws(
    () =>
      runDeployment({
        confirmation: 'DEPLOY',
        ghCommand: () => '',
        log: quietLog,
      }),
    { message: 'Unable to find or create deployment PR.' },
  );
});
