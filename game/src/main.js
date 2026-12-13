// main.js — Emberdeep Delve's bootstrap and state machine.
// One job: own the run, switch screens (title, map, combat, reward, rest,
// event, end), route clicks and keys to the right screen, and drive the
// animation loop. It holds no combat or drawing rules of its own.

function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed: seed,
    rng: rng,
    player: { hp: 70, maxHp: 70, block: 0, weak: 0, frail: 0, x: 180, y: 420 },
    deck: startingDeck().map((id) => makeCard(id)),
    map: buildMap(rng),
    combat: null,
    reward: [],
    screen: 'map',
    roomsCleared: 0,
    won: false,
  };
  return run;
}

const Game = {
  canvas: null,
  ctx: null,
  run: null,
  hit: {},
  lastTime: 0,

  boot: function () {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    const params = new URLSearchParams(window.location.search);
    const seed = parseInt(params.get('seed') || String((Math.random() * 1e9) | 0), 10);
    const shot = params.get('shot');
    this.run = newRun(seed);
    if (shot) {
      if (!applyShot(this.run, shot, seed)) this.run.screen = 'title';
    } else {
      this.run.screen = 'title';
    }
    Input.attach(this.canvas, (x, y) => this.onClick(x, y), (key) => this.onKey(key));
    requestAnimationFrame((t) => this.frame(t));
  },

  frame: function (t) {
    const dt = Math.min(0.05, (t - this.lastTime) / 1000 || 0.016);
    this.lastTime = t;
    const run = this.run;
    if (run.combat) run.combat.tick(dt);
    this.updateHover();
    this.draw();
    requestAnimationFrame((nt) => this.frame(nt));
  },

  updateHover: function () {
    const hover = Input.hover;
    Input.clearHover();
    if (this.run.screen === 'combat' && this.hit.handRects) {
      this.hit.handRects.forEach((rect, i) => {
        if (Input.inside(rect)) hover.cardIndex = i;
      });
      hover.endTurn = Input.inside(this.hit.endButton);
    }
    if (this.run.screen === 'reward' && this.hit.rewardRects) {
      this.hit.rewardRects.forEach((rect, i) => {
        if (Input.inside(rect)) hover.rewardIndex = i;
      });
    }
    if (this.run.screen === 'rest' && this.hit.restButtons) {
      this.hit.restButtons.forEach((rect, i) => {
        if (Input.inside(rect)) hover.restIndex = i;
      });
    }
    if (this.run.screen === 'event' && this.hit.eventButtons) {
      this.hit.eventButtons.forEach((rect, i) => {
        if (Input.inside(rect)) hover.eventIndex = i;
      });
    }
  },

  draw: function () {
    const run = this.run;
    const ctx = this.ctx;
    const hover = Input.hover;
    if (run.screen === 'title') {
      drawTitleScreen(ctx);
      this.hit = {};
    } else if (run.screen === 'map') {
      this.hit = drawMapScreen(ctx, run, Input.mouse);
    } else if (run.screen === 'combat' && run.combat) {
      this.hit = drawCombatScreen(ctx, run, run.combat, hover);
    } else if (run.screen === 'reward') {
      this.hit = drawRewardScreen(ctx, run, hover);
    } else if (run.screen === 'rest') {
      this.hit = drawRestScreen(ctx, run, hover);
    } else if (run.screen === 'event') {
      this.hit = drawEventScreen(ctx, run, hover);
    } else if (run.screen === 'end') {
      drawEndScreen(ctx, run, run.won);
      this.hit = {};
    }
  },

  // The room at a click point, if the click lands on an available node.
  // Computed from the click itself, not the last drawn hover state, so a
  // fast click right after moving the mouse still lands.
  nodeAtClick: function (x, y) {
    const avail = availableNodes(this.run.map);
    for (let i = 0; i < avail.length; i++) {
      const pos = mapNodePos(avail[i]);
      if (Math.hypot(x - pos.x, y - pos.y) <= 34) return avail[i];
    }
    return null;
  },

  startCombat: function (node) {
    const run = this.run;
    const ids = encounterFor(node.tier, run.rng);
    const combat = new Combat(run, ids, run.rng);
    layoutEnemies(combat);
    combat.startTurn();
    run.combat = combat;
    run.screen = 'combat';
    AudioFX.ensure();
  },

  enterRoom: function (node) {
    const run = this.run;
    node.done = true;
    run.map.current = node.id;
    run.map.tier = node.tier;
    AudioFX.click();
    if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
      this.startCombat(node);
    } else if (node.kind === 'event') {
      run.screen = 'event';
    } else if (node.kind === 'rest') {
      run.screen = 'rest';
    }
  },

  advanceFromRoom: function () {
    this.run.screen = 'map';
  },

  onCombatOver: function () {
    const run = this.run;
    const combat = run.combat;
    run.roomsCleared++;
    if (!combat.won) {
      run.won = false;
      run.screen = 'end';
      AudioFX.lose();
      return;
    }
    AudioFX.win();
    const node = nodeById(run.map, run.map.current);
    if (node && node.kind === 'boss') {
      run.won = true;
      run.screen = 'end';
      return;
    }
    if (node && node.kind === 'elite') {
      run.player.hp = Math.min(run.player.maxHp, run.player.hp + 8);
    }
    run.reward = pickSome(run.rng, rewardPool(), 3).map((id) => makeCard(id));
    run.screen = 'reward';
  },

  onClick: function (x, y) {
    const run = this.run;
    AudioFX.ensure();
    if (run.screen === 'title') {
      AudioFX.click();
      run.screen = 'map';
      return;
    }
    if (run.screen === 'end') {
      this.run = newRun((Math.random() * 1e9) | 0);
      this.run.screen = 'map';
      return;
    }
    if (run.screen === 'map') {
      const node = this.nodeAtClick(x, y);
      if (node) this.enterRoom(node);
      return;
    }
    if (run.screen === 'combat' && run.combat) {
      const combat = run.combat;
      if (combat.over) {
        this.onCombatOver();
        return;
      }
      // Click an enemy to target it.
      for (let i = 0; i < combat.enemies.length; i++) {
        const e = combat.enemies[i];
        if (e.hp > 0 && Math.hypot(x - e.x, y - e.y) < 70) {
          combat.selected = i;
          AudioFX.click();
          return;
        }
      }
      if (this.hit.handRects) {
        for (let i = 0; i < this.hit.handRects.length; i++) {
          if (Input.inside(this.hit.handRects[i])) {
            if (combat.playCard(i)) AudioFX.playCard();
            return;
          }
        }
      }
      if (Input.inside(this.hit.endButton)) {
        AudioFX.enemyTurn();
        combat.endTurn();
      }
      return;
    }
    if (run.screen === 'reward') {
      if (this.hit.rewardRects) {
        for (let i = 0; i < this.hit.rewardRects.length; i++) {
          if (Input.inside(this.hit.rewardRects[i])) {
            run.deck.push(run.reward[i]);
            AudioFX.click();
            this.advanceFromRoom();
            return;
          }
        }
      }
      if (Input.inside(this.hit.skipButton)) this.advanceFromRoom();
      return;
    }
    if (run.screen === 'rest') {
      if (this.hit.restButtons) {
        for (let i = 0; i < this.hit.restButtons.length; i++) {
          if (Input.inside(this.hit.restButtons[i])) {
            if (i === 0) {
              run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12);
            } else {
              const idx = Math.floor(run.rng() * run.deck.length);
              run.deck[idx] = makeCard(run.deck[idx].id, true);
            }
            AudioFX.click();
            this.advanceFromRoom();
            return;
          }
        }
      }
      return;
    }
    if (run.screen === 'event') {
      if (this.hit.eventButtons) {
        for (let i = 0; i < this.hit.eventButtons.length; i++) {
          if (Input.inside(this.hit.eventButtons[i])) {
            if (i === 0) {
              const id = pickOne(run.rng, rewardPool());
              run.deck.push(makeCard(id));
            } else {
              run.player.hp = Math.min(run.player.maxHp, run.player.hp + 5);
            }
            AudioFX.click();
            this.advanceFromRoom();
            return;
          }
        }
      }
      return;
    }
  },

  onKey: function (key) {
    const run = this.run;
    if (run.screen === 'combat' && run.combat && !run.combat.over) {
      const n = parseInt(key, 10);
      if (n >= 1 && n <= run.combat.hand.length) {
        if (run.combat.playCard(n - 1)) AudioFX.playCard();
        return;
      }
      if (key === ' ' || key === 'e' || key === 'E') {
        AudioFX.enemyTurn();
        run.combat.endTurn();
      }
    }
    if (run.screen === 'title' && (key === 'Enter' || key === ' ')) {
      run.screen = 'map';
    }
  },
};

window.addEventListener('load', () => Game.boot());
