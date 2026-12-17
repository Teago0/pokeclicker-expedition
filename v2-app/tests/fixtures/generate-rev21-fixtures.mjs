/**
 * Gera as fixtures de save da revisão 21 usando o código da própria rev21.
 *
 * Uso (a partir de v2-app/):
 *   git -C .. archive 9472b9a v2-app/src | tar -x -C /tmp/pokeclicker-rev21-src
 *   REV21_SRC=/tmp/pokeclicker-rev21-src/v2-app/src \
 *     npx tsx tests/fixtures/generate-rev21-fixtures.mjs
 *
 * A saída é determinística: seed e timestamps fixos, estados montados por
 * spread sobre newGame/chooseStarter da rev21 e serializados com
 * serializeSave/exportSave da rev21. Editar uma fixture à mão invalida o
 * checksum FNV do envelope; regenerar e comparar o diff é a prova de
 * proveniência.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const rev21Src = resolve(process.env.REV21_SRC ?? '/tmp/pokeclicker-rev21-src/v2-app/src');
const typesPath = join(rev21Src, 'core/types.ts');
if (!existsSync(typesPath) || !readFileSync(typesPath, 'utf8').includes('SCHEMA_VERSION = 3')) {
  throw new Error(`REV21_SRC inválido (esperava src da rev21, schema 3): ${rev21Src}`);
}

const importRev21 = (relative) => import(pathToFileURL(join(rev21Src, relative)).href);
const { chooseStarter, newGame } = await importRev21('core/engine.ts');
const { seededRng } = await importRev21('core/rng.ts');
const { serializeSave } = await importRev21('platform/storage.ts');
const { exportSave } = await importRev21('platform/savefile.ts');

const NOW = 1_766_000_000_000;
const BADGES = [
  'Insígnia da Rocha',
  'Insígnia da Cascata',
  'Insígnia do Trovão',
  'Insígnia do Arco-Íris',
  'Insígnia da Alma',
  'Insígnia do Pântano',
  'Insígnia do Vulcão',
  'Insígnia da Terra',
];
const member = (speciesId, level = 20, shiny = false, xp = 0) => ({
  speciesId,
  level,
  xp,
  shiny,
});
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

function started(starterId = 4, seed = 21) {
  return chooseStarter(newGame(NOW), starterId, seededRng(seed), NOW);
}

const inicio = {
  ...started(4, 2101),
  money: 350,
  stage: 1,
  maxStageUnlocked: 1,
  stageKos: 3,
  totalKos: 3,
  totalCaptures: 1,
  totalClicks: 42,
  dexSeen: [4, 16, 19],
  dexCaught: [4],
  lastSeenAt: NOW,
};

const meio = {
  ...started(4, 2102),
  money: 987_654,
  masterPoints: 4,
  stage: 9,
  maxStageUnlocked: 9,
  stageKos: 7,
  clearedStages: range(1, 8),
  totalKos: 812,
  totalCaptures: 96,
  totalClicks: 4_321,
  clickUpgradeLevel: 12,
  team: [member(6, 42, true, 120), member(25, 40), member(151, 45, true)],
  box: [member(1, 18), member(7, 19), member(16, 12), member(133, 25)],
  partnerIndex: 0,
  slotsUnlocked: 4,
  inventory: { 'poke-ball': 80, 'great-ball': 35, 'ultra-ball': 12, 'master-ball': 1 },
  selectedBall: 'great-ball',
  dexSeen: [...range(1, 60), 133, 151],
  dexCaught: [...range(1, 45), 133, 151],
  dexShiny: [6, 151],
  badges: BADGES.slice(0, 3),
  runBadges: 3,
  runLifetimeMoney: 1_234_567,
  eggs: [{ speciesId: 133, shiny: false, stepsDone: 40, stepsNeeded: 100 }],
  keyStone: true,
  megaStones: ['charizardite-x', 'beedrillite'],
  selectedMegaStone: 'charizardite-x',
  talents: ['respiro'],
  capturePity: { 25: 3, 133: 7 },
  teamPresets: [
    { speciesIds: [6, 25, 151], partnerSpeciesId: 6 },
    { speciesIds: [1, 7, 16], partnerSpeciesId: 7 },
  ],
  lastSeenAt: NOW,
};

const fim = {
  ...started(1, 2103),
  money: 12_345_678,
  masterPoints: 137,
  stage: 1,
  maxStageUnlocked: 27,
  stageKos: 0,
  clearedStages: range(1, 27),
  totalKos: 25_000,
  totalCaptures: 3_210,
  totalClicks: 98_765,
  clickUpgradeLevel: 40,
  team: [
    member(3, 90, true),
    member(6, 92),
    member(9, 91),
    member(25, 88, true),
    member(150, 95),
    member(151, 96, true),
  ],
  box: [member(149, 85), member(130, 84), member(94, 83, true), member(65, 82)],
  partnerIndex: 1,
  slotsUnlocked: 6,
  inventory: { 'poke-ball': 999, 'great-ball': 500, 'ultra-ball': 250, 'master-ball': 3 },
  selectedBall: 'ultra-ball',
  dexSeen: range(1, 151),
  dexCaught: range(1, 151),
  dexShiny: [3, 6, 25, 94, 130, 149, 150, 151],
  badges: BADGES,
  runBadges: 8,
  leagueWins: 2,
  runLifetimeMoney: 50_000_000,
  eggs: [
    { speciesId: 133, shiny: true, stepsDone: 90, stepsNeeded: 100 },
    { speciesId: 147, shiny: false, stepsDone: 10, stepsNeeded: 200 },
  ],
  keyStone: true,
  megaStones: [
    'beedrillite',
    'pidgeotite',
    'venusaurite',
    'charizardite-x',
    'charizardite-y',
    'blastoisinite',
    'gyaradosite',
    'gengarite',
    'kangaskhanite',
    'pinsirite',
    'slowbronite',
    'steelixite',
    'scizorite',
    'alakazite',
    'aerodactylite',
    'mewtwonite-y',
    'mewtwonite-x',
  ],
  selectedMegaStone: 'charizardite-x',
  fujiClaimed: true,
  celadonFreeStoneClaimed: true,
  blueRematchWon: true,
  mewtwoLeaguePartnerWon: true,
  talents: ['respiro', 'carga-guardada'],
  activeKeystone: 'rotina-de-mestre',
  betweenRuns: true,
  runNumber: 3,
  runLeagueWon: true,
  runSpeciesCaught: range(1, 151),
  capturePity: { 151: 12 },
  shinyPityDefeats: 44,
  teamPresets: [
    { speciesIds: [3, 6, 9, 25, 150, 151], partnerSpeciesId: 6 },
    { speciesIds: [149, 130, 94, 65], partnerSpeciesId: 149 },
  ],
  pilotoEnabled: true,
  lastSeenAt: NOW,
};

const chefe = {
  ...meio,
  stage: 6,
  maxStageUnlocked: 6,
  clearedStages: range(1, 5),
  badges: BADGES.slice(0, 1),
  runBadges: 1,
  enemy: { speciesId: 120, hp: 321, maxHp: 640, shiny: false, level: 16, boss: true },
  boss: {
    stageIndex: 6,
    kind: 'gym',
    queue: [121],
    queueHp: [980],
    timerMs: 45_000,
    timerTotalMs: 90_000,
    partnerHp: 410,
    partnerMaxHp: 520,
  },
  lastSeenAt: NOW,
};

const timeVazio = {
  ...meio,
  team: [],
  box: [member(25, 33, true), member(133, 30), member(151, 44, true)],
  partnerIndex: 0,
  lastSeenAt: NOW,
};

const soDex = {
  ...meio,
  team: [],
  box: [],
  partnerIndex: 0,
  dexSeen: [4, 6, 25, 151],
  dexCaught: [4, 6, 25, 151],
  dexShiny: [25, 151],
  lastSeenAt: NOW,
};

const caixa500 = {
  ...fim,
  betweenRuns: false,
  runLeagueWon: false,
  stage: 27,
  box: Array.from({ length: 500 }, (_, i) =>
    member((i % 151) + 1, 5 + (i % 90), i % 97 === 0, i % 250),
  ),
  totalCaptures: 3_500,
  lastSeenAt: NOW,
};

const fixtures = [
  ['save-rev21-inicio.json', inicio],
  ['save-rev21-meio.json', meio],
  ['save-rev21-fim.json', fim],
  ['save-rev21-chefe.json', chefe],
  ['save-rev21-time-vazio.json', timeVazio],
  ['save-rev21-so-dex.json', soDex],
  ['save-rev21-caixa-500.json', caixa500],
];

mkdirSync(here, { recursive: true });
for (const [name, state] of fixtures) {
  writeFileSync(join(here, name), `${serializeSave(state, NOW)}\n`);
  console.log(name);
}
writeFileSync(join(here, 'save-rev21-export-meio.txt'), `${exportSave(meio, NOW)}\n`);
console.log('save-rev21-export-meio.txt');
