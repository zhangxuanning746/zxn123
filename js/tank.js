// ===== 玩家坦克 =====
class Tank extends Entity {
  constructor(x, y, team, color, world, style) {
    super(x, y, 30, 30);
    this.team = team; // 'player' | 'p2'
    this.color = color;
    this.style = style || 'default'; // 商城坦克形象
    this.world = world;
    this.speed = CFG.player.speed;
    this.fireCd = CFG.player.fireCooldown;
    this.fireTimer = 0;
    this.power = 1;
    this.maxPower = CFG.player.maxPower;
    this.bulletSpeed = CFG.player.bulletSpeed;
    this.shield = 0;    // 剩余护盾秒
    this.speedBoost = 0;
    this.freezeImmune = false;
    this.triple = 0;     // 三连发剩余时间
    this.lives = CFG.player.lives;
    this.invuln = 1.0;   // 复活无敌
    this.spawn = 0.6;
    this.burstQueue = 0; // 后续连发剩余次数（火力等级决定）
    this.burstTimer = 0; // 连发间隔计时
  }
  update(dt, world) {
    if (this.spawn > 0) { this.spawn -= dt; return; }
    if (this.invuln > 0) this.invuln -= dt;
    if (this.shield > 0) this.shield -= dt;
    if (this.speedBoost > 0) this.speedBoost -= dt;
    if (this.triple > 0) this.triple -= dt;
    this.fireTimer -= dt;

    const g = world.inputFor(this.team);
    let mv = { x: 0, y: 0 };
    if (g.up) mv.y = -1;
    else if (g.down) mv.y = 1;
    if (g.left) mv.x = -1;
    else if (g.right) mv.x = 1;

    if (mv.x || mv.y) {
      const wantDir = mv.x !== 0 ? (mv.x > 0 ? DIR.RIGHT : DIR.LEFT) : (mv.y > 0 ? DIR.DOWN : DIR.UP);
      if (wantDir !== this.dir) {
        // 与炮筒方向不一致：只转向、本帧不移动；再次触发同向才移动
        this.dir = wantDir;
        return;
      }
      // 与炮筒方向一致：直接移动
      const sp = this.speed * (this.speedBoost > 0 ? 1.6 : 1);
      // 分轴移动
      const ox = { ...this.rect() }, oy = { ...this.rect() };
      ox.x += mv.x * sp * dt;
      oy.y += mv.y * sp * dt;
      const s1 = GameMap.solidOverlap(ox);
      const s2 = GameMap.solidOverlap(oy);
      const c1 = !s1 && world.getTanks().filter(t => t !== this).every(t => !Physics.rectsOverlap(ox, t.rect()));
      const c2 = !s2 && world.getTanks().filter(t => t !== this).every(t => !Physics.rectsOverlap(oy, t.rect()));
      if (c1) this.x += mv.x * sp * dt;
      if (c2) this.y += mv.y * sp * dt;
      this.x = Physics.clamp(this.x, 0, CFG.canvas.w - this.w);
      this.y = Physics.clamp(this.y, 0, CFG.canvas.h - this.h);
    }

    // 连发队列：紧接着一颗颗打出，不叠同一点
    if (this.burstQueue > 0) {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        this.fireVolley(world);
        this.burstQueue--;
        if (this.burstQueue > 0) this.burstTimer = CFG.player.burstGap;
        else this.fireTimer = this.fireCd; // 连发结束，转入冷却再可触发下一轮
      }
    }

    if (g.fire && this.fireTimer <= 0 && this.burstQueue <= 0) {
      this.fireVolley(world);
      this.fireTimer = this.fireCd;
      this.burstQueue = this.power - 1;  // 火力等级决定额外连发数
      if (this.burstQueue > 0) this.burstTimer = CFG.player.burstGap;
    }
  }
  fireVolley(world) {
    const mult = this.triple > 0 ? 3 : 1;
    world.playerFire(this, mult);
  }
  hit(bullet) {
    if (this.shield > 0 || this.invuln > 0 || this.spawn > 0) return 'blocked';
    this.world.onPlayerHit(this, bullet);
    return 'hit';
  }
  render(ctx) {
    if (this.spawn > 0 && Math.floor(this.spawn * 14) % 2 === 0) return;
    drawTankStyled(ctx, this.x, this.y, this.w, this.h, this.dir, this.style);
    // 护盾
    if (this.shield > 0) {
      ctx.strokeStyle = '#7ad7ff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#7ad7ff'; ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(this.centerX(), this.centerY(), this.w * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // 无敌光圈
    if (this.invuln > 0 && this.spawn <= 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(this.centerX(), this.centerY(), this.w * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}