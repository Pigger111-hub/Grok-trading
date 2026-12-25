import { briefs, summariesOn } from "./briefs.js";

const root = document.querySelector("#topic");
const params = new URLSearchParams(location.search);
const id = params.get("id");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function diagram(name) {
  const common = `xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280" role="img"`;
  const maps = {
    layers: `<svg ${common} aria-label="รูปตัดชั้นทางยืดหยุ่น จากล่างขึ้นบน">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">ลำดับชั้นที่มาตรฐานแยกเลข ทล.-ม. คนละฉบับ</text>
      <g font-family="IBM Plex Sans Thai, sans-serif" font-size="13" fill="#1b2430">
        <rect x="40" y="48" width="420" height="28" fill="#2b2e33"/><text x="470" y="67" fill="#f3efe6"> </text><text x="470" y="67">ผิว ทล.-ม. 408/2532</text>
        <rect x="40" y="78" width="420" height="14" fill="#161616"/><text x="470" y="90">แทคโค้ต ทล.-ม. 403/2531</text>
        <rect x="40" y="94" width="420" height="26" fill="#3a332c"/><text x="470" y="112">รองผิว ทล.-ม. 408</text>
        <rect x="40" y="122" width="420" height="12" fill="#111"/><text x="470" y="133">ไพรม์โค้ต ทล.-ม. 402/2557</text>
        <rect x="40" y="136" width="420" height="32" fill="#d7c4a3"/><text x="470" y="156">พื้นทาง ทล.-ม. 201/2544</text>
        <rect x="40" y="170" width="420" height="28" fill="#b8895a"/><text x="470" y="189">รองพื้น ทล.-ม. 205/2532</text>
        <rect x="40" y="200" width="420" height="22" fill="#c6a36a"/><text x="470" y="216">คัดเลือก ก./ข.</text>
        <rect x="40" y="224" width="420" height="32" fill="#8a6244"/><text x="470" y="244">ดินถม ทล.-ม. 102/2532</text>
      </g>
    </svg>`,
    prime: `<svg ${common} aria-label="เครื่องพ่นไพรม์โค้ตบนพื้นทางหินคลุก">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">ไพรม์โค้ตซึมลงพื้นทาง ไม่ใช่ฟิล์มบางอย่างแทคโค้ต</text>
      <rect x="40" y="150" width="520" height="70" fill="#d7c4a3" stroke="#8a6244"/>
      <path d="M70 150 C 120 120, 180 120, 230 150 C 280 120, 340 125, 400 150 C 450 122, 500 128, 540 150" fill="#5c4630" opacity="0.45"/>
      <rect x="180" y="70" width="220" height="36" rx="6" fill="#146b56"/>
      <rect x="250" y="106" width="16" height="28" fill="#083f34"/>
      <circle cx="200" cy="118" r="14" fill="#1b2430"/><circle cx="380" cy="118" r="14" fill="#1b2430"/>
      <g stroke="#a56b09" stroke-width="2">
        <line x1="210" y1="142" x2="190" y2="168"/><line x1="230" y1="142" x2="220" y2="170"/>
        <line x1="258" y1="142" x2="258" y2="172"/><line x1="286" y1="142" x2="300" y2="170"/>
        <line x1="320" y1="142" x2="340" y2="168"/>
      </g>
      <text x="40" y="250" fill="#1b2430" font-size="14" font-family="IBM Plex Sans Thai, sans-serif">ตารางที่ 3 ของ ทล.-ม. 402/2557 ให้ช่วงลิตรต่อตารางเมตร แล้วสูตร (1) ปรับด้วยความแน่นสนาม</text>
    </svg>`,
    tack: `<svg ${common} aria-label="แทคโค้ตเป็นฟิล์มบางระหว่างชั้นแอสฟัลต์">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">แทคโค้ตอยู่ระหว่างชั้นเดิมกับชั้นใหม่</text>
      <rect x="60" y="70" width="500" height="50" fill="#2b2e33"/>
      <rect x="60" y="120" width="500" height="8" fill="#111"/>
      <rect x="60" y="128" width="500" height="70" fill="#5c5348"/>
      <text x="80" y="100" fill="#f3efe6" font-size="14" font-family="IBM Plex Sans Thai, sans-serif">ชั้นแอสฟัลต์ที่จะปู</text>
      <text x="80" y="170" fill="#f3efe6" font-size="14" font-family="IBM Plex Sans Thai, sans-serif">ไพรม์โค้ตเดิม หรือผิวเดิม หรือชั้นรองผิว</text>
      <text x="60" y="230" fill="#1b2430" font-size="14" font-family="IBM Plex Sans Thai, sans-serif">ทล.-ม. 403/2531 ข้อ 4 กำหนดอัตราเป็นช่วงลิตรต่อตารางเมตร ตามชนิดพื้นเดิม</text>
    </svg>`,
    marshall: `<svg ${common} aria-label="ตัวอย่างมาร์แชลล์ถูกบดด้วยค้อนแล้วกดหาเสถียรภาพ">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">วิธี มาร์แชลล์ ทล.-ท. 604/2517 เกณฑ์ออกแบบอยู่ใน ทล.-ม. 408 ตารางที่ 3</text>
      <rect x="70" y="70" width="90" height="130" fill="none" stroke="#083f34" stroke-width="3"/>
      <rect x="82" y="100" width="66" height="88" fill="#2b2e33"/>
      <rect x="92" y="48" width="46" height="22" fill="#a56b09"/>
      <line x1="115" y1="40" x2="115" y2="48" stroke="#1b2430" stroke-width="3"/>
      <text x="180" y="110" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">บดปลายละจำนวนครั้งตามชั้น</text>
      <text x="180" y="132" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">ผิวและรองผิว 75 ครั้ง ไหล่ทาง 50 ครั้ง</text>
      <rect x="400" y="80" width="70" height="100" rx="8" fill="#3a332c"/>
      <path d="M420 70 h30 v14 h-30z" fill="#146b56"/>
      <text x="400" y="210" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">กดอ่าน Stability กับ Flow</text>
    </svg>`,
    factor: `<svg ${common} aria-label="ทางเดินจากราคาทุนไปยังตาราง Factor F">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">Factor F ไม่มีเลขเดียวทั้งสัญญา เปิดตารางให้ตรงเงื่อนไข</text>
      <g font-family="IBM Plex Sans Thai, sans-serif" font-size="13" fill="#1b2430">
        <rect x="30" y="60" width="120" height="54" rx="10" fill="#fff" stroke="#e3d8c8"/><text x="42" y="92">ราคาทุนรวม</text>
        <rect x="180" y="60" width="130" height="54" rx="10" fill="#fff" stroke="#e3d8c8"/><text x="192" y="84">งานทาง หรือ</text><text x="192" y="102">สะพาน</text>
        <rect x="340" y="50" width="150" height="74" rx="10" fill="#fff4d8" stroke="#efd7a4"/><text x="352" y="78">ล่วงหน้า / ประกัน</text><text x="352" y="98">ดอกเบี้ย 6% VAT 7%</text>
        <rect x="510" y="60" width="100" height="54" rx="10" fill="#146b56"/><text x="522" y="92" fill="#fff">Factor F</text>
      </g>
      <path d="M150 87 H180 M310 87 H340 M490 87 H510" stroke="#083f34" stroke-width="2" marker-end="url(#a)"/>
      <text x="30" y="180" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">หนังสือ กค 0433.2/ว 481 ลงวันที่ 26 มิ.ย. 2569</text>
      <text x="30" y="204" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">ถ้าค่างานตกระหว่างช่วง ให้เทียบบัญญัติไตรยางศ์ตามหมายเหตุในตาราง</text>
      <text x="30" y="228" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">ช่อง Factor F รวมภาษีแล้ว ช่องรวมในรูป Factor ยังไม่รวมภาษี</text>
    </svg>`,
    concrete: `<svg ${common} aria-label="แผ่นคอนกรีตมีรอยต่อและชั้นรอง">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">ทล.-ม. 309/2544 แผ่นคอนกรีตรับแรงเอง รอยต่อกันแผ่นแตกเอง</text>
      <rect x="40" y="60" width="150" height="70" fill="#d5d8dc" stroke="#5c656e"/>
      <rect x="198" y="60" width="150" height="70" fill="#d5d8dc" stroke="#5c656e"/>
      <rect x="356" y="60" width="150" height="70" fill="#d5d8dc" stroke="#5c656e"/>
      <rect x="40" y="138" width="466" height="28" fill="#e6d7b8" stroke="#c6a36a"/>
      <rect x="40" y="170" width="466" height="36" fill="#b8895a"/>
      <text x="48" y="104" font-size="13" font-family="IBM Plex Sans Thai, sans-serif">แผ่น</text>
      <text x="48" y="156" font-size="13" font-family="IBM Plex Sans Thai, sans-serif">ทรายหรือหินคลุกรอง ทล.-ม. 211 / 212</text>
      <text x="40" y="236" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">กำลังอัดไม่น้อยกว่า 32 MPa และโมดูลัสแตกร้าวไม่น้อยกว่า 4.2 MPa ที่ 28 วัน หรือตามแบบ</text>
    </svg>`,
    cbr: `<svg ${common} aria-label="การกดหาค่าซีบีอาร์">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">CBR ตาม ทล.-ท. 109 เทียบแรงกดกับค่ามาตรฐาน</text>
      <rect x="80" y="70" width="160" height="140" fill="#c6a36a" stroke="#8a6244" stroke-width="3"/>
      <rect x="130" y="40" width="60" height="40" fill="#5c656e"/>
      <rect x="148" y="80" width="24" height="50" fill="#1b2430"/>
      <text x="280" y="100" font-size="15" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">พื้นทางหินคลุก ข้อ 1.8</text>
      <text x="280" y="124" font-size="15" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">ไม่น้อยกว่า 80% เมื่อผิวเป็นแอสฟัลต์คอนกรีต</text>
      <text x="280" y="148" font-size="15" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">ไม่น้อยกว่า 90% เมื่อผิวเป็นเซอร์เฟสทรีตเมนต์</text>
      <text x="280" y="180" font-size="15" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">ที่ความแน่น 95% ของทล.-ท. 108 แบบสูงกว่ามาตรฐาน</text>
    </svg>`,
    seal: `<svg ${common} aria-label="ลำดับชิพซีล พ่นยางแล้วโรยหินแล้วบด">
      <rect width="640" height="280" fill="#f6f1e6"/>
      <text x="24" y="28" fill="#083f34" font-size="16" font-family="IBM Plex Sans Thai, sans-serif">ชิพซีล ทล.-ม. 406/2531 พ่นแอสฟัลต์ โรยหิน แล้วบด</text>
      <rect x="40" y="70" width="160" height="90" fill="#5c5348"/>
      <text x="56" y="180" font-size="14" font-family="IBM Plex Sans Thai, sans-serif">1 พ่นแอสฟัลต์</text>
      <rect x="230" y="70" width="160" height="90" fill="#5c5348"/>
      <g fill="#d7c4a3"><circle cx="270" cy="100" r="6"/><circle cx="300" cy="112" r="6"/><circle cx="330" cy="96" r="6"/><circle cx="290" cy="130" r="6"/><circle cx="340" cy="128" r="6"/></g>
      <text x="246" y="180" font-size="14" font-family="IBM Plex Sans Thai, sans-serif">2 โรยหินหรือกรวด</text>
      <rect x="420" y="70" width="160" height="90" fill="#6b5a45"/>
      <text x="450" y="180" font-size="14" font-family="IBM Plex Sans Thai, sans-serif">3 บดให้เรียบ</text>
      <text x="40" y="230" font-size="14" font-family="IBM Plex Sans Thai, sans-serif" fill="#1b2430">เคพซีล ทล.-ม. 411 เอาเซอร์เฟสทรีตเมนต์ชั้นเดียวมาปูสเลอรีซีลทับอีกหนึ่งหรือสองชั้น</text>
    </svg>`,
    unread: `<svg ${common} aria-label="เอกสารนี้เปิดอ่านไม่ได้ในรอบตรวจ">
      <rect width="640" height="280" fill="#fff1e8"/>
      <rect x="220" y="60" width="200" height="150" rx="8" fill="#fff" stroke="#8a3d12" stroke-width="3"/>
      <path d="M250 120 H390 M250 145 H360 M250 170 H370" stroke="#8a3d12" stroke-width="3"/>
      <text x="24" y="250" font-size="16" font-family="IBM Plex Sans Thai, sans-serif" fill="#8a3d12">รอบนี้ดาวน์โหลดไฟล์ไม่ได้ จึงไม่ใส่ตัวเลขจากความจำ</text>
    </svg>`,
  };
  return maps[name] || maps.unread;
}

function numberTable(rows) {
  if (!rows?.length) return "";
  return `<div class="table-wrap"><table class="numtable"><thead><tr><th>รายการ</th><th>ค่าที่อ่านได้</th><th>ที่มาในเอกสาร</th></tr></thead><tbody>${rows
    .map(
      (row) =>
        `<tr><td>${escapeHtml(row.item)}</td><td>${escapeHtml(row.value)}</td><td>${escapeHtml(row.where)}</td></tr>`
    )
    .join("")}</tbody></table></div>`;
}

function renderIndex() {
  document.title = "สารบัญสรุปเอกสาร — ชั้นทางกับราคากลาง";
  const groups = [];
  for (const brief of briefs) {
    if (!groups.includes(brief.group)) groups.push(brief.group);
  }
  root.innerHTML = `
    <p class="kicker">ตรวจเอกสารเมื่อ ${escapeHtml(summariesOn)}</p>
    <h1>สรุปทุกเรื่องที่หน้าหลักเคยลิงก์ออกไป</h1>
    <p class="lede">แต่ละเรื่องมีจุดสำคัญ ตัวเลขที่พบในเอกสาร ขั้นตอน และภาพที่วาดขึ้นเอง ลิงก์ต้นฉบับอยู่ท้ายเรื่องในชื่อแหล่งอ้างอิง</p>
    ${groups
      .map((group) => {
        const items = briefs.filter((item) => item.group === group);
        return `<h2>${escapeHtml(group)}</h2><div class="grid">${items
          .map(
            (item) => `<article class="info-card">
              <p class="eyebrow">${escapeHtml(item.code)} ${item.status === "unread" ? "· เปิดไฟล์ไม่ได้" : ""}</p>
              <h3><a href="topic.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h3>
              <p>${escapeHtml(item.lead)}</p>
            </article>`
          )
          .join("")}</div>`;
      })
      .join("")}
  `;
}

function renderBrief(brief) {
  document.title = `${brief.title} — สรุปเอกสาร`;
  const unread = brief.status === "unread";
  root.innerHTML = `
    <p class="kicker"><a href="topic.html">สารบัญสรุป</a> · <a href="index.html">หน้าหลัก</a></p>
    <h1>${escapeHtml(brief.title)}</h1>
    <p class="quiet">${escapeHtml(brief.code)} · ${escapeHtml(brief.year || "")}</p>
    ${unread ? `<p class="flag">${escapeHtml(brief.unreadNote)}</p>` : ""}
    <p class="lede">${escapeHtml(brief.lead)}</p>
    <figure class="diagram">${diagram(brief.diagram)}<figcaption>${escapeHtml(brief.diagramCaption || "ภาพประกอบวาดขึ้นสำหรับสื่อนี้")}</figcaption></figure>
    <h2>สาระสำคัญ</h2>
    <ul>${(brief.points || []).map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
    ${
      brief.numbers?.length
        ? `<h2>ตัวเลขและเกณฑ์ที่พบในเอกสาร</h2>${numberTable(brief.numbers)}<p class="quiet">ตารางนี้คัดเฉพาะค่าที่อ่านจากไฟล์ในรอบนี้ ช่องที่เอกสารให้เปิดแบบ ไม่ได้ใส่เลขแทน</p>`
        : ""
    }
    ${
      brief.steps?.length
        ? `<h2>ขั้นตอนตามเอกสาร</h2><ol class="flow-list">${brief.steps
            .map((step) => `<li>${escapeHtml(step)}</li>`)
            .join("")}</ol>`
        : ""
    }
    ${brief.note ? `<p class="note">${escapeHtml(brief.note)}</p>` : ""}
    <h2>แหล่งอ้างอิง</h2>
    <p><a href="${escapeHtml(brief.sourceHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(brief.sourceLabel)}</a></p>
    ${brief.readNote ? `<p class="quiet">${escapeHtml(brief.readNote)}</p>` : ""}
  `;
}

const brief = briefs.find((item) => item.id === id);
if (!id || !brief) renderIndex();
else renderBrief(brief);
