// ===== 游戏引擎：世界状态 + 主循环 =====
class Engine {
  constructor(canvas, cfg) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = cfg.mode;
    this.modeTitle = cfg.title;
    this.playersCfg = cfg.players; // [{team,color,x,y}]
    this.enemyQueue = cfg.enemyQueue || []; // ['grunt',...]
    this.spawnInterval = cfg.spawnInterval || 1.6;
    this.spawnTimer = cfg.firstDelay ?? 1.0;

    this.tanks = [];
    this.enemies = [];
    this.bullets = [];
    this.powerups = [];

    this.score = 0;
    this.wave = 1;
    this.maxWave = cfg.maxWave || 0;
    this.time = 0;
    this.kills = 0;
    this.baseAlive = true;
    this.gold = 0;            // 本局累积金币（战局内显示，局末结算入总金币）
    this._goldCredited = false;

    this.freeze = 0;
    this.running = false;
    this.paused = false;

    // 回调（由模式控制器注入）
    this.onGameOver = cfg.onGameOver || (() => {});
    this.onWave = cfg.onWave || (() => {});
    this.onBaseHit = cfg.onBaseHit || (() => {});
    this.onEnemyDead = cfg.onEnemyDead || (() => {});
    this.onPlayerDeath = cfg.onPlayerDeath || (() => {});
    this.allowRespawn = cfg.allowRespawn !== false;
    this.timeLimit = cfg.timeLimit || 0;
    this.friendlyFire = !!cfg.friendlyFire;
    this.deathGameOver = cfg.deathGameOver !== false; // false 时玩家全灭不由引擎自动结束
    this.enemySpeedMul = cfg.enemySpeedMul || 1;
    this.enemyFireMul = cfg.enemyFireMul || 1;
    this.enemyBulletMul = cfg.enemyBulletMul || 1;
    this.maxEnemiesOnField = cfg.maxEnemiesOnField || 4;
    this.powerupWeight = cfg.powerupWeight || 1; // 非清屏道具权重（随关卡递增）
  }

  preload() {
    // 加载 lj.jpg 背景
    const img = new Image();
    img.src = 'assets/lj.jpg';
    img.onload = () => { GameMap.setBackground(img); };
    img.onerror = () => {};
  }

  begin() {
    for (const p of this.playersCfg) {
      const t = new Tank(p.x, p.y, p.team, p.color, this, p.style);
      if (p.lives !== undefined) t.lives = p.lives;
      if (p.stats) { t.speed = p.stats.speed; t.fireCd = p.stats.fireCooldown; if (p.stats.lives !== undefined) t.lives = p.stats.lives; } // 随关卡成长 / 坦克基础值
      this.tanks.push(t);
    }
    this.running = true;
    this.paused = false;
    Achievements.beginGame();
    // 地图已在各模式 begin 前 load
  }

  // ---- 输入映射 ----
  inputFor(team) {
    if (team === 'player') return Input.groupDown('p1');
    return Input.groupDown('p2');
  }

  // ---- 射击 ----
  spawnBullet(owner, speed, damage) {
    const v = DIR_VEC[owner.dir];
    const bx = owner.x + owner.w / 2 + v.x * (owner.w / 2);
    const by = owner.y + owner.h / 2 + v.y * (owner.h / 2);
    const b = new Bullet(bx, by, owner.dir, speed || 240, damage, owner.team || 'enemy');
    b.damage = damage;
    this.bullets.push(b);
  }

  playerFire(tank, mult) {
    AudioSys.play('shoot');
    const n = mult || 1;
    const spread = [-1, 0, 1];
    for (let i = 0; i < n; i++) {
      const v = DIR_VEC[tank.dir];
      const bx = tank.x + tank.w / 2 + v.x * (tank.w / 2);
      const by = tank.y + tank.h / 2 + v.y * (tank.h / 2);
      const b = new Bullet(bx, by, tank.dir, tank.bulletSpeed, 1, tank.team);
      // 超级子弹：每 N 发为红色高伤害弹
      if (tank._superInterval && tank._superInterval > 0) {
        tank._superCount = (tank._superCount || 0) + 1;
        if (tank._superCount >= tank._superInterval) {
          tank._superCount = 0;
          b.super = true;
          b.damage = tank._superDmg || 2;
        }
      }
      if (n > 1) {
        // 三连发：平行偏移
        const off = i - 1;
        if (tank.dir === DIR.UP || tank.dir === DIR.DOWN) b.x += off * 8;
        else b.y += off * 8;
      }
      this.bullets.push(b);
    }
  }

  // ---- 敌人 ----
  enemiesRemaining() {
    return this.enemyQueue.length + this.enemies.length - this.spawnIndex();
  }
  spawnIndex() {
    // 返回已生成数量
    return this._spawnedCount || 0;
  }
  spawnEnemy(type, x, y) {
    if (x === undefined || y === undefined) {
      const occupied = this.enemies.concat(this.tanks).filter(a => a.alive);
      const free = this.spawnSpots().filter(s => occupied.every(a => !Physics.rectsOverlap(a.rect(), this._spotRect(s))));
      const spot = free.length ? Physics.pick(free) : Physics.pick(this.spawnSpots());
      x = spot.x; y = spot.y;
    }
    const e = new Enemy(x, y, type, this);
    if (this.freeze > 0) e.speed = 0;
    // 难度修正：速度/攻速/子弹速度
    e.speed *= this.enemySpeedMul;
    e.fireCd *= this.enemyFireMul;
    e.bulletSpeed *= this.enemyBulletMul;
    e.fireTimer = Physics.rand(0.4, e.fireCd);
    this.enemies.push(e);
  }
  _spotRect(s) { return { x: s.x, y: s.y, w: CFG.cell * 2, h: CFG.cell * 2 }; }
  spawnSpots() {
    const cell = CFG.cell;
    // 四角出生点，避开 ZXN 区域
    return [
      { x: cell * 2, y: cell * 2 },
      { x: cell * (CFG.cols - 3), y: cell * 2 },
      { x: cell * 2, y: cell * (CFG.rows - 3) },
      { x: cell * (CFG.cols - 3), y: cell * (CFG.rows - 3) },
    ];
  }
  closestPlayer(e) {
    let best = null, bd = 1e9;
    for (const t of this.tanks) {
      const d = Physics.dist(e.centerX(), e.centerY(), t.centerX(), t.centerY());
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  getTanks() { return this.tanks; }

  // ---- 攻击命中玩家 ----
  onPlayerHit(tank, bullet) {
    AudioSys.play('hit');
    Particles.explosion(tank.centerX(), tank.centerY(), false);
    tank.lives -= 1;
    Achievements.recordLivesLost(); // 失命：计入坚韧成就并打断连杀
    this.onPlayerDeath({ tank, lives: tank.lives, killer: bullet.owner });
    if (tank.lives <= 0) {
      this.tanks = this.tanks.filter(t => t !== tank);
      if (this.tanks.length === 0 && this.deathGameOver) this.gameOver(false, 'lose');
    } else {
      this.respawn(tank);
    }
  }
  respawn(t) {
    t.spawn = 0.8;
    t.invuln = 2.0;
    const spots = this.spawnSpots();
    const s = spots[0];
    t.x = s.x; t.y = s.y;
    t.power = Math.max(1, t.power - 1);
  }

  // ---- 基地被击中 ----
  onBaseHitFn(owner) {
    if (!this.baseAlive) return;
    this.baseAlive = false;
    AudioSys.play('explode');
    Particles.explosion(CFG.canvas.w / 2, CFG.canvas.h - CFG.cell * 2, true);
    this.onBaseHit();
    this.gameOver(false, 'lose');
  }

  // ---- 道具 ----
  dropChanceScale = 1;
  tryDrop(x, y) {
    const w = this.powerupWeight;
    const n = POWERUP_KEYS.length;            // 7 种
    const base = CFG.powerup.dropRate;        // 0.18
    // 总掉落率随权重提升，使「清屏(nuke)」绝对概率保持恒定，其余 6 种递增
    const effRate = base * ((n - 1) * w + 1) / n;
    if (Math.random() > effRate) return;
    const kind = this.pickPowerup();
    this.powerups.push(new Powerup(x - 12, y - 12, kind));
  }
  // 加权挑选：非清屏道具权重随关卡递增，清屏(nuke)权重固定为 1
  pickPowerup() {
    const w = this.powerupWeight;
    const keys = POWERUP_KEYS;
    const total = keys.length - 1 + w; // 其余 6 种各 w，清屏 1
    let r = Math.random() * total;
    for (const k of keys) {
      const kw = k === 'nuke' ? 1 : w;
      if (r < kw) return k;
      r -= kw;
    }
    return keys[0];
  }
  applyPowerup(tank, p) {
    AudioSys.play('pickup');
    Achievements.recordPowerup(p.kind);
    switch (p.kind) {
      case 'star': tank.power = Math.min(tank.maxPower, tank.power + 1); break;
      case 'shield': tank.shield = 5; break;
      case 'speed': tank.speedBoost = 5; break;
      case 'nuke': this.nuke(); break;
      case 'life': tank.lives += 1; break;
      case 'freeze': this.freeze = 5; AudioSys.play('freeze'); break;
      case 'triple': tank.triple = 5; break;
    }
  }
  nuke() {
    AudioSys.play('nuke');
    for (const e of [...this.enemies]) {
      e.alive = false;
      Achievements.recordKill(e.type, false); // 核弹击杀计数但不计连杀
      this.onEnemyDead({ enemy: e, killed: false });
    }
    this.enemies = this.enemies.filter(e => e.alive);
    Particles.burst(CFG.canvas.w / 2, CFG.canvas.h / 2, '#ffe066', 40);
  }

  addScore(n, x, y) {
    this.score += n;
    if (x !== undefined && y !== undefined) Particles.burst(x, y, '#ffe066', 6);
  }

  // ---- 主循环 ----
  update(dt) {
    if (!this.running || this.paused) return;
    Achievements.addPlayTime(dt); // 累计存活时间
    this.time += dt;
    if (this.freeze > 0) this.freeze -= dt;

    // 生成敌人
    this.handleSpawning(dt);

    // 实体更新
    for (const t of this.tanks) t.update(dt, this);
    // 草丛音效：坦克中心进入/离开草丛格的瞬间各播一次
    for (const t of this.tanks) {
      const cc = Math.floor(t.centerX() / CFG.cell);
      const cr = Math.floor(t.centerY() / CFG.cell);
      const inGrass = GameMap.tileType(cc, cr) === T.GRASS;
      if (inGrass && !t._inGrass) AudioSys.play('grass');
      else if (!inGrass && t._inGrass) AudioSys.play('grassOut');
      t._inGrass = inGrass;
    }
    for (const e of this.enemies) { if (this.freeze <= 0) e.update(dt, this); else e.spawn = 0; }
    for (const b of this.bullets) b.update(dt, this);

    // 子弹碰撞
    this.resolveBullets();

    // 道具拾取
    for (const t of this.tanks) {
      for (const p of this.powerups) {
        if (p.alive && Physics.rectsOverlap(t.rect(), p.rect())) {
          this.applyPowerup(t, p);
          p.alive = false;
        }
      }
    }
    this.powerups = this.powerups.filter(p => p.alive);

    // 清理
    this.enemies = this.enemies.filter(e => e.alive);
    this.bullets = this.bullets.filter(b => b.alive);

    Particles.update(dt);

    // 限时
    if (this.timeLimit && this.time >= this.timeLimit && this.running) {
      this.gameOver(true, 'timeout');
    }
    if (this.onFrame) this.onFrame(dt, this);
  }

  resolveBullets() {
    for (const b of this.bullets) {
      if (!b.alive) continue;
      const br = b.rect();
      const isPlayer = (b.owner === 'player' || b.owner === 'p2');
      if (isPlayer) {
        // 玩家子弹可消除敌方子弹
        for (const ob of this.bullets) {
          if (ob === b || !ob.alive) continue;
          if (ob.owner === 'player' || ob.owner === 'p2') continue; // 只打敌方子弹
          if (Physics.rectsOverlap(br, ob.rect())) {
            b.alive = false;
            ob.alive = false;
            Particles.burst(b.centerX(), b.centerY(), '#7fffe0', 8);
            break;
          }
        }
        // 命中敌方
        for (const e of this.enemies) {
          if (!e.alive || e.spawn > 0) continue;
          if (Physics.rectsOverlap(br, e.rect())) {
            e.hp -= b.damage;
            b.alive = false;
            Particles.burst(b.centerX(), b.centerY(), '#ffdf5e', 6);
            if (e.hp <= 0) this.killEnemy(e, true);
            break;
          }
        }
        // VS模式下命中对立玩家
        if (this.friendlyFire) {
          for (const t of this.tanks) {
            if (t.team === b.owner || t.spawn > 0) continue;
            if (Physics.rectsOverlap(br, t.rect())) {
              b.alive = false;
              t.hit(b);
              break;
            }
          }
        }
      } else {
        for (const t of this.tanks) {
          if (t.spawn > 0) continue;
          if (Physics.rectsOverlap(br, t.rect())) {
            b.alive = false;
            t.hit(b);
            break;
          }
        }
      }
    }
  }

  killEnemy(e, killed) {
    e.alive = false;
    Achievements.recordKill(e.type, true);
    AudioSys.play('explode');
    Particles.explosion(e.centerX(), e.centerY(), e.type === 'boss');
    this.addScore(e.score, e.centerX(), e.centerY());
    // 击杀金币（双人对战无敌人，天然为 0）
    const g = ENEMY_GOLD[e.type] || 0;
    if (g > 0 && this.mode !== 'versus') this.gold += g;
    this.kills++;
    this.tryDrop(e.centerX(), e.centerY());
    this.onEnemyDead({ enemy: e, killed });
  }

  // 由各模式覆盖：如何往队列投放敌人
  handleSpawning(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemyQueue.length > 0) {
      // 场上最多同时存在 maxEnemiesOnField 个敌人
      if (this.enemies.filter(x => x.alive).length >= this.maxEnemiesOnField) {
        this.spawnTimer = 0.3; // 有空位再刷
        return;
      }
      const type = this.enemyQueue.shift();
      this._spawnedCount = (this._spawnedCount || 0) + 1;
      this.spawnEnemy(type);
      this.spawnTimer = this.spawnInterval;
    }
  }

  // ---- 渲染 ----
  render() {
    const ctx = this.ctx;
    GameMap.render(ctx);
    // 草丛层之上画实体，肉垫处理：草丛在实体之上再覆盖半透明草
    for (const p of this.powerups) p.render(ctx);
    for (const b of this.bullets) b.render(ctx);
    for (const e of this.enemies) e.render(ctx);
    for (const t of this.tanks) t.render(ctx);
    this.renderGrassOverlay(ctx);
    Particles.render(ctx);
  }

  renderGrassOverlay(ctx) {
    // 草丛：默认较明显；坦克进入的格子淡化，便于看清坦克
    for (let r = 0; r < CFG.rows; r++) {
      for (let c = 0; c < CFG.cols; c++) {
        if (GameMap.tileType(c, r) !== T.GRASS) continue;
        const x = c * CFG.cell, y = r * CFG.cell;
        const cx = x + CFG.cell / 2, cy = y + CFG.cell / 2;
        const under = this.tanks.some(t => cx > t.x && cx < t.x + t.w && cy > t.y && cy < t.y + t.h);
        const a = under ? 0.10 : 0.50;
        ctx.fillStyle = `rgba(58, 100, 60, ${a})`;
        ctx.fillRect(x, y, CFG.cell, CFG.cell);
        // 明显的草叶纹理（淡化时也保留一点）
        ctx.strokeStyle = `rgba(134, 190, 110, ${under ? 0.18 : 0.75})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + CFG.cell);
        ctx.lineTo(x + 5, y + CFG.cell * 0.45);
        ctx.moveTo(x + 8, y + CFG.cell);
        ctx.lineTo(x + 10, y + CFG.cell * 0.5);
        ctx.moveTo(x + 13, y + CFG.cell);
        ctx.lineTo(x + 14, y + CFG.cell * 0.4);
        ctx.stroke();
      }
    }
  }

  stats() {
    return { score: this.score, time: this.time, kills: this.kills, wave: this.wave };
  }

  gameOver(success, reason) {
    if (!this.running) return;
    this.running = false;
    this._creditGold(); // 局末结算金币
    Achievements.commitGame(this.score); // 累计分数 / 提交本局最佳连杀、最多失命
    this.onGameOver({ success, reason, ...this.stats() });
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; }
  _creditGold() {
    if (this._goldCredited) return;
    this._goldCredited = true;
    if (this.gold > 0) TankShop.addGold(this.gold);
  }
  destroy() {
    this._creditGold(); // 中途离开也结算已获金币，避免丢失
    this.running = false;
  }
}

// ---- 全局循环调度 ----
const Loop = (() => {
  let raf = 0;
  let last = 0;
  let engine = null;

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (engine) {
      engine.update(dt);
      engine.render();
    }
    raf = requestAnimationFrame(tick);
  }

  return {
    start() { if (raf) return; last = performance.now(); raf = requestAnimationFrame(tick); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    setEngine(e) { engine = e; if (e) this.start(); },
  };
})();