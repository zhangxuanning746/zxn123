// ===== 全局常量与配置 =====
const CFG = {
  cols: 26,
  rows: 26,
  cell: 16,
  canvas: { w: 416, h: 416 },

  // 玩家
  player: {
    speed: 130,          // px/s
    rotateSpeed: 180,
    fireCooldown: 0.28,  // s
    bulletSpeed: 260,
    maxPower: 3,
    lives: 3,
    burstGap: 0.09,  // 火力连发间隔（秒）
  },

  // 敌人基础（按类型覆盖）
  enemy: {
    speed: 60,
    bulletSpeed: 200,
    fireCooldown: 1.6,
    hp: 1,
  },

  powerup: { life: 10, dropRate: 0.18 },

  // ZXN Logo 位置与尺寸（见文档 6.1）
  zxn: {
    enabled: true,
    colStart: 5,
    rowStart: 1,
    letterW: 4,
    letterH: 4,
    gap: 2,
  },
};

// 地形类型
const T = {
  EMPTY: 0,
  BRICK: 1,
  STEEL: 2,
  GRASS: 3,
  WATER: 4,
  BASE: 5,
  LOGO: 6, // ZXN 钢墙
};

// 方向
const DIR = { UP: 0, RIGHT: 1, DOWN: 2, LEFT: 3 };
const DIR_VEC = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

// ZXN 字模（4x4，# 为钢墙格）
const ZXN_GLYPHS = {
  Z: ["####", "..##", ".##.", "####"],
  X: ["#..#", ".##.", ".##.", "#..#"],
  N: ["#..#", "##.#", "#.##", "#..#"],
};

function ZXNLetters() { return ZXN_GLYPHS; }