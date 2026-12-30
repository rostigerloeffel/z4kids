/**
 * Architekturregeln. Erlaubt ist nur, was hier ausdrücklich steht.
 * Erläuterung: .claude/skills/game-architecture/SKILL.md
 */
const TEST = '[.]test[.]ts$';
const KNOWN_PLACES = '^src/(core|content|game|platform)/|^src/main[.]ts$';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-ist-eigenstaendig',
      comment: 'core darf nur core importieren: kein Phaser, keine npm-Pakete, keine anderen Schichten.',
      severity: 'error',
      from: { path: '^src/core/', pathNot: TEST },
      to: { pathNot: '^src/core/' },
    },
    {
      name: 'content-kennt-nur-core',
      comment: 'content enthält reine Daten und darf außer content nur core importieren.',
      severity: 'error',
      from: { path: '^src/content/', pathNot: TEST },
      to: { pathNot: '^src/(content|core)/' },
    },
    {
      name: 'platform-kennt-nur-core',
      comment: 'platform kapselt Browser-Dienste und darf außer platform nur core importieren.',
      severity: 'error',
      from: { path: '^src/platform/', pathNot: TEST },
      to: { pathNot: '^src/(platform|core)/' },
    },
    {
      name: 'game-kennt-nur-core-content-phaser',
      comment: 'game darf außer game nur core, content und Phaser importieren.',
      severity: 'error',
      from: { path: '^src/game/', pathNot: TEST },
      to: { pathNot: '^src/(game|core|content|platform)/|node_modules/phaser/' },
    },
    {
      name: 'game-nutzt-platform-nur-als-typ',
      comment: 'Die Instanz eines Plattformdienstes übergibt main.ts. game importiert nur den Typ.',
      severity: 'error',
      from: { path: '^src/game/', pathNot: TEST },
      to: { path: '^src/platform/', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'main-ist-einstieg',
      comment: 'main.ts verdrahtet alles und wird selbst nirgends importiert.',
      severity: 'error',
      from: {},
      to: { path: '^src/main[.]ts$' },
    },
    {
      name: 'nur-bekannte-verzeichnisse',
      comment: 'Code liegt in core, content, game, platform oder main.ts.',
      severity: 'error',
      from: {},
      to: { path: '^src/', pathNot: KNOWN_PLACES },
    },
    {
      name: 'nur-bekannte-verzeichnisse-quelle',
      comment: 'Code liegt in core, content, game, platform oder main.ts.',
      severity: 'error',
      from: { path: '^src/', pathNot: KNOWN_PLACES },
      to: {},
    },
    {
      name: 'keine-zyklen',
      comment: 'Zyklische Importe machen Module untrennbar.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'keine-verwaisten-dateien',
      comment: 'Die Datei wird von nichts benutzt und benutzt selbst nichts.',
      severity: 'error',
      from: { orphan: true, pathNot: '[.]d[.]ts$' },
      to: {},
    },
    {
      name: 'nichts-unaufloesbares',
      comment: 'Der Import lässt sich nicht auflösen.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'keine-tests-im-spielcode',
      comment: 'Spielcode darf keine Testdateien importieren.',
      severity: 'error',
      from: { pathNot: TEST },
      to: { path: TEST },
    },
    {
      name: 'keine-dev-pakete-im-spielcode',
      comment: 'Spielcode darf keine devDependencies oder nicht eingetragenen Pakete importieren.',
      severity: 'error',
      from: { path: '^src/', pathNot: TEST },
      to: { dependencyTypes: ['npm-dev', 'npm-no-pkg', 'npm-unknown'] },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    // Erfasst auch reine Typ-Importe, sonst bliebe `import type Phaser` im Kern unbemerkt.
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'default'],
    },
  },
};
