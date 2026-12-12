/** Canvas renderer with optional vision dimming and belief heat map. */

const ROLE_STYLE = {
  zombie: { fill: "#2f8f3a", letter: "Z", text: "#ffffff" },
  human: { fill: "#1d4e89", letter: "H", text: "#ffffff" },
  healer: { fill: "#ffffff", letter: "+", text: "#c62828" },
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} mapInfo
 * @param {object} state
 * @param {object} [opts]
 */
export function drawBoard(canvas, mapInfo, state, opts = {}) {
  if (!canvas || !mapInfo || !state) return;
  const {
    selectedId = null,
    visibleCells = null,
    beliefCells = null,
    anim = null,
  } = opts;

  const ctx = canvas.getContext("2d");
  const cols = mapInfo.width;
  const rows = mapInfo.height;
  const parent = canvas.parentElement;
  const maxW = parent ? parent.clientWidth - 16 : 640;
  const maxH = Math.min(560, window.innerHeight * 0.55);
  const cell = Math.max(10, Math.floor(Math.min(maxW / cols, maxH / rows)));
  const width = cell * cols;
  const height = cell * rows;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.clearRect(0, 0, width, height);

  const visibleSet = visibleCells
    ? new Set(visibleCells.map(([x, y]) => `${x},${y}`))
    : null;
  const beliefMap = new Map();
  if (beliefCells) {
    for (const [x, y, p] of beliefCells) beliefMap.set(`${x},${y}`, p);
  }

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const tile = mapInfo.cells[y][x];
      const key = `${x},${y}`;
      if (tile.wall) {
        ctx.fillStyle = "#2c2c2c";
        ctx.fillRect(x * cell, y * cell, cell, cell);
      } else {
        const shade = Math.min(0.35, (tile.cost - 1) * 0.1);
        const base = 236 - shade * 70;
        ctx.fillStyle = `rgb(${base}, ${base}, ${base})`;
        ctx.fillRect(x * cell, y * cell, cell, cell);
        if (tile.cost > 1) {
          ctx.fillStyle = "#5a5a5a";
          ctx.font = `${Math.max(8, cell * 0.32)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(tile.cost), x * cell + cell / 2, y * cell + cell / 2);
        }
        if (beliefMap.has(key)) {
          const p = beliefMap.get(key);
          ctx.fillStyle = `rgba(220, 40, 40, ${Math.min(0.55, p * 0.8)})`;
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
        if (visibleSet && !visibleSet.has(key)) {
          ctx.fillStyle = "rgba(8,10,16,0.55)";
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }
  }

  for (const agent of state.agents || []) {
    const style = ROLE_STYLE[agent.role] || ROLE_STYLE.human;
    const cx = agent.x * cell + cell / 2;
    const cy = agent.y * cell + cell / 2;
    const r = cell * 0.36;
    let fill = style.fill;
    if (anim && anim.id === agent.id) {
      fill = anim.kind === "infect" ? "#2f8f3a" : "#1d4e89";
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (selectedId === agent.id) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1a1a1a";
    } else {
      ctx.lineWidth = 1;
      ctx.strokeStyle = agent.role === "healer" ? "#9a9a9a" : "#1a1a1a";
    }
    ctx.stroke();
    ctx.fillStyle = style.text || "#ffffff";
    ctx.font = `600 ${Math.max(10, cell * 0.28)}px "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = agent.role === "healer" ? "+" : `${style.letter}${agent.id}`;
    ctx.fillText(label, cx, cy);

    if (agent.role === "healer") {
      const barW = cell * 0.7;
      const barH = Math.max(3, cell * 0.08);
      const bx = cx - barW / 2;
      const by = cy + r + 2;
      ctx.fillStyle = "#333";
      ctx.fillRect(bx, by, barW, barH);
      if (agent.cooldown > 0) {
        ctx.fillStyle = "#e35d6a";
        ctx.fillRect(bx, by, barW * Math.min(1, agent.cooldown / 5), barH);
      } else {
        ctx.fillStyle = "#1d4e89";
        ctx.fillRect(bx, by, barW, barH);
      }
    }
  }
}

/**
 * Hit-test agent under canvas click.
 * @param {MouseEvent} event
 * @param {HTMLCanvasElement} canvas
 * @param {object} mapInfo
 * @param {object} state
 */
export function agentAtEvent(event, canvas, mapInfo, state) {
  if (!mapInfo || !state) return null;
  const rect = canvas.getBoundingClientRect();
  const cell = canvas.width / mapInfo.width;
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * mapInfo.width);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * mapInfo.height);
  return state.agents.find((a) => a.x === x && a.y === y) || null;
}
