// ===== 键盘输入（支持双人 + 通用键） =====
const Input = (() => {
  const keys = new Set();
  // 双人绑定：P1 = P1组, P2 = P2组
  const BINDS = {
    p1: { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD", fire: "Space", altFire: "KeyF" },
    p2: { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", fire: "Enter", altFire: "KeyJ" },
    // 通用
    pause: ["Escape", "KeyP"],
  };

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    onAnyKey();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());

  let anyKeyCallback = null;
  function onAnyKey() {
    if (anyKeyCallback) { anyKeyCallback(); anyKeyCallback = null; }
  }

  function isDown(code) { return keys.has(code); }
  function groupDown(g) {
    const b = BINDS[g];
    return {
      up: keys.has(b.up), down: keys.has(b.down),
      left: keys.has(b.left), right: keys.has(b.right),
      fire: keys.has(b.fire), altFire: keys.has(b.altFire),
    };
  }
  function pauseDown() { return BINDS.pause.some(c => keys.has(c)); }

  function clear() { keys.clear(); }
  function onceAnyKey(cb) { anyKeyCallback = cb; }
  function setBind(group, field, code) { BINDS[group][field] = code; }
  function getBind(group) { return { ...BINDS[group] }; }

  return { isDown, groupDown, pauseDown, clear, onceAnyKey, setBind, getBind, onAnyKey };
})();