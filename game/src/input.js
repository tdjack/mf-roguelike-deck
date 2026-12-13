// input.js — mouse and keyboard for Emberdeep Delve.
// One job: translate clicks and keys into game actions. It keeps the
// hover state the renderer reads (hovered card, end-turn button, map
// node, reward/rest/event choices) and hands clicks to main.js.

const Input = {
  mouse: { x: -1, y: -1 },
  hover: { cardIndex: -1, endTurn: false, rewardIndex: -1, restIndex: -1, eventIndex: -1 },
  click: null,

  attach: function (canvas, onClick, onKey) {
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mouseleave', () => {
      this.mouse.x = -1;
      this.mouse.y = -1;
    });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      onClick(x, y);
    });
    window.addEventListener('keydown', (e) => {
      onKey(e.key);
    });
  },

  inside: function (rect) {
    if (!rect) return false;
    return this.mouse.x >= rect.x && this.mouse.x <= rect.x + rect.w &&
      this.mouse.y >= rect.y && this.mouse.y <= rect.y + rect.h;
  },

  clearHover: function () {
    this.hover.cardIndex = -1;
    this.hover.endTurn = false;
    this.hover.rewardIndex = -1;
    this.hover.restIndex = -1;
    this.hover.eventIndex = -1;
  },
};
