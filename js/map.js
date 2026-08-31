// ===== 地图：解析文本矩阵、生成格、碰撞查询、ZXN Logo =====
const GameMap = (() => {
  let grid = [];   // 2D 数组 tile 类型
  let mapImage = null; // lj.jpg 背景

  // 文本字符 -> 地形
  const CHAR_MAP = {
    '.': T.EMPTY, '#': T.BRICK, 'B': T.STEEL, 'G': T.GRASS,
    '~': T.WATER, '@': T.BASE,
    'Z': T.LOGO, 'X': T.LOGO, 'N': T.LOGO,
  };

  function load(textMap) {
    const lines = textMap.map(s => s.trim()).filter(s => s.length);
    grid = [];
    for (let r = 0; r < CFG.rows; r++) {
      const row = [];
      for (let c = 0; c < CFG.cols; c++) {
        const ch = (lines[r] && lines[r][c]) || '.';
        row.push(CHAR_MAP[ch] ?? T.EMPTY);
      }
      grid.push(row);
    }
    if (CFG.zxn.enabled) placeLogo();
  }

  // 将 ZXN 字模盖到目标区域
  function placeLogo() {
    const z = CFG.zxn;
    const letters = ['Z', 'X', 'N'];
    let col = z.colStart;
    const row = z.rowStart;
    for (const L of letters) {
      const glyph = ZXN_GLYPHS[L];
      for (let r = 0; r < z.letterH; r++) {
        for (let c = 0; c < z.letterW; c++) {
          const gr = row + r, gc = col + c;
          if (gr >= 0 && gr < CFG.rows && gc >= 0 && gc < CFG.cols && glyph[r][c] === '#') {
            grid[gr][gc] = T.LOGO;
          }
        }
      }
      col += z.letterW + z.gap;
    }
  }

  function tileAt(col, row) {
    if (row < 0 || row >= CFG.rows || col < 0 || col >= CFG.cols) return T.EMPTY;
    return grid[row][col];
  }

  function isWalkable(col, row) {
    const t = tileAt(col, row);
    return t === T.EMPTY || t === T.GRASS;
  }

  // 实体矩形是否与障碍重叠（用于坦克移动）
  function solidOverlap(rect) {
    const c0 = Math.floor(rect.x / CFG.cell);
    const c1 = Math.floor((rect.x + rect.w - 1) / CFG.cell);
    const r0 = Math.floor(rect.y / CFG.cell);
    const r1 = Math.floor((rect.y + rect.h - 1) / CFG.cell);
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++)
        if (!isWalkable(c, r)) return true;
    return false;
  }

  // 子弹：返回 'hit'（阻挡并破坏可破坏）/ 'pass'（穿过）
  function bulletImpact(col, row) {
    const t = tileAt(col, row);
    if (t === T.BRICK) { grid[row][col] = T.EMPTY; return 'hit'; }
    if (t === T.STEEL) return 'hit';
    if (t === T.LOGO) return 'hit'; // ZXN 钢墙不可破坏
    if (t === T.BASE) return 'base'; // 基地被击中（调用方处理失败）
    return 'pass';
  }

  function damageTile(col, row) {
    const t = tileAt(col, row);
    if (t === T.BRICK) { grid[row][col] = T.EMPTY; return true; }
    return false;
  }

  // 背景图
  function setBackground(img) { mapImage = img; }
  function background() { return mapImage; }

  function render(ctx) {
    if (mapImage) {
      ctx.drawImage(mapImage, 0, 0, CFG.canvas.w, CFG.canvas.h);
    } else {
      ctx.fillStyle = '#0a0e18';
      ctx.fillRect(0, 0, CFG.canvas.w, CFG.canvas.h);
    }
    // 半透暗化，突出实体与地形
    ctx.fillStyle = 'rgba(6,8,15,0.35)';
    ctx.fillRect(0, 0, CFG.canvas.w, CFG.canvas.h);

    for (let r = 0; r < CFG.rows; r++) {
      for (let c = 0; c < CFG.cols; c++) {
        const t = grid[r][c];
        if (t === T.EMPTY || t === T.GRASS) continue; // 草由 renderGrassOverlay 处理
        // 水域也绘制在背景图之上（不再跳过）
        const x = c * CFG.cell, y = r * CFG.cell;
        drawTile(ctx, t, x, y);
      }
    }
  }

  function drawTile(ctx, t, x, y) {
    const s = CFG.cell;
    if (t === T.BRICK) {
      ctx.fillStyle = '#9a6b3f';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#6e4526';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + s, y + s);
      ctx.moveTo(x + s, y); ctx.lineTo(x, y + s);
      ctx.stroke();
    } else if (t === T.STEEL) {
      ctx.fillStyle = '#5b6472';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#3a4150';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
    } else if (t === T.LOGO) {
      // ZXN 霓虹钢墙 Logo
      ctx.fillStyle = '#0f2b33';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#34e0c5';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = '#34e0c5';
      ctx.shadowBlur = 6;
      ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      ctx.shadowBlur = 0;
    } else if (t === T.BASE) {
      ctx.fillStyle = '#1e8e7a';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#9bffea';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
    } else if (t === T.WATER) {
      // 水域：绘制在背景图上层
      ctx.fillStyle = '#12375e';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#3a8fd0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 2; i++) {
        const wy = y + 5 + i * 6;
        ctx.moveTo(x + 2, wy);
        ctx.lineTo(x + s - 2, wy);
      }
      ctx.stroke();
    }
  }

  function tileType(col, row) { return tileAt(col, row); }

  return {
    load, isWalkable, solidOverlap, bulletImpact, damageTile,
    setBackground, background, render, tileType, tileAt,
  };
})();