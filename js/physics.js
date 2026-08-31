// ===== 碰撞与数学工具 =====
const Physics = {
  rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },
  pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  },
  // 将实体按 dir 移动，返回是否发生碰撞（不实际回退）
  moveWithCollision(ent, dx, dy, obstacles) {
    const nx = ent.x + dx;
    const ny = ent.y + dy;
    const test = { x: nx, y: ny, w: ent.w, h: ent.h };
    for (const o of obstacles) {
      if (this.rectsOverlap(test, o)) return false;
    }
    // 边界
    if (nx < 0 || ny < 0 || nx + ent.w > CFG.canvas.w || ny + ent.h > CFG.canvas.h) return false;
    ent.x = nx;
    ent.y = ny;
    return true;
  },
  clamp(v, min, max) { return Math.max(min, Math.min(max, v)); },
  dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); },
  rand(min, max) { return min + Math.random() * (max - min); },
  randInt(min, max) { return Math.floor(this.rand(min, max + 1)); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
};