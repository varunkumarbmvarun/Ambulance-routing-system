// ═══════════════════════════════════════════════════
//  AMBULANCE ROUTING SYSTEM — Enhanced with Animation
//  Algorithm: Dijkstra's Shortest Path
// ═══════════════════════════════════════════════════

// ── Graph Data ───────────────────────────────────────
const NODES = {
  "Patient Home":     { x: 80,  y: 230, type: "source"   },
  "Junction A":       { x: 230, y: 100, type: "junction" },
  "Junction B":       { x: 230, y: 360, type: "junction" },
  "Junction C":       { x: 410, y: 185, type: "junction" },
  "Junction D":       { x: 410, y: 370, type: "junction" },
  "Junction E":       { x: 590, y: 90,  type: "junction" },
  "Junction F":       { x: 590, y: 295, type: "junction" },
  "City Hospital":    { x: 750, y: 175, type: "hospital" },
  "General Hospital": { x: 750, y: 375, type: "hospital" },
};

const EDGES = [
  ["Patient Home",    "Junction A",       4],
  ["Patient Home",    "Junction B",       6],
  ["Junction A",      "Junction C",       3],
  ["Junction A",      "Junction E",       8],
  ["Junction B",      "Junction C",       5],
  ["Junction B",      "Junction D",       4],
  ["Junction C",      "Junction E",       4],
  ["Junction C",      "Junction F",       6],
  ["Junction D",      "Junction F",       3],
  ["Junction E",      "City Hospital",    2],
  ["Junction F",      "City Hospital",    5],
  ["Junction F",      "General Hospital", 3],
  ["Junction D",      "General Hospital", 7],
];

// ── Build Adjacency List ─────────────────────────────
function buildGraph() {
  const graph = {};
  Object.keys(NODES).forEach(n => (graph[n] = []));
  EDGES.forEach(([u, v, w]) => {
    graph[u].push({ node: v, weight: w });
    graph[v].push({ node: u, weight: w });
  });
  return graph;
}
const GRAPH = buildGraph();

// ── Dijkstra's Algorithm ─────────────────────────────
/**
 * Returns { path, totalDist, distMap, prevMap }
 * distMap and prevMap are used to show the explanation table.
 */
function dijkstra(source, destination) {
  const names = Object.keys(GRAPH);
  const dist  = {};
  const prev  = {};
  const visited = new Set();
  names.forEach(n => { dist[n] = Infinity; prev[n] = null; });
  dist[source] = 0;

  const unvisited = new Set(names);

  while (unvisited.size > 0) {
    // Pick unvisited node with smallest dist
    let u = null;
    unvisited.forEach(n => { if (u === null || dist[n] < dist[u]) u = n; });

    if (dist[u] === Infinity || u === destination) break;
    unvisited.delete(u);
    visited.add(u);

    for (const { node: v, weight } of GRAPH[u]) {
      if (visited.has(v)) continue;
      const alt = dist[u] + weight;
      if (alt < dist[v]) { dist[v] = alt; prev[v] = u; }
    }
  }

  // Reconstruct path
  if (dist[destination] === Infinity) return { path: [], totalDist: Infinity, distMap: dist, prevMap: prev };
  const path = [];
  let cur = destination;
  while (cur !== null) { path.unshift(cur); cur = prev[cur]; }
  return { path, totalDist: dist[destination], distMap: dist, prevMap: prev };
}

// ── Canvas Setup ─────────────────────────────────────
const canvas = document.getElementById("routeCanvas");
const ctx    = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const NODE_R = 22;

// Animation state
let animId      = null;
let ambX        = 0, ambY = 0;
let currentPath = [];

// ── Drawing Helpers ──────────────────────────────────
function setGlow(color, blur = 12) {
  ctx.shadowColor = color;
  ctx.shadowBlur  = blur;
}
function clearGlow() { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; }

function drawRoad(u, v, weight, isPath, progress = 1) {
  const a = NODES[u], b = NODES[v];

  // Compute actual end point based on progress (for animated draw)
  const ex = a.x + (b.x - a.x) * progress;
  const ey = a.y + (b.y - a.y) * progress;

  // Road base (wide, semi-transparent)
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = isPath ? "transparent" : "rgba(30,58,138,0.25)";
  ctx.lineWidth   = 8;
  ctx.lineCap     = "round";
  ctx.setLineDash([]);
  ctx.stroke();

  // Road centre line
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = isPath ? "transparent" : "rgba(59,130,246,0.12)";
  ctx.lineWidth   = 2;
  ctx.setLineDash([6, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Shortest path glow line
  if (isPath) {
    // Outer glow
    setGlow("#f97316", 20);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = "rgba(249,115,22,0.35)";
    ctx.lineWidth   = 10;
    ctx.lineCap     = "round";
    ctx.stroke();
    // Core bright line
    setGlow("#fbbf24", 10);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth   = 4;
    ctx.stroke();
    clearGlow();
  }

  // Distance label at midpoint
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const label = `${weight}km`;
  ctx.font = "bold 10px Inter, sans-serif";
  const tw = ctx.measureText(label).width + 10;
  ctx.fillStyle = "#080d1a";
  ctx.fillRect(mx - tw / 2, my - 9, tw, 18);
  ctx.fillStyle = isPath ? "#f97316" : "#475569";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, mx, my);
}

function drawNode(name) {
  const { x, y, type } = NODES[name];
  const src = document.getElementById("source-select").value;
  const dst = document.getElementById("dest-select").value;

  const isSource = name === src;
  const isDest   = name === dst;
  const isOnPath = currentPath.includes(name);

  // Determine colors
  let coreColor = "#1e3a5f";
  let glowColor = "rgba(71,85,105,0.3)";
  if (isSource) { coreColor = "#7f1d1d"; glowColor = "rgba(239,68,68,0.6)"; }
  else if (isDest) { coreColor = "#14532d"; glowColor = "rgba(34,197,94,0.6)"; }
  else if (isOnPath) { coreColor = "#431407"; glowColor = "rgba(249,115,22,0.4)"; }
  else if (type === "hospital") { coreColor = "#052e16"; glowColor = "rgba(34,197,94,0.2)"; }

  // Outer glow ring
  setGlow(glowColor.replace("0.", "0."), 20);
  ctx.beginPath();
  ctx.arc(x, y, NODE_R + 4, 0, Math.PI * 2);
  ctx.fillStyle = glowColor;
  ctx.fill();
  clearGlow();

  // Node body gradient
  const grad = ctx.createRadialGradient(x - 6, y - 6, 2, x, y, NODE_R);
  const topC  = isSource ? "#ef4444" : isDest ? "#22c55e" : isOnPath ? "#f97316" : type === "hospital" ? "#16a34a" : "#334155";
  const botC  = isSource ? "#7f1d1d" : isDest ? "#14532d" : isOnPath ? "#431407" : type === "hospital" ? "#052e16" : "#0f172a";
  grad.addColorStop(0, topC);
  grad.addColorStop(1, botC);

  ctx.beginPath();
  ctx.arc(x, y, NODE_R, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = isSource ? "#ef4444" : isDest ? "#22c55e" : isOnPath ? "#f97316" : "#1e3a5f";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Icon
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const icon = isSource ? "🏠" : isDest ? "🏥" : type === "hospital" ? "🏥" : "⬡";
  ctx.fillText(icon, x, y);

  // Label below
  const short = name.replace("Junction ", "Jct ").replace(" Hospital", "\nHosp");
  ctx.font = "bold 10px Inter, sans-serif";
  ctx.fillStyle = isSource ? "#fca5a5" : isDest ? "#86efac" : isOnPath ? "#fdba74" : "#64748b";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const lines = short.split("\n");
  lines.forEach((line, i) => ctx.fillText(line, x, y + NODE_R + 4 + i * 13));
}

function drawAmbulance(x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Glow halo
  setGlow("#ef4444", 18);
  ctx.font = "20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🚑", 0, 0);
  clearGlow();
  ctx.restore();
}

function renderFrame(path, ambPosX = null, ambPosY = null, ambAngle = 0) {
  ctx.clearRect(0, 0, W, H);

  // Background
  ctx.fillStyle = "#080d1a";
  ctx.fillRect(0, 0, W, H);

  // Faint grid
  ctx.strokeStyle = "rgba(59,130,246,0.05)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Build path edge set
  const pathSet = new Set();
  for (let i = 0; i < path.length - 1; i++) {
    pathSet.add(`${path[i]}|${path[i+1]}`);
    pathSet.add(`${path[i+1]}|${path[i]}`);
  }

  // Draw non-path roads first
  EDGES.forEach(([u, v, w]) => {
    if (!pathSet.has(`${u}|${v}`)) drawRoad(u, v, w, false);
  });
  // Draw path roads on top
  EDGES.forEach(([u, v, w]) => {
    if (pathSet.has(`${u}|${v}`)) drawRoad(u, v, w, true);
  });

  // Draw nodes
  Object.keys(NODES).forEach(drawNode);

  // Draw ambulance if position is provided
  if (ambPosX !== null) drawAmbulance(ambPosX, ambPosY, ambAngle);
}

// ── Ambulance Animation ──────────────────────────────
function animateAmbulanceAlongPath(path) {
  if (animId) cancelAnimationFrame(animId);
  if (path.length < 2) return;

  // Build segment list: [{from, to, dist}, ...]
  const segments = [];
  let totalLength = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = NODES[path[i]], b = NODES[path[i+1]];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segments.push({ from: path[i], to: path[i+1], len });
    totalLength += len;
  }

  const SPEED = totalLength / 160; // pixels per frame — full path in ~160 frames
  let travelled = 0;

  function step() {
    travelled += SPEED;
    if (travelled > totalLength) { renderFrame(path); return; }

    // Find which segment we're on
    let acc = 0;
    for (const seg of segments) {
      if (travelled <= acc + seg.len) {
        const t = (travelled - acc) / seg.len;
        const a = NODES[seg.from], b = NODES[seg.to];
        const ax = a.x + (b.x - a.x) * t;
        const ay = a.y + (b.y - a.y) * t;
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        renderFrame(path, ax, ay, angle);
        break;
      }
      acc += seg.len;
    }

    animId = requestAnimationFrame(step);
  }

  step();
}

// ── Populate Dropdowns ───────────────────────────────
function populateDropdowns() {
  const srcSel  = document.getElementById("source-select");
  const dstSel  = document.getElementById("dest-select");

  const nonHosp = Object.entries(NODES).filter(([, v]) => v.type !== "hospital");
  const hosp    = Object.entries(NODES).filter(([, v]) => v.type === "hospital");

  nonHosp.forEach(([name]) => {
    const o = document.createElement("option");
    o.value = o.textContent = name;
    srcSel.appendChild(o);
  });
  hosp.forEach(([name]) => {
    const o = document.createElement("option");
    o.value = o.textContent = name;
    dstSel.appendChild(o);
  });

  srcSel.value = "Patient Home";
  dstSel.value = "City Hospital";
}

// ── Find Route Handler ───────────────────────────────
let lastDistMap = null, lastPrevMap = null;

function findRoute() {
  const src = document.getElementById("source-select").value;
  const dst = document.getElementById("dest-select").value;

  document.getElementById("result-panel").style.display  = "none";
  document.getElementById("no-path-panel").style.display = "none";

  if (src === dst) { alert("Source and destination must be different."); return; }

  const { path, totalDist, distMap, prevMap } = dijkstra(src, dst);

  lastDistMap = distMap;
  lastPrevMap = prevMap;
  currentPath = path;

  if (path.length === 0) {
    renderFrame([]);
    document.getElementById("no-path-panel").style.display = "flex";
    return;
  }

  // Render static frame first, then animate
  renderFrame(path);
  animateAmbulanceAlongPath(path);

  // ── Result panel ──
  const resultPanel = document.getElementById("result-panel");
  document.getElementById("result-distance-badge").textContent = `${totalDist} km`;
  document.getElementById("result-path").innerHTML =
    path.map((n, i) => {
      const col = i === 0 ? "#f87171" : i === path.length - 1 ? "#86efac" : "#e2e8f0";
      return `<span style="color:${col};font-weight:600">${n}</span>`;
    }).join(` <span style="color:#f97316;font-size:1.1rem">→</span> `);

  // Steps table
  const tbody = document.getElementById("steps-tbody");
  tbody.innerHTML = "";
  let cum = 0;
  path.forEach((node, i) => {
    if (i > 0) {
      const edge = EDGES.find(([u, v]) =>
        (u === path[i-1] && v === node) || (v === path[i-1] && u === node));
      cum += edge ? edge[2] : 0;
    }
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${node}${i === 0 ? ' <span style="color:#64748b;font-size:0.8em">(start)</span>' : i === path.length - 1 ? ' <span style="color:#64748b;font-size:0.8em">(end)</span>' : ""}</td>
      <td><strong style="color:${i === path.length-1 ? '#f97316' : 'inherit'}">${cum} km</strong></td>`;
    tbody.appendChild(tr);
  });

  resultPanel.style.display = "block";
  resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });

  // Update explanation dist table if open
  updateExpDistTable(distMap, prevMap);
}

// ── Explanation Toggle ───────────────────────────────
let expOpen = false;
function toggleExplanation() {
  expOpen = !expOpen;
  const panel   = document.getElementById("explanation-panel");
  const chevron = document.getElementById("explain-chevron");
  const btn     = document.getElementById("explain-btn");
  const btnText = document.getElementById("explain-btn-text");

  panel.classList.toggle("open", expOpen);
  chevron.classList.toggle("open", expOpen);
  btn.classList.toggle("open", expOpen);
  btnText.textContent = expOpen ? "Hide Algorithm Explanation" : "Show Algorithm Explanation";

  if (expOpen && lastDistMap) updateExpDistTable(lastDistMap, lastPrevMap);
}

function updateExpDistTable(distMap, prevMap) {
  const section = document.getElementById("exp-run-section");
  const tbody   = document.getElementById("exp-dist-tbody");
  if (!distMap) return;
  section.style.display = "block";
  tbody.innerHTML = "";
  Object.keys(NODES).forEach(name => {
    const d   = distMap[name];
    const via = prevMap[name];
    const tr  = document.createElement("tr");
    tr.innerHTML = `
      <td>${name}</td>
      <td>${d === Infinity ? "∞ (unreachable)" : d + " km"}</td>
      <td>${via ? via : "—"}</td>`;
    tbody.appendChild(tr);
  });
}

// ── Floating Particles ───────────────────────────────
function spawnParticles() {
  const container = document.getElementById("particles");
  for (let i = 0; i < 18; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const size  = Math.random() * 3 + 1;
    const left  = Math.random() * 100;
    const dur   = 7 + Math.random() * 8;
    const delay = Math.random() * 10;
    const colors = ["#3b82f6","#06b6d4","#f97316","#22c55e"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${left}%;
      background:${color};
      --dur:${dur}s; --delay:${delay}s;
    `;
    container.appendChild(p);
  }
}

// ── Init ─────────────────────────────────────────────
populateDropdowns();
spawnParticles();
renderFrame([]); // initial empty render