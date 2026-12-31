// Claude-Code-Hook: Änderungen an src/ erst nach dem Laden der passenden Skills,
// kein Push am pre-push-Hook vorbei.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Je Pfad unter src/ die Skills, die vor einer Änderung geladen sein müssen.
const REQUIRED = [
  { skill: 'game-architecture', path: /^/ },
  { skill: 'game-design', path: /^(content|game)\//i },
  { skill: 'game-audio', path: /^(content|game)\/audio\//i },
  { skill: 'world-building', path: /^content\/world\//i },
];

const input = JSON.parse(readFileSync(0, 'utf8'));
const { hook_event_name: event, tool_name: tool, tool_input: args = {} } = input;

const sessionId = String(input.session_id).replace(/[^\w-]/g, '');
const marker = (skill) => path.join(tmpdir(), `z4kids-${skill}-${sessionId}`);
const file = String(args.file_path ?? '').replaceAll('\\', '/');

function deny(reason) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    }),
  );
}

if (event === 'PostToolUse') {
  const loaded = REQUIRED.find(({ skill }) =>
    tool === 'Skill' ? args.skill === skill : file.endsWith(`/${skill}/SKILL.md`),
  );
  if (loaded) writeFileSync(marker(loaded.skill), '');
} else if (tool === 'Edit' || tool === 'Write') {
  const project = (process.env.CLAUDE_PROJECT_DIR ?? process.cwd()).replaceAll('\\', '/');
  const src = `${project}/src/`;
  if (file.toLowerCase().startsWith(src.toLowerCase())) {
    const missing = REQUIRED.filter(
      ({ skill, path: pattern }) => pattern.test(file.slice(src.length)) && !existsSync(marker(skill)),
    ).map(({ skill }) => skill);
    if (missing.length > 0) {
      deny(`Vor dieser Änderung zuerst laden: Skill ${missing.join(' und ')}. Danach wiederholen.`);
    }
  }
} else if (tool === 'Bash' || tool === 'PowerShell') {
  const command = String(args.command ?? '');
  const bypasses = [
    /\bgit\b[^\n;&|]*\bpush\b[^\n;&|]*--no-verify/, // Hook überspringen
    /\bHUSKY\W{1,5}0\b/, // Husky abschalten
    /\bcore\.hooksPath(=|[ \t]+[^\s;&|)])/i, // Hook-Verzeichnis umbiegen, Auslesen bleibt erlaubt
    /--unset(-all)?[ \t]+core\.hooksPath/i,
  ];
  if (bypasses.some((pattern) => pattern.test(command))) {
    deny('Der pre-push-Hook darf nicht umgangen werden. Behebe die Verstöße aus npm run check.');
  }
}
