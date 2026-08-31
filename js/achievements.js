// ===== 成就系统 =====
// 每个成就 3 级（Ⅰ/Ⅱ/Ⅲ），达到对应条件后需手动点击解锁。
// 红点 = 存在「待解锁」的等级；收集进度 = 各成就已解锁等级之和（3 级 = 3 点）。
const ACHIEVEMENTS = [
  { id: 'grunt_killer',  name: '普通兵杀手', metric: ['kills', 'grunt'],     unit: '个', thresholds: [20, 50, 100], desc: '累计击杀普通兵 {n} 个' },
  { id: 'chaser_killer', name: '追击兵杀手', metric: ['kills', 'chaser'],    unit: '个', thresholds: [20, 50, 100], desc: '累计击杀追击兵 {n} 个' },
  { id: 'fast_killer',   name: '快速兵杀手', metric: ['kills', 'fast'],      unit: '个', thresholds: [20, 50, 100], desc: '累计击杀快速兵 {n} 个' },
  { id: 'armor_killer',  name: '装甲兵杀手', metric: ['kills', 'armor'],     unit: '个', thresholds: [20, 50, 100], desc: '累计击杀装甲兵 {n} 个' },
  { id: 'boss_killer',   name: '首领杀手',   metric: ['kills', 'boss'],      unit: '个', thresholds: [10, 20, 50],  desc: '累计击杀首领 {n} 个' },
  { id: 'survivor',      name: '求生者',     metric: ['playSeconds'],          unit: '分', thresholds: [1800, 3600, 10800], desc: '累计存活 {n} 分钟', fmt: s => Math.floor(s / 60) },
  { id: 'streak',        name: '机枪王',     metric: ['bestStreak'],           unit: '个', thresholds: [5, 10, 15],  desc: '单次连续击杀 {n} 个敌人' },
  { id: 'tough',         name: '坚韧',       metric: ['mostLives'],            unit: '条', thresholds: [3, 4, 5],    desc: '单局内累计失去 {n} 条命' },
  { id: 'fire_user',     name: '火力少年王', metric: ['powerups', 'star'],     unit: '次', thresholds: [10, 20, 50], desc: '累计使用火力道具 {n} 次' },
  { id: 'shield_user',   name: '打不动我',   metric: ['powerups', 'shield'],   unit: '次', thresholds: [10, 20, 50], desc: '累计使用护盾道具 {n} 次' },
  { id: 'speed_user',    name: '鬼影迷踪',   metric: ['powerups', 'speed'],    unit: '次', thresholds: [10, 20, 50], desc: '累计使用加速道具 {n} 次' },
  { id: 'nuke_user',     name: '核爆小子',   metric: ['powerups', 'nuke'],     unit: '次', thresholds: [10, 20, 50], desc: '累计使用核弹道具 {n} 次' },
  { id: 'life_user',     name: '传奇耐活王', metric: ['powerups', 'life'],     unit: '次', thresholds: [10, 20, 50], desc: '累计使用生命道具 {n} 次' },
  { id: 'freeze_user',   name: '都不许动',   metric: ['powerups', 'freeze'],   unit: '次', thresholds: [10, 20, 50], desc: '累计使用冻结道具 {n} 次' },
  { id: 'triple_user',   name: '三发王者',   metric: ['powerups', 'triple'],   unit: '次', thresholds: [10, 20, 50], desc: '累计使用三连发道具 {n} 次' },
  { id: 'score',         name: '把分给我',   metric: ['totalScore'],           unit: '分', thresholds: [10000, 20000, 50000], desc: '累积获得 {n} 分', fmt: v => v },
  { id: 'tank_king',     name: '坦克之王',   metric: ['tanks'],                unit: '辆', thresholds: [2, 3, 5],  desc: '累计拥有 {n} 辆坦克' },
];

const ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ'];

const Achievements = (() => {
  const K_CLAIMED = 'tdz.achievements.claimed';
  const K_STATS = 'tdz.achievements.stats';
  function readK(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function writeK(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // 持久数据
  let claimed = readK(K_CLAIMED, {});   // { id: 最高已解锁等级 0-3 }
  let stats = readK(K_STATS, {
    kills: { grunt: 0, chaser: 0, fast: 0, armor: 0, boss: 0 },
    powerups: { star: 0, shield: 0, speed: 0, nuke: 0, life: 0, freeze: 0, triple: 0 },
    playSeconds: 0, totalScore: 0, bestStreak: 0, mostLives: 0,
    tanks: 1, // 初始拥有 1 辆坦克
  });
  stats.tanks = Math.max(1, stats.tanks || 0); // 保证历史存档也至少有 1

  // 单局会话变量
  let session = { streak: 0, livesThisMatch: 0 };

  function statOf(ach) {
    const m = ach.metric;
    if (m.length === 2) return stats[m[0]][m[1]];
    return stats[m[0]];
  }
  function fmtValue(ach) { return ach.fmt ? ach.fmt(statOf(ach)) : statOf(ach); }

  // 某等级是否「待解锁」（条件满足且未解锁且前置已解锁）
  function levelClaimable(ach, level) {
    const cur = claimed[ach.id] || 0;
    if (cur >= level) return false;
    if (level > 1 && cur < level - 1) return false;
    return statOf(ach) >= ach.thresholds[level - 1];
  }
  function hasClaimableFor(ach) { return [1, 2, 3].some(l => levelClaimable(ach, l)); }
  function hasClaimable() { return ACHIEVEMENTS.some(a => hasClaimableFor(a)); }

  function claim(id, level) {
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach || !levelClaimable(ach, level)) return false;
    claimed[id] = level;
    writeK(K_CLAIMED, claimed);
    return true;
  }

  function progressPoints() { return ACHIEVEMENTS.reduce((s, a) => s + (claimed[a.id] || 0), 0); }
  function maxPoints() { return ACHIEVEMENTS.length * 3; }

  // ---- 游戏事件记录 ----
  function beginGame() { session.streak = 0; session.livesThisMatch = 0; }
  function addPlayTime(sec) { stats.playSeconds += sec; }
  function recordKill(type, withStreak) {
    if (stats.kills[type] !== undefined) stats.kills[type]++;
    if (withStreak) {
      session.streak++;
      if (session.streak > stats.bestStreak) { stats.bestStreak = session.streak; writeK(K_STATS, stats); }
    }
  }
  function recordPowerup(kind) {
    if (stats.powerups[kind] !== undefined) stats.powerups[kind]++;
    writeK(K_STATS, stats);
  }
  function recordLivesLost() {
    session.livesThisMatch++;
    session.streak = 0; // 失命打断连杀
    if (session.livesThisMatch > stats.mostLives) { stats.mostLives = session.livesThisMatch; writeK(K_STATS, stats); }
  }
  function commitGame(score) {
    if (score && score > 0) stats.totalScore += score;
    writeK(K_STATS, stats);
    session.streak = 0; session.livesThisMatch = 0;
  }

  // ---- 红点 UI ----
  function updateDots() {
    const homeDot = document.getElementById('ach-home-dot');
    if (homeDot) homeDot.classList.toggle('hidden', !hasClaimable());
  }
  function onClaimed() {
    updateDots();
    if (typeof Screens !== 'undefined' && Screens.getScreen && Screens.getScreen() === 'achievement') {
      Screens.showAchievements();
    }
  }

  // 上报成就进度到榜单（静态托管版：仅写入本地奖项的成就进度记录）
  let reported = -1;
  function reportProgress() {
    const val = progressPoints();
    if (val === reported) return;
    reported = val;
    const h = { achievements: val };
    try { localStorage.setItem('tdz.highscores', JSON.stringify(Object.assign({}, readK('tdz.highscores', {}), h))); } catch (e) {}
  }

  function all() { return ACHIEVEMENTS; }
  function getClaimedLevel(id) { return claimed[id] || 0; }
  function getStat(ach) { return statOf(ach); }

  return {
    all, getClaimedLevel, levelClaimable, hasClaimableFor, hasClaimable,
    claim, progressPoints, maxPoints, getStat, fmtValue, ROMAN,
    beginGame, addPlayTime, recordKill, recordPowerup, recordLivesLost, commitGame, recordTanks: (n) => { stats.tanks = n; writeK(K_STATS, stats); },
    updateDots, onClaimed, reportProgress,
  };
})();