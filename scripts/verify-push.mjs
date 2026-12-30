// Wird vom pre-push-Hook aufgerufen und prüft den letzten Commit jedes übertragenen Refs.
// Der Arbeitsstand reicht nicht: Eine Korrektur, die noch nicht committet ist,
// würde sonst einen fehlerhaften Commit durchlassen.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();

// Git setzt im Hook Variablen wie GIT_DIR, die in der Prüfkopie stören.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
const git = (...args) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim();

// Zeilenformat von Git: <lokaler Ref> <lokaler SHA> <entfernter Ref> <entfernter SHA>
const commits = new Set(
  readFileSync(0, 'utf8')
    .split('\n')
    .map((line) => line.trim().split(' ')[1])
    .filter((sha) => sha && !/^0+$/.test(sha)) // Nur Nullen: Der Branch wird gelöscht.
    .map((sha) => git('rev-parse', `${sha}^{commit}`)),
);

for (const sha of commits) {
  // Liegt im Projekt, damit die Kopie die installierten node_modules findet.
  const copy = path.join(root, '.push-check', `${sha.slice(0, 12)}-${process.pid}`);
  console.log(`Prüfe ${sha.slice(0, 12)} vor dem Push ...`);
  let status;
  try {
    git('worktree', 'add', '--detach', '--quiet', copy, sha);
    status = spawnSync('npm run check', { cwd: copy, env, stdio: 'inherit', shell: true }).status;
  } finally {
    spawnSync('git', ['worktree', 'remove', '--force', copy], { cwd: root, env });
    spawnSync('git', ['worktree', 'prune'], { cwd: root, env });
  }
  if (status !== 0) {
    console.error(`\nPush abgebrochen: ${sha.slice(0, 12)} verletzt die Regeln (Details oben).`);
    process.exit(1);
  }
}
