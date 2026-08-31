// ===== 单机关卡闯关 =====
class CampaignMode extends ModeBase {
  constructor(levelIndex) {
    super('campaign', '单机关卡');
    this.levelIndex = levelIndex;
    this.tank = TankShop.getSelectedTank(); // 当前登场坦克
  }
  buildConfig() {
    const level = getLevel(this.levelIndex);
    this.levelInfo = level;
    const t = this.tank;
    const stats = getPlayerStats(this.levelIndex, t);
    return {
      mode: 'campaign',
      title: level.name,
      players: [{ team: 'player', color: '#2fb87f', style: t.id, lives: stats.lives, stats, x: CFG.cell * 2, y: CFG.rows * CFG.cell - 48 }],
      enemyQueue: buildEnemyQueue(this.levelIndex),
      spawnInterval: [2.8, 2.6, 2.4, 2.25, 2.1, 2.0, 1.9, 1.8, 1.7, 1.6, 1.45][this.levelIndex] ?? 1.5,
      enemySpeedMul: [0.78, 0.82, 0.9, 0.95, 1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3][this.levelIndex] ?? 1,
      enemyFireMul: [1.7, 1.6, 1.4, 1.3, 1.15, 1.05, 1.0, 0.95, 0.9, 0.85, 0.8][this.levelIndex] ?? 1,
      powerupWeight: 1 + 0.25 * this.levelIndex, // 非清屏道具掉落权重逐关递增
      allowRespawn: true,
      onGameOver: (r) => this.onGameOver(r),
    };
  }
  buildMap() { return this.levelInfo ? this.levelInfo.map : super.buildMap(); }
  bindHooks() {
    const e = this.engine;
    e.onBaseHit = () => this.lose();
    e.onEnemyDead = () => this.checkBoardClear();
    e.onFrame = (dt, eng) => this.updateHUD();
    this.updateHUD();
  }
  lose() {
    AudioSys.play('gameover');
    this.engine.gameOver(false, 'base_destroyed');
  }
  checkBoardClear() {
    const e = this.engine;
    const alive = e.enemies.filter(x => x.alive).length === 0;
    if (e.enemyQueue.length === 0 && alive) this.win();
  }
  win() {
    const e = this.engine;
    AudioSys.play('victory');
    this.saveStars();
    e.gameOver(true, 'clear');
  }
  saveStars() {
    const e = this.engine;
    const prog = Storage.getProgress();
    const idx = this.levelIndex + 1;
    const base = prog.stars[idx] || 0;
    // 剩余生命 = 所有存活玩家的生命之和（满值 3）
    let lives = 0;
    e.tanks.forEach(t => lives += t.lives);
    const full = levelFullScore(this.levelIndex);
    const score = e.score;
    let stars = 0;
    if (lives >= 2) stars = 3;                       // 三星：血量剩余 ≥ 2
    else if (score >= full) stars = 2;               // 二星：达到满分
    else if (score >= full * 0.8) stars = 1;         // 一星：满分的 80%
    prog.stars[idx] = Math.max(base, stars);
    prog.current = Math.max(prog.current, idx);
    prog.unlocked = Math.max(prog.unlocked, Math.min(idx + 1, LEVEL_COUNT));
    Storage.saveProgress(prog);
    this.lastStars = stars;
  }
  onGameOver(r) {
    if (Storage.setHighscore('campaign', r.score)) AudioSys.play('alert');
    const isWin = r.success;
    const next = this.levelIndex < LEVEL_COUNT - 1;
    App.showResult({
      success: isWin,
      mode: 'campaign',
      title: isWin ? `第${this.levelIndex + 1}关 通关！` : '任务失败',
      score: r.score,
      stars: isWin ? (this.lastStars || 0) : 0,
      stats: this.statsLines(r),
      nextLabel: next ? '下一关' : null,
      onRetry: () => (isWin ? App.openLevelIntro(this.levelIndex) : App.startCampaign(this.levelIndex)),
      onNext: next ? () => App.openLevelIntro(this.levelIndex + 1) : null,
      localRank: Storage.getHighscore('campaign') === r.score,
    });
  }
  statsLines(r) {
    return [
      `击杀：${r.kills}`, `用时：${Math.floor(r.time)}s`, `波次：${r.wave}`,
    ];
  }
  hudHTML() {
    const e = this.engine;
    const tank = e.tanks[0];
    return `
      <div class="hud-item">关卡 <span class="hud-value">${this.levelIndex + 1}</span> · ${this.levelInfo.name}</div>
      <div class="hud-item">生命 <span class="hud-value">${tank ? tank.lives : 0}</span></div>
      <div class="hud-item">剩余敌人 <span class="hud-value">${e.enemyQueue.length + e.enemies.length}</span></div>
      <div class="hud-item">分数 <span class="hud-value">${e.score}</span></div>
      <div class="hud-item">金币 <span class="hud-value">🪙${e.gold}</span></div>`;
  }
  updateHUD() { if (Screens.currentMode === this) Screens.refreshHUD(this.hudHTML()); }
}