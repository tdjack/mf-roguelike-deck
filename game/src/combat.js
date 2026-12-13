// combat.js — the turn-based combat engine.
// One job: run a fight. It owns the deck, the hand, energy, block and
// statuses, and turns card plays and enemy intents into damage, floats and
// a win or a loss. It draws nothing itself; render.js reads its state.

function Combat(run, enemyIds, rng) {
  this.run = run;
  this.rng = rng;
  this.enemies = enemyIds.map((id) => makeEnemy(id, rng));
  this.drawPile = shuffled(rng, run.deck.map((c) => makeCard(c.id, c.upgraded)));
  this.discardPile = [];
  this.hand = [];
  this.energy = 0;
  this.energyMax = 3;
  this.turn = 0;
  this.selected = 0;
  this.floats = [];
  this.over = false;
  this.won = false;
  this.log = [];
}

Combat.prototype.player = function () { return this.run.player; };

Combat.prototype.aliveEnemies = function () {
  return this.enemies.filter((e) => e.hp > 0);
};

Combat.prototype.startTurn = function () {
  const p = this.player();
  this.turn++;
  p.block = 0;
  this.energy = this.energyMax;
  this.drawCards(5);
  this.log.push('Turn ' + this.turn + ': drew to ' + this.hand.length + ' cards.');
};

Combat.prototype.drawCards = function (n) {
  for (let i = 0; i < n; i++) {
    if (this.drawPile.length === 0) {
      if (this.discardPile.length === 0) return;
      this.drawPile = shuffled(this.rng, this.discardPile);
      this.discardPile = [];
      this.log.push('Reshuffled the discard pile into the deck.');
    }
    this.hand.push(this.drawPile.pop());
  }
};

Combat.prototype.floatText = function (x, y, text, color) {
  this.floats.push({ x: x, y: y, text: text, color: color, life: 1 });
};

Combat.prototype.dealDamageToEnemy = function (enemy, amount, source) {
  const p = this.player();
  let dmg = amount;
  if (p.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.frail > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (enemy.block > 0) {
    blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    dmg -= blocked;
  }
  enemy.hp -= dmg;
  if (blocked > 0) this.floatText(enemy.x, enemy.y - 70, 'Blocked ' + blocked, '#9fb4c8');
  this.floatText(enemy.x, enemy.y - 46, '-' + dmg, '#ffd34d');
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    this.log.push(enemy.name + ' is unwritten.');
  }
  return dmg;
};

Combat.prototype.playerFloat = function (dy, text, color) {
  const p = this.player();
  this.floatText(p.x || 180, (p.y || 600) + dy, text, color);
};

Combat.prototype.dealDamageToPlayer = function (amount, attacker) {
  const p = this.player();
  let dmg = amount;
  if (attacker && attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (p.frail > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (p.block > 0) {
    blocked = Math.min(p.block, dmg);
    p.block -= blocked;
    dmg -= blocked;
  }
  p.hp -= dmg;
  if (p.hp < 0) p.hp = 0;
  this.playerFloat(-60, '-' + dmg, '#ff6b5e');
  if (p.hp <= 0) {
    this.over = true;
    this.won = false;
    this.log.push('Wren falls. The library keeps its secrets.');
  }
  return dmg;
};

Combat.prototype.playCard = function (handIndex) {
  if (this.over) return false;
  const card = this.hand[handIndex];
  if (!card) return false;
  const cost = cardCost(card);
  if (cost > this.energy) {
    this.log.push('Not enough energy for ' + cardName(card) + '.');
    return false;
  }
  this.energy -= cost;
  this.hand.splice(handIndex, 1);
  this.discardPile.push(card);
  const p = this.player();
  const target = this.aliveEnemies()[this.selected] || this.aliveEnemies()[0];
  const damage = cardField(card, 'damage') || 0;
  const hits = cardField(card, 'hits') || (damage > 0 ? 1 : 0);
  for (let h = 0; h < hits; h++) {
    if (target && target.hp > 0 && damage > 0) this.dealDamageToEnemy(target, damage, card.id);
  }
  const block = cardField(card, 'block') || 0;
  if (block > 0) {
    p.block += block;
    this.playerFloat(-90, '+' + block + ' Block', '#8fd0ff');
  }
  const draw = cardField(card, 'draw') || 0;
  if (draw > 0) this.drawCards(draw);
  const energy = cardField(card, 'energy') || 0;
  if (energy > 0) this.energy += energy;
  const heal = cardField(card, 'heal') || 0;
  if (heal > 0) {
    p.hp = Math.min(p.maxHp, p.hp + heal);
    this.playerFloat(-120, '+' + heal + ' HP', '#7ee2a0');
  }
  const apply = cardField(card, 'apply');
  const applyAmount = cardField(card, 'applyAmount') || 0;
  if (apply && target) {
    target[apply] = (target[apply] || 0) + applyAmount;
    // Off to the side, so the text never strikes through the enemy's name.
    this.floatText(target.x + 100, target.y - 70, apply + ' +' + applyAmount, '#d9a7ff');
  }
  this.log.push('Played ' + cardName(card) + '.');
  this.checkEnd();
  return true;
};

Combat.prototype.enemyAct = function (enemy) {
  const intent = enemy.intent;
  const p = this.player();
  if (intent.summon) {
    const wisp = makeEnemy(intent.summon, this.rng);
    wisp.x = enemy.x + 150;
    wisp.y = enemy.y;
    this.enemies.push(wisp);
    this.log.push(enemy.name + ' summons an Ink Wisp!');
    this.floatText(enemy.x, enemy.y - 70, 'A wisp joins!', '#d9a7ff');
  }
  if (intent.block > 0) {
    enemy.block += intent.block;
    this.floatText(enemy.x, enemy.y - 46, '+' + intent.block + ' Block', '#8fd0ff');
  }
  if (intent.amount > 0) {
    const dmg = this.dealDamageToPlayer(intent.amount, enemy);
    this.log.push(enemy.name + ' ' + intent.label + ' for ' + dmg + '.');
  }
  if (intent.apply && intent.applyAmount > 0) {
    p[intent.apply] = (p[intent.apply] || 0) + intent.applyAmount;
    this.playerFloat(-120, intent.apply + ' +' + intent.applyAmount, '#d9a7ff');
  }
  if (enemy.hp > 0) pickIntent(enemy, this.rng, this.enemies);
};

Combat.prototype.endTurn = function () {
  if (this.over) return;
  // Discard the hand, then each living enemy acts in turn.
  while (this.hand.length > 0) this.discardPile.push(this.hand.pop());
  const foes = this.aliveEnemies();
  for (let i = 0; i < foes.length; i++) {
    if (this.over) break;
    this.enemyAct(foes[i]);
  }
  // Statuses tick down at the end of the round.
  const p = this.player();
  if (p.weak > 0) p.weak--;
  if (p.frail > 0) p.frail--;
  this.enemies.forEach((e) => {
    if (e.weak > 0) e.weak--;
    if (e.frail > 0) e.frail--;
  });
  this.checkEnd();
  if (!this.over) this.startTurn();
};

Combat.prototype.checkEnd = function () {
  if (this.over) return;
  if (this.aliveEnemies().length === 0) {
    this.over = true;
    this.won = true;
    this.log.push('The room is quiet again.');
  }
};

Combat.prototype.tick = function (dt) {
  for (let i = this.floats.length - 1; i >= 0; i--) {
    const f = this.floats[i];
    f.y -= 34 * dt;
    f.life -= dt * 0.9;
    if (f.life <= 0) this.floats.splice(i, 1);
  }
};
