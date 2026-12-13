// render.js — every pixel of Emberdeep Delve.
// One job: draw the game on one 1280x800 canvas. It reads the run and
// combat state and draws the title, map, combat, reward, rest, event and
// end screens, plus cards, enemies, intents, HP bars and floating text.
// It never changes game state.

const CANVAS_W = 1280;
const CANVAS_H = 800;

const COLORS = {
  bgTop: '#241b12',
  bgBottom: '#120d08',
  gold: '#e8b64c',
  ember: '#ff8c42',
  cream: '#f2e8d5',
  ink: '#7b5cd6',
  paper: '#e8e0c8',
  hp: '#e05252',
  block: '#8fd0ff',
  panel: '#2b2118',
  panelEdge: '#6b543a',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  words.forEach((word) => {
    const test = line === '' ? word : line + ' ' + word;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line !== '') lines.push(line);
  return lines;
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Bookshelf bands along the top, like the Sunken Library's walls.
  ctx.fillStyle = '#1d150d';
  ctx.fillRect(0, 0, CANVAS_W, 26);
  ctx.fillStyle = '#3a2c1c';
  for (let x = 20; x < CANVAS_W; x += 46) {
    ctx.fillRect(x, 6, 26, 14);
  }
  // Warm lantern glow at the bottom centre.
  const glow = ctx.createRadialGradient(640, 800, 40, 640, 800, 520);
  glow.addColorStop(0, 'rgba(232, 182, 76, 0.14)');
  glow.addColorStop(1, 'rgba(232, 182, 76, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawTopBar(ctx, run, label) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(0, 26, CANVAS_W, 34);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERDEEP DELVE', 18, 44);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 640, 44);
  ctx.textAlign = 'right';
  ctx.fillText('Deck: ' + run.deck.length + ' cards', 1262, 44);
}

function drawHpBar(ctx, x, y, w, hp, maxHp, block) {
  ctx.fillStyle = '#1a1210';
  roundRect(ctx, x, y, w, 18, 9);
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = COLORS.hp;
  roundRect(ctx, x, y, w * frac, 18, 9);
  ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hp + ' / ' + maxHp, x + w / 2, y + 10);
  if (block > 0) {
    ctx.fillStyle = COLORS.block;
    ctx.beginPath();
    ctx.arc(x + w + 16, y + 9, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d1a24';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText(String(block), x + w + 16, y + 10);
  }
}

function drawStatusRow(ctx, x, y, weak, frail) {
  let cx = x;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (weak > 0) {
    ctx.fillStyle = '#c9a227';
    roundRect(ctx, cx - 26, y - 11, 52, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#241b12';
    ctx.fillText('Weak ' + weak, cx, y);
    cx += 60;
  }
  if (frail > 0) {
    ctx.fillStyle = '#b06fd6';
    roundRect(ctx, cx - 26, y - 11, 52, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#241b12';
    ctx.fillText('Frail ' + frail, cx, y);
    cx += 60;
  }
}

// ---- enemies ----

function drawEnemyFigure(ctx, enemy) {
  const x = enemy.x;
  const y = enemy.y;
  const c = ENEMY_DEFS[enemy.id].color;
  ctx.save();
  ctx.translate(x, y);
  if (enemy.id === 'dustMite') {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4a22';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 26, 18);
      ctx.lineTo(i * 34, 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#241505';
    ctx.beginPath(); ctx.arc(-16, -8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -8, 5, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.id === 'inkWisp') {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.quadraticCurveTo(40, -6, 34, 22);
    ctx.quadraticCurveTo(0, 48, -34, 22);
    ctx.quadraticCurveTo(-40, -6, 0, -52);
    ctx.fill();
    ctx.fillStyle = '#efe6ff';
    ctx.beginPath(); ctx.arc(-12, -8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2140';
    ctx.beginPath(); ctx.arc(-12, -8, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -8, 3, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.id === 'paperGolem') {
    ctx.fillStyle = c;
    roundRect(ctx, -42, -52, 84, 96, 8);
    ctx.fill();
    ctx.strokeStyle = '#9a8f74';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, -18); ctx.lineTo(42, -18);
    ctx.moveTo(-42, 14); ctx.lineTo(42, 14);
    ctx.stroke();
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath(); ctx.arc(-16, -30, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -30, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-14, -6, 28, 5);
  } else if (enemy.id === 'silentLibrarian') {
    ctx.fillStyle = c;
    roundRect(ctx, -34, -58, 68, 112, 10);
    ctx.fill();
    ctx.fillStyle = '#d9c9a8';
    ctx.beginPath(); ctx.arc(0, -72, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2b3d';
    ctx.beginPath(); ctx.arc(-9, -74, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -74, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b64c';
    roundRect(ctx, -22, -6, 44, 30, 4);
    ctx.fill();
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 24); ctx.stroke();
  } else {
    // The Unwritten: a torn dark shape with burning eyes.
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-58, 44);
    ctx.quadraticCurveTo(-70, -30, -30, -58);
    ctx.quadraticCurveTo(0, -78, 34, -56);
    ctx.quadraticCurveTo(70, -28, 56, 44);
    ctx.quadraticCurveTo(0, 62, -58, 44);
    ctx.fill();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath(); ctx.arc(-18, -18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, -18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(232, 182, 76, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-24, 22); ctx.lineTo(24, 22); ctx.stroke();
  }
  ctx.restore();
}

function drawIntent(ctx, enemy) {
  const intent = enemy.intent;
  if (!intent) return;
  const x = enemy.x;
  const y = enemy.y - 96;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 52, y - 18, 104, 36, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  let label = intent.label;
  if (intent.amount > 0) label += ' ' + intent.amount;
  if (intent.block > 0) label += ' +' + intent.block + ' Block';
  ctx.fillStyle = intent.amount > 0 ? '#ff9a8a' : COLORS.cream;
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
}

function drawEnemy(ctx, enemy, selected) {
  if (enemy.hp <= 0) return;
  if (selected) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(enemy.x, enemy.y + 58, 62, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawEnemyFigure(ctx, enemy);
  drawIntent(ctx, enemy);
  // HP bar sits below the selection ellipse, never under it.
  drawHpBar(ctx, enemy.x - 55, enemy.y + 76, 110, enemy.hp, enemy.maxHp, enemy.block);
  drawStatusRow(ctx, enemy.x, enemy.y + 112, enemy.weak, enemy.frail);
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(enemy.name, enemy.x, enemy.y - 128);
}

// ---- cards ----

function drawCard(ctx, card, x, y, w, h, opts) {
  const kind = cardKind(card);
  const affordable = opts.affordable !== false;
  const hover = !!opts.hover;
  const dy = hover ? -18 : 0;
  const top = y + dy;
  ctx.save();
  if (!affordable) ctx.globalAlpha = 0.55;
  ctx.fillStyle = kind === 'attack' ? '#4a2620' : '#22384a';
  roundRect(ctx, x, top, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = hover ? COLORS.gold : '#6b543a';
  ctx.lineWidth = hover ? 3 : 2;
  ctx.stroke();
  // Cost orb.
  ctx.fillStyle = '#1d4e79';
  ctx.beginPath();
  ctx.arc(x + 22, top + 22, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(cardCost(card)), x + 22, top + 23);
  // Name.
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(cardName(card), x + w / 2, top + 24);
  // Rune letter.
  ctx.fillStyle = kind === 'attack' ? '#ff8c42' : '#8fd0ff';
  ctx.beginPath();
  ctx.arc(x + w / 2, top + 78, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(cardName(card)[0], x + w / 2, top + 79);
  // Rules text.
  ctx.fillStyle = '#e8ddc4';
  ctx.font = '13px Georgia, serif';
  const lines = wrapText(ctx, cardText(card), w - 24);
  lines.forEach((line, i) => {
    ctx.fillText(line, x + w / 2, top + 132 + i * 17);
  });
  ctx.restore();
  return { x: x, y: top, w: w, h: h };
}

// ---- screens ----

function drawPlayerPanel(ctx, run, combat) {
  const p = run.player;
  // Wren, the Lantern-Keeper: a hooded figure with a lantern.
  const x = p.x || 180;
  const y = p.y || 420;
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath();
  ctx.moveTo(x, y - 66);
  ctx.quadraticCurveTo(x + 34, y - 40, x + 26, y + 6);
  ctx.lineTo(x - 26, y + 6);
  ctx.quadraticCurveTo(x - 34, y - 40, x, y - 66);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(x + 34, y - 30, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(x + 34, y - 30, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Wren, Lantern-Keeper', x, y + 30);
  drawHpBar(ctx, x - 70, y + 44, 140, p.hp, p.maxHp, p.block);
  drawStatusRow(ctx, x, y + 80, p.weak, p.frail);
  if (combat) {
    // Energy orbs, bottom left.
    for (let i = 0; i < combat.energyMax; i++) {
      const ex = 70 + i * 34;
      const ey = 742;
      ctx.fillStyle = i < combat.energy ? COLORS.gold : '#3a2c1c';
      ctx.beginPath();
      ctx.arc(ex, ey, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b543a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Energy ' + combat.energy + '/' + combat.energyMax, 56, 706);
    // Draw / discard piles.
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, 1150, 690, 96, 44, 8);
    ctx.fill();
    ctx.fillStyle = COLORS.cream;
    ctx.font = '13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Draw ' + combat.drawPile.length, 1198, 706);
    ctx.fillText('Discard ' + combat.discardPile.length, 1198, 724);
  }
}

function drawHand(ctx, combat, hoverIndex) {
  const n = combat.hand.length;
  if (n === 0) return [];
  const w = 150;
  const h = 200;
  const gap = 12;
  const total = n * w + (n - 1) * gap;
  const startX = (CANVAS_W - total) / 2;
  const y = 584;
  const rects = [];
  combat.hand.forEach((card, i) => {
    const rect = drawCard(ctx, card, startX + i * (w + gap), y, w, h, {
      hover: i === hoverIndex,
      affordable: cardCost(card) <= combat.energy,
    });
    rects.push(rect);
  });
  return rects;
}

function drawEndTurnButton(ctx, hover) {
  const x = 1080;
  const y = 600;
  ctx.fillStyle = hover ? '#8a6d2f' : '#6b543a';
  roundRect(ctx, x, y, 150, 48, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('End Turn', x + 75, y + 25);
  return { x: x, y: y, w: 150, h: 48 };
}

function drawFloats(ctx, combat) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  combat.floats.forEach((f) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1;
}

function drawLog(ctx, combat) {
  const lines = combat.log.slice(-2);
  ctx.fillStyle = 'rgba(242, 232, 213, 0.75)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, 18, 76 + i * 18);
  });
}

function drawCombatScreen(ctx, run, combat, hover) {
  drawBackground(ctx);
  drawTopBar(ctx, run, 'Floor ' + (run.map.tier + 1) + ' — ' + nodeLabel(nodeById(run.map, run.map.current)));
  drawLog(ctx, combat);
  const foes = combat.enemies.filter((e) => e.hp > 0);
  foes.forEach((e, i) => {
    drawEnemy(ctx, e, i === combat.selected);
  });
  drawPlayerPanel(ctx, run, combat);
  const rects = drawHand(ctx, combat, hover.cardIndex);
  const endBtn = drawEndTurnButton(ctx, hover.endTurn);
  drawFloats(ctx, combat);
  if (combat.over) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = combat.won ? COLORS.gold : '#ff6b5e';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(combat.won ? 'The room is quiet again.' : 'Wren falls...', 640, 360);
    ctx.fillStyle = COLORS.cream;
    ctx.font = '19px Georgia, serif';
    ctx.fillText(combat.won ? 'Click to take your reward.' : 'Click to try the run again.', 640, 410);
  }
  return { handRects: rects, endButton: endBtn };
}

function mapNodePos(node) {
  const xs = [180, 420, 660, 900, 1140];
  const rows = MAP_TIERS[node.tier].length;
  const ys = rows === 1 ? [400] : rows === 2 ? [300, 500] : [250, 400, 550];
  return { x: xs[node.tier], y: ys[node.row] };
}

function drawMapScreen(ctx, run, hover) {
  drawBackground(ctx);
  drawTopBar(ctx, run, 'Choose your road through the library');
  const map = run.map;
  const avail = availableNodes(map);
  const availIds = new Set(avail.map((n) => n.id));
  // Edges.
  ctx.strokeStyle = 'rgba(232, 182, 76, 0.4)';
  ctx.lineWidth = 3;
  map.nodes.forEach((node) => {
    const from = mapNodePos(node);
    node.next.forEach((id) => {
      const to = mapNodePos(nodeById(map, id));
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    });
  });
  // Nodes.
  let hoverNode = null;
  map.nodes.forEach((node) => {
    const pos = mapNodePos(node);
    const isAvail = availIds.has(node.id);
    const isDone = node.done;
    const isCurrent = map.current === node.id;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 34, 0, Math.PI * 2);
    ctx.fillStyle = isDone ? '#3a2c1c' : isAvail ? '#6b4a1f' : '#241b12';
    ctx.fill();
    ctx.strokeStyle = isAvail ? COLORS.gold : '#6b543a';
    ctx.lineWidth = isAvail ? 3.5 : 2;
    ctx.stroke();
    if (isCurrent) {
      ctx.strokeStyle = COLORS.ember;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = isAvail || isDone ? COLORS.cream : '#8a7a5c';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = node.kind === 'battle' ? 'B' : node.kind === 'elite' ? 'E' : node.kind === 'event' ? '?' : node.kind === 'rest' ? 'R' : 'K';
    ctx.fillText(glyph, pos.x, pos.y - 4);
    ctx.font = '11px Georgia, serif';
    ctx.fillText(nodeLabel(node), pos.x, pos.y + 56);
    if (hover && hover.x >= pos.x - 34 && hover.x <= pos.x + 34 && hover.y >= pos.y - 34 && hover.y <= pos.y + 34 && isAvail) {
      hoverNode = node;
    }
  });
  ctx.fillStyle = COLORS.cream;
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Wren HP ' + run.player.hp + ' / ' + run.player.maxHp + '  ·  Deck ' + run.deck.length + ' cards', 640, 700);
  return { hoverNode: hoverNode };
}

function drawRewardScreen(ctx, run, hover) {
  drawBackground(ctx);
  drawTopBar(ctx, run, 'Spoils of the room — choose a card');
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Choose a card to add to your deck', 640, 150);
  const rects = [];
  run.reward.forEach((card, i) => {
    const x = 300 + i * 260;
    const rect = drawCard(ctx, card, x, 260, 200, 260, { hover: hover.rewardIndex === i });
    rects.push(rect);
  });
  ctx.fillStyle = '#6b543a';
  roundRect(ctx, 580, 600, 120, 44, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Skip', 640, 623);
  return { rewardRects: rects, skipButton: { x: 580, y: 600, w: 120, h: 44 } };
}

function drawRestScreen(ctx, run, hover) {
  drawBackground(ctx);
  drawTopBar(ctx, run, 'A quiet shelf — rest a while');
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A candle still burns here.', 640, 200);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Wren may rest, or study a card by the light.', 640, 240);
  const buttons = [];
  const defs = [
    { label: 'Rest — heal 12 HP', sub: 'HP ' + run.player.hp + ' / ' + run.player.maxHp, x: 340 },
    { label: 'Study — upgrade a card', sub: 'One random card grows stronger', x: 740 },
  ];
  defs.forEach((d, i) => {
    ctx.fillStyle = hover.restIndex === i ? '#8a6d2f' : COLORS.panel;
    roundRect(ctx, d.x, 320, 200, 110, 12);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 17px Georgia, serif';
    const lines = wrapText(ctx, d.label, 180);
    lines.forEach((line, j) => ctx.fillText(line, d.x + 100, 356 + j * 20));
    ctx.font = '13px Georgia, serif';
    ctx.fillText(d.sub, d.x + 100, 402);
    buttons.push({ x: d.x, y: 320, w: 200, h: 110 });
  });
  return { restButtons: buttons };
}

function drawEventScreen(ctx, run, hover) {
  drawBackground(ctx);
  drawTopBar(ctx, run, 'A dusty tome lies open');
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('The Dusty Tome', 640, 200);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '18px Georgia, serif';
  const lines = wrapText(ctx, 'Its pages turn themselves, whispering a verse Wren has never read. The ink is still wet. Reading it may teach her a new card — or the verse may bite.', 640);
  lines.forEach((line, i) => ctx.fillText(line, 640, 260 + i * 26));
  const buttons = [];
  const defs = [
    { label: 'Read the verse', sub: 'Gain a random card', x: 340 },
    { label: 'Close it gently', sub: 'Heal 5 HP and move on', x: 740 },
  ];
  defs.forEach((d, i) => {
    ctx.fillStyle = hover.eventIndex === i ? '#8a6d2f' : COLORS.panel;
    roundRect(ctx, d.x, 380, 200, 110, 12);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(d.label, d.x + 100, 420);
    ctx.font = '13px Georgia, serif';
    ctx.fillText(d.sub, d.x + 100, 452);
    buttons.push({ x: d.x, y: 380, w: 200, h: 110 });
  });
  return { eventButtons: buttons };
}

function drawTitleScreen(ctx) {
  drawBackground(ctx);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERDEEP DELVE', 640, 240);
  ctx.fillStyle = COLORS.ember;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A roguelike deckbuilder in the Sunken Library', 640, 300);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '18px Georgia, serif';
  const lines = [
    'Wren, the Lantern-Keeper, descends to shelve the last unwritten story.',
    'Build a deck, read the enemy\'s intent, and choose your road room by room.',
    '',
    'Click a card (or press 1-5) to play it · Click an enemy to target it',
    'End Turn when your energy is spent · Survive the boss to finish the run',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 380 + i * 28));
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('— Click to begin —', 640, 580);
}

function drawEndScreen(ctx, run, won) {
  drawBackground(ctx);
  drawTopBar(ctx, run, won ? 'The run is complete' : 'The run ends here');
  ctx.fillStyle = won ? COLORS.gold : '#ff6b5e';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(won ? 'The Unwritten is unwritten!' : 'Wren falls...', 640, 300);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '19px Georgia, serif';
  const stats = 'Rooms cleared: ' + run.roomsCleared + '  ·  Cards in deck: ' + run.deck.length + '  ·  HP left: ' + Math.max(0, run.player.hp);
  ctx.fillText(stats, 640, 360);
  ctx.fillText(won
    ? 'The last page turns itself, and the library is quiet at last.'
    : 'The library keeps its secrets — for now.', 640, 400);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('— Click to start a new run —', 640, 500);
}
