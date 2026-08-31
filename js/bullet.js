// ===== 子弹 =====
class Bullet extends Entity {
  constructor(x, y, dir, speed, power, owner) {
    super(x - 2, y - 2, 4, 4);
    this.dir = dir;
    this.speed = speed;
    this.power = power;
    this.owner = owner; // 'player' | 'enemy' | 'p2'
    this.damage = 1;
    this.life = 2.5;
  }
  update(dt, world) {
    this.life -= dt;
    if (this.life <= 0) { this.alive = false; return; }
    const v = DIR_VEC[this.dir];
    const step = this.speed * dt;
    // 分段检测，防止高速穿透
    const times = Math.max(1, Math.ceil(step / (CFG.cell * 0.5)));
    for (let i = 0; i < times; i++) {
      this.x += (v.x * step) / times;
      this.y += (v.y * step) / times;
      if (this.x < 0 || this.y < 0 || this.x + this.w > CFG.canvas.w || this.y + this.h > CFG.canvas.h) {
        this.alive = false;
        Particles.burst(this.centerX(), this.centerY(), '#bbb', 6);
        return;
      }
      // 地形
      const col = Math.floor(this.centerX() / CFG.cell);
      const row = Math.floor(this.centerY() / CFG.cell);
      const impact = GameMap.bulletImpact(col, row);
      if (impact === 'hit' || impact === 'base') {
        this.alive = false;
        Particles.burst(this.centerX(), this.centerY(), '#ffdf5e', 8);
        if (impact === 'base') world.onBaseHit && world.onBaseHit(this.owner);
        return;
      }
    }
  }
  render(ctx) {
    ctx.fillStyle = this.owner === 'player' ? '#7fffe0' : '#ff8a5a';
    const s = this.w;
    const v = DIR_VEC[this.dir];
    // 拉长成弹焰
    ctx.save();
    ctx.translate(this.centerX(), this.centerY());
    ctx.rotate({ 0: -Math.PI / 2, 1: 0, 2: Math.PI / 2, 3: Math.PI }[this.dir]);
    const grad = ctx.createLinearGradient(-s, 0, s * 3.4, 0);
    // 超级子弹：红色弹焰
    if (this.super) {
      const head = this.owner === 'player' ? '#ff5d6e' : '#ffd9c4';
      ctx.fillStyle = '#ff3b4f';
      grad.addColorStop(0, head);
      grad.addColorStop(0.4, '#ff8a5a');   // 红芯橙焰
      grad.addColorStop(1, 'transparent');
    } else {
      grad.addColorStop(0, this.owner === 'player' ? '#d4fff2' : '#ffd9c4');
      grad.addColorStop(1, 'transparent');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(-s, -s, s * 4.4, s * 2);
    ctx.restore();
  }
}