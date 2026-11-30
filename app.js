/* ================= 数据模型 =================
   profile  = 全局身份信息（所有版本共享）
   versions = 每版本：求职意向 / 主题 / 模块内容 */
const STORAGE_KEY = "autojianli-data";

// 示例内容，方便对照填写
const sampleData = {
  profile: {
    name: "张三",
    phone: "138 0000 0000",
    email: "zhangsan@example.com",
    city: "杭州",
    meta: "3年经验 / 本科",
    link: "github.com/zhangsan",
    photo: "",
  },
  currentVersion: "v-sample",
  versions: [
    {
      id: "v-sample",
      name: "默认版",
      title: "前端开发工程师",
      theme: "classic",
      summary: "3 年前端开发经验，主导过两个中大型后台系统从 0 到 1 的搭建。\n擅长 React 生态与性能优化，注重工程化与用户体验。",
      modules: defaultModules(),
      work: [
        {
          org: "某某科技有限公司",
          role: "前端开发工程师",
          date: "2022.07 - 至今",
          desc: "1. 负责公司核心 SaaS 后台的前端架构与迭代，支撑 200+ 企业客户；\n2. 主导首屏加载优化，LCP 从 4.2s 降至 1.6s；\n3. 搭建组件库，团队人均开发效率提升约 30%。",
        },
      ],
      project: [
        {
          name: "企业数据看板平台",
          role: "核心开发",
          date: "2023.03 - 2023.10",
          tech: "React / TypeScript / ECharts / WebSocket",
          desc: "1. 设计可配置的图表引擎，支持 20+ 图表类型拖拽生成；\n2. 实现百万级数据量的前端分片渲染与虚拟滚动。",
        },
      ],
      intern: [
        {
          org: "某某互联网公司",
          role: "前端实习生",
          date: "2021.07 - 2021.09",
          desc: "1. 参与运营活动页开发，独立完成 10+ 个活动页面；\n2. 封装埋点上报组件，接入公司数据平台。",
        },
      ],
      campus: [
        {
          org: "校学生会技术部",
          role: "副部长",
          date: "2020.09 - 2022.06",
          desc: "1. 负责校级活动报名系统的开发与维护，服务 5000+ 师生；\n2. 组织 3 期前端入门培训，累计参与 200+ 人次。",
        },
      ],
      honors: "2023 全国大学生数学建模竞赛 国家一等奖\n2022 校级优秀学生干部\n2021、2022 连续两年获校级一等奖学金",
      education: [
        {
          org: "某某大学",
          role: "软件工程 · 本科",
          date: "2018.09 - 2022.06",
          desc: "GPA 3.7/4.0，获校级一等奖学金；计算机二级、英语六级。",
        },
      ],
      skill: [
        { label: "前端", content: "熟练 React、Vue、TypeScript、Vite / Webpack；熟悉浏览器渲染原理与性能优化。" },
        { label: "后端", content: "了解 Node.js（Express / Koa）、MySQL 基础，能独立完成简单接口开发。" },
        { label: "其他", content: "Git 协作流程、CI/CD 基础、单元测试（Jest）。" },
      ],
    },
  ],
};

let data = loadData();

function curVersion() {
  let v = data.versions.find((x) => x.id === data.currentVersion);
  if (!v) {
    v = data.versions[0];
    data.currentVersion = v.id;
  }
  return v;
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.versions ? parsed : migrate(parsed);
    }
  } catch (e) {}
  // 首次使用放一份示例数据，方便照着填
  return JSON.parse(JSON.stringify(sampleData));
}

// 旧版单简历格式 → 多版本格式：身份进 profile，其余包成"默认版"
function migrate(old) {
  const b = old.basics || {};
  return {
    profile: {
      name: b.name || "", phone: b.phone || "", email: b.email || "",
      city: b.city || "", meta: b.meta || "", link: b.link || "",
      photo: b.photo || "",
    },
    currentVersion: "v-default",
    versions: [
      {
        id: "v-default",
        name: "默认版",
        title: b.title || "",
        theme: old.theme || "classic",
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

// 模块清单：顺序 + 主/侧栏归属（双栏主题用）
function defaultModules() {
  return [
    { id: "education", side: true },
    { id: "work", side: false },
    { id: "intern", side: false },
    { id: "project", side: false },
    { id: "campus", side: false },
    { id: "honors", side: true },
    { id: "skill", side: true },
    { id: "summary", side: true },
  ];
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* ================= 工具函数 ================= */
const $ = (sel) => document.querySelector(sel);

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fieldGetter(path) {
  // profile.* 走全局，其余走当前版本
  if (path.startsWith("profile.")) {
    return data.profile[path.slice(8)];
  }
  return curVersion()[path];
}

function fieldSetter(path, value) {
  if (path.startsWith("profile.")) {
    data.profile[path.slice(8)] = value;
  } else {
    curVersion()[path] = value;
  }
}

/* ================= 左侧表单 ================= */
// 单行字段直接绑定
document.querySelectorAll("[data-field]").forEach((el) => {
  el.value = fieldGetter(el.dataset.field) ?? "";
  el.addEventListener("input", () => {
    fieldSetter(el.dataset.field, el.value);
    saveData();
    // 求职意向变化时同步版本下拉的副标题
    if (el.dataset.field === "title") syncVersionBar();
    render();
  });
});

// 列表类型的字段定义
const listSchemas = {
  work: {
    title: (item, i) => item.org || `工作经历 ${i + 1}`,
    fields: [
      { key: "org", label: "公司名称" },
      { key: "role", label: "职位" },
      { key: "date", label: "时间", placeholder: "如 2022.07 - 至今" },
      { key: "desc", label: "工作内容（每行一条）", type: "textarea", rows: 4 },
    ],
  },
  intern: {
    title: (item, i) => item.org || `实习经历 ${i + 1}`,
    fields: [
      { key: "org", label: "公司名称" },
      { key: "role", label: "职位" },
      { key: "date", label: "时间", placeholder: "如 2022.07 - 至今" },
      { key: "desc", label: "实习内容（每行一条）", type: "textarea", rows: 4 },
    ],
  },
  campus: {
    title: (item, i) => item.org || `校园经历 ${i + 1}`,
    fields: [
      { key: "org", label: "组织 / 社团" },
      { key: "role", label: "角色" },
      { key: "date", label: "时间" },
      { key: "desc", label: "主要事迹（每行一条）", type: "textarea", rows: 4 },
    ],
  },
  project: {
    title: (item, i) => item.name || `项目经历 ${i + 1}`,
    fields: [
      { key: "name", label: "项目名称" },
      { key: "role", label: "你的角色" },
      { key: "date", label: "时间" },
      { key: "tech", label: "技术栈" },
      { key: "desc", label: "项目描述（每行一条）", type: "textarea", rows: 4 },
    ],
  },
  education: {
    title: (item, i) => item.org || `教育背景 ${i + 1}`,
    fields: [
      { key: "org", label: "学校" },
      { key: "role", label: "专业 · 学历" },
      { key: "date", label: "时间" },
      { key: "desc", label: "补充说明", type: "textarea", rows: 3 },
    ],
  },
  skill: {
    title: (item, i) => item.label || `技能 ${i + 1}`,
    fields: [
      { key: "label", label: "分类，如：前端 / 后端 / 其他" },
      { key: "content", label: "技能描述", type: "textarea", rows: 3 },
    ],
  },
};

function renderListEditor(kind) {
  const schema = listSchemas[kind];
  const container = $(`#list-${kind}`);
  container.innerHTML = "";

  curVersion()[kind].forEach((item, i) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const head = document.createElement("div");
    head.className = "item-head";
    head.innerHTML = `<span>${esc(schema.title(item, i))}</span>`;
    const del = document.createElement("button");
    del.className = "btn mini";
    del.textContent = "删除";
    del.addEventListener("click", () => {
      if (confirm("确定删除这一条？")) {
        curVersion()[kind].splice(i, 1);
        saveData();
        refreshAll();
      }
    });
    head.appendChild(del);
    card.appendChild(head);

    schema.fields.forEach((f) => {
      const label = document.createElement("label");
      label.className = f.type === "textarea" ? "block" : "";
      label.innerHTML = `${esc(f.label)} `;
      const input = document.createElement(f.type === "textarea" ? "textarea" : "input");
      if (f.type === "textarea") {
        input.rows = f.rows || 3;
      } else {
        input.type = "text";
      }
      if (f.placeholder) input.placeholder = f.placeholder;
      input.value = item[f.key] ?? "";
      input.addEventListener("input", () => {
        curVersion()[kind][i][f.key] = input.value;
        saveData();
        render();
      });
      label.appendChild(input);
      card.appendChild(label);
    });

    container.appendChild(card);
  });
}

// 添加按钮
document.querySelectorAll("[data-add]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const kind = btn.dataset.add;
    const templates = {
      work: { org: "", role: "", date: "", desc: "" },
      intern: { org: "", role: "", date: "", desc: "" },
      campus: { org: "", role: "", date: "", desc: "" },
      project: { name: "", role: "", date: "", tech: "", desc: "" },
      education: { org: "", role: "", date: "", desc: "" },
      skill: { label: "", content: "" },
    };
    curVersion()[kind].push(templates[kind]);
    saveData();
    refreshAll();
  });
});

function refreshAll() {
  Object.keys(listSchemas).forEach(renderListEditor);
  render();
  renderModulePanel();
}

/* ================= 版本管理 ================= */
function newVersion(name, copyFrom) {
  const id = "v-" + Date.now().toString(36);
  const base = copyFrom
    ? JSON.parse(JSON.stringify(copyFrom))
    : { title: "", theme: curVersion().theme, summary: "", work: [], intern: [], project: [], campus: [], honors: "", education: [], skill: [], modules: defaultModules() };
  base.id = id;
  base.name = name;
  data.versions.push(base);
  data.currentVersion = id;
  saveData();
  refreshAll();
  syncVersionBar();
  syncThemeChips();
}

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

function syncThemeChips() {
  const cur = curVersion().theme;
  $("#theme-row").querySelectorAll(".theme-chip").forEach((chip, i) => {
    chip.classList.toggle("active", themes[i].id === cur);
  });
}

$("#version-select").addEventListener("change", (e) => {
  data.currentVersion = e.target.value;
  saveData();
  // 同步单字段表单（求职意向等）
  document.querySelectorAll("[data-field]").forEach((el) => {
    el.value = fieldGetter(el.dataset.field) ?? "";
  });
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
  newVersion(name.trim() || (cur.name + " 副本"), cur);
});

$("#btn-ver-rename").addEventListener("click", () => {
  const cur = curVersion();
  const name = prompt("改名为：", cur.name);
  if (name == null) return;
  cur.name = name.trim() || cur.name;
  saveData();
  syncVersionBar();
});

$("#btn-ver-del").addEventListener("click", () => {
  if (data.versions.length <= 1) {
    alert("至少保留一个版本。");
    return;
  }
  const cur = curVersion();
  if (!confirm(`确定删除版本「${cur.name}」？此操作不可恢复。`)) return;
  data.versions = data.versions.filter((v) => v.id !== cur.id);
  data.currentVersion = data.versions[0].id;
  saveData();
  document.querySelectorAll("[data-field]").forEach((el) => {
    el.value = fieldGetter(el.dataset.field) ?? "";
  });
  refreshAll();
  syncVersionBar();
  syncThemeChips();
});

/* ================= 主题 ================= */
const themes = [
  { id: "classic", name: "经典蓝", dot: "#2c5a9c" },
  { id: "navy", name: "深蓝商务", dot: "#16324f" },
  { id: "minimal", name: "极简黑白", dot: "#1a1a1a" },
  { id: "sidebar", name: "侧边双栏", dot: "#16324f" },
  { id: "serif", name: "学术衬线", dot: "#6b5d4f" },
  { id: "warm", name: "暖调设计", dot: "#c05621" },
];

function initThemes() {
  const row = $("#theme-row");
  const valid = themes.some((t) => t.id === curVersion().theme);
  const current = valid ? curVersion().theme : "classic";
  themes.forEach((t) => {
    const chip = document.createElement("button");
    chip.className = "theme-chip" + (t.id === current ? " active" : "");
    chip.innerHTML = `<span class="theme-dot" style="background:${t.dot}"></span>${t.name}`;
    chip.addEventListener("click", () => {
      curVersion().theme = t.id;
      saveData();
      row.querySelectorAll(".theme-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      render();
      renderModulePanel();
    });
    row.appendChild(chip);
  });
}

/* ================= 右侧预览 ================= */
function renderBullets(text) {
  if (!text.trim()) return "";
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines
    .map((l) => {
      const clean = l.replace(/^(\d+[.、)]\s*|[-•·]\s*)/, "");
      return `<li>${esc(clean)}</li>`;
    })
    .join("");
}

function section(title, body) {
  if (!body.trim()) return "";
  return `<div class="r-section"><h2>${title}</h2>${body}</div>`;
}

function render() {
  const p = data.profile;
  const v = curVersion();
  const contact = [p.phone, p.email, p.city, p.meta, p.link].filter((x) => x && x.trim());

  // 各模块正文（无内容的为 ""，由 section() 判定隐藏）
  const summaryHtml = v.summary && v.summary.trim()
    ? `<div class="r-summary">${esc(v.summary)}</div>`
    : "";

  // 经历类条目（工作 / 实习 / 校园）：org + role + date + desc 列表
  const entryHtml = (items) => items.map((it) => `
    <div class="r-entry">
      <div class="r-entry-head">
        <div><span class="r-org">${esc(it.org)}</span>
          ${it.role ? ` <span class="r-role">${esc(it.role)}</span>` : ""}</div>
        <div class="r-date">${esc(it.date)}</div>
      </div>
      <ul class="r-desc">${renderBullets(it.desc || "")}</ul>
    </div>
  `).join("");

  const workHtml = entryHtml(v.work);
  const internHtml = entryHtml(v.intern);
  const campusHtml = entryHtml(v.campus);

  const projectHtml = v.project.map((pr) => `
    <div class="r-entry">
      <div class="r-entry-head">
        <div><span class="r-org">${esc(pr.name)}</span>
          ${pr.role ? ` <span class="r-role">${esc(pr.role)}</span>` : ""}</div>
        <div class="r-date">${esc(pr.date)}</div>
      </div>
      ${pr.tech ? `<div class="r-tech">技术栈：${esc(pr.tech)}</div>` : ""}
      <ul class="r-desc">${renderBullets(pr.desc || "")}</ul>
    </div>
  `).join("");

  const educationHtml = v.education.map((e) => `
    <div class="r-entry">
      <div class="r-entry-head">
        <div><span class="r-org">${esc(e.org)}</span>
          ${e.role ? ` <span class="r-role">${esc(e.role)}</span>` : ""}</div>
        <div class="r-date">${esc(e.date)}</div>
      </div>
      <div class="r-desc">${esc(e.desc || "")}</div>
    </div>
  `).join("");

  // 荣誉奖项：按行拆分后复用 renderBullets
  const honorsHtml = v.honors
    ? `<ul class="r-desc">${renderBullets(v.honors)}</ul>`
    : "";

  const skillHtml = v.skill.map((s) => `
    <div class="r-skill-row">
      ${s.label ? `<span class="r-skill-label">${esc(s.label)}：</span>` : ""}
      <span>${esc(s.content)}</span>
    </div>
  `).join("");

  // 模块名映射
  const sections = {
    education: section("教育背景", educationHtml),
    work: section("工作经历", workHtml),
    intern: section("实习经历", internHtml),
    project: section("项目经历", projectHtml),
    campus: section("校园经历", campusHtml),
    honors: section("荣誉奖项", honorsHtml),
    skill: section("专业技能", skillHtml),
    summary: section("个人优势", summaryHtml),
  };

  // 按模块清单的顺序装配：side:true 进侧栏，其余进主栏
  const modules = v.modules || defaultModules();
  let mainHtml = "";
  let sideHtml = "";
  modules.forEach((m) => {
    const htmlStr = sections[m.id] || "";
    if (m.side) {
      sideHtml += htmlStr;
    } else {
      mainHtml += htmlStr;
    }
  });

  const photoHtml = p.photo
    ? `<img class="r-photo" src="${p.photo}" alt="照片">`
    : "";

  const html = `
    <div class="r-header">
      <div class="r-head-text">
        <h1>${esc(p.name) || "姓名"}</h1>
        ${v.title ? `<div class="r-title">${esc(v.title)}</div>` : ""}
        <div class="r-contact">${contact.map((c) => `<span>${esc(c)}</span>`).join("")}</div>
      </div>
      ${photoHtml}
    </div>
    <div class="r-body">
      <div class="col-main">
        ${mainHtml}
      </div>
      <div class="col-side">
        ${sideHtml}
      </div>
    </div>
  `;

  const page = $("#resume");
  page.innerHTML = html;
  const valid = themes.some((t) => t.id === v.theme);
  page.setAttribute("data-theme", valid ? v.theme : "classic");
}

/* ================= 模块管理（排序 + 分栏） ================= */
// 模块名映射
const MODULE_NAMES = {
  education: "教育背景",
  work: "工作经历",
  intern: "实习经历",
  project: "项目经历",
  campus: "校园经历",
  honors: "荣誉奖项",
  skill: "专业技能",
  summary: "个人优势",
};

function renderModulePanel() {
  const panel = $("#module-panel");
  if (!panel) return;
  const v = curVersion();
  const modules = v.modules || defaultModules();
  panel.innerHTML = modules
    .map(
      (m) => `
    <div class="mod-row">
      <span class="mod-name">${esc(MODULE_NAMES[m.id] || m.id)}</span>
      <button type="button" class="btn mini" data-mod-act="up" data-mod="${m.id}">↑</button>
      <button type="button" class="btn mini" data-mod-act="down" data-mod="${m.id}">↓</button>
      <button type="button" class="btn mini mod-side" data-mod-act="side" data-mod="${m.id}">${m.side ? "侧栏" : "主栏"}</button>
    </div>`
    )
    .join("");
  // 双栏主题才显示分栏按钮（由 CSS .show-side 控制，JS 只管类名）
  panel.classList.toggle("show-side", v.theme === "sidebar");
}

// 模块面板事件委托
const modulePanel = $("#module-panel");
if (modulePanel) {
  modulePanel.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mod-act]");
    if (!btn) return;
    const act = btn.dataset.modAct;
    const id = btn.dataset.mod;
    const v = curVersion();
    const modules = v.modules || defaultModules();
    const i = modules.findIndex((m) => m.id === id);
    if (i < 0) return;
    if (act === "up" && i > 0) {
      [modules[i - 1], modules[i]] = [modules[i], modules[i - 1]];
    } else if (act === "down" && i < modules.length - 1) {
      [modules[i + 1], modules[i]] = [modules[i], modules[i + 1]];
    } else if (act === "side") {
      modules[i].side = !modules[i].side;
    } else {
      return;
    }
    saveData();
    refreshAll();
  });
}

/* ================= 照片 ================= */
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
}

$("#btn-photo").addEventListener("click", () => $("#photo-file").click());

$("#photo-file").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      // 压缩：最长边缩到 480px，JPEG 质量 0.82，足够打印清晰又不撑爆存储
      const MAX = 480;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      data.profile.photo = canvas.toDataURL("image/jpeg", 0.82);
      saveData();
      refreshPhotoUI();
      render();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  e.target.value = ""; // 允许重复选同一张图
});

$("#btn-photo-remove").addEventListener("click", () => {
  if (!data.profile.photo) return;
  if (confirm("确定移除照片？")) {
    delete data.profile.photo;
    saveData();
    refreshPhotoUI();
    render();
  }
});

/* ================= 顶部按钮 ================= */
$("#btn-print").addEventListener("click", () => {
  // 「另存为 PDF」默认文件名 = 姓名-求职意向-版本名
  const p = data.profile;
  const v = curVersion();
  document.title = [p.name, v.title, v.name].filter(Boolean).join("-") || "简历";
  window.print();
});

$("#btn-export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `简历数据-${data.profile.name || "backup"}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$("#btn-import").addEventListener("click", () => $("#file-import").click());

$("#file-import").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!imported.profile && !imported.basics) throw new Error("格式不对");
      data = imported.versions ? imported : migrate(imported);
      saveData();
      // 同步左侧表单
      document.querySelectorAll("[data-field]").forEach((el) => {
        el.value = fieldGetter(el.dataset.field) ?? "";
      });
      // 同步主题按钮
      $("#theme-row").querySelectorAll(".theme-chip").forEach((c) => c.remove());
      initThemes();
      refreshPhotoUI();
      refreshAll();
      syncVersionBar();
      alert("导入成功！");
    } catch (err) {
      alert("导入失败：不是有效的简历数据文件。");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

/* ================= 启动 ================= */
initThemes();
refreshPhotoUI();
syncVersionBar();
refreshAll();
