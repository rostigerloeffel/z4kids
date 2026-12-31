/**
 * Architecture rules. Only what is listed here is allowed.
 * Explanation: .claude/skills/game-architecture/SKILL.md
 */
const TEST = '[.]test[.]ts$';
const KNOWN_PLACES = '^src/(core|content|game|platform)/|^src/main[.]ts$';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-ist-eigenstaendig',
      comment: 'core may only import core: no Phaser, no npm packages, no other layers.',
      severity: 'error',
      from: { path: '^src/core/', pathNot: TEST },
      to: { pathNot: '^src/core/' },
    },
    {
      name: 'content-kennt-nur-core',
      comment: 'content holds plain data and may only import core besides content.',
      severity: 'error',
      from: { path: '^src/content/', pathNot: TEST },
      to: { pathNot: '^src/(content|core)/' },
    },
    {
      name: 'platform-kennt-nur-core',
      comment: 'platform wraps browser services and may only import core besides platform.',
      severity: 'error',
      from: { path: '^src/platform/', pathNot: TEST },
      to: { pathNot: '^src/(platform|core)/' },
    },
    {
      name: 'game-kennt-nur-core-content-phaser',
      comment: 'game may only import core, content and Phaser besides game.',
      severity: 'error',
      from: { path: '^src/game/', pathNot: TEST },
      to: { pathNot: '^src/(game|core|content|platform)/|node_modules/phaser/' },
    },
    {
      name: 'game-nutzt-platform-nur-als-typ',
      comment: 'main.ts passes in the instance of a platform service. game only imports the type.',
      severity: 'error',
      from: { path: '^src/game/', pathNot: TEST },
      to: { path: '^src/platform/', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'main-ist-einstieg',
      comment: 'main.ts wires everything up and is not imported anywhere.',
      severity: 'error',
      from: {},
      to: { path: '^src/main[.]ts$' },
    },
    {
      name: 'nur-bekannte-verzeichnisse',
      comment: 'Code lives in core, content, game, platform or main.ts.',
      severity: 'error',
      from: {},
      to: { path: '^src/', pathNot: KNOWN_PLACES },
    },
    {
      name: 'nur-bekannte-verzeichnisse-quelle',
      comment: 'Code lives in core, content, game, platform or main.ts.',
      severity: 'error',
      from: { path: '^src/', pathNot: KNOWN_PLACES },
      to: {},
    },
    {
      name: 'keine-zyklen',
      comment: 'Cyclic imports make modules inseparable.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'keine-verwaisten-dateien',
      comment: 'Nothing uses this file and it uses nothing itself.',
      severity: 'error',
      from: { orphan: true, pathNot: '[.]d[.]ts$' },
      to: {},
    },
    {
      name: 'nichts-unaufloesbares',
      comment: 'The import cannot be resolved.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'keine-tests-im-spielcode',
      comment: 'Game code must not import test files.',
      severity: 'error',
      from: { pathNot: TEST },
      to: { path: TEST },
    },
    {
      name: 'keine-dev-pakete-im-spielcode',
      comment: 'Game code must not import devDependencies or unlisted packages.',
      severity: 'error',
      from: { path: '^src/', pathNot: TEST },
      to: { dependencyTypes: ['npm-dev', 'npm-no-pkg', 'npm-unknown'] },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    // Also covers type-only imports, otherwise `import type Phaser` in the core would go unnoticed.
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'default'],
    },
  },
};
