// ===== localStorage 存档 / 设置 / 本地榜单 =====

const Storage = (() => {
  const K = {
    settings: 'tdz.settings',
    progress: 'tdz.campaignProgress',
    highscores: 'tdz.highscores',
  };
  function read(key, def) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
    catch (e) { return def; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  // 全局设置对象，带 get/set
  const Settings = {
    _d: read(K.settings, { sound: true, particle: 'high' }),
    get(k) { return this._d[k]; },
    set(k, v) { this._d[k] = v; write(K.settings, this._d); },
  };

  function getSettings() { return Settings; }
  function get(key) { return Settings.get(key); }
  function set(key, val) { Settings.set(key, val); }

  function getProgress() { return read(K.progress, { current: 1, unlocked: 1, stars: {} }); }
  function saveProgress(p) { write(K.progress, p); }

  function getHighscore(mode) { const h = read(K.highscores, {}); return h[mode] || 0; }
  function setHighscore(mode, score) {
    const h = read(K.highscores, {});
    if ((h[mode] || 0) < score) { h[mode] = score; write(K.highscores, h); return true; }
    return false;
  }

  // 导出全局 Settings（供 particles/screens/main 直接调用）
  window.Settings = Settings;

  return { getSettings, get, set, getProgress, saveProgress, getHighscore, setHighscore };
})();