// ===== 屏幕管理 & UI 构建 =====
const Screens = (() => {
  let current = null;
  let currentMode = null;

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById('screen-' + id);
    if (el) el.classList.add('active');
    current = id;
    // 切换屏幕时收起覆盖类弹层
    setHelp(false);
    setDeath(false);
    setCodex(false);
    setLevelIntro(false);
  }

  // ---- 操作说明覆盖层 ----
  function setHelp(show) {
    const ov = document.getElementById('help-overlay');
    if (ov) ov.classList.toggle('hidden', !show);
  }

  // ---- 死亡结算覆盖层 ----
  function setDeath(show) {
    const ov = document.getElementById('death-overlay');
    if (ov) ov.classList.toggle('hidden', !show);
  }
  function showDeath(d) {
    document.getElementById('death-stats').innerHTML = d.stats.join(' · ');
    const retry = document.getElementById('btn-death-retry');
    retry.onclick = () => { if (d.onRetry) d.onRetry(); };
    setDeath(true);
  }

  // ---- 图鉴覆盖层 ----
  let codexBuilt = false;
  function buildCodex() {
    if (codexBuilt) return;
    codexBuilt = true;
    const enemiesEl = document.getElementById('codex-enemies');
    const puEl = document.getElementById('codex-powerups');
    const obEl = document.getElementById('codex-obstacles');

    // —— 敌人图鉴 ——
    const ENEMY_ENTRIES = [
      { key: 'grunt', name: '普通兵', hp: 1, speed: 60, fire: 1.7, score: 100,
        skill: '匀速直线逼近玩家，基础火力，反应缓慢。' },
      { key: 'chaser', name: '追击兵', hp: 1, speed: 80, fire: 1.4, score: 200,
        skill: '追踪玩家位置转向，移动灵活，善于贴身。' },
      { key: 'fast', name: '快速兵', hp: 1, speed: 110, fire: 1.6, score: 150,
        skill: '移速飞快，擅长快速穿插、绕后袭扰。' },
      { key: 'armor', name: '装甲兵', hp: 3, speed: 45, fire: 1.8, score: 400,
        skill: '高血量、子弹更具威胁，需多次命中摧毁。' },
      { key: 'boss', name: '首领', hp: 8, speed: 55, fire: 0.9, score: 2000,
        skill: '终极单位：高爆发攻速、高血量，高分目标。' },
    ];
    const ENEMY_COLOR = { grunt: '#c96a3a', chaser: '#d24a4a', fast: '#d9a62e', armor: '#8a95a8', boss: '#b83a9b' };
    enemiesEl.innerHTML = ENEMY_ENTRIES.map((en) => `
      <div class="codex-card">
        <div class="codex-thumb"><canvas width="56" height="56" data-enemy="${en.key}"></canvas></div>
        <div class="codex-info">
          <span class="codex-name" style="color:${ENEMY_COLOR[en.key]}">${en.name}</span>
          <div class="codex-tags">
            <span class="tag">HP ${en.hp}</span><span class="tag">移速 ${en.speed}</span>
            <span class="tag">冷却 ${en.fire}s</span><span class="tag">${en.score}分</span>
          </div>
          <p class="codex-desc">${en.skill}</p>
        </div>
      </div>`).join('');
    // 敌人缩略图：用 drawTank 绘制
    enemiesEl.querySelectorAll('canvas[data-enemy]').forEach((cv) => {
      const ctx = cv.getContext('2d');
      const s = 32, x = (cv.width - s) / 2, y = (cv.height - s) / 2;
      drawTank(ctx, x, y, s, s, DIR.RIGHT, ENEMY_COLOR[cv.dataset.enemy], cv.dataset.enemy === 'boss');
    });

    // —— 道具图鉴 ——
    const PU_ENTRIES = [
      { kind: 'star',   fn: '火力 +1，攻击升级，最高 3 级。' },
      { kind: 'shield', fn: '获得 5 秒护盾，免疫伤害。' },
      { kind: 'speed',  fn: '获得 5 秒加速，移速大幅提升。' },
      { kind: 'nuke',   fn: '核弹清屏，消灭场上所有敌人。' },
      { kind: 'life',   fn: '生命 +1。' },
      { kind: 'freeze', fn: '冻结场上所有敌人 5 秒。' },
      { kind: 'triple', fn: '5 秒三连发，平行射出多枚子弹。' },
    ];
    puEl.innerHTML = PU_ENTRIES.map((p) => {
      const meta = POWERUPS[p.kind];
      return `
        <div class="codex-card">
          <div class="pu-tile" style="border-color:${meta.color}">${meta.icon}</div>
          <div class="codex-info">
            <span class="codex-name" style="color:${meta.color}">${meta.label}</span>
            <p class="codex-desc">${p.fn}</p>
            <p class="codex-meta">出现方式：击杀敌人掉落 · 出现概率：约 2.6%</p>
          </div>
        </div>`;
    }).join('');

    // 概率小注
    const note = document.createElement('p');
    note.className = 'codex-note';
    note.textContent = '说明：道具总体掉落率 18%，掉落后持续 10 秒，未拾取则消失；7 种道具等概率随机（单种约 18% ÷ 7 ≈ 2.6%）。';
    puEl.appendChild(note);

    // —— 障碍物图鉴 ——
    const OBSTACLE_ENTRIES = [
      { key: 'brick', name: '砖墙', ch: '#',
        style: '橙棕砖色 #9a6b3f，深棕描边与交叉纹理',
        feat: '可被子弹摧毁；阻挡坦克移动与子弹。' },
      { key: 'steel', name: '钢墙', ch: 'B',
        style: '灰色钢块 #5b6472，深灰描边 #3a4150',
        feat: '不可破坏；阻挡坦克移动与子弹。' },
      { key: 'logo', name: 'ZNX 钢墙', ch: 'Z/N/X',
        style: '深青底 #0f2b33，霓虹描边 #34e0c5 带辉光',
        feat: '由钢墙拼成的 ZNX Logo，不可破坏，作装饰性障碍。' },
      { key: 'grass', name: '草丛', ch: 'G',
        style: '半透明草绿 rgba(56,90,50,0.4)',
        feat: '可通行、子弹可穿越；坦克可藏匿其中，走位掩护。' },
      { key: 'water', name: '水域', ch: '~',
        style: '蓝色水面 #1b5aa8',
        feat: '坦克不可通行；子弹可穿越，注意绕行。' },
      { key: 'base', name: '基地（鹰旗）', ch: '@',
        style: '青绿 #1e8e7a，浅青描边 #9bffea',
        feat: '需守护的目标，被摧毁即任务失败；敌方会优先攻击它。' },
    ];
    obEl.innerHTML = OBSTACLE_ENTRIES.map((o) => `
      <div class="codex-card">
        <div class="codex-thumb"><canvas width="56" height="56" data-ob="${o.key}"></canvas></div>
        <div class="codex-info">
          <span class="codex-name" style="color:var(--primary)">${o.name}</span>
          <div class="codex-tags"><span class="tag">字符 ${o.ch}</span></div>
          <p class="codex-desc"><b>样式：</b>${o.style}</p>
          <p class="codex-meta">${o.feat}</p>
        </div>
      </div>`).join('');
    obEl.querySelectorAll('canvas[data-ob]').forEach((cv) => {
      const ctx = cv.getContext('2d');
      const s = 28, x = (cv.width - s) / 2, y = (cv.height - s) / 2;
      const k = cv.dataset.ob;
      if (k === 'brick') {
        ctx.fillStyle = '#9a6b3f'; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = '#6e4526'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y); ctx.lineTo(x, y + s); ctx.stroke();
      } else if (k === 'steel') {
        ctx.fillStyle = '#5b6472'; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = '#3a4150'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
      } else if (k === 'logo') {
        ctx.fillStyle = '#0f2b33'; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = '#34e0c5'; ctx.lineWidth = 2; ctx.shadowColor = '#34e0c5'; ctx.shadowBlur = 7;
        ctx.strokeRect(x + 1, y + 1, s - 2, s - 2); ctx.shadowBlur = 0;
        ctx.fillStyle = '#34e0c5'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'bold 14px sans-serif'; ctx.fillText('Z', x + s / 2, y + s / 2 + 0.5);
      } else if (k === 'grass') {
        ctx.fillStyle = 'rgba(56,90,50,0.45)'; ctx.fillRect(x, y, s, s);
        ctx.font = '16px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🌿', x + s / 2, y + s / 2);
      } else if (k === 'water') {
        ctx.fillStyle = '#1b5aa8'; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = '#5aa7ff'; ctx.lineWidth = 1.5;
        for (let wy = y + 5; wy < y + s; wy += 6) { ctx.beginPath(); ctx.moveTo(x + 3, wy); ctx.lineTo(x + s - 3, wy); ctx.stroke(); }
      } else if (k === 'base') {
        ctx.fillStyle = '#1e8e7a'; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = '#9bffea'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, s - 5, s - 5);
        ctx.fillStyle = '#9bffea'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🦅', x + s / 2, y + s / 2 + 0.5);
      }
    });
  }
  function setCodex(show) {
    const ov = document.getElementById('codex-overlay');
    if (!ov) return;
    if (show) buildCodex();
    ov.classList.toggle('hidden', !show);
  }
  function setCodexTab(tab) {
    document.getElementById('tab-enemies').classList.toggle('active', tab === 'enemies');
    document.getElementById('tab-powerups').classList.toggle('active', tab === 'powerups');
    document.getElementById('tab-obstacles').classList.toggle('active', tab === 'obstacles');
    document.getElementById('codex-enemies').classList.toggle('hidden', tab !== 'enemies');
    document.getElementById('codex-powerups').classList.toggle('hidden', tab !== 'powerups');
    document.getElementById('codex-obstacles').classList.toggle('hidden', tab !== 'obstacles');
  }
  function getScreen() { return current; }

  // ---- 关卡介绍覆盖层（开始前：地图/敌人/道具，可翻页） ----
  let introPage = 0;
  const INTRO_PAGES = 4;
  const INTRO_PAGE_IDS = ['map', 'mission', 'enemies', 'powerups'];
  function setIntroPage(n) {
    introPage = Math.max(0, Math.min(INTRO_PAGES - 1, n));
    for (let i = 0; i < INTRO_PAGES; i++) {
      document.getElementById('intro-page-' + INTRO_PAGE_IDS[i]).classList.toggle('active', i === introPage);
    }
    document.getElementById('intro-counter').textContent = `${introPage + 1} / ${INTRO_PAGES}`;
    document.getElementById('intro-prev').disabled = introPage === 0;
    document.getElementById('intro-next').disabled = introPage === INTRO_PAGES - 1;
  }
  function buildLevelIntro(levelIndex) {
    const level = getLevel(levelIndex);
    document.getElementById('intro-title').textContent = `第 ${levelIndex + 1} 关 · ${level.name}`;

    // 第 1 页：地图预览
    const mapPage = document.getElementById('intro-page-map');
    const off = document.createElement('canvas');
    off.width = off.height = CFG.canvas.w;
    GameMap.load(level.map);
    GameMap.render(off.getContext('2d'));
    const prev = document.createElement('canvas');
    prev.width = prev.height = Math.floor(CFG.canvas.w * 0.55);
    prev.getContext('2d').scale(0.55, 0.55);
    prev.getContext('2d').drawImage(off, 0, 0);
    // 用 appendChild 挂载实际 canvas，避免 outerHTML 丢失画布像素
    mapPage.innerHTML = '';
    const mb = document.createElement('div');
    mb.className = 'intro-mapbox';
    mb.appendChild(prev);
    const md = document.createElement('p');
    md.className = 'intro-mapdesc';
    md.textContent = `难度：${level.difficulty} ｜ 敌人 ${buildEnemyQueue(levelIndex).length} 架 ｜ 守住基地即可获胜`;
    mapPage.appendChild(mb);
    mapPage.appendChild(md);
    // 玩家基础属性面板（随关卡成长，基于当前登场坦克）
    const ps = document.createElement('div');
    ps.className = 'player-stats';
    const pps = getPlayerStats(levelIndex, TankShop.getSelectedTank());
    ps.innerHTML = `
      <span class="ps-item"><b>❤ 血量</b>${pps.lives}</span>
      <span class="ps-item"><b>🎯 攻击冷却</b>${pps.fireCooldown}s</span>
      <span class="ps-item"><b>⚡ 移动速度</b>${pps.speed}<i>px/s</i></span>`;
    mapPage.appendChild(ps);

    // 第 2 页：任务与星级条件
    const msPage = document.getElementById('intro-page-mission');
    const ms = getMission(levelIndex);
    msPage.innerHTML = `
      <div class="mission-block">
        <h3 class="mission-title">本关任务</h3>
        <p class="mission-goal">${ms.objective}</p>
        <p class="mission-full">本关满分：<b>${ms.fullScore}</b> 分</p>
      </div>
      <div class="mission-block">
        <h3 class="mission-title">星级评价条件</h3>
        <ul class="star-list">${ms.stars.map(s => `<li>${s}</li>`).join('')}</ul>
      </div>`;

    // 第 3 页：敌人信息
    const enPage = document.getElementById('intro-page-enemies');
    const counts = {};
    buildEnemyQueue(levelIndex).forEach((t) => { counts[t] = (counts[t] || 0) + 1; });
    const INFO = {
      grunt: ['普通兵', 60, 1.7, 100], chaser: ['追击兵', 80, 1.4, 200],
      fast: ['快速兵', 110, 1.6, 150], armor: ['装甲兵', 45, 1.8, 400],
      boss: ['首领', 55, 0.9, 2000],
    };
    const COLOR = { grunt: '#c96a3a', chaser: '#d24a4a', fast: '#d9a62e', armor: '#8a95a8', boss: '#b83a9b' };
    enPage.innerHTML = Object.keys(counts).map((k) => {
      const [name, sp, fc, sc] = INFO[k];
      return `
        <div class="codex-card">
          <div class="codex-thumb"><canvas width="56" height="56" data-ie="${k}"></canvas></div>
          <div class="codex-info">
            <span class="codex-name" style="color:${COLOR[k]}">${name} ×${counts[k]}</span>
            <div class="codex-tags"><span class="tag">移速 ${sp}</span><span class="tag">冷却 ${fc}s</span><span class="tag">${sc}分</span></div>
          </div>
        </div>`;
    }).join('');
    enPage.querySelectorAll('canvas[data-ie]').forEach((cv) => {
      const ctx = cv.getContext('2d');
      const s = 32, x = (cv.width - s) / 2, y = (cv.height - s) / 2;
      drawTank(ctx, x, y, s, s, DIR.RIGHT, COLOR[cv.dataset.ie], cv.dataset.ie === 'boss');
    });

    // 第 4 页：道具信息
    const puPage = document.getElementById('intro-page-powerups');
    const D = { star: '火力+1，最高3级', shield: '5秒护盾', speed: '5秒加速', nuke: '核弹清屏', life: '生命+1', freeze: '冻结5秒', triple: '三连发5秒' };
    puPage.innerHTML = `<div class="pu-list">` + Object.keys(POWERUPS).map((k) => `
      <div class="pu-row"><span class="pu-tile sm" style="border-color:${POWERUPS[k].color}">${POWERUPS[k].icon}</span>
      <span class="pu-lbl">${POWERUPS[k].label}</span><span class="pu-fn">${D[k]}</span></div>`).join('') + `</div>`;
    setIntroPage(0);
  }
  function setLevelIntro(show, levelIndex) {
    const ov = document.getElementById('level-intro');
    if (!ov) return;
    if (show && levelIndex !== undefined) buildLevelIntro(levelIndex);
    // 显示介绍时收起死亡结算，避免遮挡
    if (show) setDeath(false);
    ov.classList.toggle('hidden', !show);
  }

  // ---- 主菜单左侧背景动画（在 home-canvas 绘制行驶坦克） ----
  let homeCtx = null, homeRaf = 0, bgTanks = [];
  function startHomeBg() {
    const c = document.getElementById('home-canvas');
    if (!c) return;
    homeCtx = c.getContext('2d');
    c.width = window.innerWidth; c.height = window.innerHeight;
    bgTanks = Array.from({ length: 3 }, () => ({
      x: Math.random() * (c.width + 400) - 200, y: Math.random() * c.height,
      vx: (Math.random() * 30 + 20) * (Math.random() < 0.5 ? -1 : 1),
    }));
    cancelAnimationFrame(homeRaf);
    const tick = () => {
      const ctx = homeCtx; ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = 'rgba(52,224,197,0.5)';
      for (const t of bgTanks) {
        t.x += t.vx * 0.02;
        if (t.x > c.width + 100) t.x = -100;
        if (t.x < -100) t.x = c.width + 100;
        ctx.fillRect(t.x, t.y, 26, 26);
        ctx.fillRect(t.x + 3, t.y - 6, 6, 12); // 炮管朝上
      }
      homeRaf = requestAnimationFrame(tick);
    };
    tick();
  }
  function stopHomeBg() { cancelAnimationFrame(homeRaf); if (homeCtx) homeCtx.clearRect(0, 0, window.innerWidth, window.innerHeight); }

  // ---- 待机页 Canvas 粒子 ----
  function initSplash() {
    const c = document.getElementById('splash-canvas');
    const ctx = c.getContext('2d');
    c.width = window.innerWidth; c.height = window.innerHeight;
    const parts = Array.from({ length: 90 }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height,
      vx: Physics.rand(-8, 8), vy: Physics.rand(-14, -4),
      r: Physics.rand(1, 3), c: Physics.pick(['#34e0c5', '#2fb87f', '#ff9d6b', '#0b0f1a']),
      a: Physics.rand(0.2, 0.8),
    }));
    const tick = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -5) { p.y = c.height + 5; p.x = Math.random() * c.width; }
        if (p.x < -5) p.x = c.width + 5; if (p.x > c.width + 5) p.x = -5;
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(tick);
    };
    tick();
  }

  // ---- 模式卡片 ----
  function buildModeCards(onPick) {
    const el = document.getElementById('mode-cards');
    const modes = [
      { key: 'campaign', icon: '🛡', title: '单机关卡', diff: '★★☆☆', desc: '保护基地，逐关推进，挑战 Boss' },
      { key: 'survival', icon: '⏱', title: '无尽生存', diff: '★★★☆', desc: '无限波次敌军，比拼生存与分数' },
      { key: 'versus', icon: '⚔️', title: '双人对战', diff: '★★★', desc: '同屏对战，率先 5 击杀者胜' },
      { key: 'coop', icon: '🤝', title: '双人合作', diff: '★★★', desc: '双人携手守基地，抵御无尽波次' },
    ];
    el.innerHTML = modes.map(m => `
      <div class="mode-card" data-mode="${m.key}">
        <h3>${m.icon} ${m.title}</h3>
        <div class="diff">难度 ${m.diff}</div>
        <p>${m.desc}</p>
      </div>`).join('');
    el.querySelectorAll('.mode-card').forEach(card => {
      card.addEventListener('click', () => onPick(card.dataset.mode));
    });
  }

  // ---- 选关 ----
  function buildLevelGrid(unlocked, onPick) {
    const el = document.getElementById('level-grid');
    const prog = Storage.getProgress();
    el.innerHTML = Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const n = i + 1;
      const locked = n > prog.unlocked && n > 1;
      const stars = '★'.repeat(prog.stars[n] || 0);
      return `
        <button class="level-cell ${locked ? 'locked' : ''} ${n === LEVEL_COUNT ? 'super' : ''}" data-level="${i}" ${locked ? 'disabled' : ''}>
          ${n}${stars ? `<div style="font-size:12px;color:#ffd766">${stars}</div>` : ''}</button>`;
    }).join('');
    el.querySelectorAll('.level-cell:not(.locked)').forEach(cell => {
      cell.addEventListener('click', () => onPick(parseInt(cell.dataset.level, 10)));
    });
    void unlocked;
  }

  // ---- 游戏页 ----
  function showGame(mode) {
    currentMode = mode;
    lastHUD = '';
    showScreen('game');
    const hud = document.getElementById('hud');
    hud.innerHTML = `<button id="btn-pause">⏸ 暂停</button>${mode.hudHTML()}`;
    document.getElementById('btn-pause').addEventListener('click', () => togglePause());
    document.getElementById('pause-overlay').classList.add('hidden');
    document.getElementById('game-over-overlay').classList.add('hidden');
    setDeath(false);
  }
  let lastHUD = '';
  function refreshHUD(html) {
    if (html === lastHUD) return;
    lastHUD = html;
    const hud = document.getElementById('hud');
    hud.innerHTML = `<button id="btn-pause">⏸ 暂停</button>${html}`;
    const nb = document.getElementById('btn-pause');
    nb.addEventListener('click', () => togglePause());
  }
  function togglePause(force) {
    if (!currentMode) return;
    const ov = document.getElementById('pause-overlay');
    let paused = ov.classList.contains('hidden');
    if (typeof force === 'boolean') paused = !force;
    if (paused) { ov.classList.remove('hidden'); currentMode.pause(); }
    else { ov.classList.add('hidden'); currentMode.resume(); }
  }
  function hideGame() { currentMode = null; }

  // ---- 结算页 ----
  function showResult(d) {
    showScreen('result');
    document.getElementById('result-title').textContent = d.title;
    document.getElementById('result-score').textContent = d.score;
    const stars = (d.stars !== undefined) ? d.stars : (d.success ? 3 : 0);
    document.getElementById('result-stars').innerHTML =
      Array.from({ length: 3 }, (_, i) => i < stars ? '★' : '<span class="off">★</span>').join('');
    document.getElementById('result-stats').innerHTML = d.stats.join(' · ');
    const next = document.getElementById('btn-next');
    next.textContent = d.nextLabel || '再来一局';
    next.onclick = () => { if (d.onNext) d.onNext(); else d.onRetry(); };
    // 禁用下一关按钮当无下一关
    next.disabled = !d.onNext && !d.nextLabel;
    // 「重新开始」：有下一关时重打当前关（无下一关时由「再来一局」承担，隐藏以免重复）
    const restart = document.getElementById('btn-restart-result');
    if (d.onNext) {
      restart.style.display = '';
      restart.onclick = () => { if (d.onRetry) d.onRetry(); };
    } else {
      restart.style.display = 'none';
    }
    AudioSys.resume();
  }

  // ---- 排行榜 ----
  let lbMode = 'campaign';
  async function showLeaderboard() {
    showScreen('leaderboard');
    renderLbModes();
    await loadLb();
  }
  function renderLbModes() {
    const el = document.getElementById('lb-modes');
    el.innerHTML = ['campaign', 'survival', 'versus', 'coop', 'achievements'].map(m =>
      `<button class="btn ${m === lbMode ? 'on' : ''}" data-lb="${m}">${lbLabel(m)}</button>`).join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', async () => {
      lbMode = b.dataset.lb; renderLbModes(); await loadLb();
    }));
  }
  function lbLabel(m) { return { campaign: '关卡', survival: '生存', versus: '对战', coop: '合作', achievements: '成就进度' }[m] || m; }
  function loadLb() {
    const tbody = document.querySelector('#lb-table tbody');
    tbody.innerHTML = '<tr><td colspan="5" class="empty">加载中…</td></tr>';
    if (lbMode === 'achievements') Achievements.reportProgress();
    // 静态托管版：无后端，直接展示本地最佳记录
    const local = lbMode === 'achievements' ? Achievements.progressPoints() : Storage.getHighscore(lbMode);
    const data = [{ name: '你(本地)', score: local, mode: lbMode, wave: 0, time: 0 }];
    tbody.innerHTML = data.length
      ? data.map((d, i) => `<tr>
          <td>${i + 1}</td><td>${d.name}</td><td>${d.score}</td><td>${d.wave}</td><td>${Math.floor(d.time)}s</td></tr>`).join('')
      : '<tr><td colspan="5" class="empty">暂无记录</td></tr>';
  }

  // ---- 成就 ----
  function showAchievements() {
    showScreen('achievement');
    renderAchievements();
    Achievements.updateDots();
  }
  function renderAchievements() {
    const ACH = Achievements;
    const list = document.getElementById('ach-list');
    document.getElementById('ach-progress').textContent = `${ACH.progressPoints()} / ${ACH.maxPoints()}`;
    list.innerHTML = ACH.all().map(ach => {
      const cur = ACH.getClaimedLevel(ach.id);
      const claimable = ACH.hasClaimableFor(ach);
      const romanBtns = ACH.ROMAN.map((r, i) => {
        const lv = i + 1, got = cur >= lv, can = ACH.levelClaimable(ach, lv);
        return `<button class="ach-lv ${got ? 'got' : ''} ${can ? 'can' : ''}" data-id="${ach.id}" data-level="${lv}">${r}</button>`;
      }).join('');
      return `
      <div class="ach-card" data-id="${ach.id}">
        <div class="ach-head">
          <span class="ach-name">${ach.name}</span>
          <span class="ach-stat">进度 ${ACH.fmtValue(ach)}${ach.unit}</span>
          ${claimable ? '<span class="ach-dot" title="可解锁"></span>' : ''}
        </div>
        <div class="ach-roman">${romanBtns}</div>
      </div>`;
    }).join('');
    // 点击等级按钮：弹出该等级达成要求；若可解锁则直接解锁
    list.querySelectorAll('.ach-lv').forEach(btn => {
      btn.addEventListener('click', () => {
        const ach = ACH.all().find(a => a.id === btn.dataset.id);
        openAchReq(ach, +btn.dataset.level);
      });
    });
  }
  function openAchReq(ach, level) {
    const ACH = Achievements;
    let unlocked = false;
    if (ACH.levelClaimable(ach, level)) { unlocked = ACH.claim(ach.id, level); }
    const reqText = ach.desc.replace('{n}', ach.fmt ? ach.fmt(ach.thresholds[level - 1]) : ach.thresholds[level - 1]);
    document.getElementById('achreq-name').textContent = ach.name;
    document.getElementById('achreq-lvl').textContent = `等级 ${ACH.ROMAN[level - 1]}`;
    document.getElementById('achreq-body').innerHTML = unlocked
      ? `<span class="req-ok">✓ 已解锁！</span><br>达成要求：${reqText}`
      : `达成要求：${reqText}`;
    document.getElementById('achreq-prog').textContent = `当前进度：${ACH.fmtValue(ach)}${ach.unit}`;
    document.getElementById('achreq-overlay').classList.remove('hidden');
  }
  // 关闭成就要求弹窗并刷新列表
  function closeAchReq() {
    document.getElementById('achreq-overlay').classList.add('hidden');
    renderAchievements();
    Achievements.updateDots();
  }

  // ---- 商城 ----
  function showShop() {
    showScreen('shop');
    renderShop();
  }
  function renderShop() {
    const S = TankShop;
    const el = document.getElementById('shop-list');
    if (!el) return;
    const goldEl = document.getElementById('shop-gold');
    if (goldEl) goldEl.textContent = `🪙 ${S.getGold()}`;
    el.innerHTML = S.all().map(t => {
      const owned = S.isOwned(t.id);
      const sel = S.isSelected(t.id);
      const canBuy = !owned && S.getGold() >= t.price;
      let act;
      if (owned && sel) {
        act = `<button class="btn small on" disabled>已登场</button>`;
      } else if (owned) {
        act = `<button class="btn small debut" data-buy="${t.id}">登场</button>`;
      } else {
        act = `<button class="btn small ${canBuy ? '' : 'off'}" data-buy="${t.id}">购买 ${t.price}</button>`;
      }
      return `
        <div class="shop-card ${sel ? 'sel' : ''} ${owned ? 'owned' : ''}">
          <div class="shop-thumb"><canvas width="76" height="76" data-style="${t.id}"></canvas></div>
          <div class="shop-info">
            <div class="shop-name" style="color:${t.color}">${t.name}</div>
            <div class="shop-tags">
              <span class="tag">❤ 生命 ${t.lives}</span>
              <span class="tag">🎯 冷却 ${t.fireCooldown}s</span>
              <span class="tag">⚡ 移速 ${t.speed}</span>
            </div>
            <div class="shop-desc">${t.tag}</div>
          </div>
          <div class="shop-act">${act}</div>
        </div>`;
    }).join('');
    // 绘制坦克缩略图
    el.querySelectorAll('canvas[data-style]').forEach(cv => {
      const ctx = cv.getContext('2d');
      const s = 46, x = (cv.width - s) / 2, y = (cv.height - s) / 2;
      drawTankStyled(ctx, x, y, s, s, DIR.RIGHT, cv.dataset.style);
    });
    // 购买 / 登场
    el.querySelectorAll('[data-buy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.buy;
        const t = S.getTank(id);
        if (S.isOwned(id)) {
          S.select(id); // 登场
          AudioSys.play('pickup');
        } else if (S.spendGold(t.price)) {
          S.own(id); // 购买（登场按钮随后出现）
          AudioSys.play('victory');
        } else {
          AudioSys.play('hit');
          return;
        }
        renderShop();
      });
    });
  }

  // ---- 双人模式坦克选择（P1 / P2 各选一台） ----
  let tsMode = null, tsP1 = null, tsP2 = null;
  function openTankSelect(modeKey) {
    tsMode = modeKey;
    tsP1 = tsP2 = null;
    showScreen('tankselect');
    renderTankSelect();
  }
  function renderTankSelect() {
    const S = TankShop;
    const owned = S.getOwned().map(id => S.getTank(id));
    const title = document.getElementById('ts-title');
    if (title) title.textContent = (tsMode === 'versus' ? '双人对战' : '双人合作') + ' · 选择坦克';
    const side = (name, cur, color) => `
      <div class="ts-side">
        <h3 class="ts-side-title" style="color:${color}">${name}</h3>
        <div class="ts-cards">
          ${owned.map(t => `
            <div class="ts-card ${cur === t.id ? 'pick' : ''}" data-ts="${t.id}">
              <div class="ts-thumb"><canvas width="56" height="56" data-style="${t.id}"></canvas></div>
              <div class="ts-meta">
                <div class="ts-cname" style="color:${t.color}">${t.name}</div>
                <div class="ts-stats">❤${t.lives} ｜ 🎯${t.fireCooldown}s ｜ ⚡${t.speed}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>`;
    const arena = document.getElementById('ts-arena');
    arena.innerHTML = side('P1', tsP1) + side('P2', tsP2);
    arena.querySelectorAll('canvas[data-style]').forEach(cv => {
      const ctx = cv.getContext('2d');
      const s = 36, x = (cv.width - s) / 2, y = (cv.height - s) / 2;
      drawTankStyled(ctx, x, y, s, s, DIR.RIGHT, cv.dataset.style);
    });
    // P1 区选中的归 P1，P2 区归 P2
    const sideEls = arena.querySelectorAll('.ts-side');
    sideEls.forEach((sideEl, si) => {
      sideEl.querySelectorAll('.ts-card').forEach(card => {
        card.addEventListener('click', () => {
          if (si === 0) tsP1 = card.dataset.ts; else tsP2 = card.dataset.ts;
          renderTankSelect();
        });
      });
    });
    const start = document.getElementById('ts-start');
    if (start) start.disabled = !tsP1 || !tsP2;
  }
  function tankSelectStart() {
    if (!tsP1 || !tsP2) return;
    if (tsMode === 'versus') App.startVersus(tsP1, tsP2);
    else if (tsMode === 'coop') App.startCoop(tsP1, tsP2);
  }

  // ---- 设置 ----
  function initSettings() {
    const setSound = document.getElementById('set-sound');
    setSound.textContent = Settings.get('sound') ? '开' : '关';
    setSound.addEventListener('click', () => {
      const v = !Settings.get('sound'); Settings.set('sound', v);
      setSound.textContent = v ? '开' : '关'; AudioSys.setEnabled(v);
    });
    const setParticle = document.getElementById('set-particle');
    setParticle.value = Settings.get('particle');
    setParticle.addEventListener('change', () => Settings.set('particle', setParticle.value));
  }

  return {
    get currentMode() { return currentMode; },
    set currentMode(m) { currentMode = m; },
    showScreen, getScreen, setHelp, setDeath, showDeath, setCodex, setCodexTab, initSplash, startHomeBg, stopHomeBg,
    setLevelIntro, setIntroPage, _introPage: () => introPage,
    buildModeCards, buildLevelGrid, showGame, hideGame, refreshHUD, togglePause,
    showResult, showLeaderboard, showAchievements, closeAchReq, initSettings,
    showShop, openTankSelect, tankSelectStart,
  };
})();