/* =========================================================================
   AutoJianli · 高自由度简历工作台核心引擎
   1. 全层级显隐开关（基本信息字段 / 照片 / 模块整体 / 单条经历，均无需删空文字）
   2. 自定义模块（支持新增经历型 / 列表文本型模块，任意重命名模块）
   3. 高自由度排版（8 套底板 + 自定义主题色 + 字号/行高/边距/间距/侧栏宽滑块 + 细节开关）
   4. 四重防丢备份（LocalStorage + IndexedDB 双写恢复 + 撤销重做 + 自动/手动历史快照 + 本地硬盘直连同步）
   ========================================================================= */

const STORAGE_KEY = "autojianli-data";
const SNAPSHOT_KEY = "autojianli-snapshots";
const DB_NAME = "autojianli_db";
const DB_VER = 1;
const MAX_SNAPSHOTS = 35;
const MAX_UNDO = 40;

const LEGACY_THEME_MAP = {
  classic: "modern",
  minimal: "ivy",
  warm: "editorial",
};

/* ================= 精选主题定义与默认排版参数 ================= */
const themes = [
  { id: "modern", name: "清雅大厂", desc: "互联网/研发", dot: "#2563eb", preview: "single-blue", defaults: { showIcons: true, showEn: true, pillTags: true, timeline: false } },
  { id: "ivy", name: "投行咨询", desc: "金融/外企/保研", dot: "#111827", preview: "ivy", defaults: { showIcons: false, showEn: true, pillTags: false, timeline: false } },
  { id: "navy", name: "深海商务", desc: "社招/管理通用", dot: "#0f2942", preview: "banner-navy", defaults: { showIcons: true, showEn: true, pillTags: true, timeline: false } },
  { id: "aurora", name: "极光产品", desc: "产品/运营/SaaS", dot: "#4f46e5", preview: "aurora", defaults: { showIcons: true, showEn: true, pillTags: true, timeline: true } },
  { id: "sidebar", name: "现代双栏", desc: "顶栏+右侧分栏", dot: "#1e3a5f", preview: "right-side", twoCol: true, defaults: { showIcons: true, showEn: true, pillTags: true, timeline: false } },
  { id: "nordic", name: "森系左栏", desc: "通高左侧专栏", dot: "#113a37", preview: "left-side", twoCol: true, defaults: { showIcons: true, showEn: true, pillTags: true, timeline: false } },
  { id: "editorial", name: "暖调先锋", desc: "设计/创意/媒体", dot: "#c2410c", preview: "warm-head", defaults: { showIcons: true, showEn: true, pillTags: true, timeline: false } },
  { id: "serif", name: "学术雅宋", desc: "高校/科研/体制", dot: "#7f1d1d", preview: "serif", defaults: { showIcons: false, showEn: false, pillTags: false, timeline: false } },
];

const DENSITY_PRESETS = {
  compact: { fontSize: 12.0, lineHeight: 1.52, padY: 10.5, padX: 13.5, secGap: 9, entryGap: 6 },
  normal: { fontSize: 12.6, lineHeight: 1.62, padY: 13.0, padX: 15.0, secGap: 13, entryGap: 9 },
  loose: { fontSize: 13.4, lineHeight: 1.74, padY: 16.0, padX: 17.5, secGap: 17, entryGap: 12 },
};

function defaultStyle(themeId = "modern", density = "normal") {
  const t = getThemeObj(themeId);
  const d = DENSITY_PRESETS[density] || DENSITY_PRESETS.normal;
  return {
    accent: "",
    fontSize: d.fontSize,
    lineHeight: d.lineHeight,
    padY: d.padY,
    padX: d.padX,
    secGap: d.secGap,
    entryGap: d.entryGap,
    sideWidth: 68,
    showIcons: t.defaults.showIcons,
    showEn: t.defaults.showEn,
    pillTags: t.defaults.pillTags,
    timeline: t.defaults.timeline,
    photoShape: "round",
  };
}

function defaultModules() {
  return [
    { id: "summary", side: false, hidden: false, customTitle: "" },
    { id: "education", side: true, hidden: false, customTitle: "" },
    { id: "work", side: false, hidden: false, customTitle: "" },
    { id: "project", side: false, hidden: false, customTitle: "" },
    { id: "intern", side: false, hidden: false, customTitle: "" },
    { id: "campus", side: false, hidden: false, customTitle: "" },
    { id: "skill", side: true, hidden: false, customTitle: "" },
    { id: "honors", side: true, hidden: false, customTitle: "" },
  ];
}

function defaultHiddenFields() {
  return {
    photo: false,
    name: false,
    title: false,
    phone: false,
    email: false,
    city: false,
    meta: false,
    link: false,
  };
}

const sampleData = {
  profile: {
    name: "林知远",
    phone: "138 0000 8888",
    email: "zhiyuan.lin@example.com",
    city: "杭州",
    meta: "3年经验 · 本科",
    link: "github.com/zhiyuan-dev",
    photo: "",
  },
  currentVersion: "v-sample",
  versions: [
    {
      id: "v-sample",
      name: "默认版",
      title: "高级前端开发工程师",
      theme: "modern",
      density: "normal",
      hiddenFields: defaultHiddenFields(),
      style: defaultStyle("modern", "normal"),
      customSections: {},
      summary:
        "3 年中大型 SaaS 与数据可视化平台研发经验，主导过核心业务从 0 到 1 架构落地。\n擅长 **React / TypeScript** 工程化体系建设与渲染性能调优，具备良好的产品视野与跨团队推进能力。",
      modules: defaultModules(),
      work: [
        {
          org: "星云数智科技有限公司",
          role: "前端开发工程师",
          date: "2023.07 - 至今",
          hidden: false,
          desc: "1. 负责企业级 BI 分析工作台核心架构迭代，支撑 **300+ 中大型付费客户** 日常决策；\n2. 主导首屏与大数据表格专项优化，**LCP 由 4.2s 降至 1.4s**，复杂报表交互稳定 55fps+；\n3. 建设团队 Monorepo 组件库与自动化发布流水线，**研发交付效率提升约 35%**。",
        },
      ],
      project: [
        {
          name: "多维实时数据看板引擎",
          role: "前端负责人",
          date: "2024.03 - 2024.11",
          tech: "React 18 / TypeScript / ECharts / WebSocket / Vite",
          hidden: false,
          desc: "1. 设计声明式低代码图表编排协议，支持 **25+ 图表组件** 自由拖拽、联动过滤与主题定制；\n2. 引入 Web Worker 数据聚合与虚拟滚动分片渲染，流畅承载 **十万级明细数据** 实时刷新。",
        },
      ],
      intern: [
        {
          org: "远景互联网科技公司",
          role: "前端研发实习生",
          date: "2022.06 - 2022.09",
          hidden: false,
          desc: "1. 参与增长营销活动搭建平台研发，独立交付 12 个高并发节日互动页面；\n2. 封装统一埋点 SDK 与异常监控插件，上报准确率提升至 **99.6%**。",
        },
      ],
      campus: [
        {
          org: "校大学生创新创业中心 · 技术部",
          role: "技术负责人",
          date: "2020.09 - 2022.06",
          hidden: true,
          desc: "1. 主导校园赛事报名与评审系统重构，累计服务全校 6000+ 师生；\n2. 组织 4 期前端工程化技术沙龙，沉淀部门新人培养手册。",
        },
      ],
      honors:
        "2022 全国大学生数学建模竞赛 **国家一等奖**\n2021-2022 连续两年获校级一等奖学金（前 5%）\n2022 校级优秀毕业生",
      education: [
        {
          org: "某某理工大学",
          role: "软件工程 · 工学学士",
          date: "2019.09 - 2023.06",
          hidden: false,
          desc: "GPA 3.8/4.0（专业前 8%），CET-6（586 分）；主修数据结构、计算机网络、操作系统。",
        },
      ],
      skill: [
        {
          label: "前端核心",
          content: "精通 **React、Vue3、TypeScript**、HTML5/CSS3；深入理解浏览器渲染机制与性能优化。",
          hidden: false,
        },
        {
          label: "工程化与图形",
          content: "熟练 Vite、Webpack、Rollup；熟悉 **Canvas / ECharts** 数据可视化开发。",
          hidden: false,
        },
        {
          label: "服务端与协作",
          content: "掌握 Node.js（NestJS / Koa）、PostgreSQL 基础，熟悉 Docker 与 CI/CD。",
          hidden: false,
        },
      ],
    },
  ],
};

function normalizeThemeId(id) {
  const mapped = LEGACY_THEME_MAP[id] || id;
  return themes.some((t) => t.id === mapped) ? mapped : "modern";
}

function getThemeObj(id) {
  const norm = normalizeThemeId(id);
  return themes.find((t) => t.id === norm) || themes[0];
}

function migrateLegacy(old) {
  const b = old.basics || {};
  return {
    profile: {
      name: b.name || "",
      phone: b.phone || "",
      email: b.email || "",
      city: b.city || "",
      meta: b.meta || "",
      link: b.link || "",
      photo: b.photo || "",
    },
    currentVersion: "v-default",
    versions: [
      {
        id: "v-default",
        name: "默认版",
        title: b.title || "",
        theme: normalizeThemeId(old.theme || "modern"),
        density: "normal",
        summary: old.summary || "",
        work: old.work || [],
        intern: old.intern || [],
        project: old.project || [],
        campus: old.campus || [],
        honors: old.honors || "",
        education: old.education || [],
        skill: old.skill || [],
        modules: defaultModules(),
      },
    ],
  };
}

function normalizeDataShape(rawObj) {
  const obj = rawObj.versions ? rawObj : migrateLegacy(rawObj);
  if (!obj.profile) obj.profile = { name: "", phone: "", email: "", city: "", meta: "", link: "", photo: "" };
  if (!Array.isArray(obj.versions) || !obj.versions.length) {
    obj.versions = JSON.parse(JSON.stringify(sampleData.versions));
  }
  const builtinIds = ["summary", "education", "work", "project", "intern", "campus", "skill", "honors"];
  obj.versions.forEach((v) => {
    v.theme = normalizeThemeId(v.theme);
    if (!v.density) v.density = "normal";
    v.hiddenFields = Object.assign(defaultHiddenFields(), v.hiddenFields || {});
    v.style = Object.assign(defaultStyle(v.theme, v.density), v.style || {});
    if (!v.customSections) v.customSections = {};
    if (!Array.isArray(v.modules)) v.modules = defaultModules();

    // 补齐缺失的内置模块，保留原有顺序
    builtinIds.forEach((bid) => {
      if (!v.modules.some((m) => m.id === bid)) {
        v.modules.push({ id: bid, side: bid === "education" || bid === "skill" || bid === "honors", hidden: false, customTitle: "" });
      }
    });
    // 清理已不存在的自定义模块引用
    v.modules = v.modules
      .filter((m) => builtinIds.includes(m.id) || Boolean(v.customSections[m.id]))
      .map((m) => ({
        id: m.id,
        side: Boolean(m.side),
        hidden: Boolean(m.hidden),
        customTitle: m.customTitle || "",
      }));

    ["work", "intern", "project", "campus", "education", "skill"].forEach((k) => {
      if (!Array.isArray(v[k])) v[k] = [];
      v[k].forEach((it) => {
        if (typeof it.hidden !== "boolean") it.hidden = false;
      });
    });
    Object.values(v.customSections).forEach((cs) => {
      if (Array.isArray(cs.items)) {
        cs.items.forEach((it) => {
          if (typeof it.hidden !== "boolean") it.hidden = false;
        });
      }
    });
  });
  if (!obj.versions.some((x) => x.id === obj.currentVersion)) {
    obj.currentVersion = obj.versions[0].id;
  }
  return obj;
}

/* ================= IndexedDB + LocalStorage 双重防丢引擎 ================= */
let idbPromise = null;
function openBackupDB() {
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return idbPromise;
}

async function idbSet(key, val) {
  const db = await openBackupDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
}

async function idbGet(key) {
  const db = await openBackupDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("kv", "readonly");
      const req = tx.objectStore("kv").get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

/* ================= 状态、撤销栈与快照管理 ================= */
let hadLocalDataOnBoot = false;
let data = (function bootLoad() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      hadLocalDataOnBoot = true;
      return normalizeDataShape(JSON.parse(raw));
    }
  } catch (e) {}
  return normalizeDataShape(JSON.parse(JSON.stringify(sampleData)));
})();

let snapshots = (function loadSnaps() {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return [];
})();

let undoStack = [];
let redoStack = [];
let lastSavedJson = JSON.stringify(data);
let lastSnapJson = snapshots.length ? JSON.stringify(snapshots[0].data) : "";
let autoSnapTimer = null;
let undoDebounceTimer = null;
let pendingUndoBase = JSON.stringify(data);
let linkedFileHandle = null;
let fileWriteTimer = null;

// 折叠状态（仅编辑器 UI 会话态）
const collapsedModules = new Set();

function curVersion() {
  let v = data.versions.find((x) => x.id === data.currentVersion);
  if (!v) {
    v = data.versions[0];
    data.currentVersion = v.id;
  }
  return v;
}

function formatTime(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function updateSaveBadge(msg) {
  const el = document.querySelector("#save-status-text");
  if (el) el.textContent = msg || `已保存 ${formatTime(Date.now()).slice(6)}`;
  const cnt = document.querySelector("#snap-count");
  if (cnt) cnt.textContent = String(snapshots.length);
  renderSafetyStats();
}

function pushUndoState(prevJsonStr) {
  if (!prevJsonStr || prevJsonStr === JSON.stringify(data)) return;
  if (undoStack[undoStack.length - 1] !== prevJsonStr) {
    undoStack.push(prevJsonStr);
    if (undoStack.length > MAX_UNDO) undoStack.shift();
  }
  redoStack = [];
  syncUndoButtons();
}

function syncUndoButtons() {
  const u = document.querySelector("#btn-undo");
  const r = document.querySelector("#btn-redo");
  if (u) u.disabled = undoStack.length === 0;
  if (r) r.disabled = redoStack.length === 0;
}

function saveData(opts = {}) {
  const curJson = JSON.stringify(data);

  // 记录撤销栈（输入防抖合并，点击动作立即入栈）
  if (!opts.skipUndo) {
    if (opts.immediateUndo) {
      pushUndoState(lastSavedJson);
      pendingUndoBase = curJson;
    } else {
      clearTimeout(undoDebounceTimer);
      undoDebounceTimer = setTimeout(() => {
        pushUndoState(pendingUndoBase);
        pendingUndoBase = JSON.stringify(data);
      }, 600);
    }
  } else {
    pendingUndoBase = curJson;
  }

  lastSavedJson = curJson;

  // 1. 写入 LocalStorage
  try {
    localStorage.setItem(STORAGE_KEY, curJson);
  } catch (e) {}

  // 2. 异步写入 IndexedDB（突破 5MB 限制且抗缓存清理误伤）
  idbSet(STORAGE_KEY, data);

  // 3. 如已绑定本地硬盘文件，防抖自动同步写入磁盘
  if (linkedFileHandle) {
    clearTimeout(fileWriteTimer);
    fileWriteTimer = setTimeout(writeToLinkedFile, 500);
  }

  // 4. 自动快照计时（停止编辑 25 秒后，若内容有实质变化自动存一个历史点）
  clearTimeout(autoSnapTimer);
  autoSnapTimer = setTimeout(() => {
    const latest = JSON.stringify(data);
    if (latest !== lastSnapJson) {
      createSnapshot("自动历史快照", true);
    }
  }, 25000);

  updateSaveBadge(linkedFileHandle ? "已同步本地磁盘" : undefined);
}

function persistSnapshots() {
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots));
  } catch (e) {
    // 若照片过大撑满 LocalStorage，裁剪旧快照在 LocalStorage 中的数量，同时全量存 IndexedDB
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots.slice(0, 10)));
    } catch (_) {}
  }
  idbSet(SNAPSHOT_KEY, snapshots);
  const cnt = document.querySelector("#snap-count");
  if (cnt) cnt.textContent = String(snapshots.length);
}

function createSnapshot(label, silent = false) {
  const cloned = JSON.parse(JSON.stringify(data));
  const snapStr = JSON.stringify(cloned);
  if (silent && snapStr === lastSnapJson) return;

  const v = curVersion();
  const snap = {
    id: "snap-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    ts: Date.now(),
    label: label || `手动快照 · ${v.name}`,
    verCount: cloned.versions.length,
    curName: `${cloned.profile.name || "未命名"} · ${v.name}`,
    data: cloned,
  };
  snapshots.unshift(snap);
  if (snapshots.length > MAX_SNAPSHOTS) snapshots.length = MAX_SNAPSHOTS;
  lastSnapJson = snapStr;
  persistSnapshots();
  renderSnapList();
  renderSafetyStats();
  if (!silent) updateSaveBadge("快照已保存");
}

// 启动后异步校验 IndexedDB：若 LocalStorage 意外为空而 IndexedDB 有用户历史数据，自动无感找回！
(async function verifyAndRecoverFromIDB() {
  const [idbData, idbSnaps] = await Promise.all([idbGet(STORAGE_KEY), idbGet(SNAPSHOT_KEY)]);
  if (Array.isArray(idbSnaps) && idbSnaps.length > snapshots.length) {
    snapshots = idbSnaps;
    persistSnapshots();
    renderSnapList();
  }
  if (!hadLocalDataOnBoot && idbData && idbData.versions) {
    data = normalizeDataShape(idbData);
    saveData({ skipUndo: true });
    syncAllInputsFromState();
    initThemes();
    refreshPhotoUI();
    syncVersionBar();
    refreshAll();
    updateSaveBadge("已从防丢库恢复数据");
  } else if (hadLocalDataOnBoot && snapshots.length === 0) {
    createSnapshot("升级保护 · 初始自动备份", true);
  } else {
    // 确保当前状态写入 IDB
    idbSet(STORAGE_KEY, data);
    if (snapshots.length) idbSet(SNAPSHOT_KEY, snapshots);
  }
  renderSafetyStats();
  renderSnapList();
})();

/* ================= 工具函数 ================= */
const $ = (sel) => document.querySelector(sel);

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// 支持 **重点文字** 渲染为加粗 <strong>（先转义 HTML 保证绝对安全）
function escRich(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong class="r-bold">$1</strong>');
}

function fieldGetter(path) {
  if (path.startsWith("profile.")) return data.profile[path.slice(8)];
  return curVersion()[path];
}

function fieldSetter(path, value) {
  if (path.startsWith("profile.")) {
    data.profile[path.slice(8)] = value;
  } else {
    curVersion()[path] = value;
  }
}

/* ================= 顶部 Tab 切换 ================= */
function switchTab(tabName) {
  document.querySelectorAll("#main-tabs .tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-pane").forEach((p) => {
    p.classList.toggle("active", p.id === `pane-${tabName}`);
  });
  if (tabName === "backup") {
    renderSafetyStats();
    renderSnapList();
  }
}

$("#main-tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab-btn");
  if (!btn) return;
  switchTab(btn.dataset.tab);
});

$("#btn-save-status").addEventListener("click", () => switchTab("backup"));

/* ================= 撤销 / 重做 / 快捷快照 ================= */
function applyStateFromJson(jsonStr) {
  data = normalizeDataShape(JSON.parse(jsonStr));
  saveData({ skipUndo: true });
  syncAllInputsFromState();
  syncVersionBar();
  syncThemeChips();
  refreshPhotoUI();
  refreshAll();
}

function doUndo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(data));
  const prev = undoStack.pop();
  syncUndoButtons();
  applyStateFromJson(prev);
  updateSaveBadge("已撤销上一步");
}

function doRedo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(data));
  const next = redoStack.pop();
  syncUndoButtons();
  applyStateFromJson(next);
  updateSaveBadge("已重做");
}

$("#btn-undo").addEventListener("click", doUndo);
$("#btn-redo").addEventListener("click", doRedo);

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey) {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return; // 输入框内保留浏览器原生文本撤销
    if (e.key.toLowerCase() === "z" && !e.shiftKey) {
      e.preventDefault();
      doUndo();
    } else if (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) {
      e.preventDefault();
      doRedo();
    }
  }
});

$("#btn-quick-snap").addEventListener("click", () => {
  const v = curVersion();
  const name = prompt("给这个备份还原点起个名字（随时可一键回档）：", `${v.name} · 备份点`);
  if (name == null) return;
  createSnapshot(name.trim() || `${v.name} · 备份点`, false);
});

/* ================= 基本信息与字段级显隐开关 ================= */
function syncAllInputsFromState() {
  document.querySelectorAll("[data-field]").forEach((el) => {
    el.value = fieldGetter(el.dataset.field) ?? "";
  });
  syncBasicFieldVisUI();
}

document.querySelectorAll("[data-field]").forEach((el) => {
  el.value = fieldGetter(el.dataset.field) ?? "";
  el.addEventListener("input", () => {
    fieldSetter(el.dataset.field, el.value);
    saveData();
    if (el.dataset.field === "title") syncVersionBar();
    render();
  });
});

function syncBasicFieldVisUI() {
  const hf = curVersion().hiddenFields || defaultHiddenFields();
  document.querySelectorAll("[data-vis-field]").forEach((btn) => {
    const k = btn.dataset.visField;
    const isHidden = Boolean(hf[k]);
    btn.textContent = isHidden ? "已隐藏" : "显示中";
    btn.classList.toggle("is-off", isHidden);
    const row = btn.closest(".field-row");
    if (row) row.classList.toggle("row-dim", isHidden);
  });

  const photoVisBtn = $("#btn-photo-vis");
  if (photoVisBtn) {
    const pHidden = Boolean(hf.photo);
    photoVisBtn.textContent = pHidden ? "🚫 已隐藏" : "👁 显示中";
    photoVisBtn.classList.toggle("is-off", pHidden);
    const box = $("#photo-row-box");
    if (box) box.classList.toggle("row-dim", pHidden);
  }
}

document.querySelectorAll("[data-vis-field]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const k = btn.dataset.visField;
    const v = curVersion();
    v.hiddenFields[k] = !v.hiddenFields[k];
    saveData({ immediateUndo: true });
    syncBasicFieldVisUI();
    render();
  });
});

$("#btn-photo-vis").addEventListener("click", () => {
  const v = curVersion();
  v.hiddenFields.photo = !v.hiddenFields.photo;
  saveData({ immediateUndo: true });
  syncBasicFieldVisUI();
  render();
});

/* ================= 模块元数据与动态编辑器（Tab 1） ================= */
const BUILTIN_MODULE_META = {
  summary: { title: "个人优势", en: "PROFILE", kind: "textarea", placeholder: "2-3 句话概括核心优势；选中文字可点上方「B 加粗」突出核心指标" },
  education: {
    title: "教育背景",
    en: "EDUCATION",
    kind: "list",
    addLabel: "+ 添加教育经历",
    emptyTpl: () => ({ org: "", role: "", date: "", desc: "", hidden: false }),
    itemTitle: (it, i) => it.org || `教育经历 ${i + 1}`,
    fields: [
      { key: "org", label: "学校名称" },
      { key: "role", label: "专业 · 学历" },
      { key: "date", label: "就读时间", placeholder: "如 2019.09 - 2023.06" },
      { key: "desc", label: "成绩 / 课程 / 荣誉", type: "textarea", rows: 2 },
    ],
  },
  work: {
    title: "工作经历",
    en: "EXPERIENCE",
    kind: "list",
    addLabel: "+ 添加工作经历",
    emptyTpl: () => ({ org: "", role: "", date: "", desc: "", hidden: false }),
    itemTitle: (it, i) => it.org || `工作经历 ${i + 1}`,
    fields: [
      { key: "org", label: "公司名称" },
      { key: "role", label: "担任职位" },
      { key: "date", label: "在职时间", placeholder: "如 2023.07 - 至今" },
      { key: "desc", label: "工作业绩（每行一条）", type: "textarea", rows: 4 },
    ],
  },
  project: {
    title: "项目经历",
    en: "PROJECTS",
    kind: "list",
    addLabel: "+ 添加项目经历",
    emptyTpl: () => ({ name: "", role: "", date: "", tech: "", desc: "", hidden: false }),
    itemTitle: (it, i) => it.name || `项目经历 ${i + 1}`,
    fields: [
      { key: "name", label: "项目名称" },
      { key: "role", label: "你的角色" },
      { key: "date", label: "项目周期" },
      { key: "tech", label: "技术栈 / 关键词", placeholder: "用 / 分隔，如 React / TypeScript / Vite" },
      { key: "desc", label: "项目难点与成果（每行一条）", type: "textarea", rows: 4 },
    ],
  },
  intern: {
    title: "实习经历",
    en: "INTERNSHIP",
    kind: "list",
    addLabel: "+ 添加实习经历",
    emptyTpl: () => ({ org: "", role: "", date: "", desc: "", hidden: false }),
    itemTitle: (it, i) => it.org || `实习经历 ${i + 1}`,
    fields: [
      { key: "org", label: "公司名称" },
      { key: "role", label: "实习岗位" },
      { key: "date", label: "实习时间" },
      { key: "desc", label: "实习内容（每行一条）", type: "textarea", rows: 3 },
    ],
  },
  campus: {
    title: "校园经历",
    en: "LEADERSHIP",
    kind: "list",
    addLabel: "+ 添加校园经历",
    emptyTpl: () => ({ org: "", role: "", date: "", desc: "", hidden: false }),
    itemTitle: (it, i) => it.org || `校园经历 ${i + 1}`,
    fields: [
      { key: "org", label: "组织 / 社团" },
      { key: "role", label: "担任角色" },
      { key: "date", label: "时间" },
      { key: "desc", label: "主要事迹（每行一条）", type: "textarea", rows: 3 },
    ],
  },
  skill: {
    title: "专业技能",
    en: "SKILLS",
    kind: "list",
    addLabel: "+ 添加技能分类",
    emptyTpl: () => ({ label: "", content: "", hidden: false }),
    itemTitle: (it, i) => it.label || `技能分类 ${i + 1}`,
    fields: [
      { key: "label", label: "分类名", placeholder: "如：前端核心 / 语言能力（可留空）" },
      { key: "content", label: "技能描述", type: "textarea", rows: 2 },
    ],
  },
  honors: {
    title: "荣誉奖项",
    en: "AWARDS",
    kind: "bullets",
    placeholder: "一行一条，如：2023 全国大学生数学建模竞赛 **国家一等奖**",
  },
};

function getModuleDisplayName(v, mod) {
  if (mod.customTitle && mod.customTitle.trim()) return mod.customTitle.trim();
  if (BUILTIN_MODULE_META[mod.id]) return BUILTIN_MODULE_META[mod.id].title;
  const cs = v.customSections && v.customSections[mod.id];
  return (cs && cs.title) || "自定义模块";
}

function getModuleEnName(v, mod) {
  if (BUILTIN_MODULE_META[mod.id]) return BUILTIN_MODULE_META[mod.id].en;
  const cs = v.customSections && v.customSections[mod.id];
  return (cs && cs.en) || "SECTION";
}

function wrapBoldInTextarea(ta, onUpdate) {
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const val = ta.value;
  if (start === end) {
    const insert = "**重点内容**";
    ta.value = val.slice(0, start) + insert + val.slice(end);
    ta.focus();
    ta.setSelectionRange(start + 2, start + 6);
  } else {
    const sel = val.slice(start, end);
    const wrapped = sel.startsWith("**") && sel.endsWith("**") ? sel.slice(2, -2) : `**${sel}**`;
    ta.value = val.slice(0, start) + wrapped + val.slice(end);
    ta.focus();
    ta.setSelectionRange(start, start + wrapped.length);
  }
  onUpdate(ta.value);
}

function renderDynamicModulesEditor() {
  const host = $("#dynamic-modules-editor");
  if (!host) return;
  host.innerHTML = "";

  const v = curVersion();
  const modules = v.modules;

  modules.forEach((mod, modIdx) => {
    const isCustom = mod.id.startsWith("custom-");
    const meta = BUILTIN_MODULE_META[mod.id];
    const cs = isCustom ? v.customSections[mod.id] : null;
    if (!meta && !cs) return;

    const sectionEl = document.createElement("section");
    sectionEl.className = "group mod-group" + (mod.hidden ? " is-mod-hidden" : "");

    const isCollapsed = collapsedModules.has(mod.id);
    const displayTitle = getModuleDisplayName(v, mod);

    // 模块头部栏（折叠 + 标题 + 改名 + 上下移 + 显示/隐藏开关 + 自定义删除）
    const head = document.createElement("div");
    head.className = "group-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "group-title-wrap";

    const foldBtn = document.createElement("button");
    foldBtn.type = "button";
    foldBtn.className = "fold-btn";
    foldBtn.textContent = isCollapsed ? "▸" : "▾";
    foldBtn.title = isCollapsed ? "展开编辑" : "收起折叠";
    foldBtn.addEventListener("click", () => {
      if (collapsedModules.has(mod.id)) collapsedModules.delete(mod.id);
      else collapsedModules.add(mod.id);
      renderDynamicModulesEditor();
    });

    const h2 = document.createElement("h2");
    h2.textContent = displayTitle;
    if (mod.hidden) {
      const badge = document.createElement("span");
      badge.className = "hidden-pill";
      badge.textContent = "已隐藏·内容保留";
      h2.appendChild(badge);
    }

    titleWrap.appendChild(foldBtn);
    titleWrap.appendChild(h2);

    const tools = document.createElement("div");
    tools.className = "group-tools";

    // 改名按钮（所有模块皆可自由改名！）
    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "btn icon-mini";
    renameBtn.textContent = "改名";
    renameBtn.title = "自定义该模块在简历上的标题名称";
    renameBtn.addEventListener("click", () => {
      const next = prompt("修改模块显示名称（留空恢复默认名）：", displayTitle);
      if (next == null) return;
      if (isCustom) {
        cs.title = next.trim() || "自定义模块";
        const nextEn = prompt("英文副标题（可留空）：", cs.en || "");
        if (nextEn != null) cs.en = nextEn.trim().toUpperCase();
      } else {
        mod.customTitle = next.trim();
      }
      saveData({ immediateUndo: true });
      refreshAll();
    });

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn icon-mini";
    upBtn.textContent = "↑";
    upBtn.disabled = modIdx === 0;
    upBtn.title = "模块上移";
    upBtn.addEventListener("click", () => {
      [modules[modIdx - 1], modules[modIdx]] = [modules[modIdx], modules[modIdx - 1]];
      saveData({ immediateUndo: true });
      refreshAll();
    });

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn icon-mini";
    downBtn.textContent = "↓";
    downBtn.disabled = modIdx === modules.length - 1;
    downBtn.title = "模块下移";
    downBtn.addEventListener("click", () => {
      [modules[modIdx + 1], modules[modIdx]] = [modules[modIdx], modules[modIdx + 1]];
      saveData({ immediateUndo: true });
      refreshAll();
    });

    const visBtn = document.createElement("button");
    visBtn.type = "button";
    visBtn.className = "btn mini vis-btn" + (mod.hidden ? " is-off" : "");
    visBtn.textContent = mod.hidden ? "🚫 已隐藏" : "👁 显示中";
    visBtn.title = "一键在简历中隐藏或显示整个模块，已填写的文字不会丢失";
    visBtn.addEventListener("click", () => {
      mod.hidden = !mod.hidden;
      saveData({ immediateUndo: true });
      refreshAll();
    });

    tools.appendChild(renameBtn);
    tools.appendChild(upBtn);
    tools.appendChild(downBtn);
    tools.appendChild(visBtn);

    if (isCustom) {
      const delModBtn = document.createElement("button");
      delModBtn.type = "button";
      delModBtn.className = "btn icon-mini danger-hover";
      delModBtn.textContent = "✕";
      delModBtn.title = "删除此自定义模块（会自动生成备份快照）";
      delModBtn.addEventListener("click", () => {
        if (!confirm(`确定删除自定义模块「${displayTitle}」？（删除前会自动保存快照）`)) return;
        createSnapshot(`删除模块「${displayTitle}」前自动备份`, true);
        v.modules = v.modules.filter((m) => m.id !== mod.id);
        delete v.customSections[mod.id];
        saveData({ immediateUndo: true });
        refreshAll();
      });
      tools.appendChild(delModBtn);
    }

    head.appendChild(titleWrap);
    head.appendChild(tools);
    sectionEl.appendChild(head);

    if (isCollapsed) {
      host.appendChild(sectionEl);
      return;
    }

    const bodyWrap = document.createElement("div");
    bodyWrap.className = "group-body";

    // 类型 A：多条目列表型（内置 list 或自定义 entries）
    const isListKind = (meta && meta.kind === "list") || (cs && cs.type === "entries");
    if (isListKind) {
      const listArr = isCustom ? cs.items : v[mod.id];
      const fields = isCustom
        ? [
            { key: "org", label: "主标题", placeholder: "如：项目 / 论文 / 机构名称" },
            { key: "role", label: "副标题 / 角色", placeholder: "如：第一作者 / 核心贡献者" },
            { key: "date", label: "时间", placeholder: "如 2024.05" },
            { key: "tech", label: "标签（可选）", placeholder: "用 / 分隔关键词，可留空" },
            { key: "desc", label: "详细描述（每行一条）", type: "textarea", rows: 3 },
          ]
        : meta.fields;
      const getItemTitle = isCustom
        ? (it, i) => it.org || `${displayTitle} ${i + 1}`
        : meta.itemTitle;

      listArr.forEach((item, i) => {
        const card = document.createElement("div");
        card.className = "item-card" + (item.hidden ? " is-item-hidden" : "");

        const iHead = document.createElement("div");
        iHead.className = "item-head";

        const titleSpan = document.createElement("span");
        titleSpan.textContent = getItemTitle(item, i) + (item.hidden ? "（已隐藏）" : "");
        iHead.appendChild(titleSpan);

        const iActs = document.createElement("div");
        iActs.className = "item-actions";

        const itemVisBtn = document.createElement("button");
        itemVisBtn.type = "button";
        itemVisBtn.className = "btn icon-mini vis-inline" + (item.hidden ? " is-off" : "");
        itemVisBtn.textContent = item.hidden ? "已隐藏" : "显示中";
        itemVisBtn.title = "单独隐藏或显示这一条经历，保留文字不删除";
        itemVisBtn.addEventListener("click", () => {
          item.hidden = !item.hidden;
          saveData({ immediateUndo: true });
          refreshAll();
        });
        iActs.appendChild(itemVisBtn);

        if (listArr.length > 1) {
          const uBtn = document.createElement("button");
          uBtn.type = "button";
          uBtn.className = "btn icon-mini";
          uBtn.textContent = "↑";
          uBtn.disabled = i === 0;
          uBtn.addEventListener("click", () => {
            [listArr[i - 1], listArr[i]] = [listArr[i], listArr[i - 1]];
            saveData({ immediateUndo: true });
            refreshAll();
          });

          const dBtn = document.createElement("button");
          dBtn.type = "button";
          dBtn.className = "btn icon-mini";
          dBtn.textContent = "↓";
          dBtn.disabled = i === listArr.length - 1;
          dBtn.addEventListener("click", () => {
            [listArr[i + 1], listArr[i]] = [listArr[i], listArr[i + 1]];
            saveData({ immediateUndo: true });
            refreshAll();
          });
          iActs.appendChild(uBtn);
          iActs.appendChild(dBtn);
        }

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn icon-mini danger-hover";
        delBtn.textContent = "删除";
        delBtn.addEventListener("click", () => {
          if (!confirm("确定彻底删除这一条？（若只是暂时不想展示，建议点「显示中」切换为隐藏）")) return;
          createSnapshot(`删除「${getItemTitle(item, i)}」前自动备份`, true);
          listArr.splice(i, 1);
          saveData({ immediateUndo: true });
          refreshAll();
        });
        iActs.appendChild(delBtn);

        iHead.appendChild(iActs);
        card.appendChild(iHead);

        fields.forEach((f) => {
          const label = document.createElement("label");
          label.className = f.type === "textarea" ? "block" : "";

          if (f.type === "textarea") {
            const topBar = document.createElement("div");
            topBar.className = "ta-label-bar";
            const sp = document.createElement("span");
            sp.textContent = f.label;
            const boldBtn = document.createElement("button");
            boldBtn.type = "button";
            boldBtn.className = "btn-fmt";
            boldBtn.textContent = "B 加粗选中";
            boldBtn.title = "将选中的文字包上 **加粗标记**，在简历中突出重点成果";

            const ta = document.createElement("textarea");
            ta.rows = f.rows || 3;
            if (f.placeholder) ta.placeholder = f.placeholder;
            ta.value = item[f.key] ?? "";
            ta.addEventListener("input", () => {
              item[f.key] = ta.value;
              saveData();
              render();
            });
            boldBtn.addEventListener("click", () => {
              wrapBoldInTextarea(ta, (val) => {
                item[f.key] = val;
                saveData({ immediateUndo: true });
                render();
              });
            });

            topBar.appendChild(sp);
            topBar.appendChild(boldBtn);
            label.appendChild(topBar);
            label.appendChild(ta);
          } else {
            const sp = document.createElement("span");
            sp.textContent = f.label;
            const inp = document.createElement("input");
            inp.type = "text";
            if (f.placeholder) inp.placeholder = f.placeholder;
            inp.value = item[f.key] ?? "";
            inp.addEventListener("input", () => {
              item[f.key] = inp.value;
              titleSpan.textContent = getItemTitle(item, i) + (item.hidden ? "（已隐藏）" : "");
              saveData();
              render();
            });
            label.appendChild(sp);
            label.appendChild(inp);
          }
          card.appendChild(label);
        });

        bodyWrap.appendChild(card);
      });

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn add";
      addBtn.textContent = isCustom ? `+ 添加「${displayTitle}」条目` : meta.addLabel;
      addBtn.addEventListener("click", () => {
        const tpl = isCustom
          ? { org: "", role: "", date: "", tech: "", desc: "", hidden: false }
          : meta.emptyTpl();
        listArr.push(tpl);
        saveData({ immediateUndo: true });
        refreshAll();
      });
      bodyWrap.appendChild(addBtn);
    } else {
      // 类型 B：整段文本或按行列表型（summary / honors / 自定义 list）
      const topBar = document.createElement("div");
      topBar.className = "ta-label-bar";
      const sp = document.createElement("span");
      if (isCustom) {
        sp.textContent = cs.mode === "paragraph" ? "段落正文" : "列表内容（每行一条）";
      } else {
        sp.textContent = mod.id === "honors" ? "每行一条荣誉或证书" : "支持换行与重点加粗";
      }

      const rightControls = document.createElement("div");
      rightControls.style.display = "flex";
      rightControls.style.gap = "6px";

      if (isCustom) {
        const modeBtn = document.createElement("button");
        modeBtn.type = "button";
        modeBtn.className = "btn-fmt";
        modeBtn.textContent = cs.mode === "paragraph" ? "切换为圆点列表" : "切换为纯段落";
        modeBtn.addEventListener("click", () => {
          cs.mode = cs.mode === "paragraph" ? "bullets" : "paragraph";
          saveData({ immediateUndo: true });
          refreshAll();
        });
        rightControls.appendChild(modeBtn);
      }

      const boldBtn = document.createElement("button");
      boldBtn.type = "button";
      boldBtn.className = "btn-fmt";
      boldBtn.textContent = "B 加粗选中";

      const ta = document.createElement("textarea");
      ta.rows = 4;
      ta.placeholder = isCustom ? "输入内容，选中重点词汇可点右上角「B 加粗选中」" : meta.placeholder;
      ta.value = isCustom ? cs.content || "" : v[mod.id] || "";
      ta.addEventListener("input", () => {
        if (isCustom) cs.content = ta.value;
        else v[mod.id] = ta.value;
        saveData();
        render();
      });
      boldBtn.addEventListener("click", () => {
        wrapBoldInTextarea(ta, (val) => {
          if (isCustom) cs.content = val;
          else v[mod.id] = val;
          saveData({ immediateUndo: true });
          render();
        });
      });

      rightControls.appendChild(boldBtn);
      topBar.appendChild(sp);
      topBar.appendChild(rightControls);

      const label = document.createElement("label");
      label.className = "block";
      label.appendChild(topBar);
      label.appendChild(ta);
      bodyWrap.appendChild(label);
    }

    sectionEl.appendChild(bodyWrap);
    host.appendChild(sectionEl);
  });
}

/* ================= 新增自定义模块 ================= */
function addCustomModule(type) {
  const defaultName = type === "entries" ? "开源贡献" : "资格证书";
  const title = prompt("输入新模块标题（如：开源贡献、科研论文、资格证书、语言能力）：", defaultName);
  if (title == null) return;
  const cleanTitle = title.trim() || defaultName;
  const id = "custom-" + Date.now().toString(36);
  const v = curVersion();
  if (!v.customSections) v.customSections = {};

  if (type === "entries") {
    v.customSections[id] = {
      type: "entries",
      title: cleanTitle,
      en: "HIGHLIGHTS",
      items: [{ org: "", role: "", date: "", tech: "", desc: "", hidden: false }],
    };
  } else {
    v.customSections[id] = {
      type: "list",
      mode: "bullets",
      title: cleanTitle,
      en: "ADDITIONAL",
      content: "",
    };
  }
  v.modules.push({ id, side: type !== "entries", hidden: false, customTitle: "" });
  saveData({ immediateUndo: true });
  refreshAll();
}

$("#btn-add-mod-entries").addEventListener("click", () => addCustomModule("entries"));
$("#btn-add-mod-list").addEventListener("click", () => addCustomModule("list"));

/* ================= 高自由度排版控件绑定（Tab 2） ================= */
function syncDesignControls() {
  const v = curVersion();
  const st = v.style;
  const themeObj = getThemeObj(v.theme);

  // 疏密三档高亮
  document.querySelectorAll("#density-switch button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.density === v.density);
  });

  // 颜色色板高亮
  document.querySelectorAll("#color-swatches .swatch").forEach((sw) => {
    sw.classList.toggle("active", st.accent && sw.dataset.color.toLowerCase() === st.accent.toLowerCase());
  });
  const colorInp = $("#custom-color-input");
  if (colorInp) colorInp.value = st.accent || themeObj.dot;

  // 滑块同步
  const sliderMap = [
    ["fontSize", "px"],
    ["lineHeight", ""],
    ["padY", "mm"],
    ["padX", "mm"],
    ["secGap", "px"],
    ["entryGap", "px"],
    ["sideWidth", "mm"],
  ];
  sliderMap.forEach(([key, unit]) => {
    const rng = $(`#rng-${key}`);
    const valEl = $(`#val-${key}`);
    if (rng) rng.value = st[key];
    if (valEl) valEl.textContent = `${st[key]}${unit}`;
  });

  const sideRow = $("#side-width-row");
  if (sideRow) sideRow.hidden = !themeObj.twoCol;

  // 复选框
  $("#chk-showIcons").checked = Boolean(st.showIcons);
  $("#chk-showEn").checked = Boolean(st.showEn);
  $("#chk-pillTags").checked = Boolean(st.pillTags);
  $("#chk-boldOrg").checked = Boolean(st.timeline);

  // 照片形状
  document.querySelectorAll("#photo-shape-seg button").forEach((b) => {
    b.classList.toggle("active", b.dataset.shape === (st.photoShape || "round"));
  });
}

// 预设疏密按钮：一键同步滑块数值
$("#density-switch").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-density]");
  if (!btn) return;
  const v = curVersion();
  v.density = btn.dataset.density;
  const preset = DENSITY_PRESETS[v.density];
  Object.assign(v.style, preset);
  saveData({ immediateUndo: true });
  syncDesignControls();
  render();
});

// 颜色选择
$("#color-swatches").addEventListener("click", (e) => {
  const sw = e.target.closest(".swatch");
  if (!sw) return;
  curVersion().style.accent = sw.dataset.color;
  saveData({ immediateUndo: true });
  syncDesignControls();
  render();
});

$("#custom-color-input").addEventListener("input", (e) => {
  curVersion().style.accent = e.target.value;
  saveData();
  syncDesignControls();
  render();
});

$("#btn-clear-color").addEventListener("click", () => {
  curVersion().style.accent = "";
  saveData({ immediateUndo: true });
  syncDesignControls();
  render();
});

// 滑块事件绑定
[
  ["fontSize", "px"],
  ["lineHeight", ""],
  ["padY", "mm"],
  ["padX", "mm"],
  ["secGap", "px"],
  ["entryGap", "px"],
  ["sideWidth", "mm"],
].forEach(([key, unit]) => {
  const rng = $(`#rng-${key}`);
  if (!rng) return;
  rng.addEventListener("input", () => {
    const num = Number(rng.value);
    curVersion().style[key] = num;
    const valEl = $(`#val-${key}`);
    if (valEl) valEl.textContent = `${num}${unit}`;
    saveData();
    render();
  });
});

// 细节复选框
[
  ["chk-showIcons", "showIcons"],
  ["chk-showEn", "showEn"],
  ["chk-pillTags", "pillTags"],
  ["chk-boldOrg", "timeline"],
].forEach(([id, prop]) => {
  $(`#${id}`).addEventListener("change", (e) => {
    curVersion().style[prop] = e.target.checked;
    saveData({ immediateUndo: true });
    render();
  });
});

$("#photo-shape-seg").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-shape]");
  if (!btn) return;
  curVersion().style.photoShape = btn.dataset.shape;
  saveData({ immediateUndo: true });
  syncDesignControls();
  render();
});

$("#btn-reset-style").addEventListener("click", () => {
  const v = curVersion();
  v.density = "normal";
  v.style = defaultStyle(v.theme, "normal");
  saveData({ immediateUndo: true });
  syncDesignControls();
  render();
});

/* ================= 主题卡片与模块总览（Tab 2） ================= */
function initThemes() {
  const row = $("#theme-row");
  row.innerHTML = "";
  const current = curVersion().theme;
  themes.forEach((t) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "theme-card" + (t.id === current ? " active" : "");
    card.innerHTML = `
      <span class="theme-mini" data-mini="${t.preview}" style="--mini-c:${t.dot}">
        <i></i><b></b><em></em>
      </span>
      <span class="theme-meta">
        <span class="theme-name">${esc(t.name)}</span>
        <span class="theme-desc">${esc(t.desc)}</span>
      </span>
    `;
    card.addEventListener("click", () => {
      const v = curVersion();
      v.theme = t.id;
      // 切换模板时自动适配该模板推荐的图标/胶囊/时间轴默认开关（保留字号边距与自定义色）
      Object.assign(v.style, t.defaults);
      saveData({ immediateUndo: true });
      syncThemeChips();
      syncDesignControls();
      render();
      renderModulePanel();
    });
    row.appendChild(card);
  });
}

function syncThemeChips() {
  const cur = curVersion().theme;
  $("#theme-row").querySelectorAll(".theme-card").forEach((chip, i) => {
    chip.classList.toggle("active", themes[i].id === cur);
  });
}

function renderModulePanel() {
  const panel = $("#module-panel");
  const sub = $("#module-sub");
  if (!panel) return;
  const v = curVersion();
  const themeObj = getThemeObj(v.theme);
  const modules = v.modules;

  if (sub) {
    sub.textContent = themeObj.twoCol ? "眼睛控制显隐 · 右侧可切换主/侧栏" : "眼睛控制显隐 · 箭头调整顺序";
  }

  panel.innerHTML = modules
    .map((m, idx) => {
      const name = getModuleDisplayName(v, m);
      return `
    <div class="mod-row ${m.hidden ? "is-off" : ""}">
      <button type="button" class="mod-eye ${m.hidden ? "off" : ""}" data-mod-act="vis" data-mod="${m.id}" title="${m.hidden ? "点击恢复显示" : "点击隐藏此模块"}">
        ${m.hidden ? "🚫" : "👁"}
      </button>
      <span class="mod-name">${esc(name)}</span>
      <div class="mod-btns">
        <button type="button" class="btn icon-mini" data-mod-act="up" data-mod="${m.id}" ${idx === 0 ? "disabled" : ""} title="上移">↑</button>
        <button type="button" class="btn icon-mini" data-mod-act="down" data-mod="${m.id}" ${idx === modules.length - 1 ? "disabled" : ""} title="下移">↓</button>
        <button type="button" class="btn mini mod-side ${m.side ? "is-side" : ""}" data-mod-act="side" data-mod="${m.id}">${m.side ? "侧栏" : "主栏"}</button>
      </div>
    </div>`;
    })
    .join("");
  panel.classList.toggle("show-side", Boolean(themeObj.twoCol));
}

$("#module-panel").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-mod-act]");
  if (!btn || btn.disabled) return;
  const act = btn.dataset.modAct;
  const id = btn.dataset.mod;
  const v = curVersion();
  const modules = v.modules;
  const i = modules.findIndex((m) => m.id === id);
  if (i < 0) return;
  if (act === "up" && i > 0) {
    [modules[i - 1], modules[i]] = [modules[i], modules[i - 1]];
  } else if (act === "down" && i < modules.length - 1) {
    [modules[i + 1], modules[i]] = [modules[i], modules[i + 1]];
  } else if (act === "side") {
    modules[i].side = !modules[i].side;
  } else if (act === "vis") {
    modules[i].hidden = !modules[i].hidden;
  }
  saveData({ immediateUndo: true });
  refreshAll();
});

/* ================= 版本管理 ================= */
function syncVersionBar() {
  const sel = $("#version-select");
  sel.innerHTML = "";
  data.versions.forEach((v) => {
    const opt = document.createElement("option");
    opt.value = v.id;
    opt.textContent = v.name + (v.title ? " · " + v.title : "");
    if (v.id === data.currentVersion) opt.selected = true;
    sel.appendChild(opt);
  });
}

function newVersion(name, copyFrom) {
  const id = "v-" + Date.now().toString(36);
  const cur = curVersion();
  const base = copyFrom
    ? JSON.parse(JSON.stringify(copyFrom))
    : {
        title: "",
        theme: cur.theme,
        density: "normal",
        hiddenFields: defaultHiddenFields(),
        style: defaultStyle(cur.theme, "normal"),
        customSections: {},
        summary: "",
        work: [],
        intern: [],
        project: [],
        campus: [],
        honors: "",
        education: [],
        skill: [],
        modules: defaultModules(),
      };
  base.id = id;
  base.name = name;
  data.versions.push(base);
  data.currentVersion = id;
  saveData({ immediateUndo: true });
  syncAllInputsFromState();
  syncVersionBar();
  syncThemeChips();
  refreshAll();
}

$("#version-select").addEventListener("change", (e) => {
  data.currentVersion = e.target.value;
  saveData({ skipUndo: true });
  syncAllInputsFromState();
  syncThemeChips();
  refreshAll();
});

$("#btn-ver-new").addEventListener("click", () => {
  const name = prompt("新版本名称：", "新版本");
  if (name == null) return;
  newVersion(name.trim() || "新版本", null);
});

$("#btn-ver-copy").addEventListener("click", () => {
  const cur = curVersion();
  const name = prompt("副本名称：", cur.name + " 副本");
  if (name == null) return;
  newVersion(name.trim() || cur.name + " 副本", cur);
});

$("#btn-ver-rename").addEventListener("click", () => {
  const cur = curVersion();
  const name = prompt("改名为：", cur.name);
  if (name == null) return;
  cur.name = name.trim() || cur.name;
  saveData({ immediateUndo: true });
  syncVersionBar();
});

$("#btn-ver-del").addEventListener("click", () => {
  if (data.versions.length <= 1) {
    alert("至少保留一个版本。");
    return;
  }
  const cur = curVersion();
  if (!confirm(`确定删除版本「${cur.name}」？（删除前将自动为您保存历史快照）`)) return;
  createSnapshot(`删除版本「${cur.name}」前自动备份`, true);
  data.versions = data.versions.filter((v) => v.id !== cur.id);
  data.currentVersion = data.versions[0].id;
  saveData({ immediateUndo: true });
  syncAllInputsFromState();
  syncVersionBar();
  syncThemeChips();
  refreshAll();
});

/* ================= 右侧 A4 渲染引擎 ================= */
const ICONS = {
  phone: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3.2 2.5h2.4l1.1 2.8-1.5 1.2a8.5 8.5 0 0 0 4.3 4.3l1.2-1.5 2.8 1.1v2.4a1.2 1.2 0 0 1-1.3 1.2A11.5 11.5 0 0 1 2 3.8 1.2 1.2 0 0 1 3.2 2.5Z"/></svg>`,
  email: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.4"/><path d="m2.3 4 5.7 4.3L13.7 4"/></svg>`,
  city: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 14s4.5-4.2 4.5-7.6a4.5 4.5 0 1 0-9 0C3.5 9.8 8 14 8 14Z"/><circle cx="8" cy="6.4" r="1.5"/></svg>`,
  meta: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4.2" width="12" height="8.8" rx="1.4"/><path d="M5.5 4.2V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.2"/></svg>`,
  link: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6.6 9.4a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2L7.5 4.3"/><path d="M9.4 6.6a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l1.1-1.1"/></svg>`,
};

function renderBullets(text) {
  if (!text || !text.trim()) return "";
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return lines
    .map((l) => {
      const clean = l.replace(/^(\d+[.、)]\s*|[-•·]\s*)/, "");
      return `<li>${escRich(clean)}</li>`;
    })
    .join("");
}

function renderTechTags(tech) {
  if (!tech || !tech.trim()) return "";
  const parts = tech
    .split(/[/,，、|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return "";
  const tags = parts.map((t) => `<span class="r-tag">${esc(t)}</span>`).join("");
  return `<div class="r-tech"><span class="r-tech-label">关键词：</span><span class="r-tags">${tags}</span></div>`;
}

function buildSectionHtml(mod, title, en, body, isTimelineTarget = false) {
  if (mod.hidden || !body || !body.trim()) return "";
  return `
    <section class="r-section ${isTimelineTarget ? "is-tl-sec" : ""}" data-sec="${esc(mod.id)}">
      <h2>
        <span class="r-sec-title">${esc(title)}</span>
        ${en ? `<span class="r-sec-en">${esc(en)}</span>` : ""}
      </h2>
      <div class="r-sec-body">${body}</div>
    </section>
  `;
}

function renderEntriesHtml(items, titleField = "org") {
  return (items || [])
    .filter((it) => !it.hidden)
    .map((it) => {
      const mainName = it[titleField] ?? it.org ?? "";
      const bullets = renderBullets(it.desc || "");
      const hasAny = mainName.trim() || (it.role && it.role.trim()) || (it.date && it.date.trim()) || bullets || (it.tech && it.tech.trim());
      if (!hasAny) return "";
      return `
      <div class="r-entry">
        <div class="r-entry-head">
          <div class="r-entry-main">
            ${mainName ? `<span class="r-org">${esc(mainName)}</span>` : ""}
            ${it.role ? `<span class="r-role">${esc(it.role)}</span>` : ""}
          </div>
          ${it.date ? `<div class="r-date">${esc(it.date)}</div>` : ""}
        </div>
        ${it.tech ? renderTechTags(it.tech) : ""}
        ${bullets ? `<ul class="r-desc">${bullets}</ul>` : ""}
      </div>
    `;
    })
    .join("");
}

function render() {
  const p = data.profile;
  const v = curVersion();
  const hf = v.hiddenFields || defaultHiddenFields();
  const st = v.style || defaultStyle(v.theme, v.density);
  const themeObj = getThemeObj(v.theme);

  // 头部联系方式（尊重字段显隐开关）
  const contactDefs = [
    { key: "phone", val: p.phone },
    { key: "email", val: p.email },
    { key: "city", val: p.city },
    { key: "meta", val: p.meta },
    { key: "link", val: p.link },
  ].filter((c) => !hf[c.key] && c.val && c.val.trim());

  const contactHtml = contactDefs
    .map(
      (c) =>
        `<span class="r-contact-item" data-kind="${c.key}">${ICONS[c.key]}<em>${esc(c.val.trim())}</em></span>`
    )
    .join("");

  // 各模块内容生成
  const buildModuleBody = (mod) => {
    const id = mod.id;
    if (id === "summary") {
      return v.summary && v.summary.trim() ? `<div class="r-summary">${escRich(v.summary.trim())}</div>` : "";
    }
    if (id === "work" || id === "intern" || id === "campus") {
      return renderEntriesHtml(v[id], "org");
    }
    if (id === "project") {
      return renderEntriesHtml(v.project, "name");
    }
    if (id === "education") {
      return (v.education || [])
        .filter((e) => !e.hidden)
        .map((e) => {
          const hasAny = (e.org && e.org.trim()) || (e.role && e.role.trim()) || (e.desc && e.desc.trim());
          if (!hasAny) return "";
          return `
          <div class="r-entry r-edu-entry">
            <div class="r-entry-head">
              <div class="r-entry-main">
                <span class="r-org">${esc(e.org)}</span>
                ${e.role ? `<span class="r-role">${esc(e.role)}</span>` : ""}
              </div>
              ${e.date ? `<div class="r-date">${esc(e.date)}</div>` : ""}
            </div>
            ${e.desc && e.desc.trim() ? `<div class="r-edu-desc">${escRich(e.desc.trim())}</div>` : ""}
          </div>
        `;
        })
        .join("");
    }
    if (id === "honors") {
      const b = renderBullets(v.honors);
      return b ? `<ul class="r-desc r-honors">${b}</ul>` : "";
    }
    if (id === "skill") {
      return (v.skill || [])
        .filter((s) => !s.hidden && ((s.label && s.label.trim()) || (s.content && s.content.trim())))
        .map(
          (s) => `
          <div class="r-skill-row">
            ${s.label && s.label.trim() ? `<span class="r-skill-label">${esc(s.label.trim())}</span>` : ""}
            <span class="r-skill-content">${escRich(s.content || "")}</span>
          </div>
        `
        )
        .join("");
    }
    if (id.startsWith("custom-") && v.customSections && v.customSections[id]) {
      const cs = v.customSections[id];
      if (cs.type === "entries") {
        return renderEntriesHtml(cs.items || [], "org");
      }
      if (!cs.content || !cs.content.trim()) return "";
      if (cs.mode === "paragraph") {
        return `<div class="r-summary">${escRich(cs.content.trim())}</div>`;
      }
      const b = renderBullets(cs.content);
      return b ? `<ul class="r-desc">${b}</ul>` : "";
    }
    return "";
  };

  let mainHtml = "";
  let sideHtml = "";
  v.modules.forEach((m) => {
    const title = getModuleDisplayName(v, m);
    const en = getModuleEnName(v, m);
    const isTl = ["work", "project", "intern", "campus"].includes(m.id) || (m.id.startsWith("custom-") && v.customSections[m.id]?.type === "entries");
    const htmlStr = buildSectionHtml(m, title, en, buildModuleBody(m), isTl);
    if (themeObj.twoCol && m.side) {
      sideHtml += htmlStr;
    } else {
      mainHtml += htmlStr;
    }
  });

  const showPhoto = Boolean(p.photo && !hf.photo);
  const photoHtml = showPhoto
    ? `<div class="r-photo-wrap"><img class="r-photo" src="${p.photo}" alt="照片"></div>`
    : "";

  const showName = !hf.name;
  const showTitle = Boolean(!hf.title && v.title && v.title.trim());

  const html = `
    <header class="r-header">
      <div class="r-head-text">
        <div class="r-name-row">
          ${showName ? `<h1>${esc(p.name) || "姓名"}</h1>` : ""}
          ${showTitle ? `<div class="r-title">${esc(v.title)}</div>` : ""}
        </div>
        ${contactHtml ? `<div class="r-contact">${contactHtml}</div>` : ""}
      </div>
      ${photoHtml}
    </header>
    <div class="r-body">
      <div class="col-main">${mainHtml}</div>
      ${themeObj.twoCol ? `<div class="col-side">${sideHtml}</div>` : ""}
    </div>
  `;

  const page = $("#resume");
  page.innerHTML = html;
  page.setAttribute("data-theme", themeObj.id);
  page.setAttribute("data-photo-shape", st.photoShape || "round");

  // 应用自由度 CSS 变量与开关类名
  page.style.setProperty("--r-fs", `${st.fontSize}px`);
  page.style.setProperty("--r-lh", String(st.lineHeight));
  page.style.setProperty("--r-pad-y", `${st.padY}mm`);
  page.style.setProperty("--r-pad-x", `${st.padX}mm`);
  page.style.setProperty("--r-sec-mb", `${st.secGap}px`);
  page.style.setProperty("--r-entry-mb", `${st.entryGap}px`);
  page.style.setProperty("--r-side-w", `${st.sideWidth || 68}mm`);

  if (st.accent) {
    page.style.setProperty("--accent", st.accent);
    page.classList.add("has-custom-accent");
  } else {
    page.style.removeProperty("--accent");
    page.classList.remove("has-custom-accent");
  }

  page.classList.toggle("has-photo", showPhoto);
  page.classList.toggle("opt-hide-icons", !st.showIcons);
  page.classList.toggle("opt-hide-en", !st.showEn);
  page.classList.toggle("opt-plain-tags", !st.pillTags);
  page.classList.toggle("opt-timeline", Boolean(st.timeline));

  const hudTheme = $("#hud-theme");
  if (hudTheme) hudTheme.textContent = themeObj.name;

  requestAnimationFrame(fitPreviewPage);
}

/* ================= A4 预览自适应缩放与页高检测 ================= */
function fitPreviewPage() {
  const wrap = $("#preview-wrap");
  const stage = $("#page-stage");
  const page = $("#resume");
  if (!wrap || !stage || !page) return;

  page.style.transform = "none";
  const pageW = page.offsetWidth || 794;
  const pageH = page.offsetHeight || 1123;

  const availW = Math.max(320, wrap.clientWidth - 52);
  const scale = Math.min(1, availW / pageW);

  page.style.transform = `scale(${scale})`;
  stage.style.width = `${Math.round(pageW * scale)}px`;
  stage.style.height = `${Math.round(pageH * scale)}px`;

  const singlePageH = pageW * (297 / 210);
  const pages = Math.max(1, Math.ceil((pageH - 6) / singlePageH));

  const hudPage = $("#hud-page");
  if (hudPage) {
    const overPx = Math.round(pageH - singlePageH);
    hudPage.textContent =
      pages === 1
        ? "A4 单页刚好"
        : `预计 ${pages} 页（高出约 ${Math.max(1, Math.round(overPx / 3.78))}mm，可在「自由排版」微调）`;
    hudPage.classList.toggle("warn", pages > 1);
  }
  const hudZoom = $("#hud-zoom");
  if (hudZoom) hudZoom.textContent = `${Math.round(scale * 100)}%`;
}

const previewWrap = $("#preview-wrap");
if (previewWrap && typeof ResizeObserver !== "undefined") {
  new ResizeObserver(() => fitPreviewPage()).observe(previewWrap);
} else {
  window.addEventListener("resize", fitPreviewPage);
}

/* ================= 照片上传与清理 ================= */
function refreshPhotoUI() {
  const thumb = $("#photo-thumb");
  const empty = $("#photo-empty");
  if (data.profile.photo) {
    thumb.src = data.profile.photo;
    thumb.hidden = false;
    empty.hidden = true;
  } else {
    thumb.hidden = true;
    empty.hidden = false;
  }
  syncBasicFieldVisUI();
}

$("#btn-photo").addEventListener("click", () => $("#photo-file").click());

$("#photo-file").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const MAX = 480;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      data.profile.photo = canvas.toDataURL("image/jpeg", 0.85);
      curVersion().hiddenFields.photo = false;
      saveData({ immediateUndo: true });
      refreshPhotoUI();
      render();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  e.target.value = "";
});

$("#btn-photo-remove").addEventListener("click", () => {
  if (!data.profile.photo) return;
  if (confirm("确定彻底清除已上传的照片？（如果只是暂时不想展示在简历上，点旁边的「显示中」即可隐藏而不丢失照片）")) {
    createSnapshot("清除照片前自动备份", true);
    data.profile.photo = "";
    saveData({ immediateUndo: true });
    refreshPhotoUI();
    render();
  }
});

/* ================= 备份中心（Tab 3）：本地硬盘同步 + 快照时光机 + 安全合并导入 ================= */
function renderSafetyStats() {
  const box = $("#safety-stats");
  if (!box) return;
  const verCount = data.versions.length;
  const snapCount = snapshots.length;
  const diskText = linkedFileHandle ? `已连接 (${linkedFileHandle.name})` : "未绑定本地文件";
  box.innerHTML = `
    <span>简历版本：<b>${verCount}</b> 个</span>
    <span>历史还原点：<b>${snapCount}</b> 个</span>
    <span>硬盘直写：<b>${esc(diskText)}</b></span>
  `;
}

async function writeToLinkedFile() {
  if (!linkedFileHandle) return;
  try {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), data, snapshots: snapshots.slice(0, 10) }, null, 2);
    const writable = await linkedFileHandle.createWritable();
    await writable.write(payload);
    await writable.close();
    const st = $("#linked-file-status");
    if (st) {
      st.hidden = false;
      st.textContent = `✅ 已实时自动写入电脑硬盘文件：${linkedFileHandle.name}（${formatTime(Date.now())}）`;
    }
  } catch (err) {
    const st = $("#linked-file-status");
    if (st) {
      st.hidden = false;
      st.textContent = `⚠️ 本地文件写入权限已断开，请重新点击上方按钮关联文件`;
    }
    linkedFileHandle = null;
  }
}

$("#btn-link-file").addEventListener("click", async () => {
  if (typeof window.showSaveFilePicker !== "function") {
    alert("当前浏览器环境不支持直接关联本地硬盘实时写入，请使用下方的「下载全量备份 (.json)」保存到电脑！");
    return;
  }
  try {
    linkedFileHandle = await window.showSaveFilePicker({
      suggestedName: `AutoJianli-自动备份-${data.profile.name || "我的简历"}.json`,
      types: [{ description: "JSON 简历备份文件", accept: { "application/json": [".json"] } }],
    });
    await writeToLinkedFile();
    updateSaveBadge("已连接硬盘实时备份");
    renderSafetyStats();
  } catch (e) {
    // 用户取消选择
  }
});

function downloadJsonBlob(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

$("#btn-export").addEventListener("click", () => {
  const stamp = formatTime(Date.now()).replace(/[:\s]/g, "-");
  downloadJsonBlob(data, `简历全量备份-${data.profile.name || "backup"}-${stamp}.json`);
});

$("#btn-import").addEventListener("click", () => $("#file-import").click());

$("#file-import").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      // 兼容直接导出的 data 或硬盘直连导出的 { data, snapshots }
      const rawData = parsed.data && parsed.data.versions ? parsed.data : parsed;
      if (!rawData.profile && !rawData.basics && !rawData.versions) {
        throw new Error("格式无效");
      }
      const incoming = normalizeDataShape(rawData);

      // 先强制给当前工作区做一个防丢保护快照！
      createSnapshot("导入外部文件前自动保护", true);

      const mergeMode = confirm(
        "选择导入方式：\n\n" +
          "【确定】= 安全合并（推荐！将文件中的简历作为新版本追加进来，你现在写好的所有内容 100% 保留）\n" +
          "【取消】= 完整替换当前工作区（放心，替换前已自动为你生成了历史快照，随时可回档）"
      );

      if (mergeMode) {
        incoming.versions.forEach((iv) => {
          const copy = JSON.parse(JSON.stringify(iv));
          copy.id = "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
          copy.name = `${copy.name} (导入)`;
          data.versions.push(copy);
          data.currentVersion = copy.id;
        });
        // 若当前姓名等为空，顺便补齐空字段而不覆盖已有值
        Object.keys(incoming.profile).forEach((k) => {
          if (!data.profile[k] && incoming.profile[k]) data.profile[k] = incoming.profile[k];
        });
      } else {
        data = incoming;
      }

      saveData({ immediateUndo: true });
      syncAllInputsFromState();
      initThemes();
      refreshPhotoUI();
      syncVersionBar();
      refreshAll();
      alert(mergeMode ? "已安全合并导入为新版本，原有数据完好保留！" : "已导入并替换工作区（旧内容已存入历史快照时光机）！");
    } catch (err) {
      alert("导入失败：请选择有效的 .json 简历备份文件。");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

$("#btn-create-snap").addEventListener("click", () => {
  const v = curVersion();
  const label = prompt("输入快照备注名称：", `${v.name} · 手动存档`);
  if (label == null) return;
  createSnapshot(label.trim() || `${v.name} · 手动存档`, false);
});

function renderSnapList() {
  const host = $("#snap-list");
  if (!host) return;
  if (!snapshots.length) {
    host.innerHTML = `<div class="snap-empty">暂无历史快照，点击上方「+ 手动存快照」或正常编辑即可自动生成保护点。</div>`;
    return;
  }
  host.innerHTML = snapshots
    .map(
      (s) => `
    <div class="snap-item">
      <div class="snap-info">
        <div class="snap-name">${esc(s.label)}</div>
        <div class="snap-meta">${esc(formatTime(s.ts))} · ${esc(s.curName || "")}（共 ${s.verCount || 1} 个版本）</div>
      </div>
      <div class="snap-btns">
        <button type="button" class="btn mini" data-snap-act="restore" data-snap="${s.id}">回档</button>
        <button type="button" class="btn icon-mini" data-snap-act="dl" data-snap="${s.id}" title="单独下载此快照 JSON">⬇️</button>
        <button type="button" class="btn icon-mini danger-hover" data-snap-act="del" data-snap="${s.id}" title="删除此条快照">✕</button>
      </div>
    </div>
  `
    )
    .join("");
}

$("#snap-list").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-snap-act]");
  if (!btn) return;
  const act = btn.dataset.snapAct;
  const id = btn.dataset.snap;
  const snap = snapshots.find((x) => x.id === id);
  if (!snap) return;

  if (act === "restore") {
    if (!confirm(`确定回档到「${snap.label}」（${formatTime(snap.ts)}）吗？\n系统会先把你当前的最新状态自动存一份快照，绝不会丢失任何内容。`)) return;
    createSnapshot("回档前自动保存的当前状态", true);
    data = normalizeDataShape(JSON.parse(JSON.stringify(snap.data)));
    saveData({ immediateUndo: true });
    syncAllInputsFromState();
    initThemes();
    refreshPhotoUI();
    syncVersionBar();
    refreshAll();
    updateSaveBadge("已成功回档");
  } else if (act === "dl") {
    downloadJsonBlob(snap.data, `简历快照-${snap.label}-${formatTime(snap.ts).replace(/[:\s]/g, "-")}.json`);
  } else if (act === "del") {
    snapshots = snapshots.filter((x) => x.id !== id);
    persistSnapshots();
    renderSnapList();
    renderSafetyStats();
  }
});

/* ================= 打印导出 PDF ================= */
$("#btn-print").addEventListener("click", () => {
  const p = data.profile;
  const v = curVersion();
  const prevTitle = document.title;
  document.title = [p.name, v.title, v.name].filter(Boolean).join("-") || "个人简历";
  window.print();
  setTimeout(() => {
    document.title = prevTitle;
  }, 500);
});

/* ================= 统一刷新入口 ================= */
function refreshAll() {
  syncBasicFieldVisUI();
  renderDynamicModulesEditor();
  syncDesignControls();
  renderModulePanel();
  render();
}

/* ================= 启动初始化 ================= */
initThemes();
refreshPhotoUI();
syncVersionBar();
syncUndoButtons();
refreshAll();
updateSaveBadge("已自动备份");
