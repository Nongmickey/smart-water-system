/* Smart Water System · สลับเมนู และเติมข้อมูลหน้าหลัก */
{
  const NAMES = { home: "หน้าหลัก", meter: "ตรวจน้ำ AI", online: "ข้อมูลออนไลน์", survey: "แบบสอบถาม", results: "ผลสำรวจ", guide: "วิธีใช้" };
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  /* ---------- เมนู: แต่ละหน้ามีลิงก์ของตัวเอง เช่น #survey ---------- */
  function show() {
    const hash = location.hash.slice(1);
    const id = Object.hasOwn(NAMES, hash) ? hash : "home";
    for (const key of Object.keys(NAMES)) {
      const view = $("#view-" + key), on = key === id, frame = view.querySelector("iframe");
      view.hidden = !on;
      if (on && frame && !frame.src) frame.src = frame.dataset.src;
    }
    // บอกแบบสอบถามว่ากำลังถูกเปิดดูอยู่ไหม เพื่อหยุด/เล่นเพลงต่อ
    const survey = $("#view-survey iframe");
    if (survey.src) survey.contentWindow.postMessage({ type: "hub-view", active: id === "survey" }, "*");

    document.querySelectorAll(".menu a").forEach((a) => {
      if (a.hash === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = id === "home" ? "Smart Water System" : NAMES[id] + " · Smart Water System";
    if (id === "home") records();
  }

  /* ---------- ตารางข้อมูลการวัด: 1 แถว = 1 ครั้งที่วัด ---------- */
  const has = (x) => typeof x === "number" && isFinite(x);
  function cell(label, num, unit, note) {
    const c = el("div", "cell"), v = el("p", note ? "num off" : "num", num);
    if (unit) v.append(el("small", "", " " + unit));
    c.append(el("span", "lab", label), v);
    return c;
  }
  function row(title, sub, v) {
    const r = el("div", "row"), name = el("div", "name");
    name.append(el("h3", "", title), el("p", "", sub));

    const phNote = !has(v.ph) ? "" : v.ph < 6.5 ? "ต่ำกว่าเกณฑ์" : v.ph > 8.5 ? "สูงกว่าเกณฑ์" : "";
    const ph = cell("pH", has(v.ph) ? v.ph.toFixed(1) : "-", phNote, phNote);
    if (has(v.ph)) {
      const scale = el("div", "ph"), mark = el("i");
      mark.style.left = Math.min(100, Math.max(0, v.ph / 14 * 100)) + "%";
      scale.append(mark); ph.append(scale);
    }
    const over = has(v.tds) && v.tds > 500;
    const tds = cell("TDS", has(v.tds) ? v.tds.toFixed(0) : "-", over ? "ppm เกิน" : "ppm", over);
    if (has(v.tds)) {
      const bar = el("div", "tds"), fill = el("i");
      fill.style.width = Math.min(100, v.tds / 5) + "%"; // เต็มแถบ = 500 ppm
      bar.append(fill); tds.append(bar);
    }
    r.append(name, ph, tds, cell("อุณหภูมิ", has(v.temp) ? v.temp.toFixed(1) : "-", "°C"));
    return r;
  }

  // ผล 6 จุดในโรงเรียน (ข้อมูลจาก survey/questions.js ใน repo water-quality-meter)
  for (const p of (window.SURVEY || {}).points || []) $("#points").append(row(p.place, "จุดตรวจที่ " + p.n, p));

  // ผลที่ระบบตรวจน้ำบันทึกไว้ในเบราว์เซอร์นี้
  function records() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem("wqm-history") || "[]"); } catch (e) { /* อ่านไม่ได้ก็ไม่ต้องแสดง */ }
    if (!Array.isArray(list)) list = [];
    $("#mine").hidden = !list.length;
    $("#records").replaceChildren(...list.slice(-5).reverse().map((h) => {
      const when = new Date(h.time).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
      const typed = String(h.key).startsWith("demo-") ? " · ใส่ค่าเอง" : "";
      return row(h.location || "ไม่ได้ระบุสถานที่", when + typed, h.values || {});
    }));
  }

  // เว็บ https คุยกับเครื่องวัด (http) โดยตรงไม่ได้ จึงบอกทางไปหน้าวิธีต่อเครื่อง
  $("#meter-strip").hidden = location.protocol !== "https:";
  addEventListener("hashchange", show);
  show();
}
