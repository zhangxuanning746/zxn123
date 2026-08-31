// ===== 道具 =====
const POWERUPS = {
  star:    { icon: '⭐', color: '#ffe066', label: '火力' },
  shield:  { icon: '🛡', color: '#7ad7ff', label: '护盾' },
  speed:   { icon: '⚡', color: '#b3ff7a', label: '加速' },
  nuke:    { icon: '💥', color: '#ff6b35', label: '核弹' },
  life:    { icon: '❤', color: '#ff5d74', label: '生命' },
  freeze:  { icon: '⏱', color: '#9aa0ff', label: '冻结' },
  triple:  { icon: '🔫', color: '#ff9d6b', label: '三连发' },
};
const POWERUP_KEYS = Object.keys(POWERUPS);

class Powerup extends Entity {
  constructor(x, y, kind) {
    super(x, y, 24, 24);
    this.kind = kind;
    this.life = CFG.powerup.life;
    this.maxLife = CFG.powerup.life;
  }
  update(dt) { this.life -= dt; if (this.life <= 0) this.alive = false; }
  render(ctx) {
    const pct = Math.max(0, this.life / this.maxLife);
    const meta = POWERUPS[this.kind];
    ctx.save();
    ctx.globalAlpha = 0.9;
    // 底座
    ctx.fillStyle = 'rgba(20,30,48,0.85)';
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.w, this.h, 5);
    ctx.fill();
    ctx.stroke();
    ctx.font = `${16}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.icon, this.x + this.w / 2, this.y + this.h / 2 + 1);
    ctx.restore();
    // 剩余时间环
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(this.x + this.w / 2, this.y + this.h / 2, this.w / 2 + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = meta.color;
    ctx.beginPath();
    ctx.arc(this.x + this.w / 2, this.y + this.h / 2, this.w / 2 + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();
  }
}