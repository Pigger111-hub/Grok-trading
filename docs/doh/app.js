import { layers, standards, payItems, researchedOn } from "./content.js";
import { briefs } from "./briefs.js";
import { mountRoad } from "./scene.js";

const baht = new Intl.NumberFormat("th-TH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const layerBrief = {
  wearing: "m408",
  binder: "m408",
  tack: "m403",
  prime: "m402",
  base: "base201",
  subbase: "sub205",
  selected: "sel208",
  subgrade: "emb102",
  shoulder: "sh207",
  slope: "crossfall",
  ditch: "roadcost",
  crossfall: "crossfall",
  slab: "m309",
  cushion: "cush212",
  joint: "m309",
};

const layerOrder = [
  "wearing",
  "binder",
  "tack",
  "prime",
  "base",
  "subbase",
  "selected",
  "subgrade",
  "shoulder",
  "slope",
  "ditch",
  "crossfall",
  "slab",
  "cushion",
  "joint",
];

const canvas = document.querySelector("#road");
const card = document.querySelector("#layer-card");
const buttons = document.querySelector("#layer-buttons");
const standardsRoot = document.querySelector("#standards-grid");
const glossaryRoot = document.querySelector("#glossary");
const countNode = document.querySelector("#std-count");
const search = document.querySelector("#std-search");
const paySearch = document.querySelector("#pay-search");
const researched = document.querySelectorAll("[data-researched]");

researched.forEach((node) => {
  node.textContent = researchedOn;
});

let road;
let mode = "flex";
let kind = "ทั้งหมด";

function sourceList(items) {
  return `<ul class="sources">${items
    .map(
      (item) =>
        `<li><a href="${item.href}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a></li>`
    )
    .join("")}</ul>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showLayer(id) {
  const layer = layers[id];
  if (!layer) return;
  document.querySelectorAll("#layer-buttons button").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.id === id ? "true" : "false");
  });
  const hidden = layer.modes && !layer.modes.includes(mode);
  card.innerHTML = `
    <p class="eyebrow"><span class="swatch" style="background:${layer.swatch}"></span>${escapeHtml(layer.en)}</p>
    <h3>${escapeHtml(layer.name)}</h3>
    ${hidden ? `<p class="flag">ชั้นนี้ไม่อยู่ในรูปที่กำลังเปิด อยู่ฝั่ง${mode === "flex" ? "คอนกรีต" : "แอสฟัลต์"}</p>` : ""}
    <p>${escapeHtml(layer.plain)}</p>
    <h4>วัสดุที่พบในเอกสาร</h4>
    <p>${escapeHtml(layer.materials)}</p>
    <h4>สิ่งที่เอกสารระบุได้</h4>
    <ul>${layer.requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    <h4>มาตรฐานที่เกี่ยว</h4>
    <p>${escapeHtml(layer.standard)}</p>
    <h4>การทดสอบ</h4>
    <ul>${layer.tests.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    ${
      layer.unverified?.length
        ? `<p class="flag">ต้องตรวจสอบกับเอกสารจริง: ${layer.unverified.map(escapeHtml).join(" · ")}</p>`
        : ""
    }
    <h4>แหล่ง</h4>
    ${sourceList(layer.sources)}
    ${
      layerBrief[id]
        ? `<p><a class="summary-link" href="topic.html?id=${layerBrief[id]}">อ่านสรุปเอกสารของชั้นนี้</a></p>`
        : ""
    }
  `;
}

function renderButtons() {
  buttons.innerHTML = layerOrder
    .filter((id) => layers[id].modes.includes(mode))
    .map((id) => {
      const layer = layers[id];
      return `<button type="button" data-id="${id}" aria-pressed="false"><span class="swatch" style="background:${layer.swatch}"></span>${escapeHtml(layer.name)}</button>`;
    })
    .join("");
  buttons.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      road.select(button.dataset.id);
      showLayer(button.dataset.id);
    });
  });
}

function renderStandards() {
  const query = search.value.trim().toLowerCase();
  const list = standards.filter((item) => {
    const blob = `${item.kind} ${item.code} ${item.title} ${item.summary} ${item.points.join(" ")}`.toLowerCase();
    const kindOk = kind === "ทั้งหมด" || item.kind === kind;
    return kindOk && (!query || blob.includes(query));
  });
  countNode.textContent = `${list.length} รายการ`;
  standardsRoot.innerHTML = list
    .map(
      (item) => `
      <article class="info-card">
        <p class="eyebrow">${escapeHtml(item.kind)} · ${escapeHtml(item.code)}</p>
        <h3>${escapeHtml(item.title)}</h3>
        <p class="quiet">${escapeHtml(item.year)}</p>
        <p>${escapeHtml(item.summary)}</p>
        <ul>${item.points.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
        ${
          item.layer
            ? `<p><button type="button" class="texty" data-jump="${item.layer}">ดูชั้นนี้ในโมเดล</button></p>`
            : ""
        }
        <p><a class="summary-link" href="topic.html?id=${encodeURIComponent(item.id === "costdoc" ? "roadcost" : item.id)}">อ่านสรุปในหน้านี้</a></p>
        ${sourceList(item.sources)}
      </article>`
    )
    .join("");
  standardsRoot.querySelectorAll("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => focusLayer(button.dataset.jump));
  });
  if (!list.length) {
    standardsRoot.innerHTML = `<p class="empty">ไม่พบรายการที่ตรงกับคำค้น ลองคำว่า ไพรม์ มาร์แชลล์ หรือ Factor F</p>`;
  }
}

function renderGlossary() {
  const query = paySearch.value.trim().toLowerCase();
  const list = payItems.filter((item) => {
    const blob = `${item.name} ${item.en} ${item.text} ${item.unit}`.toLowerCase();
    return !query || blob.includes(query);
  });
  glossaryRoot.innerHTML = list
    .map(
      (item) => `
      <article class="info-card pay">
        <p class="eyebrow">${escapeHtml(item.en)}</p>
        <h3>${escapeHtml(item.name)}</h3>
        <p class="unit">หน่วยในบัญชี: ${escapeHtml(item.unit)}</p>
        <p>${escapeHtml(item.text)}</p>
        <p><button type="button" class="texty" data-jump="${item.layer}">ดูชั้นในโมเดล</button></p>
      </article>`
    )
    .join("");
  glossaryRoot.querySelectorAll("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => focusLayer(button.dataset.jump));
  });
  if (!list.length) glossaryRoot.innerHTML = `<p class="empty">ไม่พบรายการจ่ายเงินที่ตรงกับคำค้น</p>`;
}

function focusLayer(id) {
  const layer = layers[id];
  if (!layer) return;
  if (!layer.modes.includes(mode)) {
    mode = layer.modes[0];
    document.querySelectorAll("[data-mode]").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.mode === mode ? "true" : "false");
    });
    road.setMode(mode);
    renderButtons();
  }
  document.querySelector("#model").scrollIntoView({ behavior: "smooth", block: "start" });
  road.select(id);
  showLayer(id);
}

function readNumber(id) {
  const value = Number(document.querySelector(id).value);
  return Number.isFinite(value) ? value : NaN;
}

function calculate() {
  const output = document.querySelector("#calc-out");
  const material = readNumber("#c-material");
  const labor = readNumber("#c-labor");
  const machine = readNumber("#c-machine");
  const haul = readNumber("#c-haul");
  const qty = readNumber("#c-qty");
  const factor = readNumber("#c-factor");
  const vatMode = document.querySelector("#c-vat").value;
  const vatRate = readNumber("#c-vat-rate");
  const values = [material, labor, machine, haul, qty, factor, vatRate];
  if (values.some((value) => Number.isNaN(value) || value < 0)) {
    output.innerHTML = `<p class="flag">ใส่ตัวเลขศูนย์หรือมากกว่า เครื่องคิดเลขนี้ไม่รับค่าติดลบ</p>`;
    return;
  }
  const unitDirect = material + labor + machine + haul;
  const direct = unitDirect * qty;
  const withVat = vatMode === "add";
  const unitPrice = withVat ? unitDirect * factor * (1 + vatRate / 100) : unitDirect * factor;
  const price = unitPrice * qty;
  const odd = factor < 1 || factor > 1.4;
  output.innerHTML = `
    <p class="stamp">ตัวเลขตัวอย่าง ไม่ใช่ราคากลางของโครงการจริง</p>
    <dl class="result">
      <div><dt>ราคาทุนต่อหน่วย</dt><dd>${baht.format(unitDirect)} บาท</dd></div>
      <div><dt>ราคาทุนของรายการ</dt><dd>${baht.format(direct)} บาท</dd></div>
      <div><dt>ราคากลางต่อหน่วย</dt><dd>${baht.format(unitPrice)} บาท</dd></div>
      <div><dt>ราคากลางของรายการ</dt><dd>${baht.format(price)} บาท</dd></div>
    </dl>
    <p class="quiet">${
      withVat
        ? "โหมดนี้สมมติว่า Factor F ที่กรอกยังไม่รวมภาษีมูลค่าเพิ่ม แล้วคูณ (1 + อัตราภาษี) ทับ ใช้เมื่อเปิดช่อง “รวมในรูป Factor” ของตาราง"
        : "โหมดนี้สมมติว่า Factor F ที่กรอกมาจากช่องที่รวมภาษีมูลค่าเพิ่มแล้ว จึงไม่บวก 7% ซ้ำ"
    }</p>
    ${odd ? `<p class="flag">ค่า Factor F ที่กรอกอยู่นอกแนวตัวอย่างในหลักเกณฑ์ที่เปิดดู (ราว 1.07 ถึง 1.17 ในเคสตัวอย่างของเอกสาร) ถ้าเปิดจากตารางจริงให้ใช้ค่านั้นได้ เครื่องคิดเลขไม่ตัดสินว่าถูกหรือผิด</p>` : ""}
  `;
}

function bindCalculator() {
  document.querySelector("#calc").addEventListener("submit", (event) => event.preventDefault());
  document.querySelector("#calc").addEventListener("input", calculate);
  document.querySelector("#c-vat").addEventListener("change", () => {
    document.querySelector("#vat-rate-wrap").hidden = document.querySelector("#c-vat").value !== "add";
    calculate();
  });
  calculate();
}

function bindChrome() {
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      mode = button.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach((item) => {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      document.querySelector("#binder-toggle").hidden = mode !== "flex";
      road.setMode(mode);
      renderButtons();
      showLayer(road.current());
    });
  });
  document.querySelector("#show-binder").addEventListener("change", (event) => {
    road.setBinder(event.target.checked);
    renderButtons();
    showLayer(road.current());
  });
  document.querySelector("#show-selected").addEventListener("change", (event) => {
    road.setSelectedMaterial(event.target.checked);
    renderButtons();
    showLayer(road.current());
  });
  document.querySelector("#explode").addEventListener("input", (event) => {
    road.setExplode(Number(event.target.value));
  });
  document.querySelector("#cam-reset").addEventListener("click", () => road.reset());
  document.querySelector("#cam-face").addEventListener("click", () => road.face());
  document.querySelectorAll("[data-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      kind = button.dataset.kind;
      document.querySelectorAll("[data-kind]").forEach((item) => {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      renderStandards();
    });
  });
  search.addEventListener("input", renderStandards);
  paySearch.addEventListener("input", renderGlossary);
}

const fallback = document.querySelector("#webgl-fallback");
function hasWebGL() {
  try {
    const test = document.createElement("canvas");
    return Boolean(test.getContext("webgl2") || test.getContext("webgl"));
  } catch (error) {
    return false;
  }
}
try {
  if (!hasWebGL()) throw new Error("no webgl");
  road = mountRoad(canvas, showLayer);
  canvas.hidden = false;
  fallback.hidden = true;
} catch (error) {
  canvas.hidden = true;
  fallback.hidden = false;
  road = {
    setMode() {},
    setBinder() {},
    setSelectedMaterial() {},
    setExplode() {},
    select() {},
    current() {
      return mode === "flex" ? "wearing" : "slab";
    },
    reset() {},
    face() {},
  };
}

function renderSummaryIndex() {
  const mount = document.querySelector("#summary-index");
  const count = document.querySelector("#sum-count");
  if (!mount) return;
  if (count) count.textContent = `${briefs.length} เรื่อง`;
  mount.innerHTML = briefs
    .map(
      (item) => `
      <article class="info-card">
        <p class="eyebrow">${escapeHtml(item.group)} · ${escapeHtml(item.code)}${item.status === "unread" ? " · เปิดไฟล์ไม่ได้" : ""}</p>
        <h3><a href="topic.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h3>
        <p>${escapeHtml(item.lead)}</p>
      </article>`
    )
    .join("");
}

renderButtons();
showLayer(mode === "flex" ? "wearing" : "slab");
renderStandards();
renderSummaryIndex();
renderGlossary();
bindChrome();
bindCalculator();
