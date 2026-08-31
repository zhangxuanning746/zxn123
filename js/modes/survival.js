// ===== 无尽生存 =====
// 每 3 波获得一次技能选择：可选一个技能或升级已有技能（选择时暂停计时）
const SURVIVAL_SKILLS = {
  fire: {
    name: '最大火力提升', maxLvl: 3,
    desc: l => `火力连发数 +${l}（每次开火连发 ${l + 1} 发子弹）`,
  },
  speed: {
    name: '移速加成', maxLvl: 3,
    desc: l => `移动速度 +${5 * l}`,
  },
  super: {
    name: '超级子弹', maxLvl: 4,
    desc: l => {
      const c = [null, { int: 5, dmg: 2 }, { int: 4, dmg: 2 }, { int: 4, dmg: 3 }, { int: 3, dmg: 3 }][l];
      return `每 ${c.int} 发发射 1 发红色超级子弹（${c.dmg} 点伤害）`;
    },
  },
  shield: {
    name: '护盾', maxLvl: 4,
    desc: l => {
      const c = [null, { p: 20, d: 3 }, { p: 15, d: 3 }, { p: 15, d: 5 }, { p: 10, d: 5 }][l];
      return `每 ${c.p}s 获得 ${c.d}s 护盾（护盾结束后重新计时）`;
    },
  },
};
const SUPER_CFG = [null, { int: 5, dmg: 2 }, { int: 4, dmg: 2 }, { int: 4, dmg: 3 }, { int: 3, dmg: 3 }];
const SHIELD_CFG = [null, { p: 20, d: 3 }, { p: 15, d: 3 }, { p: 15, d: 5 }, { p: 10, d: 5 }];

class SurvivalMode extends ModeBase {
  constructor() { super('survival', '无尽生存'); this.wave = 1; this.tank = TankShop.getSelectedTank(); this.skills = { fire: 0, speed: 0, super: 0, shield: 0 }; this._shield = null; this._shieldCd = 0; this._applied = false; }
  buildMap() {
    return arenaMap({ bricks: 12, steel: 4, grass: 6 });
  }
  buildConfig() {
    const t = this.tank;
    return {
      mode: 'survival',
      title: '无尽生存',
      players: [{ team: 'player', color: '#2fb87f', style: t.id, lives: t.lives, stats: { speed: t.speed, fireCooldown: t.fireCooldown, lives: t.lives }, x: CFG.cell * 2, y: CFG.rows * CFG.cell - 48 }],
      enemyQueue: this.waveQueue(this.wave),
      spawnInterval: 1.5,
      allowRespawn: true,
      onGameOver: (r) => this.onGameOver(r),
    };
  }
  waveQueue(wave) {
    const n = Math.min(4 + wave, 16);
    const q = [];
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      let t = 'grunt';
      if (wave >= 3 && r < 0.2) t = 'fast';
      else if (wave >= 5 && r < 0.4) t = 'chaser';
      else if (wave >= 8 && r < 0.55) t = 'armor';
      q.push(t);
    }
    if (wave > 0 && wave % 5 === 0) q.push('boss');
    // 波次越高生成越快
    this.engine && (this.engine.spawnInterval = Math.max(0.7, 1.6 - wave * 0.08));
    return q;
  }
  bindHooks() {
    const e = this.engine;
    e.onEnemyDead = () => this.maybeNextWave();
    e.onBaseHit = () => {};
    // 生存模式基地不存在，改为玩家无生命即结束（engine 已处理）
    e.onPlayerDeath = ({ lives }) => { if (lives <= 0) this.lose(); };
    e.onFrame = (dt, eng) => {
      if (!this._applied) { this._applied = true; this.applySkills(); }
      this.tickFire();      // 火力提升永久生效：每帧维持技能火力下限
      this.tickShield(dt);
      this.updateHUD();
    };
    this.engine.wave = this.wave;
    this.updateHUD();
  }
  maybeNextWave() {
    const e = this.engine;
    if (e.enemyQueue.length === 0 && e.enemies.filter(x => x.alive).length === 0) {
      this.wave++;
      e.wave = this.wave;
      e.enemyQueue = this.waveQueue(this.wave);
      AudioSys.play('alert');
      // 每 3 波完成触发技能选择（暂停计时，选完恢复）
      if ((this.wave - 1) % 3 === 0) this.openSkillPick();
    }
  }

  // ---- 技能系统 ----
  applySkills() {
    const t = this.engine && this.engine.tanks[0];
    if (!t) return;
    const sk = this.skills;
    const basePower = 1;
    t.maxPower = Math.max(CFG.player.maxPower, basePower + sk.fire);
    if (t.power < basePower + sk.fire) t.power = basePower + sk.fire; // 火力连发数随等级增加
    t.speed = this.tank.speed + 5 * sk.speed;                          // 移速加成（基于登场坦克）
    const sc = SUPER_CFG[sk.super];
    t._superInterval = sc ? sc.int : 0;                                 // 超级子弹
    t._superDmg = sc ? sc.dmg : 2;
    this._shield = SHIELD_CFG[sk.shield] || null;                       // 护盾
  }
  tickFire() {
    const t = this.engine && this.engine.tanks[0];
    if (!t) return;
    // 火力提升永久生效：确保火力不低于技能等级带来的下限
    // （星形道具可在下限之上继续叠加；死亡 respawn 的 -1 也会被补回）
    const floor = 1 + this.skills.fire;
    if (t.power < floor) t.power = floor;
  }
  tickShield(dt) {
    if (!this._shield) return;
    const t = this.engine && this.engine.tanks[0];
    if (!t) return;
    if (t.shield > 0) return;             // 护盾激活中，计时暂停（结束后重新计时）
    this._shieldCd -= dt;
    if (this._shieldCd <= 0) {
      t.shield = this._shield.d;
      AudioSys.play('shield');
      this._shieldCd = this._shield.p;    // 护盾结束后重新开始计时
    }
  }
  openSkillPick() {
    const el = document.getElementById('skill-cards');
    if (!el) return;
    this.engine.pause(); // 选择技能时暂停计时
    el.innerHTML = '';
    for (const k of ['fire', 'speed', 'super', 'shield']) {
      const S = SURVIVAL_SKILLS[k];
      const lv = this.skills[k];
      const full = lv >= S.maxLvl;
      const card = document.createElement('div');
      card.className = 'skill-card';
      card.innerHTML = `
        <div class="sk-name">${S.name}</div>
        <div class="sk-lv">${lv === 0 ? `新技能 · 将学习至 1 级` : `当前 ${lv} 级 → ${lv + 1} 级`}</div>
        <div class="sk-fx">${full ? S.desc(lv) : S.desc(lv + 1)}</div>
        <div class="sk-cta">${full ? '已满级' : (lv === 0 ? '点击学习' : '点击升级')}</div>`;
      if (!full) {
        card.addEventListener('click', () => {
          this.skills[k] = lv + 1;
          this.applySkills();
          document.getElementById('skill-overlay').classList.add('hidden');
          this.engine.resume();
        });
      }
      el.appendChild(card);
    }
    document.getElementById('skill-overlay').classList.remove('hidden');
  }

  lose() { AudioSys.play('gameover'); this.engine.gameOver(false, 'no_lives'); }
  onGameOver(r) {
    if (Storage.setHighscore('survival', r.score)) AudioSys.play('alert');
    App.showResult({
      success: false, mode: 'survival',
      title: '生存结束', score: r.score,
      stats: [`到达波次：${r.wave}`, `击杀：${r.kills}`, `用时：${Math.floor(r.time)}s`],
      nextLabel: null,
      onRetry: () => App.startSurvival(),
      onNext: null,
      localRank: Storage.getHighscore('survival') === r.score,
    });
  }
  hudHTML() {
    const e = this.engine;
    const skills = ['fire', 'speed', 'super', 'shield'].map(k => (this.skills[k] > 0 ? `${SURVIVAL_SKILLS[k].name}${this.skills[k]}` : '')).filter(Boolean).join(' ');
    return `
      <div class="hud-item">波次 <span class="hud-value">${this.wave}</span></div>
      <div class="hud-item">生命 <span class="hud-value">${e.tanks[0] ? e.tanks[0].lives : 0}</span></div>
      <div class="hud-item">敌人 <span class="hud-value">${e.enemyQueue.length + e.enemies.length}</span></div>
      <div class="hud-item">分数 <span class="hud-value">${e.score}</span></div>
      <div class="hud-item">金币 <span class="hud-value">🪙${e.gold}</span></div>
      <div class="hud-item">技能 <span class="hud-value">${skills || '无'}</span></div>`;
  }
  updateHUD() { if (Screens.currentMode === this) Screens.refreshHUD(this.hudHTML()); }
}

// 通用竞技场地图（无基地）
function arenaMap({ bricks = 0, steel = 0, grass = 0 }) {
  const g = Array.from({ length: CFG.rows }, () => '.'.repeat(CFG.cols).split(''));
  // 四角出生区域（engine 出生点 2x2，左上角在 col2/col23、row2/row23），留 1 圈缓冲
  const zones = [
    [2, 2], [2, CFG.cols - 3], [CFG.rows - 3, 2], [CFG.rows - 3, CFG.cols - 3],
  ];
  const nearSpawn = (r, c) => zones.some(([zr, zc]) =>
    Math.abs(r - zr) <= 1 && Math.abs(c - zc) <= 1);
  const randCell = () => ({ r: Physics.randInt(2, CFG.rows - 3), c: Physics.randInt(2, CFG.cols - 3) });
  const freeCell = () => {
    let p = randCell();
    // 避开出生点缓冲区和已有障碍
    while (nearSpawn(p.r, p.c) || g[p.r][p.c] !== '.') p = randCell();
    return p;
  };
  for (let i = 0; i < bricks; i++) {
    const { r, c } = freeCell();
    if (g[r][c] === '.') g[r][c] = '#';
  }
  for (let i = 0; i < steel; i++) {
    const { r, c } = freeCell();
    if (g[r][c] === '.') g[r][c] = 'B';
  }
  for (let i = 0; i < grass; i++) {
    const { r, c } = randCell();
    if (g[r][c] === '.') g[r][c] = 'G';
  }
  return g.map(row => row.join(''));
}