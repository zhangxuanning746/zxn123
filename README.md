# 坦克大战（网页小游戏）

基于 **Python(FastAPI) + HTML5 Canvas** 的坦克大战网页游戏。
含独立待机页、四种玩法模式、ZXN 主题钢墙 Logo、`lj.jpg` 地图背景、粒子特效与合成音效。

## 快速启动

```bash
pip install -r requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
# 浏览器打开 http://127.0.0.1:8000
```

## 玩法模式

| 模式 | 说明 |
| --- | --- |
| 单机关卡 | 保护基地、逐关推进、末关 Boss、星级评价 |
| 无尽生存 | 无限波次敌军，越战越强，比拼分数与存活 |
| 双人对战 | 同屏对战，率先 5 击杀获胜 |
| 双人合作 | 双人携手守基地，抵御无尽波次 |

## 操作

- 单人：`WASD` 移动 · `空格` 开火
- 双人 P1：`WASD` + `空格`；P2：`方向键` + `回车`
- 暂停：`Esc` 或 `P`

## 目录结构

- `backend/`: FastAPI 后端（静态托管 + 存档/榜单 API，数据存 `backend/data/*.json`）
- `frontend/`: 前端（`index.html` + `css/` + `js/`，游戏逻辑在 `js/` 下，模式在 `modes/`）
- `frontend/assets/lj.jpg`: 地图背景图
- `requirements.txt`: 依赖

## 说明

- 游戏逻辑在浏览器端用 Canvas 完成，后端仅做静态托管与存档/榜单。
- 地图经文本矩阵生成，`Z`/`X`/`N` 为不可破坏的霓虹钢墙 Logo。
- 所有音效由 Web Audio 程序化合成，无外部音频依赖。