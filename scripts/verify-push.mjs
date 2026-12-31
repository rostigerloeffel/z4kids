// Called by the pre-push hook, checks the last commit of every pushed ref.
// The working tree is not enough: a fix that is not committed yet
// would let a broken commit through.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();

// Inside the hook Git sets variables like GIT_DIR that interfere with the checked copy.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
const git = (...args) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim();

// Line format from Git: <local ref> <local SHA> <remote ref> <remote SHA>
const commits = new Set(
  readFileSync(0, 'utf8')
    .split('\n')
    .map((line) => line.trim().split(' ')[1])
    .filter((sha) => sha && !/^0+$/.test(sha)) // Only zeros: the branch is being deleted.
    .map((sha) => git('rev-parse', `${sha}^{commit}`)),
);

for (const sha of commits) {
  // Lives inside the project so that the copy finds the installed node_modules.
  const copy = path.join(root, '.push-check', `${sha.slice(0, 12)}-${process.pid}`);
  console.log(`Checking ${sha.slice(0, 12)} before the push ...`);
  let status;
  try {
    git('worktree', 'add', '--detach', '--quiet', copy, sha);
    status = spawnSync('npm run check', { cwd: copy, env, stdio: 'inherit', shell: true }).status;
  } finally {
    spawnSync('git', ['worktree', 'remove', '--force', copy], { cwd: root, env });
    spawnSync('git', ['worktree', 'prune'], { cwd: root, env });
  }
  if (status !== 0) {
    console.error(`\nPush aborted: ${sha.slice(0, 12)} violates the rules (details above).`);
    process.exit(1);
  }
}
