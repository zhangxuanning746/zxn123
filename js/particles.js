// ===== 粒子特效系统 =====
const Particles = (() => {
  let pool = [];
  const quality = { high: 40, medium: 22, low: 10 };

  function burst(x, y, color, count, opts = {}) {
    count = Math.floor((count || 14) * (quality[Settings.get('particle')] / quality.high));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Physics.rand(40, 180);
      pool.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: Physics.rand(0.3, 0.7),
        maxLife: 0.7,
        size: Physics.rand(1.5, 4),
        color: color || '#ffdd55',
        gravity: opts.gravity ?? 60,
      });
    }
    if (pool.length > 400) pool = pool.slice(-400);
  }

  function explosion(x, y, big) {
    burst(x, y, '#ffdf5e', big ? 30 : 16);
    burst(x, y, '#ff6b35', big ? 22 : 12);
    burst(x, y, '#8899aa', big ? 14 : 8);
  }

  function smoke(x, y, count) {
    for (let i = 0; i < (count || 6); i++) {
      pool.push({
        x: x + Physics.rand(-6, 6), y: y + Physics.rand(-6, 6),
        vx: Physics.rand(-10, 10), vy: Physics.rand(-30, -6),
        life: Physics.rand(0.5, 1.0), maxLife: 1.0,
        size: Physics.rand(8, 14), color: 'rgba(120,130,150,0.5)',
        gravity: -20, shrink: 0.02,
      });
    }
  }

  function update(dt) {
    for (let i = pool.length - 1; i >= 0; i--) {
      const p = pool[i];
      p.life -= dt;
      if (p.life <= 0) { pool.splice(i, 1); continue; }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function render(ctx) {
    for (const p of pool) {
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      const s = p.shrink ? Math.max(0.3, p.size * a) : p.size;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }

  return { burst, explosion, smoke, update, render, clear: () => pool = [] };
})();