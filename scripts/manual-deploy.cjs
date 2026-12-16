const { execFileSync } = require('node:child_process');

function runGh(args) {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    env: process.env,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

function findOpenDeploymentPr(ghCommand) {
  return ghCommand([
    'pr',
    'list',
    '--head',
    'development',
    '--base',
    'main',
    '--state',
    'open',
    '--json',
    'number',
    '--jq',
    '.[0].number',
  ]).trim();
}

function runDeployment({
  confirmation,
  deploymentRef = process.env.DEPLOYMENT_REF,
  ghCommand = runGh,
  log = console.log,
}) {
  if (confirmation !== 'DEPLOY') {
    throw new Error('Invalid confirmation. Deployment cancelled.');
  }

  if (deploymentRef && deploymentRef !== 'refs/heads/main') {
    throw new Error('Production deployment must be run from the main branch.');
  }

  log('DEPLOY confirmation accepted.');

  let prNumber = findOpenDeploymentPr(ghCommand);

  if (!prNumber) {
    ghCommand([
      'pr',
      'create',
      '--base',
      'main',
      '--head',
      'development',
      '--title',
      'Production Deployment: development to main',
      '--body',
      'Production promotion approved through GitHub Actions.',
    ]);

    prNumber = findOpenDeploymentPr(ghCommand);
  }

  if (!prNumber) {
    throw new Error('Unable to find or create deployment PR.');
  }

  log(`Enabling auto-merge for PR #${prNumber}`);
  ghCommand(['pr', 'merge', prNumber, '--auto', '--merge']);

  return prNumber;
}

if (require.main === module) {
  try {
    runDeployment({ confirmation: process.env.CONFIRMATION });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { runDeployment };
