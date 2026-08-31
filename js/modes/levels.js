// ===== 单机关卡数剧（程序化生成文本矩阵） =====
// 图例：.空 #砖 B钢 G草 ~河 @基地    Z/N/X 由 Map.placeLogo 自动添加
const LEVEL_COUNT = 11;
const LEVEL_NAMES = [
  '初入战场', '增援突袭', '双线推进', '隧道伏击', '火力压制', '铁幕行动',
  '装甲风暴', '钢铁洪流', '猎豹突袭', '银翼压制', '最终决战·Boss',
];
const LEVEL_DIFF = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6];

// 生成一片 '.' 的地图
function blankMap() {
  return Array.from({ length: CFG.rows }, () => '.'.repeat(CFG.cols).split(''));
}
function fill(grid, r0, c0, r1, c1, ch = '#') {
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++)
      if (r >= 0 && r < CFG.rows && c >= 0 && c < CFG.cols) grid[r][c] = ch;
}
function toLines(grid) { return grid.map(row => row.join('')); }

function buildBaseGrid() {
  const g = blankMap();
  // 基地（底部中央）+ 砖墙护壁
  const baseRow = CFG.rows - 3;
  const baseCol = Math.floor(CFG.cols / 2) - 1;
  fill(g, baseRow - 1, baseCol - 1, baseRow + 1, baseCol + 2, '#'); // 外框
  fill(g, baseRow, baseCol, baseRow + 1, baseCol + 1, '.');          // 清出内部
  g[baseRow + 1][baseCol] = '@';
  g[baseRow + 1][baseCol + 1] = '@';
  // 再加一圈护壁（四方各扩一层）
  fill(g, baseRow - 2, baseCol - 2, baseRow - 2, baseCol + 3, '#'); // 顶
  fill(g, baseRow + 2, baseCol - 2, baseRow + 2, baseCol + 3, '#'); // 底
  fill(g, baseRow - 1, baseCol - 2, baseRow + 1, baseCol - 2, '#'); // 左
  fill(g, baseRow - 1, baseCol + 3, baseRow + 1, baseCol + 3, '#'); // 右
  fill(g, baseRow - 1, baseCol - 3, baseRow + 1, baseCol - 3, '#'); // 左外再加一列（3块）
  fill(g, baseRow - 1, baseCol + 4, baseRow + 1, baseCol + 4, '#'); // 右外再加一列（3块）
  return g;
}

function buildLevel(idx) {
  const g = buildBaseGrid();
  const H = CFG.rows, W = CFG.cols;

  if (idx >= 0) {
    // 中央砖块屏蔽墙
    fill(g, 4, 9, 6, 16, '#');
    fill(g, 4, 11, 6, 14, '.');
    // 两侧钢墙块
    fill(g, 4, 3, 4, 5, 'B');
    fill(g, 4, W - 6, 4, W - 4, 'B');
  }
  if (idx >= 1) {
    // 上下砖行
    fill(g, 2, 6, 2, 11, '#');
    fill(g, 2, W - 12, 2, W - 7, '#');
    fill(g, 9, 4, 9, 8, '#');
    fill(g, 9, W - 9, 9, W - 5, '#');
    // 水池
    fill(g, 11, 2, 15, 2, '~');
    fill(g, 11, W - 3, 15, W - 3, '~');
    fill(g, 14, 12, 14, 15, 'G');
  }
  if (idx >= 2) {
    // 装甲走廊 + 草丛（左右钢墙内侧留 2 格通道，避免左上/右上角落被困）
    fill(g, 6, 2, 8, 2, 'B');        // 左墙：保留 col2，col0-1 打通
    fill(g, 6, W - 1, 8, W - 1, 'B'); // 右墙：保留最右列，内侧打通
    fill(g, 12, 6, 14, 12, '.');
    fill(g, 12, 6, 14, 12, 'G');
    fill(g, 12, W - 13, 14, W - 7, 'G');
    fill(g, 16, 4, 16, 9, '#');
    fill(g, 16, W - 10, 16, W - 5, '#');
  }
  if (idx >= 3) {
    // 多钢铁堡垒，环绕基地
    fill(g, 3, 7, 3, 9, 'B');
    fill(g, 3, W - 10, 3, W - 8, 'B');
    fill(g, 7, 6, 9, 6, 'B');
    fill(g, 7, W - 7, 9, W - 7, 'B');
    fill(g, 18, 8, 20, 12, '#');
    fill(g, 18, W - 13, 20, W - 9, '#');
    // 基地双层防护
    const bbase = CFG.rows - 6, bcol = Math.floor(CFG.cols / 2) - 1;
    fill(g, bbase, bcol - 2, bbase, bcol + 3, 'B');
    fill(g, bbase + 1, bcol - 3, bbase + 2, bcol + 4, '#');
  }
  return toLines(g);
}

function getLevel(idx) {
  const i = Math.min(idx, LEVEL_COUNT - 1);
  return { name: LEVEL_NAMES[i], difficulty: LEVEL_DIFF[i], map: buildLevel(i) };
}

function buildEnemyQueue(levelIndex) {
  const i = Math.min(levelIndex, LEVEL_COUNT - 1);
  const ORDER = ['grunt', 'chaser', 'fast', 'armor', 'boss']; // 图鉴兵种顺序

  // 最后一关为 Boss 关：主力精英 + 首领
  if (i === LEVEL_COUNT - 1) {
    return ['boss', 'fast', 'armor', 'grunt', 'boss', 'armor', 'fast', 'chaser', 'grunt', 'boss'];
  }

  // 兵种：前两关仅普通兵，每进两关新增一种（按图鉴顺序）
  const add = Math.min(Math.floor(i / 2) + 1, ORDER.length);
  const pool = ORDER.slice(0, add);

  // 兵种相同的两关，较大关数比基础多 5 个
  const caps = [6, 11, 9, 14, 12, 17, 15, 20, 18, 23];
  const target = caps[i] || 6;
  const q = ['grunt', 'grunt'];
  while (q.length < target) q.push(Physics.pick(pool));
  return q;
}

// 每关任务与星级评价条件（用于关卡介绍第 2 页）
const ENEMY_SCORE = { grunt: 100, chaser: 200, fast: 150, armor: 400, boss: 2000 };
// 本关满分 = 全部敌人分值之和
function levelFullScore(levelIndex) {
  return buildEnemyQueue(levelIndex).reduce((s, t) => s + ENEMY_SCORE[t], 0);
}

// 玩家随关卡成长的属性：每进两关降低攻击冷却、略微提升移速
// 以当前应用（登场）坦克的基础数值为基准
function getPlayerStats(levelIndex, tank) {
  const i = Math.min(levelIndex, LEVEL_COUNT - 1);
  const tier = Math.floor(i / 2); // 0(1-2关)、1(3-4关)、2(5-6关)、3(7-8关)、4(9-10关)、5(11关)
  const base = tank || { lives: CFG.player.lives, fireCooldown: CFG.player.fireCooldown, speed: CFG.player.speed };
  return {
    lives: base.lives,
    fireCooldown: Math.max(0.10, base.fireCooldown - 0.05 * tier),
    speed: Math.min(175, base.speed + 3 * tier),
  };
}
function getMission(levelIndex) {
  const i = Math.min(levelIndex, LEVEL_COUNT - 1);
  const total = buildEnemyQueue(i).length;
  const isBoss = i === LEVEL_COUNT - 1;
  const full = levelFullScore(i);
  return {
    objective: isBoss
      ? `击毁全部 ${total} 辆坦克（含首领），守住基地即获胜。`
      : `击毁全部 ${total} 辆敌军坦克，守住基地即获胜。`,
    fullScore: full,
    // 星级条件：换算成具体分数
    stars: [
      `★ 一星：得分 ≥ ${Math.round(full * 0.8)}（满分的 80%）`,
      `★★ 二星：得分 ≥ ${full}（满分）`,
      `★★★ 三星：剩余生命 ≥ 2`,
    ],
  };
}