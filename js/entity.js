// ===== 实体基类 =====
class Entity {
  constructor(x, y, w, h) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.dir = DIR.UP;
    this.hp = 1;
    this.alive = true;
  }
  centerX() { return this.x + this.w / 2; }
  centerY() { return this.y + this.h / 2; }
  rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  update(dt) {}
  render(ctx) {}
}