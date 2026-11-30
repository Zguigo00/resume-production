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
        if (!it.hide || typeof it.hide !== "object") it.hide = {};
        if (!Array.isArray(it.extras)) it.extras = [];
        if (!it.techMode) it.techMode = "auto";
      });
    });
    Object.values(v.customSections).forEach((cs) => {
      if (Array.isArray(cs.items)) {
        cs.items.forEach((it) => {
          if (typeof it.hidden !== "boolean") it.hidden = false;
          if (!it.hide || typeof it.hide !== "object") it.hide = {};
          if (!Array.isArray(it.extras)) it.extras = [];
          if (!it.techMode) it.techMode = "auto";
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
const expandedBulletDrawers = new Set();

const BUILTIN_MODULE_META = {
  summary: { title: "个人优势", en: "PROFILE", kind: "textarea", placeholder: "2-3 句话概括核心优势；选中文字可点上方「B 加粗」突出核心指标" },
  education: {
    title: "教育背景",
    en: "EDUCATION",
    kind: "list",
    supportsExtras: true,
    addLabel: "+ 添加教育经历",
    emptyTpl: () => ({ org: "", badge: "", role: "", date: "", desc: "", descMode: "paragraph", hidden: false, hide: {}, extras: [] }),
    itemTitle: (it, i) => it.org || `教育经历 ${i + 1}`,
    fields: [
      { key: "org", label: "学校名称" },
      { key: "badge", label: "学校标签", placeholder: "如 985 / 211 / 双一流（用 / 分隔，可隐藏）" },
      { key: "role", label: "专业 · 学历" },
      { key: "date", label: "就读时间", placeholder: "如 2019.09 - 2023.06" },
      { key: "desc", label: "成绩 / 课程 / 荣誉", type: "textarea", rows: 2, allowEduMode: true },
    ],
  },
  work: {
    title: "工作经历",
    en: "EXPERIENCE",
    kind: "list",
    supportsExtras: true,
    addLabel: "+ 添加工作经历",
    emptyTpl: () => ({ org: "", role: "", sub: "", date: "", tech: "", techMode: "auto", desc: "", hidden: false, hide: {}, extras: [] }),
    itemTitle: (it, i) => it.org || `工作经历 ${i + 1}`,
    fields: [
      { key: "org", label: "公司名称" },
      { key: "role", label: "担任职位" },
      { key: "sub", label: "部门 / 地点", placeholder: "如：商业化研发部 · 杭州（可留空或隐藏）" },
      { key: "date", label: "在职时间", placeholder: "如 2023.07 - 至今" },
      { key: "tech", label: "技术栈 / 标签", placeholder: "可选，用 / 分隔，如 React / Node.js", isTech: true },
      { key: "desc", label: "工作业绩（每行一条）", type: "textarea", rows: 4, isBullets: true },
    ],
  },
  project: {
    title: "项目经历",
    en: "PROJECTS",
    kind: "list",
    supportsExtras: true,
    addLabel: "+ 添加项目经历",
    emptyTpl: () => ({ name: "", role: "", sub: "", date: "", tech: "", techMode: "auto", desc: "", hidden: false, hide: {}, extras: [] }),
    itemTitle: (it, i) => it.name || `项目经历 ${i + 1}`,
    fields: [
      { key: "name", label: "项目名称" },
      { key: "role", label: "你的角色", placeholder: "如：前端负责人 / 独立开发" },
      { key: "date", label: "项目时间", placeholder: "如 2024.03 - 2024.11（不想展示可点右侧隐藏）" },
      { key: "sub", label: "项目链接/副标", placeholder: "如 github.com/xxx 或 线上地址（可留空）" },
      { key: "tech", label: "技术栈", placeholder: "用 / 分隔，如 React / TypeScript / Vite", isTech: true },
      { key: "desc", label: "项目难点与成果（每行一条）", type: "textarea", rows: 4, isBullets: true },
    ],
  },
  intern: {
    title: "实习经历",
    en: "INTERNSHIP",
    kind: "list",
    supportsExtras: true,
    addLabel: "+ 添加实习经历",
    emptyTpl: () => ({ org: "", role: "", sub: "", date: "", tech: "", techMode: "auto", desc: "", hidden: false, hide: {}, extras: [] }),
    itemTitle: (it, i) => it.org || `实习经历 ${i + 1}`,
    fields: [
      { key: "org", label: "公司名称" },
      { key: "role", label: "实习岗位" },
      { key: "sub", label: "部门 / 地点", placeholder: "如：基础架构部 · 北京（可选）" },
      { key: "date", label: "实习时间" },
      { key: "tech", label: "技术栈 / 标签", placeholder: "可选，用 / 分隔", isTech: true },
      { key: "desc", label: "实习内容（每行一条）", type: "textarea", rows: 3, isBullets: true },
    ],
  },
  campus: {
    title: "校园经历",
    en: "LEADERSHIP",
    kind: "list",
    supportsExtras: true,
    addLabel: "+ 添加校园经历",
    emptyTpl: () => ({ org: "", role: "", sub: "", date: "", tech: "", techMode: "auto", desc: "", hidden: false, hide: {}, extras: [] }),
    itemTitle: (it, i) => it.org || `校园经历 ${i + 1}`,
    fields: [
      { key: "org", label: "组织 / 社团" },
      { key: "role", label: "担任角色" },
      { key: "date", label: "时间" },
      { key: "tech", label: "关键词标签", placeholder: "可选，用 / 分隔", isTech: true },
      { key: "desc", label: "主要事迹（每行一条）", type: "textarea", rows: 3, isBullets: true },
    ],
  },
  skill: {
    title: "专业技能",
    en: "SKILLS",
    kind: "list",
    supportsExtras: false,
    addLabel: "+ 添加技能分类",
    emptyTpl: () => ({ label: "", content: "", hidden: false, hide: {}, extras: [] }),
    itemTitle: (it, i) => it.label || `技能分类 ${i + 1}`,
    fields: [
      { key: "label", label: "分类名", placeholder: "如：前端核心 / 语言能力（可单独隐藏）" },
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

// 渲染「逐条要点显隐」抽屉：允许对多行文本里的每一条单独打勾/取消展示，无需删字！
function buildBulletToggleDrawer(drawerKey, getText, setText) {
  const wrap = document.createElement("div");
  wrap.className = "bullet-drawer";
  if (!expandedBulletDrawers.has(drawerKey)) {
    wrap.hidden = true;
    return wrap;
  }

  const rawLines = String(getText() || "").split("\n");
  const nonEmpty = rawLines
    .map((line, idx) => ({ line, idx }))
    .filter((x) => x.line.trim().length > 0);

  if (!nonEmpty.length) {
    wrap.innerHTML = `<div class="bd-empty">先在下方输入多行内容，即可在这里逐条勾选要展示的要点</div>`;
    return wrap;
  }

  const tip = document.createElement("div");
  tip.className = "bd-tip";
  tip.textContent = "勾选要在简历上显示的条目（取消勾选仅隐藏，原文字保留）：";
  wrap.appendChild(tip);

  nonEmpty.forEach(({ line, idx }) => {
    const trimmed = line.trim();
    const isOff = trimmed.startsWith("//");
    const cleanPreview = (isOff ? trimmed.replace(/^\/\/\s*/, "") : trimmed).replace(/\*\*(.+?)\*\*/g, "$1");

    const row = document.createElement("label");
    row.className = "bd-row" + (isOff ? " is-off" : "");
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = !isOff;
    chk.addEventListener("change", () => {
      const latestLines = String(getText() || "").split("\n");
      const curLine = latestLines[idx] || "";
      if (chk.checked) {
        latestLines[idx] = curLine.replace(/^\s*\/\/\s?/, "");
      } else if (!curLine.trim().startsWith("//")) {
        latestLines[idx] = "// " + curLine.trimStart();
      }
      setText(latestLines.join("\n"));
    });

    const txt = document.createElement("span");
    txt.textContent = cleanPreview;
    row.appendChild(chk);
    row.appendChild(txt);
    wrap.appendChild(row);
  });

  return wrap;
}

const TECH_MODE_LABELS = {
  auto: "样式:跟随全局",
  pill: "样式:胶囊标签",
  plain: "样式:纯文本",
};
const NEXT_TECH_MODE = { auto: "pill", pill: "plain", plain: "auto" };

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
      const supportsExtras = isCustom ? true : Boolean(meta.supportsExtras);
      const fields = isCustom
        ? [
            { key: "org", label: "主标题", placeholder: "如：项目 / 论文 / 机构名称" },
            { key: "role", label: "副标题/角色", placeholder: "如：第一作者 / 核心贡献者" },
            { key: "date", label: "时间", placeholder: "如 2024.05（可点右侧隐藏）" },
            { key: "sub", label: "链接 / 补充", placeholder: "如 github.com/xxx（可选）" },
            { key: "tech", label: "关键词标签", placeholder: "用 / 分隔关键词，可切换胶囊/文本", isTech: true },
            { key: "desc", label: "详细描述（每行一条）", type: "textarea", rows: 3, isBullets: true },
          ]
        : meta.fields;
      const getItemTitle = isCustom
        ? (it, i) => it.org || `${displayTitle} ${i + 1}`
        : meta.itemTitle;

      listArr.forEach((item, i) => {
        if (!item.hide || typeof item.hide !== "object") item.hide = {};
        if (!Array.isArray(item.extras)) item.extras = [];

        const card = document.createElement("div");
        card.className = "item-card" + (item.hidden ? " is-item-hidden" : "");

        const iHead = document.createElement("div");
        iHead.className = "item-head";

        const titleSpan = document.createElement("span");
        titleSpan.textContent = getItemTitle(item, i) + (item.hidden ? "（整条已隐藏）" : "");
        iHead.appendChild(titleSpan);

        const iActs = document.createElement("div");
        iActs.className = "item-actions";

        const itemVisBtn = document.createElement("button");
        itemVisBtn.type = "button";
        itemVisBtn.className = "btn icon-mini vis-inline" + (item.hidden ? " is-off" : "");
        itemVisBtn.textContent = item.hidden ? "整条已藏" : "整条显示";
        itemVisBtn.title = "隐藏或显示这一整条经历，内部文字全部保留";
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
          if (!confirm("确定彻底删除这一条？（若只是暂时不想展示，建议点「整条显示」或各字段右侧按钮隐藏）")) return;
          createSnapshot(`删除「${getItemTitle(item, i)}」前自动备份`, true);
          listArr.splice(i, 1);
          saveData({ immediateUndo: true });
          refreshAll();
        });
        iActs.appendChild(delBtn);

        iHead.appendChild(iActs);
        card.appendChild(iHead);

        // 逐个子字段渲染（每个子字段自带独立「显示/已藏」开关！）
        fields.forEach((f) => {
          const isFieldHidden = Boolean(item.hide[f.key]);

          if (f.type === "textarea") {
            const blockWrap = document.createElement("div");
            blockWrap.className = "sub-ta-wrap" + (isFieldHidden ? " row-dim" : "");

            const topBar = document.createElement("div");
            topBar.className = "ta-label-bar";
            const sp = document.createElement("span");
            sp.textContent = f.label;

            const btnGroup = document.createElement("div");
            btnGroup.className = "ta-btn-group";

            const ta = document.createElement("textarea");
            ta.rows = f.rows || 3;
            if (f.placeholder) ta.placeholder = f.placeholder;
            ta.value = item[f.key] ?? "";

            const drawerKey = `${mod.id}-${i}-${f.key}`;

            // 教育背景补充说明支持「段落 / 列表」切换
            if (f.allowEduMode) {
              const eduModeBtn = document.createElement("button");
              eduModeBtn.type = "button";
              eduModeBtn.className = "btn-fmt";
              eduModeBtn.textContent = item.descMode === "bullets" ? "形式:圆点列表" : "形式:纯段落";
              eduModeBtn.title = "切换该教育补充说明显示为整段文字还是圆点列表";
              eduModeBtn.addEventListener("click", () => {
                item.descMode = item.descMode === "bullets" ? "paragraph" : "bullets";
                saveData({ immediateUndo: true });
                refreshAll();
              });
              btnGroup.appendChild(eduModeBtn);
            }

            // 多行要点支持「逐条显隐」面板
            if (f.isBullets || (f.allowEduMode && item.descMode === "bullets")) {
              const lineVisBtn = document.createElement("button");
              lineVisBtn.type = "button";
              lineVisBtn.className = "btn-fmt" + (expandedBulletDrawers.has(drawerKey) ? " active" : "");
              lineVisBtn.textContent = "📋 逐条显隐";
              lineVisBtn.title = "展开勾选框，单独隐藏或显示某一条要点而不删文字";
              lineVisBtn.addEventListener("click", () => {
                if (expandedBulletDrawers.has(drawerKey)) expandedBulletDrawers.delete(drawerKey);
                else expandedBulletDrawers.add(drawerKey);
                renderDynamicModulesEditor();
              });
              btnGroup.appendChild(lineVisBtn);
            }

            const aiBtn = document.createElement("button");
            aiBtn.type = "button";
            aiBtn.className = "btn-fmt btn-ai-spark";
            aiBtn.textContent = "✨ AI 润色";
            aiBtn.title = "使用 AI 按 STAR 法则润色、强化量化数据或精简字数（支持前后对比采纳）";
            aiBtn.addEventListener("click", () => {
              const ctxParts = [
                displayTitle,
                item.name || item.org || item.label || "",
                item.role ? `角色:${item.role}` : "",
                item.tech ? `技术栈:${item.tech}` : "",
              ].filter(Boolean);
              const isBulletTarget = Boolean(f.isBullets || (f.allowEduMode && item.descMode === "bullets"));
              openAiPolishModal({
                title: `${displayTitle} · ${getItemTitle(item, i)}`,
                contextDesc: ctxParts.join(" ｜ "),
                fieldType: mod.id === "skill" ? "skill" : isBulletTarget ? "bullets" : "paragraph",
                entryMeta: {
                  module: displayTitle,
                  name: item.name || item.org || item.label || "",
                  role: item.role || "",
                  tech: item.tech || item.badge || "",
                },
                getText: () => item[f.key] ?? "",
                applyText: (nextVal) => {
                  item[f.key] = nextVal;
                  saveData({ immediateUndo: true });
                  refreshAll();
                },
              });
            });
            btnGroup.appendChild(aiBtn);

            const boldBtn = document.createElement("button");
            boldBtn.type = "button";
            boldBtn.className = "btn-fmt";
            boldBtn.textContent = "B 加粗";
            boldBtn.title = "将选中的文字包上 **加粗标记**";
            boldBtn.addEventListener("click", () => {
              wrapBoldInTextarea(ta, (val) => {
                item[f.key] = val;
                saveData({ immediateUndo: true });
                render();
              });
            });
            btnGroup.appendChild(boldBtn);

            const fVisBtn = document.createElement("button");
            fVisBtn.type = "button";
            fVisBtn.className = "btn icon-mini vis-sub" + (isFieldHidden ? " is-off" : "");
            fVisBtn.textContent = isFieldHidden ? "已藏" : "显示";
            fVisBtn.title = `单独隐藏或显示「${f.label}」，文字保留不丢`;
            fVisBtn.addEventListener("click", () => {
              item.hide[f.key] = !item.hide[f.key];
              saveData({ immediateUndo: true });
              refreshAll();
            });
            btnGroup.appendChild(fVisBtn);

            const drawerEl = buildBulletToggleDrawer(
              drawerKey,
              () => item[f.key] || "",
              (nextVal) => {
                item[f.key] = nextVal;
                ta.value = nextVal;
                saveData({ immediateUndo: true });
                renderDynamicModulesEditor();
                render();
              }
            );

            ta.addEventListener("input", () => {
              item[f.key] = ta.value;
              saveData();
              render();
            });

            topBar.appendChild(sp);
            topBar.appendChild(btnGroup);
            blockWrap.appendChild(topBar);
            blockWrap.appendChild(drawerEl);
            blockWrap.appendChild(ta);
            card.appendChild(blockWrap);
          } else {
            const row = document.createElement("div");
            row.className = "sub-field-row" + (isFieldHidden ? " row-dim" : "");

            const label = document.createElement("label");
            const sp = document.createElement("span");
            sp.textContent = f.label;
            const inp = document.createElement("input");
            inp.type = "text";
            if (f.placeholder) inp.placeholder = f.placeholder;
            inp.value = item[f.key] ?? "";
            inp.addEventListener("input", () => {
              item[f.key] = inp.value;
              titleSpan.textContent = getItemTitle(item, i) + (item.hidden ? "（整条已隐藏）" : "");
              saveData();
              render();
            });
            label.appendChild(sp);
            label.appendChild(inp);
            row.appendChild(label);

            // 技术栈字段额外提供单条目独立的「胶囊 / 纯文本 / 跟随全局」切换
            if (f.isTech) {
              const curMode = item.techMode || "auto";
              const modeBtn = document.createElement("button");
              modeBtn.type = "button";
              modeBtn.className = "btn-fmt";
              modeBtn.textContent = TECH_MODE_LABELS[curMode] || TECH_MODE_LABELS.auto;
              modeBtn.title = "单独切换这一条目的技术栈展示形式（胶囊标签 / 纯文本 / 跟随全局）";
              modeBtn.addEventListener("click", () => {
                item.techMode = NEXT_TECH_MODE[item.techMode || "auto"] || "auto";
                saveData({ immediateUndo: true });
                refreshAll();
              });
              row.appendChild(modeBtn);
            }

            const fVisBtn = document.createElement("button");
            fVisBtn.type = "button";
            fVisBtn.className = "btn icon-mini vis-sub" + (isFieldHidden ? " is-off" : "");
            fVisBtn.textContent = isFieldHidden ? "已藏" : "显示";
            fVisBtn.title = `单独隐藏或显示「${f.label}」，已填文字完整保留`;
            fVisBtn.addEventListener("click", () => {
              item.hide[f.key] = !item.hide[f.key];
              saveData({ immediateUndo: true });
              refreshAll();
            });
            row.appendChild(fVisBtn);

            card.appendChild(row);
          }
        });

        // 单条目内的自定义扩展字段（如：项目背景、开源仓库、个人职责、团队规模、导师等）
        if (supportsExtras) {
          if (item.extras.length > 0) {
            const extraBox = document.createElement("div");
            extraBox.className = "extras-box";
            item.extras.forEach((ex, exIdx) => {
              const exRow = document.createElement("div");
              exRow.className = "extra-row" + (ex.hidden ? " row-dim" : "");

              const keyInp = document.createElement("input");
              keyInp.type = "text";
              keyInp.className = "extra-key-inp";
              keyInp.placeholder = "字段名(可空)";
              keyInp.value = ex.label ?? "";
              keyInp.addEventListener("input", () => {
                ex.label = keyInp.value;
                saveData();
                render();
              });

              const valInp = document.createElement("input");
              valInp.type = "text";
              valInp.className = "extra-val-inp";
              valInp.placeholder = ex.mode === "tags" ? "用 / 分隔多个胶囊标签" : "输入该字段内容（支持 **加粗**）";
              valInp.value = ex.value ?? "";
              valInp.addEventListener("input", () => {
                ex.value = valInp.value;
                saveData();
                render();
              });

              const exModeBtn = document.createElement("button");
              exModeBtn.type = "button";
              exModeBtn.className = "btn-fmt";
              exModeBtn.textContent = ex.mode === "tags" ? "胶囊" : "文本";
              exModeBtn.title = "切换显示为「字段名：文本」还是「胶囊标签组」";
              exModeBtn.addEventListener("click", () => {
                ex.mode = ex.mode === "tags" ? "text" : "tags";
                saveData({ immediateUndo: true });
                refreshAll();
              });

              const exVisBtn = document.createElement("button");
              exVisBtn.type = "button";
              exVisBtn.className = "btn icon-mini vis-sub" + (ex.hidden ? " is-off" : "");
              exVisBtn.textContent = ex.hidden ? "已藏" : "显示";
              exVisBtn.addEventListener("click", () => {
                ex.hidden = !ex.hidden;
                saveData({ immediateUndo: true });
                refreshAll();
              });

              const exDelBtn = document.createElement("button");
              exDelBtn.type = "button";
              exDelBtn.className = "btn icon-mini danger-hover";
              exDelBtn.textContent = "✕";
              exDelBtn.title = "移除此自定义字段";
              exDelBtn.addEventListener("click", () => {
                item.extras.splice(exIdx, 1);
                saveData({ immediateUndo: true });
                refreshAll();
              });

              exRow.appendChild(keyInp);
              exRow.appendChild(valInp);
              exRow.appendChild(exModeBtn);
              exRow.appendChild(exVisBtn);
              exRow.appendChild(exDelBtn);
              extraBox.appendChild(exRow);
            });
            card.appendChild(extraBox);
          }

          const addExtraBtn = document.createElement("button");
          addExtraBtn.type = "button";
          addExtraBtn.className = "btn-add-extra";
          addExtraBtn.textContent = "+ 添加自定义字段（如：项目背景 / 职责 / 成果指标 / 自定义标签）";
          addExtraBtn.addEventListener("click", () => {
            item.extras.push({
              id: "ex-" + Date.now().toString(36),
              label: "补充说明",
              value: "",
              mode: "text",
              hidden: false,
            });
            saveData({ immediateUndo: true });
            refreshAll();
          });
          card.appendChild(addExtraBtn);
        }

        bodyWrap.appendChild(card);
      });

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn add";
      addBtn.textContent = isCustom ? `+ 添加「${displayTitle}」条目` : meta.addLabel;
      addBtn.addEventListener("click", () => {
        const tpl = isCustom
          ? { org: "", role: "", sub: "", date: "", tech: "", techMode: "auto", desc: "", hidden: false, hide: {}, extras: [] }
          : meta.emptyTpl();
        listArr.push(tpl);
        saveData({ immediateUndo: true });
        refreshAll();
      });
      bodyWrap.appendChild(addBtn);
    } else {
      // 类型 B：整段文本或按行列表型（summary / honors / 自定义 list）
      const drawerKey = `${mod.id}-main`;
      const isBulletMode = mod.id === "honors" || (isCustom && cs.mode !== "paragraph");

      const topBar = document.createElement("div");
      topBar.className = "ta-label-bar";
      const sp = document.createElement("span");
      if (isCustom) {
        sp.textContent = cs.mode === "paragraph" ? "段落正文" : "列表内容（每行一条）";
      } else {
        sp.textContent = mod.id === "honors" ? "每行一条荣誉或证书" : "支持换行与重点加粗";
      }

      const rightControls = document.createElement("div");
      rightControls.className = "ta-btn-group";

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

      if (isBulletMode) {
        const lineVisBtn = document.createElement("button");
        lineVisBtn.type = "button";
        lineVisBtn.className = "btn-fmt" + (expandedBulletDrawers.has(drawerKey) ? " active" : "");
        lineVisBtn.textContent = "📋 逐条显隐";
        lineVisBtn.addEventListener("click", () => {
          if (expandedBulletDrawers.has(drawerKey)) expandedBulletDrawers.delete(drawerKey);
          else expandedBulletDrawers.add(drawerKey);
          renderDynamicModulesEditor();
        });
        rightControls.appendChild(lineVisBtn);
      }

      const aiBtn = document.createElement("button");
      aiBtn.type = "button";
      aiBtn.className = "btn-fmt btn-ai-spark";
      aiBtn.textContent = "✨ AI 润色";
      aiBtn.title = "使用 AI 润色、提炼亮点或精简字数（支持前后对比采纳）";
      aiBtn.addEventListener("click", () => {
        openAiPolishModal({
          title: displayTitle,
          contextDesc: `${displayTitle} ｜ 目标岗位：${v.title || "未填写"}`,
          fieldType: isBulletMode ? "bullets" : "paragraph",
          entryMeta: {
            module: displayTitle,
            name: displayTitle,
            role: v.title || "",
            tech: "",
          },
          getText: () => (isCustom ? cs.content || "" : v[mod.id] || ""),
          applyText: (nextVal) => {
            if (isCustom) cs.content = nextVal;
            else v[mod.id] = nextVal;
            saveData({ immediateUndo: true });
            refreshAll();
          },
        });
      });
      rightControls.appendChild(aiBtn);

      const boldBtn = document.createElement("button");
      boldBtn.type = "button";
      boldBtn.className = "btn-fmt";
      boldBtn.textContent = "B 加粗";

      const ta = document.createElement("textarea");
      ta.rows = 4;
      ta.placeholder = isCustom ? "输入内容，选中重点词汇可点右上角「B 加粗」" : meta.placeholder;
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

      const blockWrap = document.createElement("div");
      blockWrap.className = "sub-ta-wrap";
      blockWrap.appendChild(topBar);
      if (isBulletMode) {
        blockWrap.appendChild(
          buildBulletToggleDrawer(
            drawerKey,
            () => (isCustom ? cs.content || "" : v[mod.id] || ""),
            (nextVal) => {
              if (isCustom) cs.content = nextVal;
              else v[mod.id] = nextVal;
              ta.value = nextVal;
              saveData({ immediateUndo: true });
              renderDynamicModulesEditor();
              render();
            }
          )
        );
      }
      blockWrap.appendChild(ta);
      bodyWrap.appendChild(blockWrap);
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
      items: [{ org: "", role: "", sub: "", date: "", tech: "", techMode: "auto", desc: "", hidden: false, hide: {}, extras: [] }],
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
    .filter((l) => Boolean(l) && !l.startsWith("//"));
  return lines
    .map((l) => {
      const clean = l.replace(/^(\d+[.、)]\s*|[-•·]\s*)/, "");
      return `<li>${escRich(clean)}</li>`;
    })
    .join("");
}

function renderTechTags(tech, labelText = "技术栈", modeOverride = "auto") {
  if (!tech || !tech.trim()) return "";
  const parts = tech
    .split(/[/,，、|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return "";
  const modeCls = modeOverride === "pill" ? "force-pill" : modeOverride === "plain" ? "force-plain" : "";
  const tags = parts.map((t) => `<span class="r-tag">${esc(t)}</span>`).join("");
  const lbl = labelText ? `<span class="r-tech-label">${esc(labelText)}：</span>` : "";
  return `<div class="r-tech ${modeCls}">${lbl}<span class="r-tags">${tags}</span></div>`;
}

function renderInlineBadges(badgeStr) {
  if (!badgeStr || !badgeStr.trim()) return "";
  const parts = badgeStr
    .split(/[/,，、|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return "";
  return `<span class="r-edu-badges">${parts.map((b) => `<span class="r-edu-badge">${esc(b)}</span>`).join("")}</span>`;
}

function renderItemExtras(extras) {
  if (!Array.isArray(extras) || !extras.length) return "";
  return extras
    .filter((ex) => !ex.hidden && ex.value && ex.value.trim())
    .map((ex) => {
      const lbl = ex.label && ex.label.trim();
      if (ex.mode === "tags") {
        const parts = ex.value
          .split(/[/,，、|]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (!parts.length) return "";
        return `<div class="r-extra-line r-tech force-pill">${
          lbl ? `<span class="r-extra-label">${esc(lbl)}：</span>` : ""
        }<span class="r-tags">${parts.map((t) => `<span class="r-tag">${esc(t)}</span>`).join("")}</span></div>`;
      }
      return `<div class="r-extra-line">${
        lbl ? `<span class="r-extra-label">${esc(lbl)}：</span>` : ""
      }<span class="r-extra-val">${escRich(ex.value.trim())}</span></div>`;
    })
    .join("");
}

function looksLikeLink(str) {
  return /^(https?:\/\/|github\.com\/|gitee\.com\/|gitlab\.com\/|[\w-]+\.[a-z]{2,}\/)/i.test(String(str || "").trim());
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

function renderEntriesHtml(items, titleField = "org", techLabel = "技术栈") {
  return (items || [])
    .filter((it) => !it.hidden)
    .map((it) => {
      const hd = it.hide || {};
      const mainName = !hd[titleField] ? (it[titleField] ?? it.org ?? "") : "";
      const roleVal = !hd.role && it.role ? it.role.trim() : "";
      const subVal = !hd.sub && it.sub ? it.sub.trim() : "";
      const dateVal = !hd.date && it.date ? it.date.trim() : "";
      const techHtml = !hd.tech && it.tech ? renderTechTags(it.tech, techLabel, it.techMode || "auto") : "";
      const extrasHtml = renderItemExtras(it.extras);
      const bullets = !hd.desc ? renderBullets(it.desc || "") : "";

      const hasHead = mainName.trim() || roleVal || subVal || dateVal;
      if (!hasHead && !techHtml && !extrasHtml && !bullets) return "";

      const subHtml = subVal
        ? `<span class="r-sub ${looksLikeLink(subVal) ? "r-sub-link" : ""}">${esc(subVal)}</span>`
        : "";

      return `
      <div class="r-entry">
        ${
          hasHead
            ? `<div class="r-entry-head">
          <div class="r-entry-main">
            ${mainName.trim() ? `<span class="r-org">${esc(mainName.trim())}</span>` : ""}
            ${roleVal ? `<span class="r-role">${esc(roleVal)}</span>` : ""}
            ${subHtml}
          </div>
          ${dateVal ? `<div class="r-date">${esc(dateVal)}</div>` : ""}
        </div>`
            : ""
        }
        ${techHtml}
        ${extrasHtml}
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
      return renderEntriesHtml(v[id], "org", id === "campus" ? "关键词" : "技术栈");
    }
    if (id === "project") {
      return renderEntriesHtml(v.project, "name", "技术栈");
    }
    if (id === "education") {
      return (v.education || [])
        .filter((e) => !e.hidden)
        .map((e) => {
          const hd = e.hide || {};
          const orgVal = !hd.org && e.org ? e.org.trim() : "";
          const badgeHtml = !hd.badge && e.badge ? renderInlineBadges(e.badge) : "";
          const roleVal = !hd.role && e.role ? e.role.trim() : "";
          const dateVal = !hd.date && e.date ? e.date.trim() : "";
          const extrasHtml = renderItemExtras(e.extras);

          let descHtml = "";
          if (!hd.desc && e.desc && e.desc.trim()) {
            if (e.descMode === "bullets") {
              const b = renderBullets(e.desc);
              descHtml = b ? `<ul class="r-desc">${b}</ul>` : "";
            } else {
              descHtml = `<div class="r-edu-desc">${escRich(e.desc.trim())}</div>`;
            }
          }

          const hasHead = orgVal || badgeHtml || roleVal || dateVal;
          if (!hasHead && !extrasHtml && !descHtml) return "";
          return `
          <div class="r-entry r-edu-entry">
            ${
              hasHead
                ? `<div class="r-entry-head">
              <div class="r-entry-main">
                ${orgVal ? `<span class="r-org">${esc(orgVal)}</span>` : ""}
                ${badgeHtml}
                ${roleVal ? `<span class="r-role">${esc(roleVal)}</span>` : ""}
              </div>
              ${dateVal ? `<div class="r-date">${esc(dateVal)}</div>` : ""}
            </div>`
                : ""
            }
            ${extrasHtml}
            ${descHtml}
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
        .filter((s) => !s.hidden)
        .map((s) => {
          const hd = s.hide || {};
          const lbl = !hd.label && s.label && s.label.trim() ? s.label.trim() : "";
          const cnt = !hd.content && s.content && s.content.trim() ? s.content.trim() : "";
          if (!lbl && !cnt) return "";
          return `
          <div class="r-skill-row">
            ${lbl ? `<span class="r-skill-label">${esc(lbl)}</span>` : ""}
            ${cnt ? `<span class="r-skill-content">${escRich(cnt)}</span>` : ""}
          </div>
        `;
        })
        .join("");
    }
    if (id.startsWith("custom-") && v.customSections && v.customSections[id]) {
      const cs = v.customSections[id];
      if (cs.type === "entries") {
        return renderEntriesHtml(cs.items || [], "org", "关键词");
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

/* ================= 一键直接生成并下载高清 PDF（无需系统打印弹窗） ================= */
function paginateCloneForA4(clone, pageW, singlePageH, padYmm) {
  if (clone.offsetHeight <= singlePageH + 6) {
    const exactH = Math.round(singlePageH);
    clone.style.height = `${exactH}px`;
    clone.style.minHeight = `${exactH}px`;
    clone.style.overflow = "hidden";
    return 1;
  }

  const padPx = Math.max(24, Math.round((padYmm || 13) * (pageW / 210)));
  const blocks = clone.querySelectorAll(
    ".r-section h2, .r-entry-head, .r-tech, .r-extra-line, .r-desc li, .r-edu-desc, .r-skill-row, .r-summary"
  );

  blocks.forEach((el) => {
    const cloneTop = clone.getBoundingClientRect().top;
    const rect = el.getBoundingClientRect();
    const topY = rect.top - cloneTop;
    const botY = rect.bottom - cloneTop;
    const h = botY - topY;
    if (h <= 0 || h > singlePageH * 0.6) return;

    const pageIdx = Math.floor(topY / singlePageH);
    const isHeading = el.matches(".r-section h2");
    const bottomSafe = (pageIdx + 1) * singlePageH - Math.round(padPx * 0.7) - (isHeading ? 44 : 0);

    if (botY > bottomSafe) {
      const nextTop = (pageIdx + 1) * singlePageH + padPx;
      const push = Math.ceil(nextTop - topY);
      if (push > 0) {
        const curMt = parseFloat(window.getComputedStyle(el).marginTop) || 0;
        el.style.marginTop = `${curMt + push}px`;
      }
    }
  });

  const totalPages = Math.max(1, Math.ceil((clone.offsetHeight - 6) / singlePageH));
  const totalH = Math.round(totalPages * singlePageH);
  clone.style.height = `${totalH}px`;
  clone.style.minHeight = `${totalH}px`;
  clone.style.overflow = "hidden";
  return totalPages;
}

function collectContactLinks(clone, pageW, singlePageH) {
  const links = [];
  const cloneRect = clone.getBoundingClientRect();
  clone
    .querySelectorAll('.r-contact-item[data-kind="email"], .r-contact-item[data-kind="link"], .r-sub-link')
    .forEach((el) => {
      const raw = (el.textContent || "").trim();
      if (!raw) return;
      let url = raw;
      if (el.dataset.kind === "email") {
        url = raw.startsWith("mailto:") ? raw : `mailto:${raw}`;
      } else if (!/^https?:\/\//i.test(raw)) {
        url = `https://${raw}`;
      }
      const r = el.getBoundingClientRect();
      const topPx = r.top - cloneRect.top;
      if (topPx >= 0) {
        const pageIdx = Math.floor(topPx / singlePageH);
        const pxToMm = 210 / pageW;
        links.push({
          page: pageIdx,
          x: (r.left - cloneRect.left) * pxToMm,
          y: (topPx - pageIdx * singlePageH) * pxToMm,
          w: r.width * pxToMm,
          h: r.height * pxToMm,
          url,
        });
      }
    });
  return links;
}

let isExportingPdf = false;

$("#btn-print").addEventListener("click", async () => {
  if (isExportingPdf) return;
  const btn = $("#btn-print");
  const origLabel = btn.textContent;

  if (!window.modernScreenshot || !window.jspdf || !window.jspdf.jsPDF) {
    alert("PDF 渲染组件尚未加载完成，请刷新页面后重试。");
    return;
  }

  isExportingPdf = true;
  btn.disabled = true;
  btn.textContent = "⏳ 正在导出 PDF...";

  let host = null;
  try {
    const p = data.profile;
    const v = curVersion();
    const rawName = [p.name, v.title, v.name].filter((s) => s && s.trim()).join("-") || "个人简历";
    const safeFilename = rawName.replace(/[\\/:*?"<>|]+/g, "-").trim() + ".pdf";

    // 创建 1:1 真实 A4 离屏渲染舞台（不受右侧预览缩放影响）
    host = document.createElement("div");
    host.style.cssText =
      "position:fixed;left:0;top:0;width:210mm;z-index:-9999;pointer-events:none;background:#ffffff;overflow:visible;";
    const clone = $("#resume").cloneNode(true);
    clone.removeAttribute("id");
    clone.style.transform = "none";
    clone.style.boxShadow = "none";
    clone.style.margin = "0";
    host.appendChild(clone);
    document.body.appendChild(host);

    // 等待字体就绪
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const pageW = clone.offsetWidth || 794;
    const singlePageH = pageW * (297 / 210);
    const totalPages = paginateCloneForA4(clone, pageW, singlePageH, v.style?.padY);
    const totalH = Math.round(totalPages * singlePageH);
    const links = collectContactLinks(clone, pageW, singlePageH);

    // 3x 超采样高清渲染（约 288 DPI，完整保留渐变、圆角、CSS Grid 与自定义配色）
    const SCALE = 3;
    const fullCanvas = await window.modernScreenshot.domToCanvas(clone, {
      width: pageW,
      height: totalH,
      scale: SCALE,
      backgroundColor: "#ffffff",
    });

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const sliceH = Math.round(singlePageH * SCALE);
    for (let i = 0; i < totalPages; i++) {
      if (i > 0) pdf.addPage("a4", "portrait");

      const pageCanvas = document.createElement("canvas");
      pageCanvas.width = fullCanvas.width;
      pageCanvas.height = sliceH;
      const ctx = pageCanvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, pageCanvas.width, sliceH);

      const sy = i * sliceH;
      const sh = Math.min(sliceH, fullCanvas.height - sy);
      if (sh > 0) {
        ctx.drawImage(fullCanvas, 0, sy, fullCanvas.width, sh, 0, 0, pageCanvas.width, sh);
      }

      const imgData = pageCanvas.toDataURL("image/jpeg", 0.95);
      pdf.addImage(imgData, "JPEG", 0, 0, 210, 297, undefined, "FAST");

      links
        .filter((lk) => lk.page === i)
        .forEach((lk) => {
          pdf.link(lk.x, lk.y, lk.w, lk.h, { url: lk.url });
        });
    }

    pdf.save(safeFilename);
    updateSaveBadge("PDF 已导出下载");
  } catch (err) {
    console.error("PDF Export Error:", err);
    alert("导出 PDF 失败：" + (err && err.message ? err.message : "未知错误"));
  } finally {
    if (host) host.remove();
    isExportingPdf = false;
    btn.disabled = false;
    btn.textContent = origLabel;
  }
});

/* ================= 统一刷新入口 ================= */
function refreshAll() {
  syncBasicFieldVisUI();
  renderDynamicModulesEditor();
  syncDesignControls();
  renderModulePanel();
  render();
}

/* ================= 纯前端 AI 大模型配置与单条经历流式润色引擎 ================= */
const AI_CFG_KEY = "autojianli-ai-config";

const AI_PROVIDERS = {
  deepseek: { baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat", name: "DeepSeek" },
  qwen: { baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-plus", name: "通义千问" },
  kimi: { baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k", name: "Kimi" },
  silicon: { baseUrl: "https://api.siliconflow.cn/v1", model: "Qwen/Qwen2.5-72B-Instruct", name: "硅基流动" },
  glm: { baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4-flash", name: "智谱 GLM" },
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", name: "OpenAI" },
};

function loadAiConfig() {
  try {
    const raw = localStorage.getItem(AI_CFG_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { baseUrl: "https://api.deepseek.com/v1", apiKey: "", model: "deepseek-chat" };
}

let aiConfig = loadAiConfig();

function saveAiConfig() {
  localStorage.setItem(AI_CFG_KEY, JSON.stringify(aiConfig));
  syncAiStatusBadge();
}

function resolveChatEndpoint(baseUrl) {
  let u = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!u) return "";
  if (/\/chat\/completions$/i.test(u)) return u;
  if (/\/v\d+$/i.test(u)) return `${u}/chat/completions`;
  return `${u}/v1/chat/completions`;
}

function syncAiStatusBadge() {
  const dot = $("#ai-status-dot");
  const txt = $("#ai-status-text");
  const ready = Boolean(aiConfig.apiKey && aiConfig.apiKey.trim() && aiConfig.baseUrl && aiConfig.model);
  if (dot) dot.classList.toggle("ready", ready);
  if (txt) txt.textContent = ready ? `✨ AI 已就绪` : `✨ AI 设置`;
}

/* ---------- AI 设置弹窗控制 ---------- */
let reopenPolishAfterCfg = false;

function openAiConfigModal(fromPolish = false) {
  reopenPolishAfterCfg = fromPolish;
  $("#ai-base-url").value = aiConfig.baseUrl || "";
  $("#ai-api-key").value = aiConfig.apiKey || "";
  $("#ai-model").value = aiConfig.model || "";
  const msg = $("#ai-test-msg");
  msg.hidden = true;
  msg.className = "ai-test-msg";
  highlightMatchingPreset();
  $("#ai-config-modal").hidden = false;
}

function closeAiConfigModal() {
  $("#ai-config-modal").hidden = true;
  if (reopenPolishAfterCfg) {
    reopenPolishAfterCfg = false;
    $("#ai-polish-modal").hidden = false;
  }
}

function highlightMatchingPreset() {
  const curUrl = ($("#ai-base-url").value || "").trim().replace(/\/+$/, "");
  document.querySelectorAll("#ai-provider-presets .preset-chip").forEach((btn) => {
    const p = AI_PROVIDERS[btn.dataset.provider];
    btn.classList.toggle("active", Boolean(p && p.baseUrl === curUrl));
  });
}

$("#btn-ai-settings").addEventListener("click", () => openAiConfigModal(false));
$("#btn-ai-cfg-close").addEventListener("click", closeAiConfigModal);
$("#ai-config-modal").addEventListener("click", (e) => {
  if (e.target === $("#ai-config-modal")) closeAiConfigModal();
});

$("#ai-provider-presets").addEventListener("click", (e) => {
  const chip = e.target.closest(".preset-chip");
  if (!chip) return;
  const p = AI_PROVIDERS[chip.dataset.provider];
  if (!p) return;
  $("#ai-base-url").value = p.baseUrl;
  $("#ai-model").value = p.model;
  highlightMatchingPreset();
  $("#ai-api-key").focus();
});

$("#ai-base-url").addEventListener("input", highlightMatchingPreset);

$("#btn-toggle-key").addEventListener("click", () => {
  const inp = $("#ai-api-key");
  const isPwd = inp.type === "password";
  inp.type = isPwd ? "text" : "password";
  $("#btn-toggle-key").textContent = isPwd ? "隐藏" : "显示";
});

$("#btn-ai-clear").addEventListener("click", () => {
  if (!confirm("确定清空保存在本地浏览器的 API Key？")) return;
  aiConfig.apiKey = "";
  $("#ai-api-key").value = "";
  saveAiConfig();
  showAiTestMsg("已清除本地保存的 API Key。", "ok");
});

function showAiTestMsg(text, kind) {
  const el = $("#ai-test-msg");
  el.hidden = false;
  el.className = `ai-test-msg ${kind || ""}`;
  el.textContent = text;
}

$("#btn-ai-test").addEventListener("click", async () => {
  const baseUrl = $("#ai-base-url").value.trim();
  const apiKey = $("#ai-api-key").value.trim();
  const model = $("#ai-model").value.trim();
  if (!baseUrl || !apiKey || !model) {
    showAiTestMsg("请先填写完整的接口地址、API Key 和模型名称。", "err");
    return;
  }
  const btn = $("#btn-ai-test");
  btn.disabled = true;
  btn.textContent = "⏳ 测试中...";
  showAiTestMsg("正在连接大模型接口...", "");
  try {
    const endpoint = resolveChatEndpoint(baseUrl);
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "回复 OK 两个字母即可" }],
        max_tokens: 12,
        stream: false,
      }),
    });
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => "");
      throw new Error(`HTTP ${resp.status}：${errTxt.slice(0, 140) || resp.statusText}`);
    }
    const json = await resp.json();
    const reply = json?.choices?.[0]?.message?.content?.trim() || "成功";
    aiConfig = { baseUrl, apiKey, model };
    saveAiConfig();
    showAiTestMsg(`✅ 连通成功！模型响应：「${reply.slice(0, 24)}」（配置已自动保存）`, "ok");
  } catch (err) {
    showAiTestMsg(`❌ 连接失败：${err.message || "请检查接口地址、跨域支持或 API Key"}`, "err");
  } finally {
    btn.disabled = false;
    btn.textContent = "⚡ 测试连通性";
  }
});

$("#btn-ai-save").addEventListener("click", () => {
  aiConfig = {
    baseUrl: $("#ai-base-url").value.trim(),
    apiKey: $("#ai-api-key").value.trim(),
    model: $("#ai-model").value.trim(),
  };
  saveAiConfig();
  closeAiConfigModal();
});

/* ---------- 单条经历 AI 润色工作台控制 ---------- */
let currentPolishSession = null;
let currentPolishMode = "star";
let activeAbortCtrl = null;

const POLISH_MODE_PROMPTS = {
  star: "采用经典 STAR 法则（背景/痛点 -> 核心技术行动 -> 量化业务结果）重构每一条要点。使用强有力的专业动词开头（如主导、设计、重构、攻克、搭建），突出候选人的核心个人贡献。",
  quantify:
    "重点强化成果与业务价值量化表达（如性能提升、耗时降低、吞吐量/并发承载、研发提效、覆盖规模等），并将最关键的 1~2 个核心数据或技术亮点用 **加粗语法** 包裹（如 **LCP 降低 62%**）。注意：若原文未提供具体数字，请使用 **[X]%** 或 **[N]+** 占位符提示用户填入真实数字，严禁凭空捏造虚假数据！",
  concise:
    "在不丢失核心技术含金量与量化成果的前提下，大幅删减口水话、虚词和重复铺垫，将字数压缩精炼 30%~45%，句式紧凑干练，非常适合控制一页纸篇幅。",
  depth:
    "结合候选人的目标求职岗位与技术栈，将平铺直叙的日常流水账升级为体现底层原理、架构设计思维、工程化规范或复杂业务抽象能力的资深专业表达。",
  grammar:
    "严格保留原文事实与结构，修正语病、标点与不通顺表述，统一为专业、克制、规范的中文简历书面语。",
};

function countActiveStats(str) {
  const clean = String(str || "")
    .split("\n")
    .filter((l) => l.trim() && !l.trim().startsWith("//"));
  const chars = clean.join("").length;
  return `${chars} 字 · ${clean.length} 行`;
}

function cleanAiOutput(raw) {
  return String(raw || "")
    .replace(/^```[\w-]*\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .trim();
}

function syncPolishActionBtns() {
  const hasRes = Boolean($("#ai-result-text").value.trim()) && !activeAbortCtrl;
  $("#btn-polish-replace").disabled = !hasRes;
  $("#btn-polish-keep-both").disabled = !hasRes;
  $("#res-char-count").textContent = countActiveStats($("#ai-result-text").value);
}

function openAiPolishModal(session) {
  currentPolishSession = session;
  const rawFull = session.getText() || "";
  const activeLines = rawFull
    .split("\n")
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n")
    .trim();

  $("#ai-polish-title").textContent = `✨ AI 润色 · ${session.title}`;
  $("#ai-polish-ctx").textContent = session.contextDesc || "结合岗位上下文智能优化表达";
  $("#ai-orig-text").value = activeLines || "（当前内容为空，AI 将根据你的标题、角色与技术栈为你起草参考初稿）";
  $("#orig-char-count").textContent = activeLines ? countActiveStats(activeLines) : "空初稿起草模式";
  $("#ai-result-text").value = "";
  $("#res-char-count").textContent = "等待生成";
  $("#ai-polish-err").hidden = true;

  syncPolishActionBtns();
  $("#ai-polish-modal").hidden = false;

  // 若尚未配置 API Key，贴心自动弹出接口设置面板，保存后无缝回到润色台
  if (!aiConfig.apiKey || !aiConfig.apiKey.trim()) {
    $("#ai-polish-modal").hidden = true;
    openAiConfigModal(true);
    showAiTestMsg("💡 首次使用 AI 润色，请先填入你的大模型 API Key（点击上方平台预设可一键填地址）", "");
  }
}

function closeAiPolishModal() {
  if (activeAbortCtrl) {
    activeAbortCtrl.abort();
    activeAbortCtrl = null;
  }
  $("#ai-polish-modal").hidden = true;
  currentPolishSession = null;
}

$("#btn-polish-close").addEventListener("click", closeAiPolishModal);
$("#btn-polish-cancel").addEventListener("click", closeAiPolishModal);
$("#btn-polish-open-cfg").addEventListener("click", () => {
  $("#ai-polish-modal").hidden = true;
  openAiConfigModal(true);
});

$("#polish-modes").addEventListener("click", (e) => {
  const btn = e.target.closest(".pmode-btn");
  if (!btn) return;
  currentPolishMode = btn.dataset.mode;
  document.querySelectorAll("#polish-modes .pmode-btn").forEach((b) => {
    b.classList.toggle("active", b === btn);
  });
});

$("#ai-result-text").addEventListener("input", syncPolishActionBtns);

async function runAiPolish() {
  if (activeAbortCtrl) {
    activeAbortCtrl.abort();
    activeAbortCtrl = null;
    $("#btn-ai-run").textContent = "✨ 重新润色";
    syncPolishActionBtns();
    return;
  }

  if (!aiConfig.apiKey || !aiConfig.baseUrl || !aiConfig.model) {
    $("#ai-polish-modal").hidden = true;
    openAiConfigModal(true);
    return;
  }
  if (!currentPolishSession) return;

  const v = curVersion();
  const rawFull = currentPolishSession.getText() || "";
  const activeDraft = rawFull
    .split("\n")
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n")
    .trim();

  const customInst = $("#ai-custom-inst").value.trim();
  const modePrompt = POLISH_MODE_PROMPTS[currentPolishMode] || POLISH_MODE_PROMPTS.star;
  const ft = currentPolishSession.fieldType;
  const meta = currentPolishSession.entryMeta || {};

  const formatRule =
    ft === "bullets"
      ? "请按每行一条要点的格式输出（使用 `1. `、`2. `、`3. ` 编号开头，每条占一行，控制在 2~4 条精炼要点）。"
      : ft === "skill"
      ? "这是一条专业技能描述，请输出紧凑专业的单段技能说明（使用分号分隔熟练度层次，如 精通...；熟练...；熟悉...）。"
      : "请输出凝练流畅的段落文本（2~3 句话即可，不要加项目编号）。";

  const sysPrompt = [
    "你是一位拥有 10 年大厂招聘与资深简历辅导经验的中文简历专家。",
    "你的任务是对用户的单段简历内容进行高质量润色（若原文为空，则根据提供的条目信息起草一份高质量参考初稿）。",
    "【严格输出规范】：",
    "1. 只直接输出润色后的简历正文！严禁输出任何寒暄解释（如“好的”、“润色如下”）、严禁包裹 Markdown 代码块（```）、严禁输出标题。",
    `2. 格式要求：${formatRule}`,
    "3. 加粗语法：可在每条中最核心的 1~2 处量化指标或关键技术词两侧使用 `**重点内容**` 进行加粗，切勿满篇加粗。",
    `4. 本次润色核心策略：${modePrompt}`,
  ].join("\n");

  const userPrompt = [
    `【候选人目标岗位】：${v.title || "通用专业岗位"}`,
    `【所属模块】：${meta.module || ""}`,
    meta.name ? `【条目名称】：${meta.name}` : "",
    meta.role ? `【担任角色】：${meta.role}` : "",
    meta.tech ? `【相关技术栈/标签】：${meta.tech}` : "",
    customInst ? `【用户额外定制要求】：${customInst}` : "",
    "",
    activeDraft ? `【待润色原稿】：\n${activeDraft}` : "【待润色原稿】：（当前为空，请结合上述条目名称、角色与技术栈直接起草 3 条专业参考要点，数据处用 **[X]%** 占位）",
  ]
    .filter(Boolean)
    .join("\n");

  const errBox = $("#ai-polish-err");
  errBox.hidden = true;
  const resTa = $("#ai-result-text");
  resTa.value = "";
  $("#res-char-count").textContent = "正在生成...";

  const runBtn = $("#btn-ai-run");
  activeAbortCtrl = new AbortController();
  runBtn.textContent = "⏹ 停止生成";
  $("#btn-polish-replace").disabled = true;
  $("#btn-polish-keep-both").disabled = true;

  try {
    const endpoint = resolveChatEndpoint(aiConfig.baseUrl);
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${aiConfig.apiKey}`,
      },
      signal: activeAbortCtrl.signal,
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [
          { role: "system", content: sysPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.55,
        stream: true,
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => "");
      throw new Error(`接口返回 HTTP ${resp.status}：${errBody.slice(0, 160) || resp.statusText}`);
    }

    const ctype = resp.headers.get("content-type") || "";
    if (resp.body && ctype.includes("text/event-stream")) {
      const reader = resp.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let fullText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed?.choices?.[0]?.delta?.content || "";
            if (delta) {
              fullText += delta;
              resTa.value = cleanAiOutput(fullText);
              resTa.scrollTop = resTa.scrollHeight;
              $("#res-char-count").textContent = countActiveStats(resTa.value);
            }
          } catch (_) {}
        }
      }
      resTa.value = cleanAiOutput(fullText);
    } else {
      // 兼容不支持 SSE 流式的代理接口
      const json = await resp.json();
      const txt = json?.choices?.[0]?.message?.content || "";
      resTa.value = cleanAiOutput(txt);
    }
  } catch (err) {
    if (err.name !== "AbortError") {
      errBox.hidden = false;
      errBox.textContent = `⚠️ 生成失败：${err.message || "请检查接口配置或网络连接"}`;
    }
  } finally {
    activeAbortCtrl = null;
    runBtn.textContent = "✨ 重新生成";
    syncPolishActionBtns();
  }
}

$("#btn-ai-run").addEventListener("click", runAiPolish);

// 方式 1：直接替换应用（保留此前已手动隐藏的 // 行，同时记录撤销点）
$("#btn-polish-replace").addEventListener("click", () => {
  if (!currentPolishSession) return;
  const polished = $("#ai-result-text").value.trim();
  if (!polished) return;

  const prevFull = currentPolishSession.getText() || "";
  const prevHiddenLines = prevFull
    .split("\n")
    .filter((l) => l.trim().startsWith("//"));

  const finalVal =
    currentPolishSession.fieldType === "bullets" && prevHiddenLines.length
      ? `${polished}\n${prevHiddenLines.join("\n")}`
      : polished;

  currentPolishSession.applyText(finalVal);
  updateSaveBadge("已应用 AI 润色");
  closeAiPolishModal();
});

// 方式 2：安全采纳并保留原稿（要点模式下将原稿转为 // 隐藏行留在卡片里；段落模式下自动存历史快照！）
$("#btn-polish-keep-both").addEventListener("click", () => {
  if (!currentPolishSession) return;
  const polished = $("#ai-result-text").value.trim();
  if (!polished) return;

  const prevFull = currentPolishSession.getText() || "";
  if (currentPolishSession.fieldType === "bullets" && prevFull.trim()) {
    const commentedOrig = prevFull
      .split("\n")
      .filter((l) => l.trim())
      .map((l) => (l.trim().startsWith("//") ? l : `// ${l.trimStart()}`))
      .join("\n");
    currentPolishSession.applyText(`${polished}\n${commentedOrig}`);
    updateSaveBadge("已采纳（原稿已转隐藏保留）");
  } else {
    createSnapshot(`AI润色前原稿保护 · ${currentPolishSession.title}`, true);
    currentPolishSession.applyText(polished);
    updateSaveBadge("已采纳（原稿已存快照）");
  }
  closeAiPolishModal();
});

/* ================= 启动初始化 ================= */
initThemes();
refreshPhotoUI();
syncVersionBar();
syncUndoButtons();
syncAiStatusBadge();
refreshAll();
updateSaveBadge("已自动备份");
