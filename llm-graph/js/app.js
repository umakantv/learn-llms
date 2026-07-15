/* LLM from Scratch — Interactive Concept Graph + Lessons & Quizzes */

(function () {
  "use strict";

  const data = window.GRAPH_DATA || (typeof GRAPH_DATA !== "undefined" ? GRAPH_DATA : null);
  if (!data) {
    console.error("GRAPH_DATA failed to load");
    document.body.innerHTML = "<pre style=\"color:#fff;padding:2rem\">Failed to load graph data. Serve via a local server: python3 -m http.server</pre>";
    return;
  }
  const lessons = window.LESSONS || (typeof LESSONS !== "undefined" ? LESSONS : {});
  if (!Object.keys(lessons).length) {
    console.warn("LESSONS empty or missing — lesson bodies will be limited");
  }
  const nodeMap = Object.fromEntries(data.nodes.map((n) => [n.id, n]));
  const catMap = data.categories;
  const path = data.learningPath || data.nodes.map((n) => n.id);
  const STORAGE_KEY = "llm-graph-progress-v1";

  // ── Progress ─────────────────────────────────────────
  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }
  function saveProgress(p) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch (err) {
      console.warn("Could not save learning progress:", err);
    }
  }
  let progress = loadProgress(); // { [id]: { score, total, passed, at }, _meta?: { lastId } }

  function isPassed(id) {
    if (!id || id === "_meta") return false;
    return !!(progress[id] && progress[id].passed);
  }
  function passedCount() {
    return path.filter((id) => isPassed(id)).length;
  }
  function firstUnpassed() {
    return path.find((id) => !isPassed(id)) || path[0];
  }
  function nextUnpassedAfter(id) {
    const start = pathIndex(id);
    for (let i = start + 1; i < path.length; i++) {
      if (!isPassed(path[i])) return path[i];
    }
    return path.find((pid) => !isPassed(pid)) || null;
  }
  function rememberLast(id) {
    if (!progress._meta || typeof progress._meta !== "object") progress._meta = {};
    progress._meta.lastId = id;
    saveProgress(progress);
  }
  function resumeTarget() {
    const lastId = progress._meta && progress._meta.lastId;
    // Resume last open lesson if it exists and is not passed yet
    if (lastId && nodeMap[lastId] && !isPassed(lastId)) return lastId;
    return firstUnpassed();
  }

  /** Primary CTA: start / continue / advance along the path */
  function continueLearning() {
    try {
      // Already in learn mode on a lesson:
      if (viewMode === "learn" && learnId) {
        if (isPassed(learnId)) {
          const nxt = nextUnpassedAfter(learnId) || firstUnpassed();
          openLearn(nxt);
          return;
        }
        // Same unpassed lesson already open → scroll to quiz (visible feedback)
        const quiz = document.getElementById("quiz-panel");
        if (quiz) {
          quiz.scrollIntoView({ behavior: "smooth", block: "start" });
          quiz.classList.add("quiz-pulse");
          setTimeout(() => quiz.classList.remove("quiz-pulse"), 1200);
        } else {
          openLearn(learnId);
        }
        return;
      }

      const target = resumeTarget();
      openLearn(target);
    } catch (err) {
      console.error("continueLearning failed:", err);
      // Last resort: force first lesson
      try {
        openLearn(path[0]);
      } catch (err2) {
        console.error("openLearn fallback failed:", err2);
        alert("Could not open the lesson. Check the browser console for errors.");
      }
    }
  }

  // ── State ────────────────────────────────────────────
  let selectedId = null;
  let hoveredId = null;
  let activeCategory = null;
  let activePipeline = null;
  let viewMode = "graph"; // graph | overview | index | learn
  let learnId = null;
  let quizState = null; // { answers: {}, submitted: bool }
  let searchQuery = "";
  let simNodes = [];
  let simLinks = [];
  let transform = { x: 0, y: 0, k: 1 };
  let dragging = null;
  let panning = null;
  let animId = null;
  let hintHidden = false;

  // ── DOM ──────────────────────────────────────────────
  const canvas = document.getElementById("graph-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  if (!canvas || !ctx) console.warn("Canvas unavailable — graph disabled, learn mode still works");
  const detailPanel = document.getElementById("detail-panel");
  const detailContent = document.getElementById("detail-content");
  const nodeListEl = document.getElementById("node-list");
  const categoryListEl = document.getElementById("category-list");
  const pipelineListEl = document.getElementById("pipeline-list");
  const searchInput = document.getElementById("search-input");
  const graphHint = document.getElementById("graph-hint");
  const graphLegend = document.getElementById("graph-legend");
  const overviewView = document.getElementById("overview-view");
  const indexView = document.getElementById("index-view");
  const learnView = document.getElementById("learn-view");
  const learnMain = document.getElementById("learn-main");
  const learnAside = document.getElementById("learn-aside");
  const tooltip = document.getElementById("tooltip");

  // ── Markdown ─────────────────────────────────────────
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function inlineFormat(s) {
    return s
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function renderMarkdownSafe(md) {
    if (!md) return "";
    let html = escapeHtml(md);
    html = html.replace(/```[\w]*\n([\s\S]*?)```/g, (_, code) => {
      return "<pre><code>" + code.replace(/^\n+|\n+$/g, "") + "</code></pre>";
    });
    html = html.replace(/(^(\|.+\|[ \t]*\n)+)/gm, (block) => {
      const rows = block.trim().split("\n");
      let out = "<table>";
      let sawSep = false;
      rows.forEach((row, ri) => {
        if (/^\|?\s*:?-{3,}/.test(row.replace(/\|/g, "x"))) {
          sawSep = true;
          return;
        }
        const cells = row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        const tag = !sawSep && ri === 0 ? "th" : "td";
        out += "<tr>" + cells.map((c) => `<${tag}>${inlineFormat(c)}</${tag}>`).join("") + "</tr>";
      });
      return out + "</table>";
    });
    html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/^## (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/(?:^[*+-] .+$\n?)+/gm, (block) => {
      const items = block.trim().split("\n").map((l) => "<li>" + inlineFormat(l.replace(/^[*+-] /, "")) + "</li>").join("");
      return "<ul>" + items + "</ul>";
    });
    html = html.replace(/(?:^\d+\. .+$\n?)+/gm, (block) => {
      const items = block.trim().split("\n").map((l) => "<li>" + inlineFormat(l.replace(/^\d+\. /, "")) + "</li>").join("");
      return "<ol>" + items + "</ol>";
    });
    return html.split(/\n{2,}/).map((para) => {
      const t = para.trim();
      if (!t) return "";
      if (/^<(h3|ul|ol|pre|table)/.test(t)) return t;
      return "<p>" + inlineFormat(t).replace(/\n/g, "<br>") + "</p>";
    }).join("\n");
  }

  // ── Force simulation (unchanged logic) ───────────────
  function initSimulation() {
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 600;
    const cats = Object.keys(catMap);
    const catAngle = {};
    cats.forEach((c, i) => { catAngle[c] = (i / cats.length) * Math.PI * 2 - Math.PI / 2; });

    simNodes = data.nodes.map((n) => {
      const angle = catAngle[n.category] + (Math.random() - 0.5) * 0.6;
      const radius = 180 + Math.random() * 80;
      return {
        ...n,
        x: w / 2 + Math.cos(angle) * radius + (Math.random() - 0.5) * 40,
        y: h / 2 + Math.sin(angle) * radius + (Math.random() - 0.5) * 40,
        vx: 0, vy: 0, r: 22,
      };
    });

    const idToSim = Object.fromEntries(simNodes.map((n) => [n.id, n]));
    simLinks = data.edges
      .filter((e) => idToSim[e.source] && idToSim[e.target])
      .map((e) => ({
        source: idToSim[e.source],
        target: idToSim[e.target],
        relation: e.relation,
        label: e.label,
      }));

    for (let i = 0; i < 120; i++) tick(0.9 - i * 0.005);
    centerGraph();
  }

  function tick(alpha = 0.3) {
    const n = simNodes.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = simNodes[i], b = simNodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const sameCat = a.category === b.category;
        const minDist = sameCat ? 70 : 100;
        if (dist < minDist * 2.5) {
          const force = ((minDist - dist) / dist) * alpha * (sameCat ? 0.6 : 1.2);
          a.vx -= dx * force; a.vy -= dy * force;
          b.vx += dx * force; b.vy += dy * force;
        }
      }
    }
    for (const link of simLinks) {
      const a = link.source, b = link.target;
      let dx = b.x - a.x, dy = b.y - a.y;
      let dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = ((dist - 140) / dist) * alpha * 0.15;
      a.vx += dx * force; a.vy += dy * force;
      b.vx -= dx * force; b.vy -= dy * force;
    }
    const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
    const cats = Object.keys(catMap);
    const catCenters = {};
    cats.forEach((c, i) => {
      const angle = (i / cats.length) * Math.PI * 2 - Math.PI / 2;
      catCenters[c] = { x: w / 2 + Math.cos(angle) * 200, y: h / 2 + Math.sin(angle) * 160 };
    });
    for (const node of simNodes) {
      const cc = catCenters[node.category];
      node.vx += (cc.x - node.x) * alpha * 0.02;
      node.vy += (cc.y - node.y) * alpha * 0.02;
      node.vx += (w / 2 - node.x) * alpha * 0.005;
      node.vy += (h / 2 - node.y) * alpha * 0.005;
      node.vx *= 0.6; node.vy *= 0.6;
      if (!node.fixed) { node.x += node.vx; node.y += node.vy; }
    }
  }

  function centerGraph() {
    if (!simNodes.length) return;
    const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of simNodes) {
      minX = Math.min(minX, n.x); maxX = Math.max(maxX, n.x);
      minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y);
    }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const bw = maxX - minX + 80, bh = maxY - minY + 80;
    const scale = Math.min(1.2, Math.min(w / bw, h / bh) * 0.9);
    transform.k = scale;
    transform.x = w / 2 - cx * scale;
    transform.y = h / 2 - cy * scale;
  }

  function resize() {
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function isHighlighted(node) {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        node.label.toLowerCase().includes(q) ||
        node.short.toLowerCase().includes(q) ||
        node.summary.toLowerCase().includes(q) ||
        (node.keyIdeas || []).some((k) => k.toLowerCase().includes(q))
      );
    }
    if (activeCategory && node.category !== activeCategory) return false;
    if (activePipeline) {
      const step = data.pipeline.find((p) => p.id === activePipeline);
      if (step && !step.nodes.includes(node.id)) {
        const neighbor = data.edges.some(
          (e) =>
            (e.source === node.id && step.nodes.includes(e.target)) ||
            (e.target === node.id && step.nodes.includes(e.source))
        );
        if (!neighbor) return false;
      }
    }
    return true;
  }

  function draw() {
    if (viewMode === "learn" || !ctx || !canvas) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(transform.x, transform.y);
    ctx.scale(transform.k, transform.k);

    for (const link of simLinks) {
      const a = link.source, b = link.target;
      const hl = isHighlighted(a) && isHighlighted(b);
      const connected = selectedId && (a.id === selectedId || b.id === selectedId);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      if (connected) { ctx.strokeStyle = "rgba(129, 140, 248, 0.7)"; ctx.lineWidth = 2; }
      else if (hl) { ctx.strokeStyle = "rgba(100, 116, 139, 0.35)"; ctx.lineWidth = 1; }
      else { ctx.strokeStyle = "rgba(100, 116, 139, 0.08)"; ctx.lineWidth = 1; }
      ctx.stroke();
    }

    for (const node of simNodes) {
      const hl = isHighlighted(node);
      const selected = node.id === selectedId;
      const hovered = node.id === hoveredId;
      const color = catMap[node.category]?.color || "#94a3b8";
      const r = selected ? 28 : hovered ? 26 : 22;
      const done = isPassed(node.id);

      if (selected || hovered) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 8, 0, Math.PI * 2);
        ctx.fillStyle = selected ? "rgba(129, 140, 248, 0.2)" : "rgba(148, 163, 184, 0.12)";
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fillStyle = hl ? color : "rgba(51, 65, 85, 0.5)";
      ctx.globalAlpha = hl ? 1 : 0.35;
      ctx.fill();
      ctx.globalAlpha = 1;

      if (done) {
        ctx.beginPath();
        ctx.arc(node.x + r * 0.65, node.y - r * 0.65, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#34d399";
        ctx.fill();
        ctx.strokeStyle = "#0b0f19";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (selected) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke(); }
      else if (hovered) { ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1.5; ctx.stroke(); }

      const label = node.short || node.label;
      ctx.font = `600 ${selected ? 11 : 10}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = hl ? "#0b0f19" : "rgba(15, 23, 42, 0.5)";
      if (label.length > 10) {
        const words = label.split(/[\s/]+/);
        if (words.length >= 2) {
          ctx.fillText(words[0], node.x, node.y - 5);
          ctx.fillText(words.slice(1).join(" "), node.x, node.y + 7);
        } else ctx.fillText(label, node.x, node.y);
      } else ctx.fillText(label, node.x, node.y);

      ctx.font = "500 10px Inter, system-ui, sans-serif";
      ctx.fillStyle = hl ? "rgba(226, 232, 240, 0.85)" : "rgba(148, 163, 184, 0.3)";
      ctx.fillText(node.label.length > 22 ? node.label.slice(0, 20) + "…" : node.label, node.x, node.y + r + 12);
    }
    ctx.restore();
  }

  function animate() {
    if (viewMode !== "learn") {
      tick(0.08);
      draw();
    }
    animId = requestAnimationFrame(animate);
  }

  function screenToWorld(sx, sy) {
    return { x: (sx - transform.x) / transform.k, y: (sy - transform.y) / transform.k };
  }

  function findNode(sx, sy) {
    const p = screenToWorld(sx, sy);
    let best = null, bestDist = Infinity;
    for (const node of simNodes) {
      const dx = node.x - p.x, dy = node.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < node.r + 6 && dist < bestDist) { best = node; bestDist = dist; }
    }
    return best;
  }

  function onPointerDown(e) {
    if (viewMode === "learn") return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const node = findNode(sx, sy);
    if (node) {
      dragging = { node }; node.fixed = true;
      selectNode(node.id); hideHint();
    } else {
      panning = { x: e.clientX, y: e.clientY, tx: transform.x, ty: transform.y };
    }
  }

  function onPointerMove(e) {
    if (viewMode === "learn") return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    if (dragging) {
      const p = screenToWorld(sx, sy);
      dragging.node.x = p.x; dragging.node.y = p.y;
      dragging.node.vx = 0; dragging.node.vy = 0;
      draw(); return;
    }
    if (panning) {
      transform.x = panning.tx + (e.clientX - panning.x);
      transform.y = panning.ty + (e.clientY - panning.y);
      draw(); return;
    }
    const node = findNode(sx, sy);
    if (node) {
      canvas.style.cursor = "pointer";
      if (hoveredId !== node.id) {
        hoveredId = node.id;
        showTooltip(e.clientX, e.clientY, node);
        draw();
      } else positionTooltip(e.clientX, e.clientY);
    } else {
      canvas.style.cursor = "grab";
      if (hoveredId) { hoveredId = null; hideTooltip(); draw(); }
    }
  }

  function onPointerUp() {
    if (dragging) { dragging.node.fixed = false; dragging = null; }
    panning = null;
  }

  function onWheel(e) {
    if (viewMode === "learn") return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    const newK = Math.min(3, Math.max(0.3, transform.k * factor));
    transform.x = sx - (sx - transform.x) * (newK / transform.k);
    transform.y = sy - (sy - transform.y) * (newK / transform.k);
    transform.k = newK;
    draw(); hideHint();
  }

  function showTooltip(x, y, node) {
    const cat = catMap[node.category];
    const mark = isPassed(node.id) ? " ✓" : "";
    tooltip.innerHTML = `<div class="tt-cat">${cat?.name || ""}</div><strong>${node.label}${mark}</strong>`;
    tooltip.classList.add("visible");
    positionTooltip(x, y);
  }
  function positionTooltip(x, y) {
    tooltip.style.left = x + 14 + "px";
    tooltip.style.top = y + 14 + "px";
  }
  function hideTooltip() { tooltip.classList.remove("visible"); }
  function hideHint() {
    if (!hintHidden) { hintHidden = true; graphHint.classList.add("hidden"); }
  }

  // ── Selection & detail ───────────────────────────────
  function selectNode(id) {
    selectedId = id;
    detailPanel.classList.remove("collapsed");
    renderDetail(id);
    highlightListItem(id);
    draw();
    if (viewMode === "overview" || viewMode === "index") setView("graph");
  }

  function renderEmptyDetail() {
    detailContent.style.display = "flex";
    detailContent.style.flexDirection = "column";
    detailContent.style.height = "100%";
    const pc = passedCount();
    detailContent.innerHTML = `
      <div class="empty-detail">
        <div class="icon">◎</div>
        <h3>Learn LLMs from scratch</h3>
        <p>Click a node for a summary, or open <strong>Learn</strong> for full lessons and quizzes (${pc} / ${path.length} quizzes passed).</p>
        <button class="btn btn-primary" id="empty-start-learn" type="button" data-action="continue-learn"
          style="margin-top:16px"
          onclick="window.LLMApp &amp;&amp; window.LLMApp.continueLearning(); return false;">Start learning →</button>
      </div>`;
  }

  function renderDetail(id) {
    const node = nodeMap[id];
    if (!node) return renderEmptyDetail();
    const cat = catMap[node.category];
    const lesson = lessons[id];
    const related = data.edges
      .filter((e) => e.source === id || e.target === id)
      .map((e) => {
        const otherId = e.source === id ? e.target : e.source;
        return { other: nodeMap[otherId], relation: e.label || e.relation };
      })
      .filter((r) => r.other);

    const sourcesHtml = (node.sources || [])
      .map((s) => `<a class="source-link" href="${s.url}" target="_blank" rel="noopener"><span class="part">Part ${s.part}</span>${escapeHtml(s.title)} ↗</a>`)
      .join("");
    const ideasHtml = (node.keyIdeas || []).map((k) => `<span class="key-idea">${escapeHtml(k)}</span>`).join("");
    const relatedHtml = related.map((r) =>
      `<button class="related-link" data-id="${r.other.id}">
        <span class="dot" style="background:${catMap[r.other.category]?.color}"></span>
        ${escapeHtml(r.other.label)}
        <span class="rel">${escapeHtml(r.relation)}</span>
      </button>`
    ).join("");

    const passed = isPassed(id);
    const quizInfo = progress[id]
      ? `Last quiz: ${progress[id].score}/${progress[id].total}${passed ? " · passed" : ""}`
      : (lesson?.quiz ? `${lesson.quiz.length} quiz questions` : "");

    detailContent.style.display = "flex";
    detailContent.style.flexDirection = "column";
    detailContent.style.height = "100%";
    detailContent.style.overflow = "hidden";
    detailContent.innerHTML = `
      <div class="detail-header">
        <div class="detail-category">
          <span class="dot" style="background:${cat?.color}"></span>
          ${cat?.name || ""}
          ${passed ? '<span class="progress-pill done" style="margin-left:8px">Passed</span>' : ""}
        </div>
        <h2>${escapeHtml(node.label)}</h2>
        <p class="detail-summary">${escapeHtml(node.summary)}</p>
        <button class="btn btn-primary start-learn-btn" id="detail-open-learn" type="button"
          onclick="window.LLMApp &amp;&amp; window.LLMApp.openLearn('${id}'); return false;">
          ${passed ? "Review lesson & quiz" : "Open full lesson & quiz"} →
        </button>
        ${quizInfo ? `<p style="margin-top:8px;font-size:0.75rem;color:var(--text-dim)">${quizInfo}</p>` : ""}
      </div>
      <div class="detail-body">
        ${ideasHtml ? `<div class="key-ideas">${ideasHtml}</div>` : ""}
        ${renderMarkdownSafe(node.content)}
        ${related.length ? `<div class="related-section"><h3>Connected concepts</h3><div class="related-links">${relatedHtml}</div></div>` : ""}
        ${sourcesHtml ? `<div class="sources-section"><h3>From the series</h3>${sourcesHtml}</div>` : ""}
      </div>`;

    detailContent.querySelectorAll(".related-link").forEach((btn) => {
      btn.addEventListener("click", () => selectNode(btn.dataset.id));
    });
  }

  // ── Learn mode ───────────────────────────────────────
  function openLearn(id) {
    if (!id || !nodeMap[id]) id = firstUnpassed() || path[0];
    if (!nodeMap[id]) {
      console.error("openLearn: no valid lesson id", id);
      return;
    }
    if (!learnView || !learnMain) {
      console.error("openLearn: learn view DOM missing");
      return;
    }
    const switched = learnId !== id || viewMode !== "learn";
    // Keep quiz answers if re-rendering the same lesson after submit; reset when switching
    if (switched) {
      quizState = { answers: {}, submitted: false };
    } else if (!quizState) {
      quizState = { answers: {}, submitted: false };
    }
    learnId = id;
    selectedId = id;
    rememberLast(id);
    setView("learn");
    renderLearn();
    // Ensure overlay is actually visible (fight cached CSS / canvas layers)
    if (learnView) {
      learnView.classList.add("visible", "is-open");
      learnView.style.display = "flex";
      learnView.style.zIndex = "5000";
    }
    document.body.classList.add("learn-open");
    if (switched && learnMain) learnMain.scrollTop = 0;
    updateProgressUI();
    highlightListItem(id);
    // Focus for accessibility + prove navigation happened
    learnMain?.focus?.();
    console.info("[LLMApp] opened lesson", id);
  }

  function pathIndex(id) {
    const i = path.indexOf(id);
    return i < 0 ? 0 : i;
  }

  function renderLearn() {
    const id = learnId;
    const node = nodeMap[id];
    const lesson = lessons[id] || { sections: [], objectives: [], takeaways: [], quiz: [], estMinutes: 5 };
    const cat = catMap[node.category];
    const idx = pathIndex(id);

    document.getElementById("learn-title").textContent = `${idx + 1}. ${node.label}`;
    document.getElementById("learn-est").textContent = `~${lesson.estMinutes || 5} min`;
    const pill = document.getElementById("learn-progress-pill");
    if (isPassed(id)) {
      pill.textContent = "Passed ✓";
      pill.classList.add("done");
    } else {
      pill.textContent = `Lesson ${idx + 1} / ${path.length}`;
      pill.classList.remove("done");
    }

    const sectionsHtml = (lesson.sections || []).map((s) => `
      <section class="lesson-section">
        <h2>${escapeHtml(s.title)}</h2>
        <div class="section-body">${renderMarkdownSafe(s.body)}</div>
      </section>`).join("");

    const objectivesHtml = (lesson.objectives || []).length
      ? `<div class="objectives-box"><h3>Learning objectives</h3><ul>${lesson.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul></div>`
      : "";

    const takeawaysHtml = (lesson.takeaways || []).length
      ? `<div class="takeaways-box"><h3>Key takeaways</h3><ul>${lesson.takeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul></div>`
      : "";

    const quiz = lesson.quiz || [];
    const letters = "ABCD";
    let quizHtml = "";
    if (quiz.length) {
      const questions = quiz.map((item, qi) => {
        const chosen = quizState.answers[qi];
        const show = quizState.submitted;
        const choices = item.choices.map((c, ci) => {
          let cls = "quiz-choice";
          if (!show && chosen === ci) cls += " selected";
          if (show && ci === item.answer) cls += " correct";
          if (show && chosen === ci && ci !== item.answer) cls += " wrong";
          return `<button type="button" class="${cls}" data-q="${qi}" data-c="${ci}" ${show ? "disabled" : ""}>
            <span class="letter">${letters[ci] || ci + 1}</span>
            <span>${escapeHtml(c)}</span>
          </button>`;
        }).join("");
        const explainCls = show ? "quiz-explain visible" : "quiz-explain";
        const explainText = show
          ? (chosen === item.answer
              ? `✓ Correct. ${item.explain || ""}`
              : `✗ Not quite. ${item.explain || ""} The answer is <strong>${letters[item.answer]}</strong>.`)
          : "";
        return `<div class="quiz-question" data-qi="${qi}">
          <div class="q-num">Question ${qi + 1} of ${quiz.length}</div>
          <div class="q-text">${escapeHtml(item.q)}</div>
          <div class="quiz-choices">${choices}</div>
          <div class="${explainCls}">${explainText}</div>
        </div>`;
      }).join("");

      let scoreHtml = "";
      if (quizState.submitted) {
        const total = quiz.length;
        let score = 0;
        quiz.forEach((item, qi) => { if (quizState.answers[qi] === item.answer) score++; });
        const pass = score >= Math.ceil((total * 2) / 3);
        scoreHtml = `<div class="quiz-score visible ${pass ? "pass" : "fail"}">
          <h3>${pass ? "Lesson passed!" : "Keep going"} — ${score} / ${total}</h3>
          <p>${pass
            ? "Nice work. Progress is saved in this browser. Move to the next lesson when ready."
            : "You need at least two-thirds correct to pass. Review the explanations, then retry."}</p>
        </div>`;
      }

      const allAnswered = quiz.every((_, qi) => quizState.answers[qi] !== undefined);
      quizHtml = `
        <div class="quiz-panel" id="quiz-panel">
          <h2>Quiz</h2>
          <p class="quiz-intro">Check your understanding. Pass with ≥ ${Math.ceil((quiz.length * 2) / 3)} / ${quiz.length} correct. Progress saves locally.</p>
          ${scoreHtml}
          ${questions}
          <div class="quiz-actions">
            ${!quizState.submitted
              ? `<button class="btn btn-primary" id="btn-submit-quiz" type="button" ${allAnswered ? "" : "disabled"}>Submit quiz</button>
                 <button class="btn" id="btn-clear-quiz" type="button">Clear answers</button>`
              : `<button class="btn btn-primary" id="btn-retry-quiz" type="button">Retry quiz</button>
                 <button class="btn" id="btn-next-after-quiz" type="button">Next lesson →</button>`}
          </div>
        </div>`;
    }

    // Also include the shorter concept content as intro if useful
    learnMain.innerHTML = `
      <div class="lesson-cat"><span class="dot" style="background:${cat?.color};width:8px;height:8px;border-radius:50%;display:inline-block"></span> ${cat?.name || ""}</div>
      <h1>${escapeHtml(node.label)}</h1>
      <p class="lesson-summary">${escapeHtml(node.summary)}</p>
      ${objectivesHtml}
      ${sectionsHtml}
      ${takeawaysHtml}
      ${ideasHtmlBlock(node)}
      ${quizHtml}
      <div class="learn-nav">
        <button class="btn" id="learn-footer-prev" type="button" ${idx <= 0 ? "disabled" : ""}>← Previous lesson</button>
        <button class="btn btn-primary" id="learn-footer-next" type="button">${idx >= path.length - 1 ? "Finish path" : "Next lesson →"}</button>
      </div>`;

    // aside path
    const pct = Math.round((passedCount() / path.length) * 100);
    learnAside.innerHTML = `
      <div class="overall-progress">
        <div class="label">${passedCount()} / ${path.length} lessons passed (${pct}%)</div>
        <div class="bar"><span style="width:${pct}%"></span></div>
      </div>
      <h3>Learning path</h3>
      <ul class="learn-path-list">
        ${path.map((pid, i) => {
          const n = nodeMap[pid];
          const cls = [
            "learn-path-item",
            pid === id ? "current" : "",
            isPassed(pid) ? "done" : "",
          ].filter(Boolean).join(" ");
          return `<li class="${cls}" data-id="${pid}">
            <span class="status">${isPassed(pid) ? "✓" : ""}</span>
            <span class="idx">${i + 1}</span>
            <span>${escapeHtml(n.short || n.label)}</span>
          </li>`;
        }).join("")}
      </ul>
      <h3>Series sources</h3>
      <div class="sources-mini">
        ${(node.sources || []).map((s) =>
          `<a href="${s.url}" target="_blank" rel="noopener">Part ${escapeHtml(String(s.part))}: ${escapeHtml(s.title)}</a>`
        ).join("") || "<span style='font-size:0.78rem;color:var(--text-dim)'>See series index</span>"}
      </div>`;

    wireLearnEvents(quiz);
  }

  function ideasHtmlBlock(node) {
    if (!node.keyIdeas || !node.keyIdeas.length) return "";
    return `<div class="key-ideas" style="margin-bottom:20px">${node.keyIdeas.map((k) => `<span class="key-idea">${escapeHtml(k)}</span>`).join("")}</div>`;
  }

  function wireLearnEvents(quiz) {
    learnMain.querySelectorAll(".quiz-choice").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (quizState.submitted) return;
        const qi = +btn.dataset.q;
        const ci = +btn.dataset.c;
        quizState.answers[qi] = ci;
        // Update selection UI without full re-render jump
        const qEl = learnMain.querySelector(`.quiz-question[data-qi="${qi}"]`);
        if (qEl) {
          qEl.querySelectorAll(".quiz-choice").forEach((b) => {
            b.classList.toggle("selected", +b.dataset.c === ci);
          });
        }
        const submit = document.getElementById("btn-submit-quiz");
        if (submit && quiz.every((_, i) => quizState.answers[i] !== undefined)) {
          submit.disabled = false;
        }
      });
    });

    document.getElementById("btn-submit-quiz")?.addEventListener("click", () => {
      if (!quiz.length) return;
      if (!quiz.every((_, qi) => quizState.answers[qi] !== undefined)) return;
      quizState.submitted = true;
      let score = 0;
      quiz.forEach((item, qi) => { if (quizState.answers[qi] === item.answer) score++; });
      const total = quiz.length;
      const passed = score >= Math.ceil((total * 2) / 3);
      progress[learnId] = { score, total, passed, at: Date.now() };
      saveProgress(progress);
      renderLearn();
      updateProgressUI();
      buildNodeList();
      document.getElementById("quiz-panel")?.scrollIntoView({ block: "start", behavior: "smooth" });
    });

    document.getElementById("btn-clear-quiz")?.addEventListener("click", () => {
      quizState = { answers: {}, submitted: false };
      renderLearn();
    });

    document.getElementById("btn-retry-quiz")?.addEventListener("click", () => {
      quizState = { answers: {}, submitted: false };
      renderLearn();
      document.getElementById("quiz-panel")?.scrollIntoView({ block: "start" });
    });

    document.getElementById("btn-next-after-quiz")?.addEventListener("click", () => goLearnDelta(1));
    document.getElementById("learn-footer-prev")?.addEventListener("click", () => goLearnDelta(-1));
    document.getElementById("learn-footer-next")?.addEventListener("click", () => {
      const idx = pathIndex(learnId);
      if (idx >= path.length - 1) setView("graph");
      else goLearnDelta(1);
    });

    learnAside.querySelectorAll(".learn-path-item").forEach((el) => {
      el.addEventListener("click", () => openLearn(el.dataset.id));
    });
  }

  function goLearnDelta(d) {
    const idx = pathIndex(learnId) + d;
    if (idx < 0 || idx >= path.length) return;
    openLearn(path[idx]);
  }

  function updateProgressUI() {
    const n = passedCount();
    const pct = Math.round((n / path.length) * 100);
    const label = document.getElementById("sidebar-progress-label");
    const bar = document.getElementById("sidebar-progress-bar");
    if (label) label.textContent = `${n} / ${path.length} lessons passed`;
    if (bar) bar.style.width = pct + "%";
    const labelFor = () => {
      if (viewMode === "learn" && learnId && !isPassed(learnId)) return "Go to quiz ↓";
      if (viewMode === "learn" && learnId && isPassed(learnId)) return "Next lesson →";
      if (n === 0) return "Start learning →";
      if (n >= path.length) return "Review lessons →";
      return "Continue learning →";
    };
    const text = labelFor();
    const cont = document.getElementById("btn-continue-learn");
    if (cont) cont.textContent = text;
    const fab = document.getElementById("fab-learn");
    if (fab) fab.textContent = text;
  }

  // ── Sidebar ──────────────────────────────────────────
  function buildSidebar() {
    const counts = {};
    data.nodes.forEach((n) => { counts[n.category] = (counts[n.category] || 0) + 1; });

    categoryListEl.innerHTML =
      `<li class="category-item active" data-cat=""><span class="cat-dot" style="background:#e2e8f0"></span>All concepts<span class="cat-count">${data.nodes.length}</span></li>` +
      Object.values(catMap).sort((a, b) => a.order - b.order).map((c) =>
        `<li class="category-item" data-cat="${c.id}">
          <span class="cat-dot" style="background:${c.color}"></span>${c.name}
          <span class="cat-count">${counts[c.id] || 0}</span>
        </li>`
      ).join("");

    categoryListEl.querySelectorAll(".category-item").forEach((el) => {
      el.addEventListener("click", () => {
        activeCategory = el.dataset.cat || null;
        activePipeline = null;
        categoryListEl.querySelectorAll(".category-item").forEach((x) => x.classList.remove("active"));
        pipelineListEl.querySelectorAll(".pipeline-item").forEach((x) => x.classList.remove("active"));
        el.classList.add("active");
        buildNodeList(); draw();
      });
    });

    pipelineListEl.innerHTML = data.pipeline.map((p) =>
      `<li class="pipeline-item" data-pipe="${p.id}">${p.label}</li>`
    ).join("");

    pipelineListEl.querySelectorAll(".pipeline-item").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.dataset.pipe;
        activePipeline = activePipeline === id ? null : id;
        activeCategory = null;
        pipelineListEl.querySelectorAll(".pipeline-item").forEach((x) => x.classList.remove("active"));
        categoryListEl.querySelectorAll(".category-item").forEach((x) => x.classList.remove("active"));
        if (activePipeline) el.classList.add("active");
        else categoryListEl.querySelector('[data-cat=""]')?.classList.add("active");
        buildNodeList(); draw();
      });
    });

    buildNodeList();
    buildLegend();
    updateProgressUI();
  }

  function buildNodeList() {
    let nodes = [...data.nodes];
    if (activeCategory) nodes = nodes.filter((n) => n.category === activeCategory);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      nodes = nodes.filter((n) =>
        n.label.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        (n.keyIdeas || []).some((k) => k.toLowerCase().includes(q))
      );
    }
    const order = Object.fromEntries(path.map((id, i) => [id, i]));
    nodes.sort((a, b) => (order[a.id] ?? 99) - (order[b.id] ?? 99));

    nodeListEl.innerHTML = nodes.map((n) =>
      `<li class="node-list-item${n.id === selectedId ? " selected" : ""}${isPassed(n.id) ? " done" : ""}" data-id="${n.id}">
        <span class="dot" style="background:${catMap[n.category]?.color}"></span>
        ${escapeHtml(n.label)}
        <span class="prog">✓</span>
      </li>`
    ).join("");

    nodeListEl.querySelectorAll(".node-list-item").forEach((el) => {
      el.addEventListener("click", () => {
        if (viewMode === "learn") openLearn(el.dataset.id);
        else selectNode(el.dataset.id);
      });
      el.addEventListener("dblclick", () => openLearn(el.dataset.id));
    });
  }

  function highlightListItem(id) {
    nodeListEl.querySelectorAll(".node-list-item").forEach((el) => {
      el.classList.toggle("selected", el.dataset.id === id);
    });
  }

  function buildLegend() {
    graphLegend.innerHTML = Object.values(catMap).sort((a, b) => a.order - b.order)
      .map((c) => `<span class="legend-chip"><span class="dot" style="background:${c.color}"></span>${c.name}</span>`)
      .join("");
  }

  // ── Views ────────────────────────────────────────────
  function setView(mode) {
    viewMode = mode;
    overviewView?.classList.toggle("visible", mode === "overview");
    indexView?.classList.toggle("visible", mode === "index");

    const learning = mode === "learn";
    if (learnView) {
      learnView.classList.toggle("visible", learning);
      learnView.classList.toggle("is-open", learning);
      learnView.setAttribute("aria-hidden", learning ? "false" : "true");
      learnView.style.display = learning ? "flex" : "none";
    }
    document.body.classList.toggle("learn-open", learning);

    document.getElementById("btn-graph")?.classList.toggle("active", mode === "graph");
    document.getElementById("btn-learn")?.classList.toggle("active", mode === "learn");
    document.getElementById("btn-overview")?.classList.toggle("active", mode === "overview");
    document.getElementById("btn-index")?.classList.toggle("active", mode === "index");

    if (learning) {
      detailPanel?.classList.add("collapsed");
    } else if (selectedId) {
      detailPanel?.classList.remove("collapsed");
    }

    if (!learning && ctx) draw();
    updateProgressUI();
  }

  function closeLearn() {
    setView("graph");
    if (learnId) selectNode(learnId);
  }

  function buildOverview() {
    const steps = [
      { n: "1", title: "Text becomes tokens", body: "Raw text is split into subword units (BPE) and mapped to integer IDs from a fixed vocabulary (~50k for GPT-2).", tags: ["tokenization"] },
      { n: "2", title: "Token + position embeddings", body: "Each token ID becomes a dense vector. A position embedding is added so the model knows order.", tags: ["embeddings", "position-embeddings"] },
      { n: "3", title: "Stacked transformer blocks", body: "Each block: LayerNorm → multi-head causal attention → residual, then LayerNorm → FFN → residual. Attention gathers; FFN thinks.", tags: ["transformer-block", "multi-head", "feed-forward", "layer-norm", "residuals", "causal-attention", "qkv"] },
      { n: "4", title: "Context vectors → logits", body: "A linear head projects hidden states into vocabulary space. Softmax → next-token probabilities.", tags: ["logits"] },
      { n: "5", title: "Train with cross-entropy", body: "Loss = −log(p_correct). Backprop updates weights. LR schedules, decay, clipping stabilize training.", tags: ["cross-entropy", "perplexity", "gradient-descent", "learning-rate", "grad-clip"] },
      { n: "6", title: "Fine-tune for usefulness", body: "Base models continue text. Classification or instruction SFT makes them task-capable assistants.", tags: ["base-training", "instruction-ft", "classification-ft"] },
    ];
    overviewView.innerHTML = `
      <h2>How an LLM works — end to end</h2>
      <p class="lead">Work through the <strong>Learn</strong> path for full lessons and quizzes on every piece. This overview is the map.</p>
      <div class="arch-flow">
        ${steps.map((s) => `
          <div class="arch-step">
            <div class="arch-num">${s.n}</div>
            <div class="arch-card" data-first="${s.tags[0]}">
              <h3>${s.title}</h3>
              <p>${s.body}</p>
              <div class="tags">${s.tags.map((t) => {
                const n = nodeMap[t];
                return n ? `<span class="tag" data-id="${t}">${escapeHtml(n.short || n.label)}</span>` : "";
              }).join("")}</div>
            </div>
          </div>`).join("")}
      </div>
      <div class="series-note">
        <strong>Source:</strong>
        <a href="${data.meta.sourceUrl}" target="_blank" rel="noopener">${data.meta.source}</a>
        — ${data.nodes.length} lessons · ${Object.values(lessons).reduce((s, l) => s + (l.quiz?.length || 0), 0)} quiz questions.
        Original posts <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.
      </div>`;
    overviewView.querySelectorAll(".tag").forEach((el) => {
      el.addEventListener("click", (e) => { e.stopPropagation(); openLearn(el.dataset.id); });
    });
    overviewView.querySelectorAll(".arch-card").forEach((el) => {
      el.addEventListener("click", () => { if (el.dataset.first) openLearn(el.dataset.first); });
    });
  }

  function buildIndex() {
    const byCat = {};
    Object.values(catMap).forEach((c) => (byCat[c.id] = []));
    data.nodes.forEach((n) => byCat[n.category]?.push(n));
    indexView.innerHTML = `
      <h2>Concept index</h2>
      <p class="lead">All ${data.nodes.length} lessons. Click to open the full lesson and quiz.</p>
      ${Object.values(catMap).sort((a, b) => a.order - b.order).map((c) => `
        <div class="index-category">
          <h3><span class="cat-dot" style="background:${c.color};display:inline-block;width:10px;height:10px;border-radius:50%"></span> ${c.name}</h3>
          <div class="index-grid">
            ${(byCat[c.id] || []).map((n) => `
              <div class="index-card" data-id="${n.id}">
                <h4>${escapeHtml(n.label)} ${isPassed(n.id) ? "✓" : ""}</h4>
                <p>${escapeHtml(n.summary)}</p>
              </div>`).join("")}
          </div>
        </div>`).join("")}`;
    indexView.querySelectorAll(".index-card").forEach((el) => {
      el.addEventListener("click", () => openLearn(el.dataset.id));
    });
  }

  // ── Events ───────────────────────────────────────────
  function bindUiEvents() {
    searchInput?.addEventListener("input", () => {
      searchQuery = searchInput.value.trim();
      buildNodeList();
      draw();
    });

    document.getElementById("btn-graph")?.addEventListener("click", () => {
      setView("graph");
      updateProgressUI();
    });
    document.getElementById("btn-learn")?.addEventListener("click", () => continueLearning());
    document.getElementById("btn-overview")?.addEventListener("click", () => setView("overview"));
    document.getElementById("btn-index")?.addEventListener("click", () => {
      buildIndex();
      setView("index");
    });
    document.getElementById("btn-reset")?.addEventListener("click", () => {
      centerGraph();
      draw();
    });

    // Continue / Start learning — event delegation (survives re-renders)
    document.addEventListener("click", (e) => {
      const t = e.target && e.target.closest && e.target.closest("#btn-continue-learn, #empty-start-learn, [data-action='continue-learn']");
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      continueLearning();
    });

    document.getElementById("btn-learn-back")?.addEventListener("click", () => {
      setView("graph");
      updateProgressUI();
      if (learnId) selectNode(learnId);
    });
    document.getElementById("btn-learn-prev")?.addEventListener("click", () => goLearnDelta(-1));
    document.getElementById("btn-learn-next")?.addEventListener("click", () => goLearnDelta(1));

    canvas?.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas?.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", resize);
  }

  function init() {
    // Reload progress in case another tab updated it
    progress = loadProgress();
    bindUiEvents();
    buildSidebar();
    buildOverview();
    buildIndex();
    renderEmptyDetail();
    initSimulation();
    resize();
    animate();
    updateProgressUI();

    const params = new URLSearchParams(location.search);
    const concept = params.get("concept");
    const learn = params.get("learn");
    if (learn && nodeMap[learn]) openLearn(learn);
    else if (params.get("mode") === "learn") continueLearning();
    else if (concept && nodeMap[concept]) {
      if (params.get("mode") === "learn") openLearn(concept);
      else selectNode(concept);
    }
  }

  // Public API for inline onclick handlers + debugging
  window.LLMApp = {
    continueLearning,
    openLearn: (id) => openLearn(id || resumeTarget()),
    closeLearn,
    prevLesson: () => goLearnDelta(-1),
    nextLesson: () => goLearnDelta(1),
    getState: () => ({ viewMode, learnId, progress: { ...progress }, path: path.slice() }),
  };
  // Back-compat aliases
  window.continueLearning = continueLearning;
  window.openLearn = (id) => openLearn(id || resumeTarget());

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
