// ===== 双人合作（守基地 + 无尽波次） =====
class CoopMode extends ModeBase {
  constructor(t1, t2) { super('coop', '双人合作'); this.wave = 1; this.t1 = t1 || 'default'; this.t2 = t2 || 'default'; }
  buildMap() { return coopMap(); }
  buildConfig() {
    const A = TankShop.getTank(this.t1), B = TankShop.getTank(this.t2);
    return {
      mode: 'coop', title: '双人合作',
      players: [
        { team: 'player', color: '#2fb87f', style: A.id, lives: A.lives, stats: { speed: A.speed, fireCooldown: A.fireCooldown, lives: A.lives }, x: CFG.cell * 2, y: CFG.rows * CFG.cell - 48 },
        { team: 'p2', color: '#7ab8e0', style: B.id, lives: B.lives, stats: { speed: B.speed, fireCooldown: B.fireCooldown, lives: B.lives }, x: CFG.canvas.w - CFG.cell * 2 - 30, y: CFG.rows * CFG.cell - 48 },
      ],
      enemyQueue: this.waveQueue(this.wave),
      spawnInterval: 1.5,
      allowRespawn: true,
      onGameOver: (r) => this.onGameOver(r),
    };
  }
  waveQueue(wave) {
    const n = Math.min(3 + wave, 14);
    const q = [];
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      if (wave >= 4 && r < 0.2) q.push('fast');
      else if (wave >= 6 && r < 0.4) q.push('chaser');
      else if (wave >= 9 && r < 0.55) q.push('armor');
      else q.push('grunt');
    }
    if (wave % 4 === 0) q.push('boss');
    return q;
  }
  bindHooks() {
    const e = this.engine;
    e.onBaseHit = () => { AudioSys.play('gameover'); e.gameOver(false, 'base'); };
    e.onEnemyDead = () => this.maybeNextWave();
    e.onFrame = (dt, eng) => this.updateHUD();
    e.wave = this.wave;
    this.updateHUD();
  }
  maybeNextWave() {
    const e = this.engine;
    if (e.enemyQueue.length === 0 && e.enemies.filter(x => x.alive).length === 0) {
      this.wave++;
      e.wave = this.wave;
      e.enemyQueue = this.waveQueue(this.wave);
      AudioSys.play('alert');
    }
  }
  onGameOver(r) {
    if (Storage.setHighscore('coop', r.score)) AudioSys.play('alert');
    App.showResult({
      success: false, mode: 'coop', title: '合作结束', score: r.score,
      stats: [`到达波次：${r.wave}`, `击杀：${r.kills}`, `用时：${Math.floor(r.time)}s`],
      nextLabel: null, onRetry: () => App.startCoop(this.t1, this.t2), onNext: null,
      localRank: false,
    });
  }
  hudHTML() {
    const e = this.engine;
    const names = { player: 'P1', p2: 'P2' };
    return e.tanks.map(t => `
      <div class="hud-item">${names[t.team]} <span class="hud-value">${t.lives}♥</span></div>
    `).join('') + `
      <div class="hud-item">波次 <span class="hud-value">${this.wave}</span></div>
      <div class="hud-item">敌人 <span class="hud-value">${e.enemyQueue.length + e.enemies.length}</span></div>
      <div class="hud-item">分数 <span class="hud-value">${e.score}</span></div>
      <div class="hud-item">金币 <span class="hud-value">🪙${e.gold}</span></div>`;
  }
  updateHUD() { if (Screens.currentMode === this) Screens.refreshHUD(this.hudHTML()); }
}

// 合作地图：底部基地 + 少量障碍
function coopMap() {
  const g = blankArray();
  const H = CFG.rows, W = CFG.cols;
  const baseRow = H - 3, baseCol = Math.floor(W / 2) - 1;
  // 基地及护墙
  for (let r = baseRow - 1; r <= baseRow + 1; r++)
    for (let c = baseCol - 1; c <= baseCol + 2; c++) g[r][c] = '#';
  g[baseRow][baseCol] = '.'; g[baseRow][baseCol + 1] = '.';
  g[baseRow + 1][baseCol] = '@'; g[baseRow + 1][baseCol + 1] = '@';
  // 四角钢块
  for (let r = 2; r < 5; r++) { g[r][2] = 'B'; g[r][W - 3] = 'B'; }
  // 中央砖掩体
  for (let c = 8; c <= 13; c++) { g[7][c] = '#'; g[12][W - 1 - c + 5] = '#'; }
  for (let c = 12; c <= 17; c++) g[14][c] = '#';
  return g.map(row => row.join(''));
}
function blankArray() { return Array.from({ length: CFG.rows }, () => '.'.repeat(CFG.cols).split('')); }