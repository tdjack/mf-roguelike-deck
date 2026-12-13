// enemies.js — every foe in the Sunken Library.
// One job: enemy definitions and intent picking. An intent is what the
// enemy will do on its turn, shown to the player before it happens:
// { move, amount, block, apply, applyAmount, summon }.
// Statuses: weak (deals 25% less), frail (takes 50% more damage).

const ENEMY_DEFS = {
  dustMite: {
    id: 'dustMite', name: 'Dust Mite', hp: 24, color: '#b08954', shape: 'mite',
    flavor: 'It chews the margins of old maps.',
    moves: [
      { id: 'nibble', label: 'Nibble', amount: 5 },
      { id: 'gnaw', label: 'Gnaw', amount: 7 },
    ],
  },
  inkWisp: {
    id: 'inkWisp', name: 'Ink Wisp', hp: 18, color: '#7b5cd6', shape: 'wisp',
    flavor: 'A spill that learned to float.',
    moves: [
      { id: 'drip', label: 'Drip', amount: 3, apply: 'weak', applyAmount: 1 },
      { id: 'splatter', label: 'Splatter', amount: 6 },
    ],
  },
  paperGolem: {
    id: 'paperGolem', name: 'Paper Golem', hp: 34, color: '#e8e0c8', shape: 'golem',
    flavor: 'Folded from a thousand unread pages.',
    moves: [
      { id: 'fold', label: 'Fold', block: 8 },
      { id: 'slam', label: 'Slam', amount: 8 },
    ],
  },
  silentLibrarian: {
    id: 'silentLibrarian', name: 'Silent Librarian', hp: 52, color: '#4a6b8a', shape: 'librarian',
    flavor: 'She keeps the quiet. Violently.',
    elite: true,
    moves: [
      { id: 'shush', label: 'Shush', amount: 6, apply: 'weak', applyAmount: 1 },
      { id: 'tomeSlam', label: 'Tome Slam', amount: 11 },
      { id: 'hush', label: 'Hush', block: 10 },
    ],
  },
  unwritten: {
    id: 'unwritten', name: 'The Unwritten', hp: 68, color: '#2b2b3d', shape: 'unwritten',
    flavor: 'The story that refuses to be told.',
    boss: true,
    moves: [
      { id: 'erase', label: 'Erase', amount: 12 },
      { id: 'unwrite', label: 'Unwrite', amount: 8, apply: 'frail', applyAmount: 2 },
      { id: 'summon', label: 'Summon Wisp', summon: 'inkWisp' },
      { id: 'inkVeil', label: 'Ink Veil', block: 12 },
    ],
  },
};

// Build a live enemy instance from a def id.
function makeEnemy(id, rng) {
  const def = ENEMY_DEFS[id];
  const enemy = {
    id: def.id,
    name: def.name,
    maxHp: def.hp,
    hp: def.hp,
    block: 0,
    weak: 0,
    frail: 0,
    intent: null,
    lastMove: null,
  };
  pickIntent(enemy, rng);
  return enemy;
}

// Choose the enemy's next move. It never repeats its last move twice in a
// row when it has a choice, and the boss only summons while no wisp lives.
function pickIntent(enemy, rng, allies) {
  const def = ENEMY_DEFS[enemy.id];
  let moves = def.moves;
  if (enemy.id === 'unwritten' && allies) {
    const hasWisp = allies.some((a) => a.id === 'inkWisp' && a.hp > 0);
    if (hasWisp) moves = moves.filter((m) => m.id !== 'summon');
  }
  let options = moves.filter((m) => m.id !== enemy.lastMove);
  if (options.length === 0) options = moves;
  const move = pickOne(rng, options);
  enemy.intent = {
    moveId: move.id,
    label: move.label,
    amount: move.amount || 0,
    block: move.block || 0,
    apply: move.apply || null,
    applyAmount: move.applyAmount || 0,
    summon: move.summon || null,
  };
  enemy.lastMove = move.id;
}

// Which enemies a battle node of a given tier can field.
function encounterFor(tier, rng) {
  if (tier === 4) return ['unwritten'];
  if (tier === 2) return ['silentLibrarian'];
  const pool = [
    ['dustMite'],
    ['inkWisp'],
    ['dustMite', 'inkWisp'],
    ['paperGolem'],
    ['paperGolem', 'dustMite'],
    ['inkWisp', 'inkWisp'],
  ];
  return pickOne(rng, pool);
}
