// cards.js — every card in Emberdeep Delve.
// One job: the card pool. A card is data only; combat.js interprets it.
// Fields: id, name, cost, kind (attack | skill), text, and the effect
// numbers the engine reads: damage, hits, block, draw, energy, heal,
// apply (a status id) and applyAmount. `upgrade` is what a rest site adds.

const CARD_DEFS = {
  lanternSlash: {
    id: 'lanternSlash', name: 'Lantern Slash', cost: 1, kind: 'attack',
    text: 'Deal 6 damage.', damage: 6,
    upgrade: { damage: 9, text: 'Deal 9 damage.' },
  },
  wardOfPages: {
    id: 'wardOfPages', name: 'Ward of Pages', cost: 1, kind: 'skill',
    text: 'Gain 5 Block.', block: 5,
    upgrade: { block: 8, text: 'Gain 8 Block.' },
  },
  emberBolt: {
    id: 'emberBolt', name: 'Ember Bolt', cost: 2, kind: 'attack',
    text: 'Deal 9 damage.', damage: 9,
    upgrade: { damage: 13, text: 'Deal 13 damage.' },
  },
  kindle: {
    id: 'kindle', name: 'Kindle', cost: 0, kind: 'skill',
    text: 'Gain 1 Energy. Draw 1 card.', energy: 1, draw: 1,
    upgrade: { energy: 1, draw: 2, text: 'Gain 1 Energy. Draw 2 cards.' },
  },
  quillDart: {
    id: 'quillDart', name: 'Quill Dart', cost: 1, kind: 'attack',
    text: 'Deal 4 damage. Draw 1 card.', damage: 4, draw: 1,
    upgrade: { damage: 6, draw: 1, text: 'Deal 6 damage. Draw 1 card.' },
  },
  inkShield: {
    id: 'inkShield', name: 'Ink Shield', cost: 1, kind: 'skill',
    text: 'Gain 8 Block.', block: 8,
    upgrade: { block: 11, text: 'Gain 11 Block.' },
  },
  cinderFlurry: {
    id: 'cinderFlurry', name: 'Cinder Flurry', cost: 1, kind: 'attack',
    text: 'Deal 3 damage 3 times.', damage: 3, hits: 3,
    upgrade: { damage: 4, hits: 3, text: 'Deal 4 damage 3 times.' },
  },
  secondWind: {
    id: 'secondWind', name: 'Second Wind', cost: 1, kind: 'skill',
    text: 'Heal 6 HP. Draw 1 card.', heal: 6, draw: 1,
    upgrade: { heal: 9, draw: 1, text: 'Heal 9 HP. Draw 1 card.' },
  },
  paperCut: {
    id: 'paperCut', name: 'Paper Cut', cost: 1, kind: 'attack',
    text: 'Deal 5 damage. Apply 2 Frail.', damage: 5, apply: 'frail', applyAmount: 2,
    upgrade: { damage: 7, apply: 'frail', applyAmount: 3, text: 'Deal 7 damage. Apply 3 Frail.' },
  },
  gildedEdge: {
    id: 'gildedEdge', name: 'Gilded Edge', cost: 3, kind: 'attack',
    text: 'Deal 14 damage.', damage: 14,
    upgrade: { damage: 19, text: 'Deal 19 damage.' },
  },
  mothDust: {
    id: 'mothDust', name: 'Moth Dust', cost: 1, kind: 'skill',
    text: 'Apply 2 Weak to an enemy.', apply: 'weak', applyAmount: 2,
    upgrade: { apply: 'weak', applyAmount: 3, text: 'Apply 3 Weak to an enemy.' },
  },
  bindingVerse: {
    id: 'bindingVerse', name: 'Binding Verse', cost: 2, kind: 'attack',
    text: 'Deal 7 damage. Gain 7 Block.', damage: 7, block: 7,
    upgrade: { damage: 10, block: 10, text: 'Deal 10 damage. Gain 10 Block.' },
  },
};

// The deck Wren starts a run with.
function startingDeck() {
  return [
    'lanternSlash', 'lanternSlash', 'lanternSlash', 'lanternSlash',
    'wardOfPages', 'wardOfPages', 'wardOfPages',
    'emberBolt', 'emberBolt',
    'kindle',
  ];
}

// A fresh card instance from a def id (upgraded flag lives on the instance).
function makeCard(id, upgraded) {
  const def = CARD_DEFS[id];
  const card = { id: def.id, upgraded: !!upgraded };
  return card;
}

// Read a card's effective field, honoring its upgrade.
function cardField(card, field) {
  const def = CARD_DEFS[card.id];
  if (card.upgraded && def.upgrade && def.upgrade[field] !== undefined) return def.upgrade[field];
  return def[field];
}

function cardName(card) {
  const def = CARD_DEFS[card.id];
  return card.upgraded ? def.name + '+' : def.name;
}

function cardText(card) {
  const def = CARD_DEFS[card.id];
  if (card.upgraded && def.upgrade && def.upgrade.text) return def.upgrade.text;
  return def.text;
}

function cardCost(card) { return CARD_DEFS[card.id].cost; }
function cardKind(card) { return CARD_DEFS[card.id].kind; }

// The reward pool: every card except the four starter commons' duplicates.
function rewardPool() {
  return Object.keys(CARD_DEFS);
}
