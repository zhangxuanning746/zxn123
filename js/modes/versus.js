// ===== 双人间屏对战 =====
class VersusMode extends ModeBase {
  constructor(t1, t2) {
    super('versus', '双人对战');
    this.t1 = t1 || 'default'; this.t2 = t2 || 'default'; // 双方所选坦克
    this.pointsToWin = 5; this.scores = { player: 0, p2: 0 };
  }
  buildMap() { return versusMap(); }
  buildConfig() {
    const A = TankShop.getTank(this.t1), B = TankShop.getTank(this.t2);
    return {
      mode: 'versus', title: '双人对战',
      friendlyFire: true,
      deathGameOver: false,
      timeLimit: 120,
      players: [
        { team: 'player', color: '#2fb87f', style: A.id, lives: A.lives, stats: { speed: A.speed, fireCooldown: A.fireCooldown, lives: A.lives }, x: CFG.cell * 2, y: CFG.rows * CFG.cell - 80 },
        { team: 'p2', color: '#e07b39', style: B.id, lives: B.lives, stats: { speed: B.speed, fireCooldown: B.fireCooldown, lives: B.lives }, x: CFG.canvas.w - CFG.cell * 2 - 30, y: CFG.rows * CFG.cell - 80 },
      ],
      enemyQueue: [],
      onGameOver: (r) => this.onGameOver(r),
    };
  }
  bindHooks() {
    const e = this.engine;
    e.onBaseHit = () => {};
    e.onPlayerDeath = ({ tank, lives, killer }) => {
      if (killer === 'player' || killer === 'p2') {
        this.scores[killer]++;
        // 先达到目标击杀数（5 分）者获胜
        if (this.scores[killer] >= this.pointsToWin) {
          const win = killer === 'player';
          AudioSys.play(win ? 'victory' : 'gameover');
          e.gameOver(win, 'ko');
          return;
        }
      }
      if (lives <= 0) {
        // 生命耗尽判负（此前分数更高者胜）
        if (this.scores.player > this.scores.p2) { AudioSys.play('victory'); e.gameOver(true, 'ko'); }
        else { AudioSys.play('gameover'); e.gameOver(false, 'ko'); }
      }
    };
    e.enemyQueue = []; // 无小兵
    e.onFrame = (dt, eng) => this.updateHUD();
    this.updateHUD();
  }
  onGameOver(r) {
    const p1 = this.scores.player, p2 = this.scores.p2;
    // 按分数判定胜者（时间到时也按比分结算）
    let winnerText, success;
    if (p1 > p2) { winnerText = 'P1 获胜'; success = true; }
    else if (p2 > p1) { winnerText = 'P2 获胜'; success = false; }
    else { winnerText = '平局！'; success = p1 > p2; }
    const score = Math.max(p1, p2);
    if (Storage.setHighscore('versus', score)) AudioSys.play('alert');
    App.showResult({
      success, mode: 'versus', title: winnerText, score,
      stats: [`P1 · 击杀 ${p1}`, `P2 · 击杀 ${p2}`, `用时：${Math.floor(r.time)}s`],
      nextLabel: null, onRetry: () => App.startVersus(this.t1, this.t2), onNext: null,
      localRank: false,
    });
  }
  hudHTML() {
    const e = this.engine;
    const names = { player: 'P1', p2: 'P2' };
    return e.tanks.map(t => `
      <div class="hud-item">${names[t.team]} <span class="hud-value">${t.lives}♥</span> · 击杀 <span class="hud-value">${this.scores[t.team]}</span></div>
    `).join('') + `<div class="hud-item">目标 <span class="hud-value">${this.pointsToWin}</span> 击败 · 剩 ${Math.max(0, Math.ceil((e.timeLimit - e.time)))}s</div>`;
  }
  updateHUD() { if (Screens.currentMode === this) Screens.refreshHUD(this.hudHTML()); }
}

// VS 对称地图：中央金属墙对称分隔
function versusMap() {
  const g = Array.from({ length: CFG.rows }, () => '.'.repeat(CFG.cols).split(''));
  const W = CFG.cols;
  // 中央纵向分隔 + 缺口
  for (let r = 2; r < CFG.rows - 2; r++) {
    if (r === Math.floor(CFG.rows / 2)) continue;
    g[r][Math.floor(W / 2)] = 'B';
  }
  // 两侧对称砖块
  for (let i = 0; i < 4; i++) {
    g[2 + i][4] = '#'; g[2 + i][W - 5] = '#';
    g[CFG.rows - 4 + i][6] = '#'; g[CFG.rows - 4 + i][W - 7] = '#';
  }
  // 草丛点缀
  g[4][9] = 'G'; g[4][W - 10] = 'G';
  g[CFG.rows - 5][7] = 'G'; g[CFG.rows - 5][W - 8] = 'G';
  return g.map(row => row.join(''));
}