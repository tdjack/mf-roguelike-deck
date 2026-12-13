// shots.js — deterministic demo states for the entry's screenshots.
// One job: given ?shot=<name>&seed=<n>, put a fresh run into a fixed,
// readable state (a mid-fight hand, a second fight with damage numbers,
// the room map, the victory screen) so the screenshots are real renders
// of the game's own code, reproducible from the seed alone.

function applyShot(run, shot, seed) {
  const rng = makeRng(seed || 7);
  if (shot === 'cover') {
    // Mid-fight against the Paper Golem: a full hand, energy to spend,
    // the golem's intent on display.
    run.map = buildMap(rng);
    const node = run.map.nodes.find((n) => n.tier === 0 && n.kind === 'battle');
    run.map.current = node.id;
    run.map.tier = 0;
    node.done = true;
    const combat = new Combat(run, ['paperGolem'], rng);
    layoutEnemies(combat);
    combat.startTurn();
    combat.hand = [
      makeCard('lanternSlash'), makeCard('emberBolt'),
      makeCard('wardOfPages'), makeCard('quillDart'), makeCard('kindle'),
    ];
    combat.drawPile = [makeCard('lanternSlash'), makeCard('wardOfPages'), makeCard('emberBolt')];
    run.combat = combat;
    run.screen = 'combat';
    return true;
  }
  if (shot === 'play') {
    // A two-enemy fight with damage numbers in the air: the wisp is
    // frail, the mite just took a hit.
    run.map = buildMap(rng);
    const node = run.map.nodes.find((n) => n.tier === 0 && n.kind === 'battle');
    run.map.current = node.id;
    run.map.tier = 0;
    node.done = true;
    const combat = new Combat(run, ['inkWisp', 'dustMite'], rng);
    layoutEnemies(combat);
    combat.startTurn();
    combat.hand = [
      makeCard('cinderFlurry'), makeCard('lanternSlash'),
      makeCard('inkShield'), makeCard('paperCut'), makeCard('secondWind'),
    ];
    combat.energy = 2;
    const wisp = combat.enemies[0];
    wisp.frail = 2;
    combat.floatText(wisp.x, wisp.y - 46, '-9', '#ffd34d');
    combat.floatText(wisp.x + 100, wisp.y - 70, 'frail +2', '#d9a7ff');
    const mite = combat.enemies[1];
    combat.floatText(mite.x, mite.y - 46, '-6', '#ffd34d');
    run.combat = combat;
    run.screen = 'combat';
    return true;
  }
  if (shot === 'map') {
    run.map = buildMap(rng);
    const first = run.map.nodes.find((n) => n.tier === 0);
    run.map.current = first.id;
    run.map.tier = 0;
    first.done = true;
    run.screen = 'map';
    return true;
  }
  if (shot === 'end') {
    // Victory: the boss is beaten, the run's spoils on display.
    run.roomsCleared = 5;
    run.player.hp = 31;
    run.screen = 'end';
    run.won = true;
    return true;
  }
  return false;
}

// Spread a combat's enemies across the right side of the canvas. A lone
// foe stands nearer the middle so the scene stays balanced.
function layoutEnemies(combat) {
  const foes = combat.enemies;
  const n = foes.length;
  const center = n === 1 ? 760 : 860;
  foes.forEach((e, i) => {
    e.x = center + (i - (n - 1) / 2) * 240;
    e.y = 300;
  });
}
