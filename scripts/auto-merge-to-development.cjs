const { execFileSync } = require('node:child_process');

function runGh(args) {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    env: process.env,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

function findOpenPromotionPr(branch, ghCommand) {
  return ghCommand([
    'pr',
    'list',
    '--head',
    branch,
    '--base',
    'development',
    '--state',
    'open',
    '--json',
    'number',
    '--jq',
    '.[0].number',
  ]).trim();
}

function runPromotion({ branch, ghCommand = runGh, log = console.log }) {
  if (typeof branch !== 'string' || !branch.startsWith('dev-')) {
    throw new Error('Only dev-* branches can be promoted to development.');
  }

  log(`Processing branch: ${branch}`);
  let prNumber = findOpenPromotionPr(branch, ghCommand);

  if (!prNumber) {
    ghCommand([
      'pr',
      'create',
      '--base',
      'development',
      '--head',
      branch,
      '--title',
      `Merge ${branch} into development`,
      '--body',
      `Automated PR from ${branch} to development.`,
    ]);

    prNumber = findOpenPromotionPr(branch, ghCommand);
  }

  if (!prNumber) {
    throw new Error('Unable to find or create development promotion PR.');
  }

  const pullRequest = JSON.parse(
    ghCommand(['pr', 'view', prNumber, '--json', 'headRefName,baseRefName']),
  );
  if (pullRequest.headRefName !== branch || pullRequest.baseRefName !== 'development') {
    throw new Error('Promotion PR must target development from the requested dev-* branch.');
  }

  log(`Enabling auto-merge for PR #${prNumber}`);
  ghCommand(['pr', 'merge', prNumber, '--auto', '--squash']);

  return prNumber;
}

if (require.main === module) {
  try {
    runPromotion({ branch: process.env.BRANCH });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { runPromotion };
