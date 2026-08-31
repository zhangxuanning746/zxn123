// ===== 敌人坦克 =====
// 类型参数：{hp, speed, bulletSpeed, fireCd, color, score}
const ENEMY_TYPES = {
  grunt: { hp: 1, speed: 60, bulletSpeed: 200, fireCd: 1.7, color: '#c96a3a', score: 100 },
  chaser: { hp: 1, speed: 80, bulletSpeed: 230, fireCd: 1.4, color: '#d24a4a', score: 200 },
  fast:   { hp: 1, speed: 110, bulletSpeed: 200, fireCd: 1.6, color: '#d9a62e', score: 150 },
  armor:  { hp: 3, speed: 45, bulletSpeed: 260, fireCd: 1.8, color: '#8a95a8', score: 400 },
  boss:   { hp: 8, speed: 55, bulletSpeed: 280, fireCd: 0.9, color: '#b83a9b', score: 2000 },
};

class Enemy extends Entity {
  constructor(x, y, type, world) {
    super(x, y, 32, 32);
    const t = ENEMY_TYPES[type] || ENEMY_TYPES.grunt;
    this.type = type;
    this.hp = t.hp;
    this.color = t.color;
    this.score = t.score;
    this.speed = t.speed;
    this.bulletSpeed = t.bulletSpeed;
    this.fireCd = t.fireCd;
    this.fireTimer = Physics.rand(0.4, t.fireCd);
    this.moveTimer = 0;
    this.world = world;
    this.spawn = 0.9; // 出生无敌闪烁
  }
  update(dt, world) {
    if (this.spawn > 0) { this.spawn -= dt; return; }
    this.moveTimer -= dt;
    this.fireTimer -= dt;

    // 决策：随机转向 / 朝向玩家
    const target = world.closestPlayer(this);
    if (Physics.rand(0, 1) < 0.008) this.dir = Physics.randInt(0, 3);
    else if (target) {
      const dx = target.centerX() - this.centerX();
      const dy = target.centerY() - this.centerY();
      if (Math.abs(dx) > Math.abs(dy)) this.dir = dx > 0 ? DIR.RIGHT : DIR.LEFT;
      else this.dir = dy > 0 ? DIR.DOWN : DIR.UP;
    }

    const v = DIR_VEC[this.dir];
    const rect = {
      x: this.x + v.x * this.speed * dt, y: this.y + v.y * this.speed * dt,
      w: this.w, h: this.h,
    };
    // 与地图及玩家碰撞（敌人不互相碰撞）
    const collideMap = GameMap.solidOverlap(rect);
    const collidePlayer = world.getTanks().some(t => t.team === 'player' && t !== this && this.overlap(t.rect()));
    if (!collideMap && !collidePlayer) {
      this.x = rect.x; this.y = rect.y;
    } else {
      // 撞墙换向
      if (this.moveTimer <= 0) {
        this.dir = Physics.randInt(0, 3);
        this.moveTimer = 0.4;
      }
    }

    if (this.fireTimer <= 0) {
      world.spawnBullet(this, this.bulletSpeed, 1);
      this.fireTimer = this.fireCd * Physics.rand(0.7, 1.3);
    }
  }
  overlap(r) { return Physics.rectsOverlap(this.rect(), r); }
  render(ctx) {
    if (this.spawn > 0 && Math.floor(this.spawn * 14) % 2 === 0) return; // 闪烁
    drawTank(ctx, this.x, this.y, this.w, this.h, this.dir, this.color, this.type === 'boss');
  }
}

// 通用坦克绘制（玩家/敌人共用）
function drawTank(ctx, x, y, w, h, dir, base, big) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate({ 0: 0, 1: Math.PI / 2, 2: Math.PI, 3: -Math.PI / 2 }[dir]);
  // 履带
  ctx.fillStyle = 'rgba(20,24,32,0.95)';
  ctx.fillRect(-w / 2, -h / 2, w * 0.22, h);
  ctx.fillRect(w / 2 - w * 0.22, -h / 2, w * 0.22, h);
  // 车体
  ctx.fillStyle = base;
  ctx.fillRect(-w / 2 + w * 0.2, -h / 2 + h * 0.16, w * 0.6, h * 0.68);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-w / 2 + w * 0.2, -h / 2 + h * 0.16, w * 0.6, h * 0.68);
  // 炮塔
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-w * 0.06, -h / 2, w * 0.12, h * 0.5);
  ctx.fillStyle = 'rgba(40,44,52,0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = base;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}