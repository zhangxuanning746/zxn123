// ===== 模式控制器基类：统一生命周期 =====
class ModeBase {
  constructor(mode, title) {
    this.mode = mode;
    this.title = title;
    this.engine = null;
  }
  // 子类实现：返回 engine cfg 并启动
  start() {
    const canvas = document.getElementById('game-canvas');
    const cfg = this.buildConfig();
    this.engine = new Engine(canvas, cfg);
    this.bindHooks();
    GameMap.load(this.buildMap());
    this.engine.preload();
    this.engine.begin();
    Screens.showGame(this);
    Loop.setEngine(this.engine);
  }
  buildMap() { return Array.from({ length: CFG.rows }, () => '.'.repeat(CFG.cols)); }
  buildConfig() {
    return {
      mode: this.mode,
      title: this.title,
      players: [{ team: 'player', color: '#2fb87f', x: 8, y: CFG.rows * CFG.cell - 40 }],
      enemyQueue: [],
      onGameOver: (r) => this.onGameOver(r),
    };
  }
  bindHooks() {}
  hudHTML() { return ''; }
  updateHUD() {}
  pause() { if (this.engine) this.engine.pause(); }
  resume() { if (this.engine) this.engine.resume(); }
  // 子类可覆盖
  onGameOver(r) {}
}