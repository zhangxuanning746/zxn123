// ===== 商城系统：金币货币 + 坦克出售 =====
// 金币：击杀敌人获取（双人对战模式除外）；战局内显示本局累积金币，局末结算入总金币。
const SHOP_TANKS = [
  { id: 'default',   name: '初始坦克', price: 0,    lives: 3, fireCooldown: 0.28, speed: 130, tag: '均衡耐用，新手首选', color: '#2fb87f' },
  { id: 'scarlet',   name: '猩红女巫', price: 600,  lives: 2, fireCooldown: 0.20, speed: 130, tag: '极速开火，轻甲高攻', color: '#d92763' },
  { id: 'phantom',   name: '疾风幻影', price: 600,  lives: 2, fireCooldown: 0.28, speed: 150, tag: '风驰电掣，游走飘逸', color: '#39c6ff' },
  { id: 'steel',     name: '钢铁战士', price: 600,  lives: 4, fireCooldown: 0.28, speed: 130, tag: '厚重装甲，稳扎稳打', color: '#9aa55a' },
  { id: 'berserker', name: '狂战士',   price: 1500, lives: 4, fireCooldown: 0.25, speed: 140, tag: '狂暴突袭，攻守兼备', color: '#ff6a2a' },
  { id: 'king',      name: '坦克之王', price: 4000, lives: 5, fireCooldown: 0.15, speed: 160, tag: '王者降临，全能巅峰', color: '#ffcf3d' },
];
// 击杀金币：普通兵10 / 追击兵·快速兵15 / 装甲兵30 / 首领50
const ENEMY_GOLD = { grunt: 10, chaser: 15, fast: 15, armor: 30, boss: 50 };

const TankShop = (() => {
  const K = { gold: 'tdz.shop.gold', owned: 'tdz.shop.owned', selected: 'tdz.shop.selected' };
  function read(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  let gold = read(K.gold, 0);
  let owned = read(K.owned, ['default']);
  let selected = read(K.selected, 'default');
  // 初始坦克永远拥有；所选必须已拥有
  if (!owned.includes('default')) owned.unshift('default');
  if (!SHOP_TANKS.some(t => t.id === selected) || !owned.includes(selected)) selected = 'default';

  return {
    all() { return SHOP_TANKS; },
    getGold() { return gold; },
    addGold(n) { n = Math.floor(n); if (n > 0) { gold += n; write(K.gold, gold); } return gold; },
    spendGold(n) { if (gold < n) return false; gold -= n; write(K.gold, gold); return true; },
    getOwned() { return owned.slice(); },
    own(id) { if (id === 'default' || owned.includes(id)) return; owned.push(id); write(K.owned, owned); Achievements.recordTanks(owned.length); },
    isOwned(id) { return owned.includes(id); },
    select(id) { if (owned.includes(id)) { selected = id; write(K.selected, selected); } },
    getSelected() { return selected; },
    isSelected(id) { return selected === id; },
    getTank(id) { return SHOP_TANKS.find(t => t.id === id) || SHOP_TANKS[0]; },
    getSelectedTank() { return this.getTank(selected); },
  };
})();

// ===== 玩家坦克专属形象绘制（不可与敌人/彼此形象重复） =====
// 各形象按「炮管朝上」的坐标系绘制，再由 withTankRotate 旋转到指定方向。
function withTankRotate(ctx, x, y, w, h, dir, fn) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate({ 0: 0, 1: Math.PI / 2, 2: Math.PI, 3: -Math.PI / 2 }[dir]);
  fn();
  ctx.restore();
}

// 猩红女巫：暗红巫女尖帽炮塔 + 晶核
function drawScarlet(ctx, w, h) {
  ctx.fillStyle = '#24101a';
  ctx.fillRect(-w / 2, -h / 2, w * 0.18, h);
  ctx.fillRect(w / 2 - w * 0.18, -h / 2, w * 0.18, h);
  ctx.fillStyle = '#3a1226';
  ctx.fillRect(-w / 2 + w * 0.15, -h / 2 + h * 0.16, w * 0.7, h * 0.68);
  ctx.strokeStyle = '#d92763'; ctx.lineWidth = 1;
  ctx.strokeRect(-w / 2 + w * 0.15, -h / 2 + h * 0.16, w * 0.7, h * 0.68);
  // 巫女尖帽炮塔
  ctx.fillStyle = '#8f1845';
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, h * 0.12); ctx.lineTo(0, -h / 2 - 1); ctx.lineTo(w * 0.2, h * 0.12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e0457b'; ctx.lineWidth = 1; ctx.stroke();
  // 细炮管
  ctx.fillStyle = '#2a0f18';
  ctx.fillRect(-w * 0.035, -h / 2, w * 0.07, h * 0.42);
  // 晶核
  ctx.fillStyle = '#d92763';
  ctx.beginPath(); ctx.arc(0, h * 0.06, w * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff9bc0'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, h * 0.06, w * 0.08, 0, Math.PI * 2); ctx.stroke();
}

// 疾风幻影：流线楔形 + 侧鳍 + 尾部喷口
function drawPhantom(ctx, w, h) {
  ctx.fillStyle = '#0c1f2c';
  ctx.fillRect(-w / 2, -h / 2, w * 0.16, h);
  ctx.fillRect(w / 2 - w * 0.16, -h / 2, w * 0.16, h);
  // 楔形车体
  ctx.fillStyle = '#175a82';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + w * 0.13, h / 2 - h * 0.06);
  ctx.lineTo(0, -h / 2 + h * 0.18);
  ctx.lineTo(w / 2 - w * 0.13, h / 2 - h * 0.06);
  ctx.lineTo(w / 2 - w * 0.13, h / 2);
  ctx.lineTo(-w / 2 + w * 0.13, h / 2);
  ctx.closePath(); ctx.fill();
  // 侧鳍
  ctx.fillStyle = '#39c6ff';
  ctx.beginPath(); ctx.moveTo(-w / 2 + w * 0.13, -h / 2 + h * 0.3); ctx.lineTo(-w / 2 - w * 0.05, -h / 2 + h * 0.06); ctx.lineTo(-w / 2 + w * 0.05, -h / 2 + h * 0.3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w / 2 - w * 0.13, -h / 2 + h * 0.3); ctx.lineTo(w / 2 + w * 0.05, -h / 2 + h * 0.06); ctx.lineTo(w / 2 - w * 0.05, -h / 2 + h * 0.3); ctx.closePath(); ctx.fill();
  // 纤细流线炮塔
  ctx.fillStyle = '#0e3550';
  ctx.beginPath();
  ctx.moveTo(-w * 0.09, h * 0.04); ctx.lineTo(0, -h / 2); ctx.lineTo(w * 0.09, h * 0.04);
  ctx.closePath(); ctx.fill();
  // 炮管
  ctx.fillStyle = '#39c6ff';
  ctx.fillRect(-w * 0.028, -h / 2, w * 0.056, h * 0.4);
  // 尾部喷口
  ctx.fillStyle = '#9ff4ff';
  ctx.beginPath(); ctx.arc(0, h / 2 - h * 0.08, w * 0.06, 0, Math.PI * 2); ctx.fill();
}

// 钢铁战士：厚重方甲 + 履带纹 + 铆钉
function drawSteel(ctx, w, h) {
  ctx.fillStyle = '#26260f';
  ctx.fillRect(-w / 2, -h / 2, w * 0.26, h);
  ctx.fillRect(w / 2 - w * 0.26, -h / 2, w * 0.26, h);
  ctx.fillStyle = '#484823';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(-w / 2 + w * 0.03, -h / 2 + h * 0.08 + i * h * 0.24, w * 0.2, h * 0.09);
    ctx.fillRect(w / 2 - w * 0.23, -h / 2 + h * 0.08 + i * h * 0.24, w * 0.2, h * 0.09);
  }
  // 方形重甲车体
  ctx.fillStyle = '#9aa55a';
  ctx.fillRect(-w / 2 + w * 0.2, -h / 2 + h * 0.14, w * 0.6, h * 0.72);
  ctx.strokeStyle = '#4a4a26'; ctx.lineWidth = 1.2;
  ctx.strokeRect(-w / 2 + w * 0.2, -h / 2 + h * 0.14, w * 0.6, h * 0.72);
  ctx.fillStyle = '#6b6b36';
  ctx.fillRect(-w / 2 + w * 0.22, -h / 2 + h * 0.2, w * 0.56, h * 0.16);
  // 铆钉
  ctx.fillStyle = '#d8d896';
  ctx.fillRect(-w / 2 + w * 0.26, -h / 2 + h * 0.62, 2, 2);
  ctx.fillRect(w / 2 - w * 0.28, -h / 2 + h * 0.62, 2, 2);
  ctx.fillRect(-w * 0.015, -h / 2 + h * 0.62, 2, 2);
  // 方型炮塔
  ctx.fillStyle = '#8a9446';
  ctx.fillRect(-w * 0.24, -h / 2, w * 0.48, h * 0.42);
  ctx.strokeStyle = '#4a4a26'; ctx.strokeRect(-w * 0.24, -h / 2, w * 0.48, h * 0.42);
  // 粗炮管
  ctx.fillStyle = '#4a4a26';
  ctx.fillRect(-w * 0.07, -h / 2 - h * 0.04, w * 0.14, h * 0.5);
  ctx.fillStyle = '#8a9446';
  ctx.fillRect(-w * 0.07, -h / 2 + h * 0.3, w * 0.14, h * 0.06);
}

// 狂战士：宽大履带 + 侧刺 + 怒目核心
function drawBerserker(ctx, w, h) {
  ctx.fillStyle = '#2b0d0a';
  ctx.fillRect(-w / 2, -h / 2, w * 0.24, h);
  ctx.fillRect(w / 2 - w * 0.24, -h / 2, w * 0.24, h);
  // 侧刺
  ctx.fillStyle = '#ff8a3a';
  ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + h * 0.12); ctx.lineTo(-w / 2 - w * 0.12, -h / 2 + h * 0.3); ctx.lineTo(-w / 2, -h / 2 + h * 0.5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w / 2, -h / 2 + h * 0.12); ctx.lineTo(w / 2 + w * 0.12, -h / 2 + h * 0.3); ctx.lineTo(w / 2, -h / 2 + h * 0.5); ctx.closePath(); ctx.fill();
  // 狂野车体
  ctx.fillStyle = '#b8340f';
  ctx.fillRect(-w / 2 + w * 0.18, -h / 2 + h * 0.14, w * 0.64, h * 0.72);
  ctx.strokeStyle = '#ff6a2a'; ctx.lineWidth = 1.2;
  ctx.strokeRect(-w / 2 + w * 0.18, -h / 2 + h * 0.14, w * 0.64, h * 0.72);
  // 怒目核心
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath(); ctx.arc(0, h * 0.08, w * 0.07, 0, Math.PI * 2); ctx.fill();
  // 狂暴炮塔（带尖角）
  ctx.fillStyle = '#ff6a2a';
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, h * 0.02); ctx.lineTo(0, -h / 2 - 2); ctx.lineTo(w * 0.2, h * 0.02);
  ctx.closePath(); ctx.fill();
  // 粗管 + 炮口
  ctx.fillStyle = '#4a1505';
  ctx.fillRect(-w * 0.055, -h / 2, w * 0.11, h * 0.44);
  ctx.fillStyle = '#ff8a3a';
  ctx.fillRect(-w * 0.06, -h / 2 - h * 0.05, w * 0.12, h * 0.07);
}

// 坦克之王：金色王袍 + 王冠炮塔 + 双炮管
function drawKing(ctx, w, h) {
  ctx.fillStyle = '#3a2a05';
  ctx.fillRect(-w / 2, -h / 2, w * 0.2, h);
  ctx.fillRect(w / 2 - w * 0.2, -h / 2, w * 0.2, h);
  // 王袍车体
  ctx.fillStyle = '#ffcf3d';
  ctx.fillRect(-w / 2 + w * 0.14, -h / 2 + h * 0.12, w * 0.72, h * 0.74);
  // 深蓝镶边
  ctx.fillStyle = '#1d2a44';
  ctx.fillRect(-w / 2 + w * 0.14, -h / 2 + h * 0.14, w * 0.72, h * 0.07);
  ctx.fillRect(-w / 2 + w * 0.14, -h / 2 + h * 0.78, w * 0.72, h * 0.07);
  // 王冠炮塔
  ctx.fillStyle = '#ffcf3d';
  ctx.fillRect(-w * 0.26, -h / 2, w * 0.52, h * 0.42);
  ctx.strokeStyle = '#a87f0a'; ctx.lineWidth = 1;
  ctx.strokeRect(-w * 0.26, -h / 2, w * 0.52, h * 0.42);
  // 冠顶锯齿
  ctx.fillStyle = '#fff2b0';
  ctx.fillRect(-w * 0.15, -h / 2 - h * 0.05, w * 0.07, h * 0.07);
  ctx.fillRect(-w * 0.035, -h / 2 - h * 0.09, w * 0.07, h * 0.1);
  ctx.fillRect(w * 0.08, -h / 2 - h * 0.05, w * 0.07, h * 0.07);
  // 双炮管
  ctx.fillStyle = '#7a5c06';
  ctx.fillRect(-w * 0.1, -h / 2 - h * 0.03, w * 0.07, h * 0.48);
  ctx.fillRect(w * 0.03, -h / 2 - h * 0.03, w * 0.07, h * 0.48);
  // 王冠红宝石
  ctx.fillStyle = '#ff5d74';
  ctx.beginPath(); ctx.arc(0, 0, w * 0.1, 0, Math.PI * 2); ctx.fill();
}

// 统一入口：default 用经典绿坦克，其余用专属形象
function drawTankStyled(ctx, x, y, w, h, dir, style) {
  if (!style || style === 'default') { drawTank(ctx, x, y, w, h, dir, '#2fb87f', false); return; }
  withTankRotate(ctx, x, y, w, h, dir, () => {
    if (style === 'scarlet') drawScarlet(ctx, w, h);
    else if (style === 'phantom') drawPhantom(ctx, w, h);
    else if (style === 'steel') drawSteel(ctx, w, h);
    else if (style === 'berserker') drawBerserker(ctx, w, h);
    else if (style === 'king') drawKing(ctx, w, h);
    else { ctx.fillStyle = '#2fb87f'; ctx.fillRect(-w / 2 + w * 0.2, -h / 2 + h * 0.16, w * 0.6, h * 0.68); }
  });
}
