// ===== 应用入口 & 全局协调 =====
const App = {
  mode: null,
  pendingLevel: null,

  startCampaign(level) { this.mode = new CampaignMode(level || 0); this.mode.start(); },
  startSurvival() { this.mode = new SurvivalMode(); this.mode.start(); },
  startVersus(t1, t2) { this.mode = new VersusMode(t1, t2); this.mode.start(); },
  startCoop(t1, t2) { this.mode = new CoopMode(t1, t2); this.mode.start(); },

  // 离开游戏，销毁引擎
  leaveGame() {
    if (Screens.currentMode) {
      if (Screens.currentMode.engine) Screens.currentMode.engine.destroy();
      Screens.hideGame();
      Screens.togglePause(false);
      Input.clear();
    }
  },

  // 通用跳转（在进入某屏前准备内容）
  go(id) {
    if (id === 'help') { Screens.setHelp(true); return; }
    if (id === 'codex') { Screens.setCodex(true); return; }
    if (id === 'home') { Screens.startHomeBg(); Achievements.updateDots(); }
    else if (id === 'achievement') { Screens.showAchievements(); }
    else if (id === 'shop') { Screens.showShop(); }
    else if (id === 'mode') {
      Screens.buildModeCards((key) => this.pickMode(key));
    } else if (id === 'level') {
      this.openLevelSelect();
    } else if (id === 'leaderboard') {
      Screens.showLeaderboard();
    } else if (id === 'settings') {
      // 设置屏无需动态内容
    }
    Screens.showScreen(id);
  },

  pickMode(key) {
    if (key === 'campaign') this.openLevelSelect();
    else if (key === 'survival') this.startSurvival();
    else if (key === 'versus') Screens.openTankSelect('versus');
    else if (key === 'coop') Screens.openTankSelect('coop');
  },

  // 关卡介绍（地图/敌人/道具）→ 开始前弹出
  openLevelIntro(level) {
    this.pendingLevel = level;
    Screens.setLevelIntro(true, level);
  },
  // 介绍页"开始游戏"：真正进入关卡
  startPending() {
    Screens.setLevelIntro(false);
    const lvl = this.pendingLevel;
    this.pendingLevel = null;
    if (lvl !== null && lvl !== undefined) App.startCampaign(lvl);
  },

  openLevelSelect() {
    Screens.buildLevelGrid(Storage.getProgress().unlocked, (lvl) => this.openLevelIntro(lvl));
    Screens.showScreen('level');
  },

  // 结算路由：胜利走通关结算，失败(死亡)走死亡结算
  showResult(d) {
    if (d.success) Screens.showResult(d);
    else Screens.showDeath(d);
  },
};

document.addEventListener('DOMContentLoaded', init);

function init() {
  // 设置初始化
  AudioSys.setEnabled(Settings.get('sound'));
  Screens.initSettings();

  // 全部 data-go 按钮（含返回/开始游戏等）
  document.addEventListener('click', (e) => {
    // 操作说明：点背景或"知道了"关闭
    if (e.target.closest('#help-overlay') && !e.target.closest('.panel')) {
      Screens.setHelp(false);
      return;
    }
    if (e.target.id === 'btn-help-close') { Screens.setHelp(false); return; }
    // 图鉴：点背景或"返回"关闭，tab 切换
    if (e.target.closest('#codex-overlay') && !e.target.closest('.panel')) {
      Screens.setCodex(false);
      return;
    }
    if (e.target.id === 'btn-codex-close') { Screens.setCodex(false); return; }
    if (e.target.closest('#achreq-overlay')) {
      if (e.target.id === 'achreq-close' || !e.target.closest('.panel')) { Screens.closeAchReq(); return; }
    }
    if (e.target.closest('#tab-enemies')) { Screens.setCodexTab('enemies'); return; }
    if (e.target.closest('#tab-powerups')) { Screens.setCodexTab('powerups'); return; }
    if (e.target.closest('#tab-obstacles')) { Screens.setCodexTab('obstacles'); return; }
    // 关卡介绍：翻页/操作（开始、返回、返回主菜单不参与翻页）
    if (e.target.closest('#level-intro')) {
      if (e.target.id === 'intro-prev') { Screens.setIntroPage(Screens._introPage() - 1); return; }
      if (e.target.id === 'intro-next') { Screens.setIntroPage(Screens._introPage() + 1); return; }
      if (e.target.id === 'intro-start') { App.startPending(); return; }
      if (e.target.id === 'intro-back') { Screens.setLevelIntro(false); App.openLevelSelect(); return; }
      if (e.target.id === 'intro-home') { Screens.setLevelIntro(false); App.go('home'); return; }
      if (e.target.closest('.overlay') && !e.target.closest('.panel')) { Screens.setLevelIntro(false); return; }
    }
    const t = e.target.closest('[data-go]');
    if (t) {
      if (Screens.getScreen() === 'game') App.leaveGame();
      App.go(t.dataset.go);
    }
  });

  // 游戏页控制
  document.getElementById('btn-resume').addEventListener('click', () => Screens.togglePause(false));
  document.getElementById('btn-restart').addEventListener('click', () => {
    App.leaveGame();
    App.restartCurrent();
  });

  // 双人模式坦克选择：开始游戏
  document.getElementById('ts-start').addEventListener('click', () => Screens.tankSelectStart());

  // 暂停快捷键
  window.addEventListener('keydown', (e) => {
    if (Screens.getScreen() !== 'game' || !Screens.currentMode) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      Screens.togglePause();
    }
  });

  // 从主菜单进入游戏时暂停覆盖层应隐藏
  Screens.showScreen('splash');
  Screens.initSplash();

  // 待机页：点击任意处 / 任意键进入
  document.getElementById('screen-splash').addEventListener('click', enterHome);
  Input.onceAnyKey(enterHome);
}

// 重开上一局
App.restartCurrent = () => {
  const m = App.mode;
  if (!m) return;
  if (m instanceof CampaignMode) App.startCampaign(m.levelIndex);
  else if (m instanceof SurvivalMode) App.startSurvival();
  else if (m instanceof VersusMode) App.startVersus(m.t1, m.t2);
  else if (m instanceof CoopMode) App.startCoop(m.t1, m.t2);
};

function enterHome() {
  if (Screens.getScreen() !== 'splash') return;
  AudioSys.resume();
  Screens.showScreen('home');
  Screens.startHomeBg();
}