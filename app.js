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
  { id: "modern", name: "清雅大厂", desc: "互联网/研发", dot: "#2563eb", preview: "single-blue", defaults: { showIcons: true, showEn: false, pillTags: true, timeline: false } },
  { id: "ivy", name: "投行咨询", desc: "金融/外企/保研", dot: "#111827", preview: "ivy", defaults: { showIcons: false, showEn: false, pillTags: false, timeline: false } },
  { id: "navy", name: "深海商务", desc: "社招/管理通用", dot: "#0f2942", preview: "banner-navy", defaults: { showIcons: true, showEn: false, pillTags: true, timeline: false } },
  { id: "aurora", name: "极光产品", desc: "产品/运营/SaaS", dot: "#4f46e5", preview: "aurora", defaults: { showIcons: true, showEn: false, pillTags: true, timeline: true } },
  { id: "sidebar", name: "现代双栏", desc: "顶栏+右侧分栏", dot: "#1e3a5f", preview: "right-side", twoCol: true, defaults: { showIcons: true, showEn: false, pillTags: true, timeline: false } },
  { id: "nordic", name: "森系左栏", desc: "通高左侧专栏", dot: "#113a37", preview: "left-side", twoCol: true, defaults: { showIcons: true, showEn: false, pillTags: true, timeline: false } },
  { id: "editorial", name: "暖调先锋", desc: "设计/创意/媒体", dot: "#c2410c", preview: "warm-head", defaults: { showIcons: true, showEn: false, pillTags: true, timeline: false } },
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
    gender: false,
    title: false,
    phone: false,
    email: false,
    city: false,
    meta: false,
    internDuration: false,
    availTime: false,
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
          intro: "面向企业级 BI 场景的低代码实时数据可视化编排平台，支持业务方拖拽搭建与实时大屏监控。",
          background: "解决原有静态报表刷新延迟高、定制开发成本高及海量明细渲染卡顿问题。",
          highlights: "1. 设计声明式低代码图表编排协议，支持 **25+ 图表组件** 自由拖拽、联动过滤与主题定制；\n2. 引入 Web Worker 数据聚合与虚拟滚动分片渲染，流畅承载 **十万级明细数据** 实时刷新。",
          hidden: false,
          desc: "",
          rawDraft: "",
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
    if (!obj._hideEnMigrated) {
      v.style.showEn = false;
    }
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
        if (!it.labelShow || typeof it.labelShow !== "object") it.labelShow = {};
        if (!Array.isArray(it.extras)) it.extras = [];
        if (!it.techMode) it.techMode = "auto";
        // 兼容旧版项目数据：把原先「难点与成果 (desc)」无损迁移到可编辑字段，确保预览内容不丢失
        if (k === "project") {
          if (typeof it.rawDraft !== "string") it.rawDraft = "";
          if (it._proj3Migrated) {
            if (it.duty && it.duty.trim()) {
              it.extras.push({
                id: "ex-duty-" + Date.now().toString(36),
                label: "个人职责",
                value: it.duty.trim(),
                mode: "text",
                hidden: false,
              });
              it.duty = "";
            }
            delete it._proj3Migrated;
          }
          if (it.desc && String(it.desc).trim()) {
            if (!it.highlights || !String(it.highlights).trim()) {
              it.highlights = String(it.desc);
              if (it.descMode && !it.highlightsMode) it.highlightsMode = it.descMode;
              if (it.hide.desc) it.hide.highlights = true;
            } else {
              const trimmedDesc = String(it.desc).trim();
              const exists = it.extras.some((ex) => ex && String(ex.value || "").trim() === trimmedDesc);
              if (!exists) {
                it.extras.push({
                  id: "ex-desc-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5),
                  label: "难点与成果",
                  value: trimmedDesc,
                  mode: "text",
                  hidden: Boolean(it.hide.desc),
                });
              }
            }
            it.desc = "";
          }
        }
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
  obj._hideEnMigrated = true;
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

function showToast(msg, kind = "") {
  const host = document.querySelector("#toast-host");
  if (!host) return;
  const item = document.createElement("div");
  item.className = `toast-item ${kind}`;
  item.textContent = msg;
  host.appendChild(item);
  setTimeout(() => {
    item.style.opacity = "0";
    item.style.transition = "opacity 0.2s";
    setTimeout(() => item.remove(), 220);
  }, 2800);
}

function updateSaveBadge(msg, isErr = false) {
  const pill = document.querySelector("#btn-save-status");
  if (pill) pill.classList.toggle("is-err", Boolean(isErr));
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
  data._updatedAt = Date.now();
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

  // 1. 写入 LocalStorage（若因旧快照撑满 5MB 配额导致失败，优先清掉 LocalStorage 里的快照缓存再重试，确保主数据必存成功！）
  let lsSaved = false;
  try {
    localStorage.setItem(STORAGE_KEY, curJson);
    lsSaved = true;
  } catch (e) {
    try {
      localStorage.removeItem(SNAPSHOT_KEY);
      localStorage.setItem(STORAGE_KEY, curJson);
      lsSaved = true;
    } catch (e2) {
      console.warn("LocalStorage quota exceeded, falling back to IndexedDB:", e2);
    }
  }

  // 2. 异步写入大容量 IndexedDB（突破 5MB 限制且抗缓存清理误伤）
  idbSet(STORAGE_KEY, JSON.parse(curJson)).then((ok) => {
    if (!lsSaved && !ok) {
      updateSaveBadge("⚠️ 浏览器存储受限", true);
      showToast("浏览器本地存储失败，建议在「备份中心」下载 JSON 备份！", "err");
    }
  });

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

  updateSaveBadge(linkedFileHandle ? "已同步本地磁盘" : lsSaved ? undefined : "已存大容量库");
}

function stripPhotoForLiteSnap(snap) {
  const copy = JSON.parse(JSON.stringify(snap));
  if (copy.data && copy.data.profile && copy.data.profile.photo) {
    copy.data.profile.photo = "";
  }
  return copy;
}

function persistSnapshots() {
  // 全量快照始终完整写入 IndexedDB（不占 LocalStorage 5MB 配额）
  idbSet(SNAPSHOT_KEY, snapshots);
  // LocalStorage 仅缓存最近 5 条去图轻量快照，避免撑爆配额影响主简历保存
  try {
    const lite = snapshots.slice(0, 5).map(stripPhotoForLiteSnap);
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(lite));
  } catch (e) {
    try {
      localStorage.removeItem(SNAPSHOT_KEY);
    } catch (_) {}
  }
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
  if (!silent) {
    updateSaveBadge("快照已保存");
    showToast(`✅ 已保存快照「${snap.label}」`, "ok");
  }
}

// 启动后异步校验 IndexedDB：按 _updatedAt 比较，永远以更新的一份为准，绝不用旧 LocalStorage 覆盖新 IndexedDB！
(async function verifyAndRecoverFromIDB() {
  const [idbData, idbSnaps] = await Promise.all([idbGet(STORAGE_KEY), idbGet(SNAPSHOT_KEY)]);
  if (Array.isArray(idbSnaps) && idbSnaps.length >= snapshots.length) {
    snapshots = idbSnaps;
    renderSnapList();
  }
  const idbNewer = Boolean(
    idbData &&
      idbData.versions &&
      (!hadLocalDataOnBoot || (idbData._updatedAt || 0) > (data._updatedAt || 0))
  );
  if (idbNewer) {
    data = normalizeDataShape(idbData);
    saveData({ skipUndo: true });
    syncAllInputsFromState();
    initThemes();
    refreshPhotoUI();
    syncVersionBar();
    refreshAll();
    updateSaveBadge("已从防丢库恢复最新数据");
  } else if (hadLocalDataOnBoot && snapshots.length === 0) {
    createSnapshot("升级保护 · 初始自动备份", true);
  } else {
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
    const key = e.key.toLowerCase();
    if (key === "s") {
      e.preventDefault();
      const v = curVersion();
      saveData({ immediateUndo: true });
      createSnapshot(`Ctrl+S 存档 · ${v.name} (${formatTime(Date.now()).slice(6)})`, false);
      return;
    }
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return; // 输入框内保留浏览器原生文本撤销
    if (key === "z" && !e.shiftKey) {
      e.preventDefault();
      doUndo();
    } else if (key === "y" || (key === "z" && e.shiftKey)) {
      e.preventDefault();
      doRedo();
    }
  }
});

// 一键立即存快照（不依赖可能被内置浏览器屏蔽的 window.prompt）
$("#btn-quick-snap").addEventListener("click", () => {
  const v = curVersion();
  saveData({ immediateUndo: true });
  createSnapshot(`手动存档 · ${v.name} (${formatTime(Date.now()).slice(6)})`, false);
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
const projectCardModes = new WeakMap(); // item -> "fields" | "whole"
const collapsedProjectItems = new WeakSet(); // item -> folded
const expandedProjectVis = new WeakSet(); // item -> field visibility drawer open
const expandedProjFieldMore = new Set(); // `${idx}-${key}` -> extra format toolbar open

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
      { key: "desc", label: "工作业绩", type: "textarea", rows: 4, isBullets: true, allowDescMode: true, defaultDescMode: "bullets" },
    ],
  },
  project: {
    title: "项目经历",
    en: "PROJECTS",
    kind: "list",
    supportsExtras: true,
    addLabel: "+ 添加项目经历",
    emptyTpl: () => ({
      name: "",
      role: "",
      sub: "",
      date: "",
      tech: "",
      techMode: "auto",
      intro: "",
      background: "",
      highlights: "",
      desc: "",
      rawDraft: "",
      descMode: "free",
      hidden: false,
      hide: {},
      labelShow: {},
      extras: [],
    }),
    itemTitle: (it, i) => it.name || `项目经历 ${i + 1}`,
    fields: [
      { key: "name", label: "项目名称" },
      { key: "role", label: "你的角色", placeholder: "如：前端负责人 / 独立开发" },
      { key: "date", label: "项目时间", placeholder: "如 2024.03 - 2024.11（不想展示可点右侧隐藏）" },
      { key: "sub", label: "项目链接/副标", placeholder: "如 github.com/xxx 或 线上地址（可留空）" },
      { key: "tech", label: "技术栈", placeholder: "用 / 分隔，如 React / TypeScript / Vite", isTech: true },
      {
        key: "intro",
        label: "项目简介",
        type: "textarea",
        rows: 2,
        placeholder: "1-2 句话概括项目定位、用户规模与核心功能（可留空，留空不显示）",
        subBlock: true,
        defaultShowLabel: true,
        allowDescMode: true,
        defaultDescMode: "free",
      },
      {
        key: "background",
        label: "背景与目标",
        type: "textarea",
        rows: 2,
        placeholder: "说明业务痛点、技术瓶颈或项目立项的核心目标（可留空）",
        subBlock: true,
        defaultShowLabel: true,
        allowDescMode: true,
        defaultDescMode: "free",
      },
      {
        key: "highlights",
        label: "技术亮点",
        type: "textarea",
        rows: 4,
        placeholder: "描述核心架构设计、关键技术方案、难点攻克与量化成果（支持自由换行与空行分段）",
        subBlock: true,
        defaultShowLabel: true,
        isBullets: true,
        allowDescMode: true,
        defaultDescMode: "free",
      },
      {
        key: "rawDraft",
        label: "整段项目经历 · 智能识别填入",
        type: "project-autofill",
      },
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
      { key: "desc", label: "实习内容", type: "textarea", rows: 3, isBullets: true, allowDescMode: true, defaultDescMode: "bullets" },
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
      { key: "desc", label: "主要事迹", type: "textarea", rows: 3, isBullets: true, allowDescMode: true, defaultDescMode: "bullets" },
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

/* ================= 整段项目经历解析与自动回填引擎 ================= */
const PROJ_FIELD_LABELS = {
  name: "项目名称",
  role: "你的角色",
  date: "项目时间",
  sub: "项目链接/副标",
  tech: "技术栈",
  intro: "项目简介",
  background: "背景与目标",
  highlights: "技术亮点",
};

const PROJ_STANDARD_KEY_RULES = [
  { key: "name", re: /^(?:项目名称|项目名|项目标题|名称|项目)$/i },
  { key: "role", re: /^(?:你的角色|担任角色|项目角色|角色|担任岗位|岗位|职位)$/i },
  { key: "date", re: /^(?:项目时间|项目周期|研发时间|起止时间|时间|周期|日期)$/i },
  { key: "sub", re: /^(?:项目链接|项目地址|线上地址|开源地址|仓库地址|代码仓库|演示地址|副标|链接|网址|github|gitee|gitlab|demo|url)$/i },
  { key: "tech", re: /^(?:技术栈|核心技术|使用技术|技术选型|技术关键词|开发技术|技术栈\/标签|关键词|技术)$/i },
  { key: "intro", re: /^(?:项目简介|项目概述|项目介绍|项目描述|简介|概述)$/i },
  { key: "background", re: /^(?:背景与目标|项目背景与目标|项目背景|业务背景|立项背景|项目目标|背景|目标)$/i },
  { key: "highlights", re: /^(?:技术亮点|核心技术亮点|核心亮点|项目亮点|架构亮点|核心工作|主要工作|工作内容|项目内容|亮点)$/i },
  { key: "descOrExtra", re: /^(?:难点与成果|项目难点与成果|项目难点|技术难点|核心难点|难点)$/i },
];

const PROJ_KNOWN_EXTRA_RE =
  /^(?:个人职责|核心职责|职责分工|项目职责|职责|项目成果|核心成果|落地成果|量化成果|成果|项目效果|上线效果|业务价值|项目价值|项目收获|个人贡献|主要贡献|团队规模|人员规模|项目规模|获奖情况|项目奖项|项目总结|负责模块|模块职责|系统架构|架构设计)$/i;

const PROJ_ROLE_HINT_RE =
  /(?:负责|开发|工程|架构|设计|实习|产品|运营|算法|核心|独立|主程|成员|组长|队长|后端|前端|全栈|测试|运维|研发|经理|顾问|研究员|建模)/;

function normalizeTechSeparators(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const parts = s
    .split(/\s*[\/、，,;；|｜]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length ? parts.join(" / ") : s;
}

function parseProjectFieldHeading(rawLine, currentSection) {
  const trimmed = rawLine.trim();
  if (!trimmed) return null;

  // 忽略 URL 行（防止 https: 被当成字段名）
  if (/^https?:\/\//i.test(trimmed)) return null;

  const isNumbered = /^\d+[.、)\]]\s*/.test(trimmed);
  const isBullet = /^[-•·●▪*]\s+/.test(trimmed);
  const stripped = trimmed.replace(/^#{1,4}\s*/, "").replace(/^[-•·●▪*]\s+/, "").trim();

  let rawLabel = "";
  let inlineVal = "";
  let isExplicitHeading = false;

  // 1) 【字段名】内容 或 [字段名] 内容
  const bracketM = stripped.match(/^[【\[]([^】\]\n]{1,14})[】\]]\s*(?:[:：]\s*)?(.*)$/);
  if (bracketM) {
    rawLabel = bracketM[1].trim();
    inlineVal = bracketM[2].trim();
    isExplicitHeading = true;
  } else if (/^#{1,4}\s+/.test(trimmed)) {
    // 2) Markdown 标题：### 技术亮点
    const mdM = stripped.match(/^([^:：\n]{1,14})(?:\s*[:：]\s*(.*))?$/);
    if (mdM) {
      rawLabel = mdM[1].replace(/\*\*/g, "").trim();
      inlineVal = (mdM[2] || "").trim();
      isExplicitHeading = true;
    }
  } else {
    // 3) 字段名：内容 或 **字段名**：内容 或 **字段名：**内容
    const colonM = stripped.match(/^(?:\*\*)?([^:：\n]{1,16}?)(?:\*\*)?\s*[:：]\s*(?:\*\*)?(.*)$/);
    if (colonM) {
      rawLabel = colonM[1].replace(/\*\*/g, "").trim();
      inlineVal = colonM[2].trim();
    } else if (!isNumbered && !isBullet && stripped.length <= 10) {
      // 4) 独占一行的标准模块小标题（没写冒号，例如单独一行写「技术亮点」或「背景与目标」）
      const plain = stripped.replace(/\*\*/g, "").trim();
      const matchedStd = PROJ_STANDARD_KEY_RULES.find((r) => r.re.test(plain));
      if (matchedStd || PROJ_KNOWN_EXTRA_RE.test(plain)) {
        rawLabel = plain;
        inlineVal = "";
        isExplicitHeading = true;
      }
    }
  }

  if (!rawLabel) return null;
  if (/^(?:https?|ftp|mailto)$/i.test(rawLabel)) return null;
  if (/^\d+$/.test(rawLabel)) return null;
  if (/[，。,；;！？!?（）()]/.test(rawLabel)) return null;

  // 编号列表如「1. 性能优化：LCP 降至 1.4s」属于正文要点，不当成字段切换
  if (isNumbered && !isExplicitHeading) return null;

  for (const rule of PROJ_STANDARD_KEY_RULES) {
    if (rule.re.test(rawLabel)) {
      return { kind: rule.key, label: rawLabel, inlineVal };
    }
  }

  // 常见项目扩展字段（如：个人职责、项目成果、团队规模等）
  if (PROJ_KNOWN_EXTRA_RE.test(rawLabel)) {
    return { kind: "extra", label: rawLabel, inlineVal };
  }

  // 其它自定义字段：仅在显式【字段】/标题，或不在多行正文块内部且无项目符号前缀时识别，避免误拆技术亮点里的「子标题：说明」
  const inMultilineBody = currentSection === "highlights" || currentSection === "intro" || currentSection === "background" || currentSection === "extra";
  if (rawLabel.length >= 2 && rawLabel.length <= 10 && !isBullet && (isExplicitHeading || !inMultilineBody)) {
    return { kind: "extra", label: rawLabel, inlineVal };
  }

  return null;
}

function parseWholeProjectText(rawText) {
  const res = {
    name: "",
    role: "",
    date: "",
    sub: "",
    tech: "",
    intro: "",
    background: "",
    highlights: "",
    extras: [],
  };
  const text = String(rawText || "").replace(/\r\n/g, "\n").trim();
  if (!text) return res;

  const lines = text.split("\n");
  const dateRe =
    /\d{4}\s*[./年-]\s*\d{1,2}\s*(?:月)?\s*(?:[-~–—至到]+|\s+to\s+)\s*(?:\d{4}\s*[./年-]\s*\d{1,2}\s*(?:月)?|至今|现在|Present|Current)/i;
  const urlRe = /(?:https?:\/\/[^\s]+|(?:github|gitee|gitlab)\.com\/[^\s]+)/i;

  let currentTarget = null; // { type: "std", key } | { type: "extra", index }
  let explicitHighlights = false;
  let seenAnySection = false;
  const sectionBuf = {
    intro: [],
    background: [],
    highlights: [],
  };
  const extraBufs = []; // [{ label, lines: [] }]
  const unlabeledBefore = [];
  const unlabeledAfter = [];

  const pushToExtra = (label, firstLine) => {
    let idx = extraBufs.findIndex((e) => e.label === label);
    if (idx < 0) {
      extraBufs.push({ label, lines: [] });
      idx = extraBufs.length - 1;
    }
    if (firstLine) extraBufs[idx].lines.push(firstLine);
    currentTarget = { type: "extra", index: idx };
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      // 保留多行块内的空行分段
      if (currentTarget?.type === "std" && sectionBuf[currentTarget.key]?.length) {
        sectionBuf[currentTarget.key].push("");
      } else if (currentTarget?.type === "extra" && extraBufs[currentTarget.index]?.lines.length) {
        extraBufs[currentTarget.index].lines.push("");
      } else if (!currentTarget && unlabeledBefore.length) {
        unlabeledBefore.push("");
      } else if (!currentTarget && unlabeledAfter.length) {
        unlabeledAfter.push("");
      }
      continue;
    }

    const curSectionName = currentTarget
      ? currentTarget.type === "extra"
        ? "extra"
        : currentTarget.key
      : null;
    const heading = parseProjectFieldHeading(rawLine, curSectionName);

    if (heading) {
      seenAnySection = true;
      const val = heading.inlineVal;
      if (heading.kind === "name" || heading.kind === "role" || heading.kind === "date" || heading.kind === "sub" || heading.kind === "tech") {
        if (val) {
          if (heading.kind === "tech") {
            res.tech = res.tech ? `${res.tech} / ${normalizeTechSeparators(val)}` : normalizeTechSeparators(val);
          } else if (!res[heading.kind]) {
            res[heading.kind] = val;
          } else {
            res[heading.kind] = `${res[heading.kind]} ${val}`.trim();
          }
        }
        currentTarget = { type: "single", key: heading.kind };
      } else if (heading.kind === "intro" || heading.kind === "background" || heading.kind === "highlights") {
        if (heading.kind === "highlights") explicitHighlights = true;
        if (val) sectionBuf[heading.kind].push(val);
        currentTarget = { type: "std", key: heading.kind };
      } else if (heading.kind === "descOrExtra") {
        if (!explicitHighlights && !sectionBuf.highlights.length) {
          if (val) sectionBuf.highlights.push(val);
          currentTarget = { type: "std", key: "highlights" };
        } else {
          pushToExtra(heading.label, val);
        }
      } else if (heading.kind === "extra") {
        pushToExtra(heading.label, val);
      }
      continue;
    }

    // 如果上一行是单行字段且本行在还没填值时紧跟其后，作为该单行字段的值
    if (currentTarget?.type === "single") {
      const k = currentTarget.key;
      if (!res[k]) {
        res[k] = k === "tech" ? normalizeTechSeparators(trimmed) : trimmed;
        currentTarget = null;
        continue;
      }
      currentTarget = null;
    }

    // 当前正处于某个多行块内
    if (currentTarget?.type === "std") {
      sectionBuf[currentTarget.key].push(rawLine.trimEnd());
      continue;
    }
    if (currentTarget?.type === "extra") {
      extraBufs[currentTarget.index].lines.push(rawLine.trimEnd());
      continue;
    }

    // 尚未进入任何标签块：先尝试自动识别首行（项目名 / 角色 / 时间 / 链接）
    if (!seenAnySection) {
      // 单独一行的链接
      if (!res.sub && looksLikeLink(trimmed) && !/\s/.test(trimmed)) {
        res.sub = trimmed;
        continue;
      }

      const isBulletOrNum = /^(?:\d+[.、)\]]\s*|[-•·●▪*]\s+)/.test(trimmed);
      if (!res.name && !isBulletOrNum) {
        let rest = trimmed;
        const um = rest.match(urlRe);
        if (um && !res.sub) {
          res.sub = um[0].replace(/[),.;，。]+$/, "");
          rest = rest.replace(um[0], " ").trim();
        }
        const dm = rest.match(dateRe);
        if (dm && !res.date) {
          res.date = dm[0].replace(/\s+/g, " ").replace(/年/g, ".").replace(/月/g, "").trim();
          rest = rest.replace(dm[0], " ").trim();
        }
        const segs = rest
          .split(/\s{2,}|\t|\s*[|｜—–]\s*/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (segs.length >= 2) {
          res.name = segs[0];
          if (!res.role) res.role = segs.slice(1).join(" · ");
        } else if (segs.length === 1) {
          const single = segs[0];
          const spIdx = single.indexOf(" ");
          if (spIdx > 0) {
            const left = single.slice(0, spIdx).trim();
            const right = single.slice(spIdx + 1).trim();
            if (right.length <= 16 && PROJ_ROLE_HINT_RE.test(right)) {
              res.name = left;
              if (!res.role) res.role = right;
            } else {
              res.name = single;
            }
          } else {
            res.name = single;
          }
        }
        continue;
      }

      // 第二行若仅包含时间（或角色+时间），也自动提取
      if (!isBulletOrNum && trimmed.length <= 42) {
        const dm2 = trimmed.match(dateRe);
        if (dm2 && !res.date) {
          res.date = dm2[0].replace(/\s+/g, " ").replace(/年/g, ".").replace(/月/g, "").trim();
          const leftRole = trimmed.replace(dm2[0], "").replace(/^[\s|｜—–·]+|[\s|｜—–·]+$/g, "").trim();
          if (leftRole && !res.role) res.role = leftRole;
          continue;
        }
        if (!res.role && trimmed.length <= 16 && PROJ_ROLE_HINT_RE.test(trimmed) && !/[。！？，,]/.test(trimmed)) {
          res.role = trimmed;
          continue;
        }
      }

      unlabeledBefore.push(rawLine.trimEnd());
    } else {
      unlabeledAfter.push(rawLine.trimEnd());
    }
  }

  const cleanMultiline = (arr) => arr.join("\n").replace(/^\n+|\n+$/g, "").trim();
  res.intro = cleanMultiline(sectionBuf.intro);
  res.background = cleanMultiline(sectionBuf.background);
  res.highlights = cleanMultiline(sectionBuf.highlights);

  const beforeText = cleanMultiline(unlabeledBefore);
  const afterText = cleanMultiline(unlabeledAfter);

  if (beforeText) {
    if (!res.highlights && !res.intro && !res.background) {
      res.highlights = beforeText;
    } else if (!res.intro && beforeText.split("\n").length <= 2 && !/^(?:\d+[.、)]|[-•·●▪])/.test(beforeText)) {
      res.intro = beforeText;
    } else {
      res.highlights = res.highlights ? `${beforeText}\n${res.highlights}` : beforeText;
    }
  }
  if (afterText) {
    res.highlights = res.highlights ? `${res.highlights}\n${afterText}` : afterText;
  }

  extraBufs.forEach((eb) => {
    const val = cleanMultiline(eb.lines);
    if (eb.label && val) {
      res.extras.push({ label: eb.label, value: val });
    }
  });

  return res;
}

function applyParsedProjectToItem(item, parsed) {
  const filled = [];
  if (!item.hide || typeof item.hide !== "object") item.hide = {};
  if (!Array.isArray(item.extras)) item.extras = [];

  ["name", "role", "date", "sub", "tech", "intro", "background", "highlights"].forEach((key) => {
    const val = String(parsed[key] || "").trim();
    if (val) {
      item[key] = val;
      item.hide[key] = false;
      filled.push(PROJ_FIELD_LABELS[key] || key);
    }
  });

  if (Array.isArray(parsed.extras)) {
    parsed.extras.forEach((ex) => {
      const lbl = String(ex?.label || "").trim();
      const val = String(ex?.value || "").trim();
      if (!val) return;
      const existing = item.extras.find((e) => String(e.label || "").trim() === lbl);
      if (existing) {
        existing.value = val;
        existing.hidden = false;
      } else {
        item.extras.push({
          id: "ex-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5),
          label: lbl || "补充说明",
          value: val,
          mode: "text",
          hidden: false,
        });
      }
      filled.push(lbl || "补充说明");
    });
  }

  return filled;
}

function serializeProjectItemToText(item) {
  const lines = [];
  if (item.name && item.name.trim()) lines.push(`项目名称：${item.name.trim()}`);
  if (item.role && item.role.trim()) lines.push(`你的角色：${item.role.trim()}`);
  if (item.date && item.date.trim()) lines.push(`项目时间：${item.date.trim()}`);
  if (item.sub && item.sub.trim()) lines.push(`项目链接：${item.sub.trim()}`);
  if (item.tech && item.tech.trim()) lines.push(`技术栈：${item.tech.trim()}`);
  if (item.intro && item.intro.trim()) lines.push(`项目简介：${item.intro.trim()}`);
  if (item.background && item.background.trim()) lines.push(`背景与目标：${item.background.trim()}`);
  if (item.highlights && item.highlights.trim()) lines.push(`技术亮点：\n${item.highlights.trim()}`);
  (item.extras || []).forEach((ex) => {
    if (ex && !ex.hidden && ex.value && ex.value.trim()) {
      lines.push(`${ex.label ? ex.label.trim() + "：" : ""}${ex.value.trim()}`);
    }
  });
  return lines.join("\n");
}

async function aiParseWholeProject(rawText) {
  const sys = [
    "你是资深简历结构化整理专家。请把用户写的一整段项目经历，准确拆分填入到对应的简历字段中。",
    "严格规则：",
    "1) 严禁编造、虚构任何未在原文出现的项目名称、时间、技术栈或量化指标；缺失字段留空字符串。",
    "2) 尽量保留原文的细节与量化数据，多条亮点用 \\n 换行分隔。",
    "3) 如果原文包含不属于标准字段的额外小节（如个人职责、团队规模、项目收获、上线效果等），放入 extras 数组。",
    "4) 只输出一个合法 JSON 对象，不要任何解释或 Markdown 代码块。",
    'JSON 结构：{"name":"项目名称","role":"担任角色","date":"项目时间","sub":"项目链接或副标","tech":"技术栈用 / 分隔","intro":"项目简介(1-2句)","background":"背景与目标","highlights":"技术亮点与成果(多行用\\n分隔)","extras":[{"label":"字段名","value":"字段内容"}]}',
  ].join("\n");
  const raw = await aiChatOnce(
    [
      { role: "system", content: sys },
      { role: "user", content: String(rawText || "").slice(0, 6000) },
    ],
    { temperature: 0.15, maxTokens: 2000 }
  );
  const obj = parseAiJson(raw);
  return {
    name: asStr(obj.name),
    role: asStr(obj.role),
    date: asStr(obj.date),
    sub: asStr(obj.sub),
    tech: normalizeTechSeparators(asStr(obj.tech)),
    intro: asStr(obj.intro),
    background: asStr(obj.background),
    highlights: asStr(obj.highlights),
    extras: Array.isArray(obj.extras)
      ? obj.extras
          .filter((e) => e && asStr(e.value))
          .map((e) => ({ label: asStr(e.label) || "补充说明", value: asStr(e.value) }))
      : [],
  };
}

// 项目经历专属卡片：顶部「分项填写 / 整段写入」切换 + 紧凑两栏网格 + 按需展开格式与显隐面板
function buildProjectItemCard({ item, idx, listArr, mod, displayTitle }) {
  if (!item.hide || typeof item.hide !== "object") item.hide = {};
  if (!item.labelShow || typeof item.labelShow !== "object") item.labelShow = {};
  if (!Array.isArray(item.extras)) item.extras = [];

  const isCollapsed = collapsedProjectItems.has(item);
  const activeMode = projectCardModes.get(item) || "fields";
  const showVisPanel = expandedProjectVis.has(item);

  const card = document.createElement("div");
  card.className = "item-card proj-card" + (item.hidden ? " is-item-hidden" : "") + (isCollapsed ? " is-collapsed" : "");

  // 1) 顶部折叠标题栏
  const head = document.createElement("div");
  head.className = "item-head proj-card-head";

  const headLeft = document.createElement("button");
  headLeft.type = "button";
  headLeft.className = "proj-head-toggle";
  headLeft.title = isCollapsed ? "点击展开此项目" : "点击折叠此项目，方便浏览其他项目";

  const chev = document.createElement("span");
  chev.className = "proj-chev";
  chev.textContent = isCollapsed ? "▸" : "▾";

  const titleSpan = document.createElement("span");
  titleSpan.className = "proj-head-name";
  const updateHeaderText = () => {
    const baseName = (item.name && item.name.trim()) || `项目经历 ${idx + 1}`;
    titleSpan.textContent = baseName + (item.hidden ? "（整条已藏）" : "");
    metaBadge.textContent = [item.role, item.date].filter((x) => x && x.trim()).join(" · ");
    metaBadge.hidden = !metaBadge.textContent;
  };

  const metaBadge = document.createElement("span");
  metaBadge.className = "proj-head-meta";
  updateHeaderText();

  headLeft.appendChild(chev);
  headLeft.appendChild(titleSpan);
  headLeft.appendChild(metaBadge);
  headLeft.addEventListener("click", () => {
    if (collapsedProjectItems.has(item)) collapsedProjectItems.delete(item);
    else collapsedProjectItems.add(item);
    renderDynamicModulesEditor();
  });

  const iActs = document.createElement("div");
  iActs.className = "item-actions";

  const itemVisBtn = document.createElement("button");
  itemVisBtn.type = "button";
  itemVisBtn.className = "btn icon-mini vis-inline" + (item.hidden ? " is-off" : "");
  itemVisBtn.textContent = item.hidden ? "已藏" : "显示";
  itemVisBtn.title = "隐藏或显示这一整条项目，内部文字全部保留";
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
    uBtn.disabled = idx === 0;
    uBtn.addEventListener("click", () => {
      [listArr[idx - 1], listArr[idx]] = [listArr[idx], listArr[idx - 1]];
      saveData({ immediateUndo: true });
      refreshAll();
    });
    const dBtn = document.createElement("button");
    dBtn.type = "button";
    dBtn.className = "btn icon-mini";
    dBtn.textContent = "↓";
    dBtn.disabled = idx === listArr.length - 1;
    dBtn.addEventListener("click", () => {
      [listArr[idx + 1], listArr[idx]] = [listArr[idx], listArr[idx + 1]];
      saveData({ immediateUndo: true });
      refreshAll();
    });
    iActs.appendChild(uBtn);
    iActs.appendChild(dBtn);
  }

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "btn icon-mini danger-hover";
  delBtn.textContent = "✕";
  delBtn.title = "删除此项目";
  delBtn.addEventListener("click", () => {
    if (!confirm(`确定删除项目「${item.name || `项目经历 ${idx + 1}`}」？（删除前会自动存快照保护）`)) return;
    createSnapshot(`删除「${item.name || `项目经历 ${idx + 1}`}」前自动备份`, true);
    listArr.splice(idx, 1);
    saveData({ immediateUndo: true });
    refreshAll();
  });
  iActs.appendChild(delBtn);

  head.appendChild(headLeft);
  head.appendChild(iActs);
  card.appendChild(head);

  if (isCollapsed) return card;

  // 2) 模式切换栏：📝 分项填写 | ⚡ 整段写入   +   👁 显隐开关
  const modeBar = document.createElement("div");
  modeBar.className = "proj-mode-bar";

  const seg = document.createElement("div");
  seg.className = "proj-seg";

  const btnFields = document.createElement("button");
  btnFields.type = "button";
  btnFields.className = "proj-seg-btn" + (activeMode === "fields" ? " active" : "");
  btnFields.textContent = "📝 分项填写";
  btnFields.addEventListener("click", () => {
    projectCardModes.set(item, "fields");
    renderDynamicModulesEditor();
  });

  const btnWhole = document.createElement("button");
  btnWhole.type = "button";
  btnWhole.className = "proj-seg-btn" + (activeMode === "whole" ? " active" : "");
  btnWhole.textContent = "⚡ 整段粘贴/写入";
  btnWhole.addEventListener("click", () => {
    projectCardModes.set(item, "whole");
    renderDynamicModulesEditor();
  });

  seg.appendChild(btnFields);
  seg.appendChild(btnWhole);

  const hiddenKeys = ["name", "role", "date", "sub", "tech", "intro", "background", "highlights"].filter((k) =>
    Boolean(item.hide[k])
  );
  const visToggleBtn = document.createElement("button");
  visToggleBtn.type = "button";
  visToggleBtn.className = "proj-vis-trigger" + (showVisPanel ? " active" : "") + (hiddenKeys.length ? " has-hidden" : "");
  visToggleBtn.textContent = hiddenKeys.length ? `👁 显隐 (${hiddenKeys.length}隐藏)` : "👁 字段显隐";
  visToggleBtn.title = "统一勾选此项目各字段是否在简历上显示";
  visToggleBtn.addEventListener("click", () => {
    if (expandedProjectVis.has(item)) expandedProjectVis.delete(item);
    else expandedProjectVis.add(item);
    renderDynamicModulesEditor();
  });

  modeBar.appendChild(seg);
  modeBar.appendChild(visToggleBtn);
  card.appendChild(modeBar);

  // 可折叠的字段显隐芯片面板
  if (showVisPanel) {
    const visPanel = document.createElement("div");
    visPanel.className = "proj-vis-panel";
    const visDefs = [
      ["name", "项目名称"],
      ["role", "角色"],
      ["date", "时间"],
      ["tech", "技术栈"],
      ["sub", "链接/副标"],
      ["intro", "项目简介"],
      ["background", "背景与目标"],
      ["highlights", "技术亮点"],
    ];
    visDefs.forEach(([k, lbl]) => {
      const chip = document.createElement("button");
      chip.type = "button";
      const isOff = Boolean(item.hide[k]);
      chip.className = "proj-vis-chip" + (isOff ? " is-off" : "");
      chip.textContent = (isOff ? "✕ " : "✓ ") + lbl;
      chip.title = isOff ? `点击在简历上显示「${lbl}」` : `点击在简历上隐藏「${lbl}」（文字保留）`;
      chip.addEventListener("click", () => {
        item.hide[k] = !item.hide[k];
        saveData({ immediateUndo: true });
        refreshAll();
      });
      visPanel.appendChild(chip);
    });
    card.appendChild(visPanel);
  }

  // 3A) 模式二：⚡ 整段粘贴/写入（清爽专注大框）
  if (activeMode === "whole") {
    const wholeWrap = document.createElement("div");
    wholeWrap.className = "proj-whole-wrap";

    const wTop = document.createElement("div");
    wTop.className = "proj-whole-top";
    const wHint = document.createElement("span");
    wHint.textContent = "把整段项目写/粘贴进来，自动拆分填入对应位置";
    const wTopBtns = document.createElement("div");
    wTopBtns.className = "proj-whole-top-btns";

    const pullBtn = document.createElement("button");
    pullBtn.type = "button";
    pullBtn.className = "btn-fmt";
    pullBtn.textContent = "↑ 载入当前字段";
    pullBtn.title = "把分项中已填内容汇总到这里，方便整段编辑";

    const clrBtn = document.createElement("button");
    clrBtn.type = "button";
    clrBtn.className = "btn-fmt";
    clrBtn.textContent = "清空";
    clrBtn.title = "仅清空这里，不影响已填入的字段";

    wTopBtns.appendChild(pullBtn);
    wTopBtns.appendChild(clrBtn);
    wTop.appendChild(wHint);
    wTop.appendChild(wTopBtns);

    const ta = document.createElement("textarea");
    ta.className = "proj-af-ta";
    ta.rows = 9;
    ta.value = item.rawDraft ?? "";
    ta.placeholder = [
      "直接粘贴或书写整段项目经历，例如：",
      "",
      "项目名称：智能推荐系统  |  后端核心开发  |  2024.03 - 2024.10",
      "技术栈：Go / Redis / Kafka / ClickHouse",
      "项目简介：面向千万级用户的个性化推荐引擎",
      "背景与目标：解决召回延迟高、冷启动命中率低的问题",
      "技术亮点：",
      "1. 设计多级缓存与布隆过滤器，P99 耗时降低 65%；",
      "2. 引入 Kafka 异步削峰，支撑大促期间 5 万 QPS 峰值。",
      "个人职责：独立负责核心召回链路架构设计",
    ].join("\n");

    const statusEl = document.createElement("div");
    statusEl.className = "proj-af-status";
    statusEl.textContent = "右侧简历会随填入实时更新；自定义「字段名：内容」会自动归入自定义字段";

    const wFoot = document.createElement("div");
    wFoot.className = "proj-whole-foot";

    const liveLbl = document.createElement("label");
    liveLbl.className = "proj-af-live";
    const liveChk = document.createElement("input");
    liveChk.type = "checkbox";
    liveChk.checked = item.autoFillLive !== false;
    liveChk.addEventListener("change", () => {
      item.autoFillLive = liveChk.checked;
      saveData({ skipUndo: true });
    });
    liveLbl.appendChild(liveChk);
    liveLbl.appendChild(document.createTextNode("粘贴/输入自动填入"));

    const wBtns = document.createElement("div");
    wBtns.className = "proj-af-btns";

    const aiSplitBtn = document.createElement("button");
    aiSplitBtn.type = "button";
    aiSplitBtn.className = "btn mini btn-ai-spark";
    aiSplitBtn.textContent = "✨ AI 智能拆分";
    aiSplitBtn.title = "无字段标题的大段口语描述也可用 AI 自动拆分归位";

    const applyGoBtn = document.createElement("button");
    applyGoBtn.type = "button";
    applyGoBtn.className = "btn mini primary";
    applyGoBtn.textContent = "⚡ 填入并查看分项";
    applyGoBtn.title = "立即拆分填入对应字段，并切回分项视图微调";

    wBtns.appendChild(aiSplitBtn);
    wBtns.appendChild(applyGoBtn);
    wFoot.appendChild(liveLbl);
    wFoot.appendChild(wBtns);

    const runLocalParse = ({ switchToFields = false, notify = false, immediateUndo = false } = {}) => {
      const raw = ta.value;
      item.rawDraft = raw;
      if (!raw.trim()) {
        statusEl.className = "proj-af-status";
        statusEl.textContent = "内容为空（已填入的分项字段不受影响）";
        saveData();
        return;
      }
      const parsed = parseWholeProjectText(raw);
      const filled = applyParsedProjectToItem(item, parsed);
      if (filled.length) {
        updateHeaderText();
        saveData({ immediateUndo });
        renderModuleNavBar();
        render();
        statusEl.className = "proj-af-status is-ok";
        statusEl.textContent = `✅ 已自动填入 ${filled.length} 项：${filled.join("、")}`;
        if (notify) showToast(`已自动填入 ${filled.length} 项到项目卡片`, "ok");
        if (switchToFields) {
          projectCardModes.set(item, "fields");
          renderDynamicModulesEditor();
        }
      } else {
        statusEl.className = "proj-af-status is-warn";
        statusEl.textContent = "未识别到明确字段，可补充「项目名称：/ 技术亮点：」或点击「AI 智能拆分」";
        if (notify) showToast("未识别到可拆分字段，可试试「AI 智能拆分」", "warn");
      }
    };

    let liveTimer = null;
    ta.addEventListener("input", () => {
      item.rawDraft = ta.value;
      clearTimeout(liveTimer);
      if (liveChk.checked) {
        liveTimer = setTimeout(() => runLocalParse({ notify: false, immediateUndo: false }), 420);
      } else {
        saveData();
      }
    });

    ta.addEventListener("paste", () => {
      if (!liveChk.checked) return;
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => runLocalParse({ notify: true, immediateUndo: true }), 40);
    });

    applyGoBtn.addEventListener("click", () => {
      clearTimeout(liveTimer);
      runLocalParse({ switchToFields: true, notify: true, immediateUndo: true });
    });

    pullBtn.addEventListener("click", () => {
      const txt = serializeProjectItemToText(item);
      if (!txt) {
        showToast("当前项目还没有填写内容，直接粘贴整段项目即可", "warn");
        return;
      }
      ta.value = txt;
      item.rawDraft = txt;
      saveData({ skipUndo: true });
      statusEl.className = "proj-af-status";
      statusEl.textContent = "已载入当前各字段内容，修改后会自动同步到右侧简历";
      ta.focus();
    });

    clrBtn.addEventListener("click", () => {
      clearTimeout(liveTimer);
      ta.value = "";
      item.rawDraft = "";
      saveData({ skipUndo: true });
      statusEl.className = "proj-af-status";
      statusEl.textContent = "草稿已清空（分项中已填好的内容完整保留）";
    });

    aiSplitBtn.addEventListener("click", async () => {
      const raw = ta.value.trim();
      if (raw.length < 8) {
        showToast("请先输入或粘贴一段项目经历文字", "warn");
        ta.focus();
        return;
      }
      aiSplitBtn.disabled = true;
      aiSplitBtn.textContent = "⏳ AI 拆分中...";
      statusEl.className = "proj-af-status";
      statusEl.textContent = "正在调用 AI 理解项目段落并拆分到各字段...";
      try {
        const parsed = await aiParseWholeProject(raw);
        const filled = applyParsedProjectToItem(item, parsed);
        if (filled.length) {
          saveData({ immediateUndo: true });
          projectCardModes.set(item, "fields");
          refreshAll();
          showToast(`✨ AI 已自动拆分填入 ${filled.length} 项（可 Ctrl+Z 撤销）`, "ok");
        } else {
          statusEl.className = "proj-af-status is-warn";
          statusEl.textContent = "AI 未提取出有效项目字段，请补充具体内容";
        }
      } catch (err) {
        if (err.code === "NO_KEY") {
          openAiConfigModal(false);
          showAiTestMsg("💡 配置 API Key 后可使用「AI 智能拆分」；未配置时可直接点「⚡ 填入并查看分项」离线使用", "");
          statusEl.className = "proj-af-status is-warn";
          statusEl.textContent = "未配置 AI 接口，可先用「⚡ 填入并查看分项」（离线免 AI 可用）";
        } else {
          statusEl.className = "proj-af-status is-warn";
          statusEl.textContent = `⚠️ AI 拆分失败：${err.message || "请重试或改用本地识别"}`;
        }
      } finally {
        aiSplitBtn.disabled = false;
        aiSplitBtn.textContent = "✨ AI 智能拆分";
      }
    });

    wholeWrap.appendChild(wTop);
    wholeWrap.appendChild(ta);
    wholeWrap.appendChild(statusEl);
    wholeWrap.appendChild(wFoot);
    card.appendChild(wholeWrap);
    return card;
  }

  // 3B) 模式一：📝 分项填写（紧凑 2 列基础信息 + 极简工具栏内容块）
  const fieldsBody = document.createElement("div");
  fieldsBody.className = "proj-fields-body";

  const makeGridField = ({ key, label, placeholder, full = false, isTech = false }) => {
    const isHidden = Boolean(item.hide[key]);
    const cell = document.createElement("div");
    cell.className = "proj-cell" + (full ? " is-full" : "") + (isHidden ? " is-dim" : "");

    const lblRow = document.createElement("div");
    lblRow.className = "proj-cell-lbl";
    const lblText = document.createElement("span");
    lblText.textContent = label;
    lblRow.appendChild(lblText);

    if (isHidden) {
      const tag = document.createElement("button");
      tag.type = "button";
      tag.className = "proj-hidden-pill";
      tag.textContent = "已隐藏";
      tag.title = `点击恢复在简历上显示「${label}」`;
      tag.addEventListener("click", () => {
        item.hide[key] = false;
        saveData({ immediateUndo: true });
        refreshAll();
      });
      lblRow.appendChild(tag);
    }

    if (isTech) {
      const curMode = item.techMode || "auto";
      const modeBtn = document.createElement("button");
      modeBtn.type = "button";
      modeBtn.className = "proj-mini-link";
      modeBtn.textContent = TECH_MODE_LABELS[curMode] || TECH_MODE_LABELS.auto;
      modeBtn.title = "切换技术栈为胶囊标签或纯文本";
      modeBtn.addEventListener("click", () => {
        item.techMode = NEXT_TECH_MODE[item.techMode || "auto"] || "auto";
        saveData({ immediateUndo: true });
        refreshAll();
      });
      lblRow.appendChild(modeBtn);
    }

    const inp = document.createElement("input");
    inp.type = "text";
    inp.placeholder = placeholder || "";
    inp.value = item[key] ?? "";
    inp.addEventListener("input", () => {
      item[key] = inp.value;
      updateHeaderText();
      saveData();
      render();
    });

    cell.appendChild(lblRow);
    cell.appendChild(inp);
    return cell;
  };

  const grid = document.createElement("div");
  grid.className = "proj-meta-grid";
  grid.appendChild(makeGridField({ key: "name", label: "项目名称", placeholder: "如：多维实时数据看板引擎", full: true }));
  grid.appendChild(makeGridField({ key: "role", label: "你的角色", placeholder: "如：前端负责人 / 独立开发" }));
  grid.appendChild(makeGridField({ key: "date", label: "项目时间", placeholder: "如：2024.03 - 2024.11" }));
  grid.appendChild(makeGridField({ key: "tech", label: "技术栈", placeholder: "用 / 分隔，如 React / TS", isTech: true }));
  grid.appendChild(makeGridField({ key: "sub", label: "项目链接 / 副标", placeholder: "github.com/xxx（选填）" }));
  fieldsBody.appendChild(grid);

  const secDivider = document.createElement("div");
  secDivider.className = "proj-sec-divider";
  secDivider.innerHTML = `<span>项目内容</span><small>留空项自动不显示</small>`;
  fieldsBody.appendChild(secDivider);

  const subBlockDefs = [
    {
      key: "intro",
      label: "项目简介",
      rows: 2,
      placeholder: "1-2 句话概括项目定位、用户规模与核心功能（选填）",
      isBullets: false,
    },
    {
      key: "background",
      label: "背景与目标",
      rows: 2,
      placeholder: "说明业务痛点、技术瓶颈或立项核心目标（选填）",
      isBullets: false,
    },
    {
      key: "highlights",
      label: "技术亮点",
      rows: 4,
      placeholder: "描述核心架构设计、关键技术方案、难点攻克与量化成果（支持自由换行与空行分段）",
      isBullets: true,
    },
  ];

  subBlockDefs.forEach((def) => {
    const isFieldHidden = Boolean(item.hide[def.key]);
    const moreKey = `${idx}-${def.key}`;
    const isMoreOpen = expandedProjFieldMore.has(moreKey);
    const drawerKey = `${mod.id}-${idx}-${def.key}`;
    const modeProp = `${def.key}Mode`;
    const effMode = item[modeProp] || "free";
    const isPrefixOn = item.labelShow[def.key] !== undefined ? Boolean(item.labelShow[def.key]) : true;

    const wrap = document.createElement("div");
    wrap.className = "proj-block" + (isFieldHidden ? " is-dim" : "");

    const bar = document.createElement("div");
    bar.className = "proj-block-bar";

    const lblSide = document.createElement("div");
    lblSide.className = "proj-block-lbl";
    const lblSpan = document.createElement("span");
    lblSpan.textContent = def.label;
    lblSide.appendChild(lblSpan);

    if (isFieldHidden) {
      const tag = document.createElement("button");
      tag.type = "button";
      tag.className = "proj-hidden-pill";
      tag.textContent = "已隐藏";
      tag.title = `点击恢复显示「${def.label}」`;
      tag.addEventListener("click", () => {
        item.hide[def.key] = false;
        saveData({ immediateUndo: true });
        refreshAll();
      });
      lblSide.appendChild(tag);
    }

    const ta = document.createElement("textarea");
    ta.rows = def.rows;
    ta.placeholder = def.placeholder;
    ta.value = item[def.key] ?? "";
    ta.addEventListener("input", () => {
      item[def.key] = ta.value;
      saveData();
      render();
    });

    const actSide = document.createElement("div");
    actSide.className = "proj-block-acts";

    const aiBtn = document.createElement("button");
    aiBtn.type = "button";
    aiBtn.className = "btn-fmt btn-ai-spark";
    aiBtn.textContent = "✨ 润色";
    aiBtn.title = "AI 按 STAR 法则润色、强化量化成果或精简字数";
    aiBtn.addEventListener("click", () => {
      const ctxParts = [
        displayTitle,
        item.name || "",
        `子项:${def.label}`,
        item.role ? `角色:${item.role}` : "",
        item.tech ? `技术栈:${item.tech}` : "",
      ].filter(Boolean);
      openAiPolishModal({
        title: `${displayTitle} · ${item.name || `项目 ${idx + 1}`} · ${def.label}`,
        contextDesc: ctxParts.join(" ｜ "),
        fieldType: effMode === "bullets" ? "bullets" : "paragraph",
        entryMeta: {
          module: `${displayTitle} - ${def.label}`,
          name: item.name || "",
          role: item.role || "",
          tech: item.tech || "",
        },
        getText: () => item[def.key] ?? "",
        applyText: (nextVal) => {
          item[def.key] = nextVal;
          saveData({ immediateUndo: true });
          refreshAll();
        },
      });
    });

    const boldBtn = document.createElement("button");
    boldBtn.type = "button";
    boldBtn.className = "btn-fmt";
    boldBtn.textContent = "B";
    boldBtn.title = "加粗选中文字（**加粗**）";
    boldBtn.addEventListener("click", () => {
      wrapBoldInTextarea(ta, (val) => {
        item[def.key] = val;
        saveData({ immediateUndo: true });
        render();
      });
    });

    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "btn-fmt" + (isMoreOpen ? " active" : "");
    moreBtn.textContent = "⋯";
    moreBtn.title = "展开排版形式、前缀标题、逐条显隐与隐藏设置";
    moreBtn.addEventListener("click", () => {
      if (expandedProjFieldMore.has(moreKey)) expandedProjFieldMore.delete(moreKey);
      else expandedProjFieldMore.add(moreKey);
      renderDynamicModulesEditor();
    });

    actSide.appendChild(aiBtn);
    actSide.appendChild(boldBtn);
    actSide.appendChild(moreBtn);
    bar.appendChild(lblSide);
    bar.appendChild(actSide);
    wrap.appendChild(bar);

    // 按需展开的排版细节条（默认收起，保持界面极度干净）
    if (isMoreOpen) {
      const moreStrip = document.createElement("div");
      moreStrip.className = "proj-more-strip";

      const modeBtn = document.createElement("button");
      modeBtn.type = "button";
      modeBtn.className = "btn-fmt";
      modeBtn.textContent = effMode === "free" ? "形式:自由换行" : "形式:每行圆点";
      modeBtn.addEventListener("click", () => {
        item[modeProp] = effMode === "free" ? "bullets" : "free";
        saveData({ immediateUndo: true });
        refreshAll();
      });
      moreStrip.appendChild(modeBtn);

      const lblBtn = document.createElement("button");
      lblBtn.type = "button";
      lblBtn.className = "btn-fmt";
      lblBtn.textContent = isPrefixOn ? "前缀:显示" : "前缀:隐藏";
      lblBtn.title = `控制简历上是否显示「${def.label}：」小标题`;
      lblBtn.addEventListener("click", () => {
        item.labelShow[def.key] = !isPrefixOn;
        saveData({ immediateUndo: true });
        refreshAll();
      });
      moreStrip.appendChild(lblBtn);

      if (def.isBullets) {
        const lineVisBtn = document.createElement("button");
        lineVisBtn.type = "button";
        lineVisBtn.className = "btn-fmt" + (expandedBulletDrawers.has(drawerKey) ? " active" : "");
        lineVisBtn.textContent = "📋 逐条显隐";
        lineVisBtn.addEventListener("click", () => {
          if (expandedBulletDrawers.has(drawerKey)) expandedBulletDrawers.delete(drawerKey);
          else expandedBulletDrawers.add(drawerKey);
          renderDynamicModulesEditor();
        });
        moreStrip.appendChild(lineVisBtn);
      }

      const hideBtn = document.createElement("button");
      hideBtn.type = "button";
      hideBtn.className = "btn icon-mini vis-sub" + (isFieldHidden ? " is-off" : "");
      hideBtn.textContent = isFieldHidden ? "恢复显示" : "隐藏此项";
      hideBtn.addEventListener("click", () => {
        item.hide[def.key] = !item.hide[def.key];
        saveData({ immediateUndo: true });
        refreshAll();
      });
      moreStrip.appendChild(hideBtn);

      wrap.appendChild(moreStrip);
    }

    if (def.isBullets && expandedBulletDrawers.has(drawerKey)) {
      wrap.appendChild(
        buildBulletToggleDrawer(
          drawerKey,
          () => item[def.key] || "",
          (nextVal) => {
            item[def.key] = nextVal;
            ta.value = nextVal;
            saveData({ immediateUndo: true });
            renderDynamicModulesEditor();
            render();
          }
        )
      );
    }

    wrap.appendChild(ta);
    fieldsBody.appendChild(wrap);
  });

  // 自定义扩展字段（如：个人职责、项目成果、团队规模等）
  if (item.extras.length > 0) {
    const extraBox = document.createElement("div");
    extraBox.className = "extras-box";
    item.extras.forEach((ex, exIdx) => {
      const exRow = document.createElement("div");
      exRow.className = "extra-row" + (ex.hidden ? " row-dim" : "");

      const keyInp = document.createElement("input");
      keyInp.type = "text";
      keyInp.className = "extra-key-inp";
      keyInp.placeholder = "字段名";
      keyInp.value = ex.label ?? "";
      keyInp.addEventListener("input", () => {
        ex.label = keyInp.value;
        saveData();
        render();
      });

      const isMultiExtra = ex.mode !== "tags" && String(ex.value || "").includes("\n");
      const valInp = isMultiExtra ? document.createElement("textarea") : document.createElement("input");
      if (isMultiExtra) {
        valInp.rows = Math.min(5, Math.max(2, String(ex.value || "").split("\n").length));
        valInp.className = "extra-val-inp extra-val-ta";
      } else {
        valInp.type = "text";
        valInp.className = "extra-val-inp";
      }
      valInp.placeholder = ex.mode === "tags" ? "用 / 分隔标签" : "输入内容（支持 **加粗**）";
      valInp.value = ex.value ?? "";
      valInp.addEventListener("input", () => {
        ex.value = valInp.value;
        saveData();
        render();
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
      exDelBtn.title = "移除此字段";
      exDelBtn.addEventListener("click", () => {
        item.extras.splice(exIdx, 1);
        saveData({ immediateUndo: true });
        refreshAll();
      });

      exRow.appendChild(keyInp);
      exRow.appendChild(valInp);
      exRow.appendChild(exVisBtn);
      exRow.appendChild(exDelBtn);
      extraBox.appendChild(exRow);
    });
    fieldsBody.appendChild(extraBox);
  }

  const addExtraBtn = document.createElement("button");
  addExtraBtn.type = "button";
  addExtraBtn.className = "btn-add-extra";
  addExtraBtn.textContent = "+ 添加自定义字段（个人职责 / 项目成果 / 团队规模等）";
  addExtraBtn.addEventListener("click", () => {
    item.extras.push({
      id: "ex-" + Date.now().toString(36),
      label: "个人职责",
      value: "",
      mode: "text",
      hidden: false,
    });
    saveData({ immediateUndo: true });
    refreshAll();
  });
  fieldsBody.appendChild(addExtraBtn);

  card.appendChild(fieldsBody);
  return card;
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

let activeContentModule = "basics";
let showAllContentModules = false;
let modInlineAction = null;

function moduleHasVisibleContent(v, mod) {
  if (mod.hidden) return false;
  const id = mod.id;
  if (id === "summary") return Boolean(v.summary && v.summary.trim());
  if (id === "honors") return Boolean(renderBullets(v.honors));
  if (id === "skill") {
    return (v.skill || []).some((s) => !s.hidden && ((s.label && s.label.trim()) || (s.content && s.content.trim())));
  }
  if (id === "project") {
    return (v.project || []).some(
      (pr) => !pr.hidden && (pr.name || pr.intro || pr.background || pr.highlights || pr.desc || (pr.extras && pr.extras.length))
    );
  }
  if (["work", "intern", "campus", "education"].includes(id)) {
    return (v[id] || []).some((it) => !it.hidden && (it.org || it.role || it.desc || (it.extras && it.extras.length)));
  }
  if (id.startsWith("custom-") && v.customSections && v.customSections[id]) {
    const cs = v.customSections[id];
    if (cs.type === "entries") return (cs.items || []).some((it) => !it.hidden && (it.org || it.role || it.desc));
    return Boolean(cs.content && cs.content.trim());
  }
  return false;
}

function selectContentModule(modId, switchToContentTab = false) {
  const v = curVersion();
  const valid = modId === "basics" || v.modules.some((m) => m.id === modId);
  activeContentModule = valid ? modId : "basics";
  if (switchToContentTab) switchTab("content");
  renderModuleNavBar();
  renderDynamicModulesEditor();
  if (showAllContentModules) {
    const targetEl =
      activeContentModule === "basics"
        ? $("#sec-basics")
        : document.querySelector(`.mod-group[data-mod-id="${activeContentModule}"]`);
    if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function openModInlineBar(mode, modId = null) {
  const bar = $("#mod-inline-bar");
  const inp = $("#mod-inline-input");
  const typeSel = $("#mod-inline-type");
  if (!bar || !inp) return;
  modInlineAction = { mode, modId };
  if (mode === "rename" && modId) {
    const v = curVersion();
    const mod = v.modules.find((m) => m.id === modId);
    inp.value = mod ? getModuleDisplayName(v, mod) : "";
    inp.placeholder = "输入新的模块名称（留空恢复默认名）";
    typeSel.hidden = true;
  } else {
    inp.value = "";
    inp.placeholder = "输入新模块名，如：开源贡献 / 科研论文";
    typeSel.hidden = false;
  }
  bar.hidden = false;
  inp.focus();
  inp.select();
}

function closeModInlineBar() {
  modInlineAction = null;
  const bar = $("#mod-inline-bar");
  if (bar) bar.hidden = true;
}

function renderModuleNavBar() {
  const grid = $("#mod-nav-grid");
  const basicsSec = $("#sec-basics");
  if (!grid) return;

  const v = curVersion();
  if (activeContentModule !== "basics" && !v.modules.some((m) => m.id === activeContentModule)) {
    activeContentModule = "basics";
  }

  if (basicsSec) {
    basicsSec.hidden = !showAllContentModules && activeContentModule !== "basics";
  }

  const toggleAllBtn = $("#btn-toggle-show-all");
  if (toggleAllBtn) {
    toggleAllBtn.textContent = showAllContentModules ? "单模块聚焦" : "展开全部";
    toggleAllBtn.classList.toggle("active", showAllContentModules);
  }

  grid.innerHTML = "";

  // 1. 基本信息固定首格（与参考图一致：无圆点）
  const baseTile = document.createElement("div");
  baseTile.className = "mnav-tile" + (activeContentModule === "basics" ? " active" : "");
  baseTile.setAttribute("role", "button");
  baseTile.tabIndex = 0;
  baseTile.innerHTML = `<span class="mnav-dot-slot"></span><span class="mnav-label-row"><span class="mnav-name">基本信息</span></span>`;
  baseTile.addEventListener("click", () => selectContentModule("basics"));
  grid.appendChild(baseTile);

  // 2. 各业务/自定义模块格（蓝点=已展示，灰点=已隐藏或为空，点圆点直接切换显隐）
  v.modules.forEach((mod) => {
    const title = getModuleDisplayName(v, mod);
    const isActive = activeContentModule === mod.id;
    const isOn = moduleHasVisibleContent(v, mod);

    const tile = document.createElement("div");
    tile.className = "mnav-tile" + (isActive ? " active" : "") + (!isOn ? " is-dim" : "");
    tile.setAttribute("role", "button");
    tile.tabIndex = 0;

    const dotSlot = document.createElement("span");
    dotSlot.className = "mnav-dot-slot";
    const dotBtn = document.createElement("button");
    dotBtn.type = "button";
    dotBtn.className = "mnav-dot" + (isOn ? " on" : "");
    dotBtn.title = mod.hidden ? `点击显示「${title}」` : isOn ? `「${title}」已展示，点击隐藏` : `「${title}」暂无内容或已隐藏，点击切换显隐`;
    dotBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      mod.hidden = !mod.hidden;
      saveData({ immediateUndo: true });
      refreshAll();
      showToast(mod.hidden ? `🚫 已隐藏「${title}」（内容保留）` : `👁 已显示「${title}」`, "ok");
    });
    dotSlot.appendChild(dotBtn);

    const lblRow = document.createElement("span");
    lblRow.className = "mnav-label-row";
    const nameSpan = document.createElement("span");
    nameSpan.className = "mnav-name";
    nameSpan.textContent = title;
    lblRow.appendChild(nameSpan);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "mnav-edit-btn";
    editBtn.textContent = "✎";
    editBtn.title = "重命名此模块";
    editBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openModInlineBar("rename", mod.id);
    });
    lblRow.appendChild(editBtn);

    tile.appendChild(dotSlot);
    tile.appendChild(lblRow);
    tile.addEventListener("click", () => selectContentModule(mod.id));
    grid.appendChild(tile);
  });

  // 3. 虚线「+ 添加模块」卡片
  const addTile = document.createElement("button");
  addTile.type = "button";
  addTile.className = "mnav-tile mnav-add";
  addTile.innerHTML = `<span class="mnav-add-circle">+</span><span class="mnav-name">添加模块</span>`;
  addTile.addEventListener("click", () => openModInlineBar("add"));
  grid.appendChild(addTile);
}

$("#btn-toggle-show-all").addEventListener("click", () => {
  showAllContentModules = !showAllContentModules;
  renderModuleNavBar();
  renderDynamicModulesEditor();
});

$("#btn-mod-inline-cancel").addEventListener("click", closeModInlineBar);

function commitModInlineBar() {
  if (!modInlineAction) return;
  const inp = $("#mod-inline-input");
  const raw = (inp ? inp.value : "").trim();
  const v = curVersion();

  if (modInlineAction.mode === "add") {
    const type = $("#mod-inline-type").value === "list" ? "list" : "entries";
    const cleanTitle = raw || (type === "entries" ? "自定义经历" : "自定义模块");
    const id = "custom-" + Date.now().toString(36);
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
    activeContentModule = id;
    closeModInlineBar();
    saveData({ immediateUndo: true });
    refreshAll();
    showToast(`✅ 已添加模块「${cleanTitle}」`, "ok");
  } else if (modInlineAction.mode === "rename" && modInlineAction.modId) {
    const mod = v.modules.find((m) => m.id === modInlineAction.modId);
    if (mod) {
      if (mod.id.startsWith("custom-") && v.customSections[mod.id]) {
        v.customSections[mod.id].title = raw || "自定义模块";
      } else {
        mod.customTitle = raw;
      }
      saveData({ immediateUndo: true });
      refreshAll();
      showToast(`✅ 已更名为「${getModuleDisplayName(v, mod)}」`, "ok");
    }
    closeModInlineBar();
  }
}

$("#btn-mod-inline-ok").addEventListener("click", commitModInlineBar);
$("#mod-inline-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    commitModInlineBar();
  } else if (e.key === "Escape") {
    closeModInlineBar();
  }
});

// 点击右侧 A4 简历预览任意区块，左侧立刻切换定位到对应模块编辑！
$("#resume").addEventListener("click", (e) => {
  const sec = e.target.closest(".r-section[data-sec]");
  if (sec && sec.dataset.sec) {
    selectContentModule(sec.dataset.sec, true);
    return;
  }
  if (e.target.closest(".r-header")) {
    selectContentModule("basics", true);
  }
});

function renderDynamicModulesEditor() {
  const host = $("#dynamic-modules-editor");
  if (!host) return;
  host.innerHTML = "";

  const v = curVersion();
  const modules = v.modules;

  modules.forEach((mod, modIdx) => {
    if (!showAllContentModules && mod.id !== activeContentModule) return;

    const isCustom = mod.id.startsWith("custom-");
    const meta = BUILTIN_MODULE_META[mod.id];
    const cs = isCustom ? v.customSections[mod.id] : null;
    if (!meta && !cs) return;

    const sectionEl = document.createElement("section");
    sectionEl.className = "group mod-group" + (mod.hidden ? " is-mod-hidden" : "");
    sectionEl.dataset.modId = mod.id;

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
      openModInlineBar("rename", mod.id);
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

      if (mod.id === "project" && listArr.length >= 2) {
        const foldBar = document.createElement("div");
        foldBar.className = "proj-list-bar";
        const countEl = document.createElement("span");
        countEl.textContent = `共 ${listArr.length} 段项目经历（点项目标题可折叠/展开）`;
        const allFolded = listArr.every((it) => collapsedProjectItems.has(it));
        const foldBtn = document.createElement("button");
        foldBtn.type = "button";
        foldBtn.className = "proj-mini-link";
        foldBtn.textContent = allFolded ? "全部展开" : "全部折叠";
        foldBtn.addEventListener("click", () => {
          if (allFolded) listArr.forEach((it) => collapsedProjectItems.delete(it));
          else listArr.forEach((it) => collapsedProjectItems.add(it));
          renderDynamicModulesEditor();
        });
        foldBar.appendChild(countEl);
        foldBar.appendChild(foldBtn);
        bodyWrap.appendChild(foldBar);
      }

      listArr.forEach((item, i) => {
        if (mod.id === "project") {
          bodyWrap.appendChild(buildProjectItemCard({ item, idx: i, listArr, mod, displayTitle }));
          return;
        }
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

            // 经历/项目子块支持「自由换行 / 每行圆点」切换
            if (f.allowDescMode) {
              const modeProp = f.key === "desc" ? "descMode" : `${f.key}Mode`;
              const effMode = item[modeProp] || f.defaultDescMode || "bullets";
              const dModeBtn = document.createElement("button");
              dModeBtn.type = "button";
              dModeBtn.className = "btn-fmt";
              dModeBtn.textContent = effMode === "free" ? "形式:自由换行" : "形式:每行圆点";
              dModeBtn.title = "「自由换行」保留多行段落与自定义编号；「每行圆点」把每行变成一条圆点";
              dModeBtn.addEventListener("click", () => {
                item[modeProp] = effMode === "free" ? "bullets" : "free";
                saveData({ immediateUndo: true });
                refreshAll();
              });
              btnGroup.appendChild(dModeBtn);
            }

            // 项目细分块支持一键开关小标题前缀（如「项目简介：」「背景与目标：」「技术亮点：」）
            if (f.subBlock) {
              if (!item.labelShow || typeof item.labelShow !== "object") item.labelShow = {};
              const curLs = item.labelShow[f.key];
              const isAuto = curLs === undefined && f.defaultShowLabel === "auto";
              const isOn = curLs === true || (curLs === undefined && f.defaultShowLabel === true);
              const lblBtn = document.createElement("button");
              lblBtn.type = "button";
              lblBtn.className = "btn-fmt";
              lblBtn.textContent = isAuto ? "前缀:自动" : isOn ? "前缀:显" : "前缀:隐";
              lblBtn.title = `控制简历上是否显示「${f.label}：」小标题前缀`;
              lblBtn.addEventListener("click", () => {
                if (isAuto) item.labelShow[f.key] = true;
                else if (isOn) item.labelShow[f.key] = false;
                else item.labelShow[f.key] = true;
                saveData({ immediateUndo: true });
                refreshAll();
              });
              btnGroup.appendChild(lblBtn);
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
                f.subBlock ? `子项:${f.label}` : "",
                item.role ? `角色:${item.role}` : "",
                item.tech ? `技术栈:${item.tech}` : "",
              ].filter(Boolean);
              const modeProp = f.key === "desc" ? "descMode" : `${f.key}Mode`;
              const effMode = item[modeProp] || f.defaultDescMode || (f.isBullets ? "bullets" : "paragraph");
              const isBulletTarget = Boolean(
                (f.allowDescMode && effMode === "bullets") ||
                  (!f.allowDescMode && f.isBullets) ||
                  (f.allowEduMode && item.descMode === "bullets")
              );
              openAiPolishModal({
                title: `${displayTitle} · ${getItemTitle(item, i)}${f.subBlock ? ` · ${f.label}` : ""}`,
                contextDesc: ctxParts.join(" ｜ "),
                fieldType: mod.id === "skill" ? "skill" : isBulletTarget ? "bullets" : "paragraph",
                entryMeta: {
                  module: f.subBlock ? `${displayTitle} - ${f.label}` : displayTitle,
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
          const extrasSlot = document.createElement("div");
          extrasSlot.className = "extras-slot";
          const renderExtras = () => {
            extrasSlot.innerHTML = "";
            if (!item.extras.length) return;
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

              const isMultiExtra = ex.mode !== "tags" && String(ex.value || "").includes("\n");
              const valInp = isMultiExtra ? document.createElement("textarea") : document.createElement("input");
              if (isMultiExtra) {
                valInp.rows = Math.min(5, Math.max(2, String(ex.value || "").split("\n").length));
                valInp.className = "extra-val-inp extra-val-ta";
              } else {
                valInp.type = "text";
                valInp.className = "extra-val-inp";
              }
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
            extrasSlot.appendChild(extraBox);
          };
          renderExtras();
          card.appendChild(extrasSlot);

          const addExtraBtn = document.createElement("button");
          addExtraBtn.type = "button";
          addExtraBtn.className = "btn-add-extra";
          addExtraBtn.textContent = "+ 添加自定义字段（如：个人职责 / 成果指标 / 团队规模 / 自定义标签）";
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

/* ================= 新增自定义模块（由导航栏虚线「+ 添加模块」驱动） ================= */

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
  gender: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="5.2" r="2.6"/><path d="M3 13.4c.7-2.4 2.6-3.7 5-3.7s4.3 1.3 5 3.7"/></svg>`,
  phone: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3.2 2.5h2.4l1.1 2.8-1.5 1.2a8.5 8.5 0 0 0 4.3 4.3l1.2-1.5 2.8 1.1v2.4a1.2 1.2 0 0 1-1.3 1.2A11.5 11.5 0 0 1 2 3.8 1.2 1.2 0 0 1 3.2 2.5Z"/></svg>`,
  email: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.4"/><path d="m2.3 4 5.7 4.3L13.7 4"/></svg>`,
  city: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 14s4.5-4.2 4.5-7.6a4.5 4.5 0 1 0-9 0C3.5 9.8 8 14 8 14Z"/><circle cx="8" cy="6.4" r="1.5"/></svg>`,
  meta: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4.2" width="12" height="8.8" rx="1.4"/><path d="M5.5 4.2V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.2"/></svg>`,
  internDuration: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="5.8"/><path d="M8 4.8V8l2.2 1.4"/></svg>`,
  availTime: `<svg class="r-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.2" y="3.2" width="11.6" height="10.4" rx="1.5"/><path d="M5.2 1.8v2.6M10.8 1.8v2.6M2.2 6.4h11.6M5.8 9.8l1.5 1.5 3-3"/></svg>`,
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
      const val = ex.value.trim();
      if (val.includes("\n")) {
        const free = renderFreeText(val);
        return `<div class="r-proj-block r-extra-block">${
          lbl ? `<div class="r-proj-label">${esc(lbl)}：</div>` : ""
        }<div class="r-entry-free">${free}</div></div>`;
      }
      return `<div class="r-extra-line">${
        lbl ? `<span class="r-extra-label">${esc(lbl)}：</span>` : ""
      }<span class="r-extra-val">${escRich(val)}</span></div>`;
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

function renderFreeText(text) {
  if (!text || !text.trim()) return "";
  // 按空行分段；段内保留你的真实换行（过滤 // 隐藏行），不再强制给每一行加圆点！
  const blocks = String(text)
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/);
  return blocks
    .map((blk) => {
      const visibleLines = blk
        .split("\n")
        .map((l) => l.trimEnd())
        .filter((l) => l.trim() && !l.trim().startsWith("//"));
      if (!visibleLines.length) return "";
      return `<p class="r-free-p">${visibleLines.map((l) => escRich(l)).join("<br>")}</p>`;
    })
    .filter(Boolean)
    .join("");
}

function renderProjectSubBlock(labelText, rawText, showLabel, mode = "free") {
  if (!rawText || !rawText.trim()) return "";
  if (mode === "bullets") {
    const bullets = renderBullets(rawText);
    if (!bullets) return "";
    return showLabel
      ? `<div class="r-proj-block"><div class="r-proj-label">${esc(labelText)}：</div><ul class="r-desc">${bullets}</ul></div>`
      : `<ul class="r-desc">${bullets}</ul>`;
  }
  const visibleLines = String(rawText)
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() && !l.trim().startsWith("//"));
  if (!visibleLines.length) return "";
  // 单行且带小标题（如项目简介、背景与目标）采用紧凑行内排版；多行内容自动采用小标题换行排版
  if (showLabel && visibleLines.length === 1) {
    return `<div class="r-proj-block r-proj-inline"><span class="r-proj-label">${esc(labelText)}：</span><span class="r-proj-inline-text">${escRich(visibleLines[0])}</span></div>`;
  }
  const freeHtml = renderFreeText(rawText);
  if (!freeHtml) return "";
  return showLabel
    ? `<div class="r-proj-block"><div class="r-proj-label">${esc(labelText)}：</div><div class="r-entry-free">${freeHtml}</div></div>`
    : `<div class="r-entry-free">${freeHtml}</div>`;
}

function renderEntriesHtml(items, titleField = "org", techLabel = "技术栈", defaultDescMode = "bullets") {
  const isProjectKind = titleField === "name";
  return (items || [])
    .filter((it) => !it.hidden)
    .map((it) => {
      const hd = it.hide || {};
      const ls = it.labelShow || {};
      const mainName = !hd[titleField] ? (it[titleField] ?? it.org ?? "") : "";
      const roleVal = !hd.role && it.role ? it.role.trim() : "";
      const subVal = !hd.sub && it.sub ? it.sub.trim() : "";
      const dateVal = !hd.date && it.date ? it.date.trim() : "";
      const techHtml = !hd.tech && it.tech ? renderTechTags(it.tech, techLabel, it.techMode || "auto") : "";
      const extrasHtml = renderItemExtras(it.extras);

      let bodyHtml = "";
      if (isProjectKind) {
        const subDefs = [
          { key: "intro", label: "项目简介", defLabel: true },
          { key: "background", label: "背景与目标", defLabel: true },
          { key: "highlights", label: "技术亮点", defLabel: true },
        ];
        let hasOtherSub = false;
        subDefs.forEach((sd) => {
          if (!hd[sd.key] && it[sd.key] && it[sd.key].trim()) {
            const showLbl = ls[sd.key] !== undefined ? Boolean(ls[sd.key]) : sd.defLabel;
            const part = renderProjectSubBlock(sd.label, it[sd.key], showLbl, it[`${sd.key}Mode`] || "free");
            if (part) {
              hasOtherSub = true;
              bodyHtml += part;
            }
          }
        });
        if (!hd.desc && it.desc && it.desc.trim()) {
          const showDescLbl = ls.desc !== undefined ? Boolean(ls.desc) : hasOtherSub;
          bodyHtml += renderProjectSubBlock("难点与成果", it.desc, showDescLbl, it.descMode || defaultDescMode);
        }
      } else if (!hd.desc && it.desc && it.desc.trim()) {
        const mode = it.descMode || defaultDescMode;
        if (mode === "free") {
          const free = renderFreeText(it.desc);
          bodyHtml = free ? `<div class="r-entry-free">${free}</div>` : "";
        } else {
          const bullets = renderBullets(it.desc);
          bodyHtml = bullets ? `<ul class="r-desc">${bullets}</ul>` : "";
        }
      }

      const hasHead = mainName.trim() || roleVal || subVal || dateVal;
      if (!hasHead && !techHtml && !extrasHtml && !bodyHtml) return "";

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
        ${bodyHtml}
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
    { key: "gender", val: p.gender },
    { key: "phone", val: p.phone },
    { key: "email", val: p.email },
    { key: "city", val: p.city },
    { key: "meta", val: p.meta },
    { key: "internDuration", val: p.internDuration },
    { key: "availTime", val: p.availTime },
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
      return renderEntriesHtml(v[id], "org", id === "campus" ? "关键词" : "技术栈", "bullets");
    }
    if (id === "project") {
      return renderEntriesHtml(v.project, "name", "技术栈", "free");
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
    const fitBtn = $("#hud-fit-btn");
    if (fitBtn) fitBtn.hidden = pages <= 1;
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
    showToast("当前窗口不支持硬盘直连，已自动改为下载 JSON 备份文件", "warn");
    const stamp = formatTime(Date.now()).replace(/[:\s]/g, "-");
    downloadJsonBlob(data, `简历全量备份-${data.profile.name || "backup"}-${stamp}.json`);
    return;
  }
  try {
    linkedFileHandle = await window.showSaveFilePicker({
      suggestedName: `AutoJianli-自动备份-${data.profile.name || "我的简历"}.json`,
      types: [{ description: "JSON 简历备份文件", accept: { "application/json": [".json"] } }],
    });
    await writeToLinkedFile();
    updateSaveBadge("已连接硬盘实时备份");
    showToast("✅ 已关联本地硬盘文件，后续修改自动写入硬盘", "ok");
    renderSafetyStats();
  } catch (e) {
    if (e && e.name === "AbortError") return; // 用户主动取消
    console.warn("showSaveFilePicker failed:", e);
    showToast("当前内置浏览器不支持硬盘直连，已改为直接下载 JSON 备份（也可在 Chrome/Edge 中打开使用）", "warn");
    const stamp = formatTime(Date.now()).replace(/[:\s]/g, "-");
    downloadJsonBlob(data, `简历全量备份-${data.profile.name || "backup"}-${stamp}.json`);
  }
});

function downloadJsonBlob(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 10000);
  showToast(`⬇️ 已触发下载「${filename}」`, "ok");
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
  const inp = $("#snap-note-input");
  const note = inp ? inp.value.trim() : "";
  saveData({ immediateUndo: true });
  createSnapshot(note || `手动存档 · ${v.name} (${formatTime(Date.now()).slice(6)})`, false);
  if (inp) inp.value = "";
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
    ".r-section h2, .r-entry-head, .r-tech, .r-extra-line, .r-proj-inline, .r-proj-label, .r-desc li, .r-free-p, .r-edu-desc, .r-skill-row, .r-summary"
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
    showToast(`⬇️ 已生成并下载「${safeFilename}」`, "ok");
  } catch (err) {
    console.error("PDF Export Error:", err);
    const msg = err && err.message ? err.message : "未知错误";
    updateSaveBadge("PDF 导出失败", true);
    showToast(`❌ 导出 PDF 失败：${msg}`, "err");
  } finally {
    if (host) host.remove();
    isExportingPdf = false;
    btn.disabled = false;
    btn.textContent = origLabel;
  }
});

/* ================= 一键自动适配一页 ================= */
const FIT_LIMITS = {
  fontSize: { min: 10.4, round: 0.1 },
  lineHeight: { min: 1.3, round: 0.01 },
  padY: { min: 7, round: 0.5 },
  padX: { min: 8, round: 0.5 },
  secGap: { min: 5, round: 1 },
  entryGap: { min: 3, round: 1 },
};

function measureResumeOverflowPx() {
  const page = $("#resume");
  const prevTransform = page.style.transform;
  page.style.transform = "none";
  const pageW = page.offsetWidth || 794;
  const singlePageH = pageW * (297 / 210);
  const h = page.offsetHeight;
  page.style.transform = prevTransform;
  return h - singlePageH;
}

function autoFitOnePage() {
  const v = curVersion();
  const st = v.style;
  const msgEl = $("#fit-result-msg");
  const setMsg = (t, kind) => {
    if (msgEl) {
      msgEl.textContent = t;
      msgEl.className = kind || "";
    }
    updateSaveBadge(t.length > 18 ? t.slice(0, 18) + "…" : t);
  };

  render();
  if (measureResumeOverflowPx() <= 2) {
    setMsg("当前内容已经是单页，无需适配", "ok");
    return;
  }

  const orig = {};
  Object.keys(FIT_LIMITS).forEach((k) => (orig[k] = st[k]));

  // t=1 保持原样，t=0 为所有参数压到下限；二分查找「仍能放进一页」的最大 t
  const apply = (t) => {
    Object.keys(FIT_LIMITS).forEach((k) => {
      const { min, round } = FIT_LIMITS[k];
      const base = Math.max(orig[k], min);
      const val = min + (base - min) * t;
      st[k] = Math.round(val / round) * round;
    });
    render();
  };

  apply(0);
  if (measureResumeOverflowPx() > 2) {
    const overMm = Math.round(measureResumeOverflowPx() / 3.78);
    saveData({ immediateUndo: true });
    syncDesignControls();
    setMsg(`已压缩到极限，仍高出约 ${overMm}mm。建议隐藏部分条目，或用「✨ AI 润色 → 精简凝练」缩短文字`, "warn");
    return;
  }

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    apply(mid);
    if (measureResumeOverflowPx() <= 2) lo = mid;
    else hi = mid;
  }
  apply(lo);
  // 浮点取整后若恰好溢出，再向下收紧一点
  let guard = 0;
  while (measureResumeOverflowPx() > 2 && lo > 0 && guard++ < 20) {
    lo = Math.max(0, lo - 0.02);
    apply(lo);
  }

  v.density = "custom";
  saveData({ immediateUndo: true });
  syncDesignControls();
  render();
  setMsg(
    `✅ 已适配为单页：字号 ${st.fontSize}px · 行高 ${st.lineHeight} · 页边距 ${st.padY}/${st.padX}mm（可 Ctrl+Z 撤销）`,
    "ok"
  );
}

$("#btn-auto-fit").addEventListener("click", autoFitOnePage);
$("#hud-fit-btn").addEventListener("click", () => {
  autoFitOnePage();
});

/* ================= 统一刷新入口 ================= */
function refreshAll() {
  syncBasicFieldVisUI();
  renderModuleNavBar();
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

/* ================= AI 工具箱：JD 定制简历 & 旧简历解析导入 ================= */
function parseAiJson(txt) {
  const s = cleanAiOutput(txt);
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("AI 返回内容不是有效的 JSON，请重试一次");
  const body = s.slice(a, b + 1).replace(/,\s*([}\]])/g, "$1");
  try {
    return JSON.parse(body);
  } catch (e) {
    throw new Error("AI 返回的 JSON 格式有误（可能被截断），请精简输入后重试");
  }
}

// 非流式调用，返回完整文本；未配置 Key 时抛出 NO_KEY
async function aiChatOnce(messages, { temperature = 0.2, maxTokens = 4000 } = {}) {
  if (!aiConfig.apiKey || !aiConfig.baseUrl || !aiConfig.model) {
    const e = new Error("NO_KEY");
    e.code = "NO_KEY";
    throw e;
  }
  const resp = await fetch(resolveChatEndpoint(aiConfig.baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${aiConfig.apiKey}` },
    body: JSON.stringify({
      model: aiConfig.model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: false,
    }),
  });
  if (!resp.ok) {
    const t = await resp.text().catch(() => "");
    throw new Error(`接口返回 HTTP ${resp.status}：${t.slice(0, 160) || resp.statusText}`);
  }
  const json = await resp.json();
  const txt = json?.choices?.[0]?.message?.content;
  if (!txt) throw new Error("AI 没有返回内容");
  return txt;
}

function toolNeedKey(modalSel) {
  $(modalSel).hidden = true;
  openAiConfigModal(false);
  showAiTestMsg("💡 请先填入 API Key 并保存，然后重新打开该功能（已输入的文字会保留）", "");
}

function asStr(x) {
  if (x == null) return "";
  if (Array.isArray(x)) return x.map(asStr).filter(Boolean).join("\n");
  return String(x).trim();
}

function setToolErr(sel, msg) {
  const el = $(sel);
  el.hidden = !msg;
  el.textContent = msg ? `⚠️ ${msg}` : "";
}

/* ---------- 简历大纲：把每条经历/要点编号后交给 AI ---------- */
const OUTLINE_MODULES = ["work", "intern", "project", "campus", "education", "skill"];

function activeLinesOf(text) {
  return String(text || "")
    .split("\n")
    .filter((l) => l.trim() && !l.trim().startsWith("//"));
}

function collectTargets(v) {
  const targets = [];
  OUTLINE_MODULES.forEach((key) => {
    (v[key] || []).forEach((it, i) => {
      targets.push({
        ref: `${key}.${i}`,
        moduleTitle: getModuleDisplayName(v, { id: key, customTitle: (v.modules.find((m) => m.id === key) || {}).customTitle }),
        item: it,
        bulletKey:
          key === "skill"
            ? null
            : key === "education"
            ? it.descMode === "bullets"
              ? "desc"
              : null
            : key === "project"
            ? it.highlights && it.highlights.trim()
              ? "highlights"
              : "desc"
            : "desc",
      });
    });
  });
  Object.keys(v.customSections || {}).forEach((id) => {
    const cs = v.customSections[id];
    if (cs.type !== "entries") return;
    (cs.items || []).forEach((it, i) => {
      targets.push({ ref: `${id}.${i}`, moduleTitle: cs.title || "自定义模块", item: it, bulletKey: "desc" });
    });
  });
  return targets;
}

function buildOutlineText(v) {
  const rows = [];
  collectTargets(v).forEach((t) => {
    const it = t.item;
    const title = it.name || it.org || it.label || "(未命名)";
    const head = [`[${t.ref}] ${t.moduleTitle}｜${title}`, it.role ? `角色:${it.role}` : "", it.tech ? `技术栈:${it.tech}` : ""]
      .filter(Boolean)
      .join("｜");
    rows.push(head);
    if (t.bulletKey) {
      activeLinesOf(it[t.bulletKey]).forEach((l, bi) => rows.push(`   (${bi}) ${l.trim().replace(/\*\*/g, "")}`));
    } else if (it.content) {
      rows.push(`   内容: ${String(it.content).replace(/\*\*/g, "").slice(0, 160)}`);
    } else if (it.desc) {
      rows.push(`   内容: ${String(it.desc).replace(/\*\*/g, "").slice(0, 160)}`);
    }
  });
  return rows.join("\n");
}

/* ---------- JD 定制 ---------- */
let jdPlan = null;

function openJdModal() {
  jdPlan = null;
  setToolErr("#jd-err", "");
  $("#jd-result").hidden = true;
  $("#btn-jd-create").disabled = true;
  $("#btn-jd-run").textContent = "🔍 分析匹配度";
  $("#ai-jd-modal").hidden = false;
}
function closeJdModal() {
  $("#ai-jd-modal").hidden = true;
}
$("#btn-open-jd").addEventListener("click", openJdModal);
$("#btn-jd-close").addEventListener("click", closeJdModal);
$("#btn-jd-cancel").addEventListener("click", closeJdModal);
$("#ai-jd-modal").addEventListener("click", (e) => {
  if (e.target === $("#ai-jd-modal")) closeJdModal();
});

function renderJdResult(plan, v) {
  const chips = (arr, cls) =>
    (arr || []).length
      ? (arr || []).slice(0, 16).map((k) => `<span class="jd-chip ${cls}">${esc(asStr(k))}</span>`).join("")
      : `<span class="jd-none">无</span>`;
  const items = Array.isArray(plan.items) ? plan.items : [];
  const keepN = items.filter((x) => x.keep !== false).length;
  const hideN = items.length - keepN;
  const score = Math.max(0, Math.min(100, Number(plan.score) || 0));
  const tips = (plan.tips || []).slice(0, 6).map((t) => `<li>${esc(asStr(t))}</li>`).join("");
  $("#jd-result").innerHTML = `
    <div class="jd-score-row">
      <div class="jd-score">${score}<small>/100</small></div>
      <div class="jd-score-text">
        <strong>岗位匹配度</strong>
        <span>${esc(asStr(plan.summary) || "分析完成")}</span>
      </div>
    </div>
    <div class="jd-block"><div class="jd-label">✅ 简历已覆盖的 JD 关键词</div><div class="jd-chips">${chips(plan.matched, "ok")}</div></div>
    <div class="jd-block"><div class="jd-label">⚠️ JD 要求但简历未体现（请自行判断是否真有相关经历再补充）</div><div class="jd-chips">${chips(plan.missing, "miss")}</div></div>
    ${tips ? `<div class="jd-block"><div class="jd-label">💡 优化建议</div><ul class="jd-tips">${tips}</ul></div>` : ""}
    <div class="jd-block jd-plan">
      <div class="jd-label">📋 将生成的专属版本</div>
      <div>保留展示 <b>${keepN}</b> 条经历，隐藏 <b>${hideN}</b> 条低相关经历；并按相关度挑选每条中的要点（被隐藏的内容都保留在输入框里，可随时恢复）${
        asStr(plan.suggested_title) ? `<br>建议求职意向：<b>${esc(asStr(plan.suggested_title))}</b>` : ""
      }</div>
    </div>`;
  $("#jd-result").hidden = false;
}

$("#btn-jd-run").addEventListener("click", async () => {
  const jd = $("#jd-text").value.trim();
  if (jd.length < 20) {
    setToolErr("#jd-err", "请先粘贴完整一点的招聘 JD（至少 20 个字）");
    return;
  }
  const v = curVersion();
  const outline = buildOutlineText(v);
  if (!outline.trim()) {
    setToolErr("#jd-err", "当前版本还没有任何经历内容可供筛选，请先填写简历");
    return;
  }
  setToolErr("#jd-err", "");
  const btn = $("#btn-jd-run");
  btn.disabled = true;
  btn.textContent = "⏳ AI 分析中...";
  $("#jd-result").hidden = true;
  $("#btn-jd-create").disabled = true;

  const sys = [
    "你是资深招聘顾问。根据【招聘JD】和候选人【简历大纲】，判断匹配度并给出裁剪方案。",
    "严格规则：1) 只能在已有条目与要点中选择，严禁编造或改写任何经历事实；2) 只输出一个 JSON 对象，不要任何解释和 Markdown 代码块。",
    "JSON 结构：",
    '{"score":0-100整数,"summary":"一句话匹配评价","matched":["简历已体现的JD关键词"],"missing":["JD要求但简历没有体现的关键词"],"suggested_title":"建议的求职意向岗位名(10字内)","tips":["最多5条具体优化建议"],"items":[{"ref":"条目编号如 work.0","keep":true或false,"bullets":[要保留的要点序号数组,按相关度,可省略表示全保留]}]}',
    "items 必须覆盖大纲中出现的每一个条目编号；与JD明显无关的条目 keep=false；要点序号取自大纲括号里的数字。",
  ].join("\n");
  const user = `【招聘JD】\n${jd.slice(0, 5000)}\n\n【当前目标岗位】${v.title || "未填写"}\n\n【简历大纲】\n${outline.slice(0, 9000)}`;

  try {
    const txt = await aiChatOnce([
      { role: "system", content: sys },
      { role: "user", content: user },
    ]);
    jdPlan = parseAiJson(txt);
    if (!Array.isArray(jdPlan.items)) jdPlan.items = [];
    renderJdResult(jdPlan, v);
    $("#btn-jd-create").disabled = false;
    if (!$("#jd-version-name").value) {
      $("#jd-version-name").placeholder = `JD定制 · ${asStr(jdPlan.suggested_title) || v.title || "新版本"}`;
    }
  } catch (err) {
    if (err.code === "NO_KEY") return toolNeedKey("#ai-jd-modal");
    setToolErr("#jd-err", err.message || "分析失败，请重试");
  } finally {
    btn.disabled = false;
    btn.textContent = "🔍 重新分析";
  }
});

function applyJdPlanToClone(clone, plan) {
  const targets = collectTargets(clone);
  const byRef = {};
  targets.forEach((t) => (byRef[t.ref] = t));
  (plan.items || []).forEach((p) => {
    const t = byRef[String(p.ref || "").trim()];
    if (!t) return;
    const it = t.item;
    if (p.keep === false) {
      it.hidden = true;
      return;
    }
    it.hidden = false;
    if (t.bulletKey && Array.isArray(p.bullets) && p.bullets.length) {
      const keepSet = new Set(p.bullets.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0));
      const active = activeLinesOf(it[t.bulletKey]);
      if (!keepSet.size || [...keepSet].every((n) => n >= active.length)) return;
      let counter = -1;
      it[t.bulletKey] = String(it[t.bulletKey] || "")
        .split("\n")
        .map((line) => {
          if (!line.trim() || line.trim().startsWith("//")) return line;
          counter += 1;
          return keepSet.has(counter) ? line : `// ${line.trimStart()}`;
        })
        .join("\n");
    }
  });
}

$("#btn-jd-create").addEventListener("click", () => {
  if (!jdPlan) return;
  const v = curVersion();
  createSnapshot("JD 定制前自动保护", true);
  const clone = JSON.parse(JSON.stringify(v));
  applyJdPlanToClone(clone, jdPlan);
  const sugTitle = asStr(jdPlan.suggested_title);
  if ($("#jd-set-title").checked && sugTitle) clone.title = sugTitle;
  clone.id = "v-" + Date.now().toString(36);
  clone.name = $("#jd-version-name").value.trim() || `JD定制 · ${sugTitle || v.title || "新版本"}`;
  data.versions.push(clone);
  data.currentVersion = clone.id;
  saveData({ immediateUndo: true });
  syncAllInputsFromState();
  syncVersionBar();
  syncThemeChips();
  refreshAll();
  closeJdModal();
  updateSaveBadge("已生成 JD 专属版本");
});

/* ---------- 导入已有 PDF / 旧简历（支持 pdf.js 离线提取 + 免 AI 解析 + AI 智能/识图解析） ---------- */
let importParsed = null;
let uploadedPdfImages = [];
let uploadedPdfName = "";

const SAMPLE_PROFILE_VALUES = new Set([
  "张三",
  "林知远",
  "138 0000 0000",
  "138 0000 8888",
  "zhangsan@example.com",
  "zhiyuan.lin@example.com",
  "github.com/zhangsan",
  "github.com/zhiyuan-dev",
  "杭州",
  "3年经验 / 本科",
  "3年经验 · 本科",
]);

const IMPORT_SYS_PROMPT = [
  "你是简历结构化解析器。把用户提供的简历内容拆分成结构化 JSON。",
  "严格规则：1) 只提取原文已有信息，严禁编造、补充或改写数字与事实；缺失字段用空字符串；2) 只输出一个 JSON 对象，不要解释、不要 Markdown 代码块。",
  "多行内容（desc、honors）用 \\n 分隔，每条一行，保留原有数据与量化指标，去掉行首的项目符号。时间尽量统一为 YYYY.MM - YYYY.MM（至今写“至今”）。",
  "JSON 结构：",
  '{"profile":{"name":"","gender":"如 男/女，可空","phone":"","email":"","city":"","meta":"如 3年经验 / 本科","internDuration":"如 可实习6个月，可空","availTime":"如 随时到岗，可空","link":""},"title":"求职意向","summary":"个人优势/自我评价","honors":"荣誉奖项每行一条",',
  '"education":[{"org":"学校","badge":"如 985/211，可空","role":"专业 · 学历","date":"","desc":"成绩/课程等"}],',
  '"work":[{"org":"公司","role":"职位","date":"","desc":"每条业绩一行"}],',
  '"intern":[{"org":"","role":"","date":"","desc":""}],',
  '"project":[{"name":"项目名","role":"","date":"","tech":"技术栈用 / 分隔","intro":"项目简介，可空","background":"背景与目标，可空","highlights":"技术亮点，可空","desc":"项目难点与成果"}],',
  '"campus":[{"org":"","role":"","date":"","desc":""}],',
  '"skill":[{"label":"分类","content":"技能描述"}]}',
].join("\n");

function setPdfStatus(msg, kind = "") {
  const el = $("#pdf-extract-status");
  if (!el) return;
  if (!msg) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = `pdf-status-bar ${kind}`;
  el.textContent = msg;
}

function openImportModal() {
  importParsed = null;
  uploadedPdfImages = [];
  uploadedPdfName = "";
  setToolErr("#imp-err", "");
  setPdfStatus("");
  $("#imp-result").hidden = true;
  $("#btn-imp-apply").disabled = ($("#imp-text").value || "").trim().length < 10;
  $("#btn-imp-vision").hidden = true;
  $("#btn-imp-run").textContent = "✨ AI 智能解析";
  $("#ai-import-modal").hidden = false;
}
function closeImportModal() {
  $("#ai-import-modal").hidden = true;
}
$("#btn-open-import").addEventListener("click", openImportModal);
$("#btn-imp-close").addEventListener("click", closeImportModal);
$("#btn-imp-cancel").addEventListener("click", closeImportModal);
$("#ai-import-modal").addEventListener("click", (e) => {
  if (e.target === $("#ai-import-modal")) closeImportModal();
});

// 按坐标行距还原 PDF 页面文本，避免乱序拼接
function reconstructPageLines(textContent) {
  const items = (textContent.items || [])
    .filter((it) => it && typeof it.str === "string" && it.str.length > 0 && Array.isArray(it.transform))
    .map((it) => ({
      str: it.str,
      x: it.transform[4],
      y: it.transform[5],
      w: it.width || 0,
      h: Math.abs(it.height || it.transform[0] || 10),
    }));

  if (!items.length) return "";
  items.sort((a, b) => b.y - a.y || a.x - b.x);

  const lines = [];
  items.forEach((it) => {
    const tol = Math.max(3.5, it.h * 0.45);
    let line = lines.find((ln) => Math.abs(ln.y - it.y) <= tol);
    if (!line) {
      line = { y: it.y, h: it.h, parts: [] };
      lines.push(line);
    }
    line.parts.push(it);
  });

  lines.sort((a, b) => b.y - a.y);

  const outLines = [];
  lines.forEach((ln) => {
    ln.parts.sort((a, b) => a.x - b.x);
    let buf = "";
    let prev = null;
    ln.parts.forEach((p) => {
      if (prev) {
        const gap = p.x - (prev.x + prev.w);
        const needSpace = gap > Math.max(2.5, (prev.h || 10) * 0.25);
        if (needSpace && !buf.endsWith(" ") && !p.str.startsWith(" ")) {
          buf += " ";
        }
      }
      buf += p.str;
      prev = p;
    });
    const clean = buf.replace(/\s{3,}/g, "  ").trim();
    if (clean) outLines.push(clean);
  });

  return outLines.join("\n");
}

async function renderPdfPagesToJpeg(pdfDoc, maxPages = 3) {
  const imgs = [];
  const count = Math.min(pdfDoc.numPages, maxPages);
  for (let i = 1; i <= count; i++) {
    const page = await pdfDoc.getPage(i);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = Math.min(2, 1300 / Math.max(baseVp.width, 1));
    const vp = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
    imgs.push(canvas.toDataURL("image/jpeg", 0.85));
  }
  return imgs;
}

async function handlePdfFileUpload(file) {
  if (!file) return;
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
    setPdfStatus("请选择 .pdf 格式的简历文件。", "err");
    return;
  }
  if (!window.pdfjsLib) {
    setPdfStatus("PDF 解析引擎尚未加载，请刷新页面后重试。", "err");
    return;
  }

  setToolErr("#imp-err", "");
  $("#imp-result").hidden = true;
  $("#btn-imp-apply").disabled = true;
  $("#btn-imp-vision").hidden = true;
  uploadedPdfImages = [];
  uploadedPdfName = file.name.replace(/\.pdf$/i, "").trim();
  setPdfStatus(`⏳ 正在本地读取「${file.name}」并提取文字...`, "");

  try {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
    const buf = await file.arrayBuffer();
    const loadingTask = window.pdfjsLib.getDocument({
      data: new Uint8Array(buf),
      cMapUrl: "vendor/cmaps/",
      cMapPacked: true,
    });
    const pdfDoc = await loadingTask.promise;
    const numPages = pdfDoc.numPages;

    const pageTexts = [];
    for (let i = 1; i <= numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const tc = await page.getTextContent();
      const txt = reconstructPageLines(tc);
      if (txt) pageTexts.push(txt);
    }

    const fullText = pageTexts.join("\n\n").trim();
    const compactLen = fullText.replace(/\s+/g, "").length;
    if (uploadedPdfName && !$("#imp-version-name").value.trim()) {
      $("#imp-version-name").placeholder = `PDF导入 · ${uploadedPdfName}`;
    }

    if (compactLen < 20) {
      // 未检测到文字层（常见于图片导出/扫描版 PDF）→ 转为图片支持多模态 AI 识图
      setPdfStatus(`⏳ 未检测到文字层，正在将「${file.name}」转为图像供 AI 识图...`, "warn");
      uploadedPdfImages = await renderPdfPagesToJpeg(pdfDoc, 3);
      $("#imp-text").value = fullText;
      $("#btn-imp-vision").hidden = false;
      setPdfStatus(
        `⚠️「${file.name}」（共 ${numPages} 页）是图片/扫描版 PDF（无内置文字层）。已准备好高清图像，可点击下方「🖼️ AI 识图解析」（需配置支持视觉的模型如 gpt-4o-mini / qwen-vl-plus）。`,
        "warn"
      );
    } else {
      $("#imp-text").value = fullText;
      // 提取完文字后立即自动执行本地离线解析，让「✅ 导入为新版本」按钮立刻可用！
      importParsed = localParseResumeText(fullText);
      renderImportResult(importParsed, "已自动完成本地解析");
      $("#btn-imp-apply").disabled = false;
      $("#imp-version-name").placeholder = `导入版 · ${uploadedPdfName || importParsed.profile.name || importParsed.title || "旧简历"}`;
      setPdfStatus(
        `✅ 已从「${file.name}」提取 ${numPages} 页共 ${compactLen} 字并自动解析完成！现在可以直接点右下角「✅ 导入为新版本」，或点「✨ AI 智能解析」做更精细拆分。`,
        "ok"
      );
    }
  } catch (err) {
    console.error("PDF parse error:", err);
    setPdfStatus(`❌ 读取 PDF 失败：${err && err.message ? err.message : "文件可能已加密或损坏"}`, "err");
  }
}

// 绑定 PDF 选择按钮与拖拽事件
const pdfDropzone = $("#pdf-dropzone");
const pdfFileInput = $("#imp-pdf-file");
if (pdfDropzone && pdfFileInput) {
  $("#btn-choose-pdf").addEventListener("click", (e) => {
    e.stopPropagation();
    pdfFileInput.click();
  });
  pdfDropzone.addEventListener("click", () => pdfFileInput.click());
  pdfDropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pdfFileInput.click();
    }
  });
  pdfFileInput.addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (f) handlePdfFileUpload(f);
    e.target.value = "";
  });
  ["dragenter", "dragover"].forEach((ev) => {
    pdfDropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      pdfDropzone.classList.add("is-dragover");
    });
  });
  ["dragleave", "drop"].forEach((ev) => {
    pdfDropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      pdfDropzone.classList.remove("is-dragover");
    });
  });
  pdfDropzone.addEventListener("drop", (e) => {
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handlePdfFileUpload(f);
  });
}

// 本地免 AI 规则解析器（离线可用，自动拆分基本联系信息、8 大常见模块及时间线条目）
function localParseResumeText(rawText) {
  const lines = String(rawText || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sectionMatchers = [
    { key: "education", re: /^(?:教育背景|教育经历|学历背景|学术背景|education)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
    { key: "work", re: /^(?:工作经历|工作经验|全职经历|职业经历|从业经历|work\s*experience|experience)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
    { key: "intern", re: /^(?:实习经历|实习经验|internship)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
    { key: "project", re: /^(?:项目经历|项目经验|核心项目|代表项目|projects?)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
    { key: "campus", re: /^(?:校园经历|社团经历|在校经历|学生工作|实践经历|leadership|campus)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
    { key: "skill", re: /^(?:专业技能|个人技能|技能清单|技术能力|技术栈|skills?)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
    { key: "honors", re: /^(?:荣誉奖项|获奖经历|所获荣誉|奖项荣誉|证书与荣誉|荣誉证书|awards?|honors?)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
    { key: "summary", re: /^(?:个人优势|自我评价|个人简介|个人总结|核心优势|求职简介|summary|profile)(?:\s+[A-Za-z\s]+)?[:：]?$/i },
  ];

  const buckets = { header: [], education: [], work: [], intern: [], project: [], campus: [], skill: [], honors: [], summary: [] };
  let curSec = "header";

  lines.forEach((line) => {
    const cleanedHeading = line.replace(/[【】\[\]■●◆▪|｜\-—_=]+/g, " ").trim();
    const matched = sectionMatchers.find((m) => m.re.test(cleanedHeading));
    if (matched) {
      curSec = matched.key;
      return;
    }
    buckets[curSec].push(line);
  });

  // 1. 解析头部基本信息
  const headerText = buckets.header.join("  ");
  const profile = { name: "", gender: "", phone: "", email: "", city: "", meta: "", internDuration: "", availTime: "", link: "" };
  let title = "";

  const genderM = headerText.match(/(?:性别\s*[:：]?\s*)?(男|女)(?=$|[\s|｜·/，,])/);
  if (genderM) profile.gender = genderM[1];

  const internDurM = headerText.match(/(?:可?实习(?:时长)?\s*[:：]?\s*)?\d+\s*[-~至]?\s*\d*\s*个?月(?:以上|\+)?/);
  if (internDurM) profile.internDuration = internDurM[0].replace(/^实习时长\s*[:：]?\s*/, "").trim();

  const availM = headerText.match(/(?:到岗时间\s*[:：]?\s*)?(?:随时到岗|立即可到岗|一周内到岗|1周内到岗|两周内到岗|\d+[天周月]内到岗|\d{1,2}月(?:初|中旬|底)?到岗)/);
  if (availM) profile.availTime = availM[0].replace(/^到岗时间\s*[:：]?\s*/, "").trim();

  const emailM = headerText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (emailM) profile.email = emailM[0];

  const phoneM = headerText.match(/(?:\+?86[\s-]?)?1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}/);
  if (phoneM) profile.phone = phoneM[0].trim();

  const linkM = headerText.match(/(?:https?:\/\/)?(?:github\.com|gitee\.com|gitlab\.com|www\.)[^\s|｜·,;，；]+/i);
  if (linkM) profile.link = linkM[0].replace(/[.,;]+$/, "");

  const cityM = headerText.match(/(?:北京|上海|广州|深圳|杭州|成都|南京|武汉|西安|苏州|重庆|天津|长沙|郑州|青岛|厦门|宁波|合肥|福州|大连|济南|无锡|佛山|东莞|珠海|香港|新加坡)/);
  if (cityM) profile.city = cityM[0];

  const metaParts = [];
  const expM = headerText.match(/\d+\s*年(?:以上)?(?:工作)?经验|应届(?:毕业)?生/);
  if (expM) metaParts.push(expM[0].replace(/\s+/g, ""));
  const degM = headerText.match(/博士|硕士|本科|大专|MBA/);
  if (degM) metaParts.push(degM[0]);
  profile.meta = metaParts.join(" · ");

  const titleLine = buckets.header.find((l) => /求职意向|意向岗位|应聘岗位|目标岗位/.test(l));
  if (titleLine) {
    title = titleLine.replace(/^.*?(?:求职意向|意向岗位|应聘岗位|目标岗位)\s*[:：]?\s*/, "").split(/[|｜·/]/)[0].trim();
  }

  for (const l of buckets.header) {
    const firstTok = l.split(/\s{2,}|[|｜·]/)[0].trim();
    if (!profile.name && /^[\u4e00-\u9fa5]{2,4}$/.test(firstTok) && !/个人简历|求职简历|简历/.test(firstTok)) {
      profile.name = firstTok;
      const rest = l.slice(firstTok.length).trim();
      if (!title && rest && rest.length <= 24 && !/@|\d{7}|github/i.test(rest)) {
        title = rest.replace(/^[|｜·\-—\s]+/, "").trim();
      }
      break;
    }
  }
  if (!title) {
    const roleLine = buckets.header.find(
      (l) =>
        l !== profile.name &&
        l.length <= 26 &&
        !/@|\d{6}|github|http/i.test(l) &&
        /(?:工程师|开发|研发|架构师|产品经理|设计师|运营|分析|算法|测试|运维|经理|主管|专员|实习生|研究员|顾问)/.test(l)
    );
    if (roleLine) title = roleLine.replace(/^[|｜·\s]+/, "").trim();
  }

  // 2. 通用时间线条目拆分（支持 2022.07 - 至今 / 2020.09-2023.06 / 2021年9月-2025年6月）
  const dateRe = /\d{4}\s*[./年-]\s*\d{1,2}\s*(?:月)?\s*[-~–—至到]+\s*(?:\d{4}\s*[./年-]\s*\d{1,2}\s*(?:月)?|至今|现在|Present|Current)/i;
  const parseEntries = (secLines, isProject = false, isEdu = false) => {
    const entries = [];
    let cur = null;

    secLines.forEach((line) => {
      const dm = line.match(dateRe);
      const isBullet = /^(\d+[.、)]\s*|[-•·●▪]\s*)/.test(line);

      if (dm && !isBullet) {
        const date = dm[0].replace(/\s+/g, " ").replace(/年/g, ".").replace(/月/g, "").trim();
        const rest = line.replace(dm[0], " ").replace(/\s{2,}/g, "  ").trim();
        const segs = rest.split(/\s{2,}|\s*[|｜—–]\s*/).filter(Boolean);
        let first = segs[0] || "";
        let second = segs.slice(1).join(" · ");
        if (!second && first.includes(" ")) {
          const sp = first.split(/\s+/);
          first = sp[0];
          second = sp.slice(1).join(" ");
        }

        let badge = "";
        if (isEdu) {
          const bs = rest.match(/985|211|双一流|C9/gi);
          if (bs) {
            badge = [...new Set(bs.map((x) => x.toUpperCase()))].join(" / ");
            first = first.replace(/(?:985|211|双一流|C9)/gi, "").replace(/[()（）]/g, "").trim();
          }
        }

        cur = isProject
          ? { name: first, role: second, date, tech: "", desc: "" }
          : isEdu
          ? { org: first, badge, role: second, date, desc: "" }
          : { org: first, role: second, date, tech: "", desc: "" };
        entries.push(cur);
      } else if (!cur) {
        cur = isProject
          ? { name: line, role: "", date: "", tech: "", desc: "" }
          : isEdu
          ? { org: line, badge: "", role: "", date: "", desc: "" }
          : { org: line, role: "", date: "", tech: "", desc: "" };
        entries.push(cur);
      } else {
        const techM = line.match(/^(?:技术栈|核心技术|关键词|技术)\s*[:：]\s*(.+)$/);
        const introM = isProject && line.match(/^(?:项目简介|项目概述|项目介绍|简介)\s*[:：]\s*(.+)$/);
        const bgM = isProject && line.match(/^(?:背景与目标|项目背景|立项背景|业务背景)\s*[:：]\s*(.+)$/);
        const hlM = isProject && line.match(/^(?:技术亮点|核心亮点|项目亮点|架构亮点)\s*[:：]\s*(.+)$/);
        if (techM && !isEdu) {
          cur.tech = techM[1].trim();
        } else if (introM) {
          cur.intro = cur.intro ? `${cur.intro}\n${introM[1].trim()}` : introM[1].trim();
        } else if (bgM) {
          cur.background = cur.background ? `${cur.background}\n${bgM[1].trim()}` : bgM[1].trim();
        } else if (hlM) {
          cur.highlights = cur.highlights ? `${cur.highlights}\n${hlM[1].trim()}` : hlM[1].trim();
        } else {
          const cleanLine = line.replace(/^[-•·●▪]\s*/, "");
          cur.desc = cur.desc ? `${cur.desc}\n${cleanLine}` : cleanLine;
        }
      }
    });
    return entries;
  };

  // 3. 专业技能按行拆「分类：内容」
  const skills = buckets.skill.map((l) => {
    const clean = l.replace(/^(\d+[.、)]\s*|[-•·●▪]\s*)/, "");
    const m = clean.match(/^([^:：]{1,14})\s*[:：]\s*(.+)$/);
    return m ? { label: m[1].trim(), content: m[2].trim() } : { label: "", content: clean };
  });

  // 若完全没有匹配到标准标题，把剩余文本放进 summary 兜底
  const hasAnySection = ["education", "work", "intern", "project", "campus", "skill", "honors", "summary"].some(
    (k) => buckets[k].length > 0
  );

  return normalizeParsed({
    profile,
    title,
    summary: hasAnySection ? buckets.summary.join("\n") : buckets.header.slice(2).join("\n"),
    honors: buckets.honors.map((l) => l.replace(/^[-•·●▪]\s*/, "")).join("\n"),
    education: parseEntries(buckets.education, false, true),
    work: parseEntries(buckets.work, false, false),
    intern: parseEntries(buckets.intern, false, false),
    project: parseEntries(buckets.project, true, false),
    campus: parseEntries(buckets.campus, false, false),
    skill: skills,
  });
}

function normalizeParsed(p) {
  const list = (x) => (Array.isArray(x) ? x.filter((o) => o && typeof o === "object") : []);
  const exp = (o) => ({
    org: asStr(o.org || o.company || o.name),
    role: asStr(o.role || o.position),
    sub: "",
    date: asStr(o.date || o.time),
    tech: asStr(o.tech),
    techMode: "auto",
    desc: asStr(o.desc || o.description),
    hidden: false,
    hide: {},
    extras: [],
  });
  return {
    profile: p.profile && typeof p.profile === "object" ? p.profile : {},
    title: asStr(p.title),
    summary: asStr(p.summary),
    honors: asStr(p.honors),
    education: list(p.education).map((o) => ({
      org: asStr(o.org || o.school),
      badge: asStr(o.badge),
      role: asStr(o.role || o.major),
      date: asStr(o.date || o.time),
      desc: asStr(o.desc || o.description),
      descMode: "paragraph",
      hidden: false,
      hide: {},
      extras: [],
    })),
    work: list(p.work).map(exp),
    intern: list(p.intern).map(exp),
    campus: list(p.campus).map(exp),
    project: list(p.project)
      .map((o) => {
        const base = exp(o);
        const rawHl = asStr(o.highlights);
        const rawDesc = asStr(o.desc || o.description);
        const extras = [];
        let highlights = rawHl;
        if (rawDesc) {
          if (!highlights) highlights = rawDesc;
          else extras.push({ id: "ex-imp-" + Math.random().toString(36).slice(2, 7), label: "难点与成果", value: rawDesc, mode: "text", hidden: false });
        }
        return {
          ...base,
          org: undefined,
          name: asStr(o.name || o.org),
          intro: asStr(o.intro),
          background: asStr(o.background),
          highlights,
          desc: "",
          rawDraft: "",
          descMode: "free",
          labelShow: {},
          extras,
        };
      })
      .map((o) => {
        delete o.org;
        return o;
      }),
    skill: list(p.skill).map((o) => ({
      label: asStr(o.label || o.name),
      content: asStr(o.content || o.desc),
      hidden: false,
      hide: {},
      extras: [],
    })),
  };
}

function renderImportResult(n, sourceLabel = "解析完成") {
  const rows = [
    ["教育背景", n.education.length],
    ["工作经历", n.work.length],
    ["实习经历", n.intern.length],
    ["项目经历", n.project.length],
    ["校园经历", n.campus.length],
    ["专业技能分类", n.skill.length],
  ];
  const pf = n.profile || {};
  const pfText = ["name", "gender", "phone", "email", "city", "meta", "internDuration", "availTime", "link"]
    .map((k) => asStr(pf[k]))
    .filter(Boolean)
    .join(" · ");
  $("#imp-result").innerHTML = `
    <div class="jd-block"><div class="jd-label">✅ ${esc(sourceLabel)}，识别到以下内容（导入后仍可逐项微调）</div>
      <div class="jd-chips">${rows.map(([k, c]) => `<span class="jd-chip ${c ? "ok" : ""}">${k} ${c} 条</span>`).join("")}
      ${n.summary ? `<span class="jd-chip ok">个人优势</span>` : ""}${n.honors ? `<span class="jd-chip ok">荣誉奖项</span>` : ""}</div>
    </div>
    <div class="jd-block"><div class="jd-label">👤 识别到的基本信息</div><div>${esc(pfText || "未识别到")}${n.title ? `<br>求职意向：<b>${esc(n.title)}</b>` : ""}</div></div>
    <div class="jd-block jd-plan">确认无误后点击右下角「✅ 导入为新版本」，原有简历版本与数据绝不会被覆盖。</div>`;
  $("#imp-result").hidden = false;
}

// 方式 1：本地免 AI 快速解析（离线、零费用）
$("#btn-imp-local").addEventListener("click", () => {
  const text = $("#imp-text").value.trim();
  if (text.length < 20) {
    setToolErr("#imp-err", "请先上传 PDF 简历，或粘贴至少 20 个字的简历文本");
    return;
  }
  setToolErr("#imp-err", "");
  importParsed = localParseResumeText(text);
  renderImportResult(importParsed, "本地免 AI 解析完成");
  $("#btn-imp-apply").disabled = false;
  $("#imp-version-name").placeholder = `导入版 · ${uploadedPdfName || importParsed.profile.name || importParsed.title || "旧简历"}`;
});

// 方式 2：AI 智能文字解析（更精准处理复杂版式与中英文混排）
$("#btn-imp-run").addEventListener("click", async () => {
  const text = $("#imp-text").value.trim();
  if (text.length < 20) {
    setToolErr("#imp-err", "请先上传 PDF 简历，或粘贴至少 20 个字的简历文本");
    return;
  }
  setToolErr("#imp-err", "");
  const btn = $("#btn-imp-run");
  btn.disabled = true;
  btn.textContent = "⏳ AI 解析中...";
  $("#imp-result").hidden = true;
  $("#btn-imp-apply").disabled = true;

  try {
    const txt = await aiChatOnce(
      [
        { role: "system", content: IMPORT_SYS_PROMPT },
        { role: "user", content: text.slice(0, 12000) },
      ],
      { temperature: 0.1, maxTokens: 4000 }
    );
    importParsed = normalizeParsed(parseAiJson(txt));
    renderImportResult(importParsed, "AI 智能解析完成");
    $("#btn-imp-apply").disabled = false;
    $("#imp-version-name").placeholder = `导入版 · ${uploadedPdfName || importParsed.profile.name || importParsed.title || "旧简历"}`;
  } catch (err) {
    if (err.code === "NO_KEY") return toolNeedKey("#ai-import-modal");
    setToolErr("#imp-err", err.message || "解析失败，可尝试左侧「⚡ 本地免 AI 解析」或重试");
  } finally {
    btn.disabled = false;
    btn.textContent = "✨ AI 智能解析";
  }
});

// 方式 3：针对扫描件/图片版 PDF 的多模态 AI 视觉识图解析
$("#btn-imp-vision").addEventListener("click", async () => {
  if (!uploadedPdfImages.length) {
    setToolErr("#imp-err", "请先上传需要识图的 PDF 文件");
    return;
  }
  setToolErr("#imp-err", "");
  const btn = $("#btn-imp-vision");
  btn.disabled = true;
  btn.textContent = "⏳ AI 识图中...";
  $("#imp-result").hidden = true;
  $("#btn-imp-apply").disabled = true;

  try {
    const userContent = [
      { type: "text", text: "请准确识别以下简历 PDF 图片中的全部文字，并严格按照系统提示的 JSON 结构提取为结构化数据。" },
      ...uploadedPdfImages.map((url) => ({ type: "image_url", image_url: { url } })),
    ];
    const txt = await aiChatOnce(
      [
        { role: "system", content: IMPORT_SYS_PROMPT },
        { role: "user", content: userContent },
      ],
      { temperature: 0.1, maxTokens: 4000 }
    );
    importParsed = normalizeParsed(parseAiJson(txt));
    renderImportResult(importParsed, "AI 视觉识图解析完成");
    $("#btn-imp-apply").disabled = false;
    $("#imp-version-name").placeholder = `识图导入 · ${uploadedPdfName || importParsed.profile.name || importParsed.title || "旧简历"}`;
  } catch (err) {
    if (err.code === "NO_KEY") return toolNeedKey("#ai-import-modal");
    setToolErr(
      "#imp-err",
      `${err.message || "识图失败"}（提示：扫描件识图需要当前配置的模型支持图片输入，如 gpt-4o-mini / qwen-vl-plus / glm-4v-flash）`
    );
  } finally {
    btn.disabled = false;
    btn.textContent = "🖼️ AI 识图解析";
  }
});

// 手动粘贴或修改文本时立刻解锁「导入为新版本」按钮（点击时若未手动点解析，会自动按本地规则解析）
$("#imp-text").addEventListener("input", () => {
  const len = $("#imp-text").value.trim().length;
  importParsed = null;
  $("#btn-imp-apply").disabled = len < 10;
  if (len >= 10) setToolErr("#imp-err", "");
});

$("#btn-imp-apply").addEventListener("click", () => {
  if (!importParsed) {
    const rawTxt = $("#imp-text").value.trim();
    if (rawTxt.length >= 10) {
      importParsed = localParseResumeText(rawTxt);
    } else if (uploadedPdfImages.length) {
      setToolErr("#imp-err", "此 PDF 为图片扫描件（无内置文字层），请先点击上方「🖼️ AI 识图解析」提取内容后再导入！");
      return;
    } else {
      setToolErr("#imp-err", "请先上传 PDF 简历文件，或在输入框中粘贴旧简历文字。");
      return;
    }
  }
  const n = importParsed;
  const cur = curVersion();
  createSnapshot("导入 PDF / 旧简历前自动保护", true);

  if ($("#imp-fill-profile").checked) {
    ["name", "gender", "phone", "email", "city", "meta", "internDuration", "availTime", "link"].forEach((k) => {
      const val = asStr(n.profile[k]);
      const curVal = String(data.profile[k] || "").trim();
      if (val && (!curVal || SAMPLE_PROFILE_VALUES.has(curVal))) {
        data.profile[k] = val;
      }
    });
  }

  const ver = {
    id: "v-" + Date.now().toString(36),
    name: $("#imp-version-name").value.trim() || `导入版 · ${uploadedPdfName || n.profile.name || n.title || "旧简历"}`,
    title: n.title,
    theme: cur.theme,
    density: "normal",
    hiddenFields: defaultHiddenFields(),
    style: defaultStyle(cur.theme, "normal"),
    customSections: {},
    summary: n.summary,
    honors: n.honors,
    education: n.education,
    work: n.work,
    intern: n.intern,
    project: n.project,
    campus: n.campus,
    skill: n.skill,
    modules: defaultModules(),
  };
  data.versions.push(ver);
  data.currentVersion = ver.id;
  saveData({ immediateUndo: true });
  syncAllInputsFromState();
  syncVersionBar();
  syncThemeChips();
  refreshAll();
  closeImportModal();
  updateSaveBadge("PDF 简历已导入为新版本");
  showToast(`✅ 已导入为新版本「${ver.name}」`, "ok");
});

/* ================= 启动初始化 ================= */
initThemes();
refreshPhotoUI();
syncVersionBar();
syncUndoButtons();
syncAiStatusBadge();
refreshAll();
updateSaveBadge("已自动备份");
