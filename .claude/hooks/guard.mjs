// Claude Code hook: changes to src/ only after loading the matching skills,
// no push that bypasses the pre-push hook.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Skills that must be loaded before a change, per path under src/.
const REQUIRED = [
  { skill: 'game-architecture', path: /^/ },
  { skill: 'game-design', path: /^(content|game)\//i },
  { skill: 'game-audio', path: /^(content|game)\/audio\//i },
  { skill: 'world-building', path: /^content\/world\//i },
  { skill: 'dungeon-design', path: /^content\/world\/(dungeons|castle|floor-plan|rooms)\.ts$/i },
  { skill: 'boss-design', path: /(^|\/)bosses(\.test)?\.ts$/i },
  { skill: 'story-design', path: /^content\/(story|people)\.ts$/i },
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
      deny(`Load first: skill ${missing.join(' and ')}. Then repeat the change.`);
    }
  }
} else if (tool === 'Bash' || tool === 'PowerShell') {
  const command = String(args.command ?? '');
  const bypasses = [
    /\bgit\b[^\n;&|]*\bpush\b[^\n;&|]*--no-verify/, // skips the hook
    /\bHUSKY\W{1,5}0\b/, // disables husky
    /\bcore\.hooksPath(=|[ \t]+[^\s;&|)])/i, // redirects the hook directory, reading it stays allowed
    /--unset(-all)?[ \t]+core\.hooksPath/i,
  ];
  if (bypasses.some((pattern) => pattern.test(command))) {
    deny('The pre-push hook must not be bypassed. Fix the violations reported by npm run check.');
  }
}
