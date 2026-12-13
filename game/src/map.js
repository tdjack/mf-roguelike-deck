// map.js — the branching room map of a run.
// One job: build the map and answer which rooms the player may enter next.
// The map has five tiers, left to right: battles, an event, an elite,
// a rest site, then the boss. Each node links to one or two nodes in the
// next tier, so every run takes a different road through the library.

const MAP_TIERS = [
  ['battle', 'battle', 'battle'],
  ['battle', 'event', 'battle'],
  ['battle', 'elite', 'battle'],
  ['rest', 'rest', 'rest'],
  ['boss'],
];

function buildMap(rng) {
  const nodes = [];
  MAP_TIERS.forEach((tierKinds, tier) => {
    tierKinds.forEach((kind, row) => {
      nodes.push({
        id: 't' + tier + 'r' + row,
        tier: tier,
        row: row,
        kind: kind,
        done: false,
        next: [],
      });
    });
  });
  // Link each node to nearby nodes in the next tier.
  nodes.forEach((node) => {
    if (node.tier >= MAP_TIERS.length - 1) return;
    const following = nodes.filter((n) => n.tier === node.tier + 1);
    const near = following.filter((n) => Math.abs(n.row - node.row) <= 1);
    const targets = near.length > 0 ? near : following;
    const count = following.length === 1 ? 1 : (rng() < 0.6 ? 1 : 2);
    const chosen = pickSome(rng, targets, count);
    node.next = chosen.map((n) => n.id);
  });
  return { nodes: nodes, current: null, tier: -1 };
}

function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id) || null;
}

// Rooms the player may enter right now: tier 0 when the run starts, else
// the next-tier nodes linked from the room just cleared.
function availableNodes(map) {
  if (map.tier < 0) return map.nodes.filter((n) => n.tier === 0);
  const current = nodeById(map, map.current);
  if (!current) return [];
  return current.next.map((id) => nodeById(map, id)).filter(Boolean);
}

function nodeLabel(node) {
  if (node.kind === 'battle') return 'Battle';
  if (node.kind === 'elite') return 'Elite';
  if (node.kind === 'event') return 'Event';
  if (node.kind === 'rest') return 'Rest';
  return 'Boss';
}
