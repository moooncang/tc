/* 「도시」 소개 사이트 — 초안 스크립트. 내용은 data.js(window.도시)에서 읽는다 */
"use strict";
(() => {
const D = window.도시;
const sound=window.CitySound;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
const EASE = "cubic-bezier(.16,1,.3,1)";
document.documentElement.classList.add("js");

/* ── 자료 읽기 도우미 ── */
const who = Object.fromEntries(D.인물.map(c => [c.코드, c]));
const land = Object.fromEntries(D.땅.map(z => [z.id, z]));
const src = (kind, name) => encodeURI(D.경로[kind] + name + ".webp");
const face = (c, n = 2) => src("인물", `${c.코드}_${n}`);
const num = n => n.toLocaleString("en-US");
const won = n => { const e = Math.floor(n / 1e8), m = Math.round(n % 1e8 / 1e4); return [e && e + "억", m && num(m) + "만"].filter(Boolean).join(" "); };
console.assert(won(5200000000) === "52억" && won(990000000) === "9억 9,000만" && won(1500000) === "150만", "won() 표기가 어긋났다");
const CLASS = { "Ω": ["OMEGA", 5], "α": ["ALPHA", 4], "β": ["BETA", 3], "γ": ["GAMMA", 2], "δ": ["DELTA", 1], "무공": ["UNCLASSIFIED", 0], "무등급": ["UNRANKED", 0] };
const glyph = c => CLASS[c.등급][1] ? c.등급 : "—";
const series = c => (D.계열.find(s => s.이름 === c.계열) || {}).영문 || CLASS[c.등급][0];
const zc = c => land[c.땅].색;
const fx = c => `${c.초점 ?? 50}%`;
const tall = t => `<span class="tall" style="--n:${t.length}">${t}</span>`;
const chip = (c, note = "") => `<button type="button" class="who" data-open="${c.코드}" data-cur="FILE" style="--z:${zc(c)}"><img src="${face(c)}" alt="" loading="lazy" style="object-position:${fx(c)} 25%">${c.이명}${note && `<small>${note}</small>`}</button>`;
const press = (list, on) => list.forEach(b => b.setAttribute("aria-pressed", on(b)));

/* ── 공용 모션 ── */
function scramble(el) {            // 영문 표제가 깨진 글자에서 제 글자로 풀린다(입장 연출과 같은 말투)
  if (!el || calm || el._s) return; el._s = 1;
  const text = el.textContent, pool = "ABCDEFGHIKLMNOPRSTUVXYZ", t0 = performance.now(), dur = 450 + text.length * 35;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur), n = Math.floor(k * text.length);
    el.textContent = text.slice(0, n) + [...text.slice(n)].map(ch => /[A-Z0-9]/.test(ch) ? pool[Math.random() * pool.length | 0] : ch).join("");
    if (k < 1) requestAnimationFrame(tick); else { el.textContent = text; el._s = 0; }
  })(t0);
}
function count(el) {               // 현상금이 0에서 올라간다
  const to = +el.dataset.count;
  if (calm) return void (el.textContent = num(to));
  const t0 = performance.now();
  (function tick(now) {
    const k = Math.min(1, (now - t0) / 1100);
    el.textContent = num(Math.round(to * (1 - (1 - k) ** 4)));
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target; io.unobserve(el); el.classList.add("in");
  $$("[data-scramble]", el).forEach(scramble); $$("[data-count]", el).forEach(count);
  setTimeout(() => el.removeAttribute("data-rise"), 1700);   // 등장이 끝나면 요소 자신의 전환(기울기 등)에 자리를 내준다
}), { threshold: .12 });

/* ── BIG FOUR ── */
function hero() {
  const four = $("#four"), list = D.인물.filter(c => c.소속 === "big4");
  $("#oneline").textContent = D.한줄; $("#lede").textContent = D.소개;
  four.innerHTML = list.map(c => `<article class="slab" style="--z:${zc(c)};--fx:${fx(c)};--n:${c.영문.length}">
    <img src="${face(c)}" alt="${c.이명}, ${c.직함}">
    <span class="ghost tall" aria-hidden="true">${c.영문}</span><span class="spine" aria-hidden="true">${c.영문}</span>
    <button type="button" class="pick" aria-pressed="false" aria-label="${c.이명} 보기"></button>
    <div class="info">
      <h2>${c.이명}<small>${c.직함}</small></h2>
      <q>${c.대사}</q>
      <p class="meta"><span>${glyph(c)} ${CLASS[c.등급][0]}</span><span>${series(c)}</span><span>${D.화폐기호} <b data-count="${c.현상금}">${num(c.현상금)}</b></span></p>
      <p class="go"><button type="button" data-open="${c.코드}" data-cur="FILE">PROFILE</button><button type="button" data-zone="${c.땅}" data-cur="MAP">${land[c.땅].영문}</button></p>
    </div></article>`).join("");
  const slabs = $$(".slab", four);
  let cur = -1, auto = 0;
  function set(i, byUser) {
    if (byUser) clearInterval(auto);
    if (i === cur) return; cur = i;
    if(byUser)sound?.cue("hero",{index:i});
    slabs.forEach((s, k) => { s.classList.toggle("on", k === i); $(".pick", s).setAttribute("aria-pressed", k === i); $$(".info button", s).forEach(b => b.tabIndex = k === i ? 0 : -1); });
    count($("[data-count]", slabs[i]));
  }
  slabs.forEach((s, i) => {
    $(".pick", s).addEventListener("click", () => set(i, true));
    if (fine) s.addEventListener("pointerenter", () => set(i, true));
  });
  if (fine && !calm) four.addEventListener("pointermove", e => {      // 고른 인물의 그림이 포인터 반대쪽으로 조금 밀린다
    const r = four.getBoundingClientRect(), img = $(".slab.on img", four);
    img.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5) * -22 + "px");
    img.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5) * -14 + "px");
  });
  set(0);
  if (!calm) auto = setInterval(() => set((cur + 1) % slabs.length), 5200);   // 손대기 전까지 넷을 돌아가며 보여 준다
}

function ticker() {
  const row = dup => [...D.인물].sort((a, b) => b.현상금 - a.현상금).map(c =>
    `<button type="button" data-open="${c.코드}" data-cur="FILE" style="--z:${zc(c)}"${dup ? ' tabindex="-1" aria-hidden="true"' : ""}><b>${c.영문}</b><i>${glyph(c)}</i>${D.화폐기호} ${num(c.현상금)}</button>`).join("");
  $("#ticker .run").innerHTML = row(false) + row(true);   // 두 벌을 이어 -50%에서 처음으로 돌아간다
}

/* ── 연표 ── */
function timeline() {
  const sec = $("#timeline"), T = D.연표;
  $("#tl-text").innerHTML = T.map(s => `<div class="tl-step"><h3>${tall(s.표제)}</h3><p class="kt">${s.제목}</p><p>${s.글}</p>${s.표식 ? `<ul>${s.표식.map(t => `<li>${t}</li>`).join("")}</ul>` : ""}</div>`).join("");
  $("#tl-rail").innerHTML = T.map(() => "<i></i>").join("");
  const steps = $$(".tl-step", sec), rail = $$("#tl-rail i");
  const hologramNotes=[
    [["GEN 2","이능자 출현","수천 명에 하나"],["HERO / VILLAIN","등록과 보호","히어로와 빌런의 구분"]],
    [["AEGIS","이지스 타워","세계 히어로 연합의 본부"],["BEFORE V-DAY","가장 안전한 도시","도시 한가운데의 본부"]],
    [["V-DAY","사흘간의 전투","전 세계 히어로 소집"],["AEGIS","본부 붕괴","히어로 전원 사망"]],
    [["CROSSWALL","십자 장벽","네 쿼터로 갈라진 도시"],["CHECKPOINT","통행증 · 검문소","경계마다 통행 통제"]],
    [["NOW","히어로의 흔적 금지","이름 · 마스크 · 심벌"],["REGISTRY","이능자 등록","소속 쿼터의 빌런에게"]],
  ];
  // The same world positions drive the leader endpoints and the illuminated buildings.
  const noteFocus=[
    [[-.49,.23,-.50,.29],[.51,.16,-.66,.32]],
    [[0,.91,0,.20],[0,.10,0,.40]],
    [[0,.62,0,.24],[0,.10,0,.40]],
    [[-.42,.045,0,.18],[0,.045,.57,.15]],
    [[-.49,.23,-.50,.29],[.51,.16,-.66,.32]],
  ];
  const notes=document.createElement("div");notes.className="holo-notes";$(".dia",sec).append(notes);
  function showNotes(i){
    const project=([x,y,z])=>{
      if(i>=3){if(x&&z){x+=Math.sign(x)*.065;z+=Math.sign(z)*.065;}else if(!x&&!z)y*=.78;}
      return [(-10+( .5+(x*.84+z*.40)/2.54)*120+4)/1.08,(-10+(.5+(z*.58-x*.27-y*.96+.23)/2.54)*120+8)/1.16];
    };
    const [a,b]=noteFocus[i].map(project);
    sec.dataset.focus=JSON.stringify(noteFocus[i]);
    sec.dataset.cueAt=performance.now()/1000;
    const target=([x,y])=>`<g class="holo-target"><circle cx="${x}" cy="${y}" r="1.15"/><circle class="holo-pin" cx="${x}" cy="${y}" r=".25"/><path d="M ${x-2.1} ${y} h .6 M ${x+1.5} ${y} h .6"/></g>`;
    const letters=text=>[...text].map((ch,k)=>`<i style="--letter:${k}">${ch===" "?"&nbsp;":ch}</i>`).join("");
    notes.innerHTML=`<svg class="holo-leaders" viewBox="0 0 100 100" aria-hidden="true"><path class="holo-route" d="M 20 13 H 31 L ${a[0]} ${a[1]}"/><path class="holo-route route-secondary" d="M 79 82 H 71 L ${b[0]} ${b[1]}"/>${target(a)}${target(b)}</svg>${hologramNotes[i].map((n,j)=>`<div class="holo-note note-${j}" style="--delay:${.16+j*.58}s"><small class="holo-eyebrow">${n[0]}</small><b>${letters(n[1])}</b><span>${n[2]}</span><em class="holo-rule" aria-hidden="true"></em></div>`).join("")}`;
  }

  let cur = -1, soundTimer=0;
  new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting)showNotes(Math.max(0,cur));
  },{threshold:.35}).observe($(".dia",sec));
  return () => {
    const r = sec.getBoundingClientRect(), p = Math.min(.999, Math.max(0, -r.top / (r.height - innerHeight))), i = Math.floor(p * T.length);
    if (i === cur) return;
    const previous=cur;cur = i;
    clearTimeout(soundTimer);
    if(previous>=0)soundTimer=setTimeout(()=>{const box=sec.getBoundingClientRect();if(box.top<innerHeight*.35&&box.bottom>innerHeight*.65)sound?.cue("timeline",{index:i});},180);
    sec.dataset.step = i; sec.classList.toggle("split", i >= 3);
    showNotes(i);
    steps.forEach((el, k) => { el.classList.toggle("on", k === i); el.classList.toggle("past", k < i); });
    rail.forEach((el, k) => el.classList.toggle("on", k <= i));
    scramble($(".tall", steps[i]));
  };
}

/* ── 도시 ── */
function city() {
  const map = $("#map"), dos = $("#dossier");
  const zone = (z, cls = "") => `<button type="button" class="zone ${cls}" data-zone="${z.id}" data-cur="OPEN" aria-pressed="false" aria-controls="dossier" style="--z:${z.색}"><span class="zl"><span><b>${z.이름}</b><small>${z.영문}</small></span><i aria-hidden="true"></i></span></button>`;
  const ids=["citadel","factory","carnival","mile","zero","east"];
  map.innerHTML = `<div class="map-scene"><canvas class="world-canvas" aria-hidden="true"></canvas><div class="map-hits" aria-hidden="true">${ids.map(id=>`<button type="button" tabindex="-1" class="map-hit" data-zone="${id}" data-name="${land[id].이름}" data-cur="OPEN" style="--z:${land[id].색}"></button>`).join("")}</div></div><div class="layer surface">${ids.map(id=>zone(land[id])).join("")}</div>${zone(land.under,"layer under")}`;
  let cur = "";
  map.addEventListener("pointerover",e=>{const z=e.target.closest("[data-zone]");if(z)map.dataset.hover=z.dataset.zone;});
  map.addEventListener("pointerleave",()=>delete map.dataset.hover);
  map.addEventListener("focusin",e=>{const z=e.target.closest(".zone");if(z)map.dataset.hover=z.dataset.zone;});
  map.addEventListener("focusout",e=>{if(!map.contains(e.relatedTarget))delete map.dataset.hover;});
  function select(id) {
    if(id===cur)return;
    const z = land[id]; if(cur)sound?.cue("zone",{id});cur = id;
    map.dataset.level = id === "under" ? "under" : "surface";
    press($$(".levels button"), b => b.dataset.level === map.dataset.level);
    press($$(".zone,.map-hit", map), b => b.dataset.zone === id);
    $(".surface",map).inert=id==="under";
    $(".map-hits",map).inert=id==="under";
    $(".under",map).inert=id!=="under";
    dos.style.setProperty("--z", z.색);
    dos.innerHTML = `<div>
      <h3>${tall(z.영문)}</h3>
      <p class="sub">${z.이름} · ${z.한줄}<small>${z.분류}</small></p>
      <dl>${z.항목.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
      <div class="strip"><img src="${src("배경", z.장소[0][0])}" alt="${z.장소[0][1]}"></div>
      <div class="places">${z.장소.map(([code, name], i) => `<button type="button" class="tab" data-place="${code}" aria-pressed="${!i}">${name}</button>`).join("")}</div>
      <div class="people">${z.인물.map(k => chip(who[k], who[k].직함)).join("")}</div>
    </div>`;
    scramble($(".tall", dos));
  }
  dos.addEventListener("click", e => {          // 장소 띠 갈아 끼우기
    const b = e.target.closest("[data-place]"); if (!b) return;
    if(b.getAttribute("aria-pressed")!=="true")sound?.cue("image");
    press($$("[data-place]", dos), x => x === b);
    const img = $(".strip img", dos); img.src = src("배경", b.dataset.place); img.alt = b.textContent;
    if (!calm) img.animate([{ clipPath: "inset(0 50% 0 50%)", opacity: 0 }, { clipPath: "inset(0 0 0 0)", opacity: 1 }], { duration: 800, easing: EASE });
  });
  $$(".levels button").forEach(b => b.addEventListener("click", () => select(b.dataset.level === "under" ? "under" : cur === "under" ? "citadel" : cur)));
  select("citadel");
  return select;
}

/* ── 인물 목록 ── */
function cast() {
  const ros = $("#roster"), fil = $("#filters");
  ros.innerHTML = D.인물.map((c, i) => `<button type="button" class="card" data-open="${c.코드}" data-cur="FILE" data-team="${c.소속}" data-rise style="--z:${zc(c)};--fx:${fx(c)};--i:${i % 4}">
    <img src="${face(c)}" alt="${c.이명}, ${c.직함}" loading="lazy"><img class="alt" data-src="${face(c, 4)}" alt="">
    <span class="cls">${glyph(c)}</span>
    <span class="cap">${tall(c.영문)}<span>${c.이명}<small>${c.직함}</small></span></span></button>`).join("");
  const arm = e => {                             // 이능·전투 컷은 처음 닿을 때 불러온다
    const alt = e.target.closest(".card")?.querySelector(".alt[data-src]"); if (!alt) return;
    alt.onload = () => alt.classList.add("ok"); alt.src = alt.dataset.src; alt.removeAttribute("data-src");
  };
  ros.addEventListener("pointerover", arm); ros.addEventListener("focusin", arm);
  if (fine && !calm) {                           // 포인터를 따라 카드가 기운다
    ros.addEventListener("pointermove", e => {
      const c = e.target.closest(".card"); if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 10 + "deg");
      c.style.setProperty("--rx", ((e.clientY - r.top) / r.height - .5) * -8 + "deg");
    });
    ros.addEventListener("pointerout", e => { const c = e.target.closest(".card"); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); } });
  }
  fil.innerHTML = D.소속.map(([id, label], i) => `<button type="button" class="tab" data-team="${id}" aria-pressed="${!i}">${label}</button>`).join("");
  fil.addEventListener("click", e => {           // 거르면 남은 카드가 새 자리로 미끄러진다(FLIP)
    const b = e.target.closest("[data-team]"); if (!b) return;
    if(b.getAttribute("aria-pressed")!=="true")sound?.cue("select");
    press($$(".tab", fil), x => x === b);
    const cards = $$(".card", ros), before = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
    cards.forEach(c => { c.hidden = b.dataset.team !== "all" && c.dataset.team !== b.dataset.team; c.removeAttribute("data-rise"); });
    if (calm) return;
    cards.forEach(c => {
      if (c.hidden) return;
      const a = before.get(c), z = c.getBoundingClientRect();
      c.animate(a.width ? [{ translate: `${a.left - z.left}px ${a.top - z.top}px` }, { translate: "0 0" }] : [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1 }], { duration: 750, easing: EASE });
    });
  });
}

/* ── 인물 파일 ── */
// 표정 번호: 인수인계 4절. 21 부상 · 22 사망은 기본 노출하지 않는다
const MOODS = [["NEUTRAL", 2, 3], ["POWER", 4, 5], ["JOY", 6, 7], ["SORROW", 8, 9], ["TEARS", 10, 11], ["FLUSTER", 12, 13], ["SHOCK", 14, 15], ["SHY", 16, 17], ["RAGE", 18, 19], ["ULTIMATE", 20]];
function fileUI() {
  const dlg = $("#file"), body = $("#filebody"), order = D.인물.map(c => c.코드), cursor = $("#cursor");
  let cur = "";
  const vt = fn => document.startViewTransition && !calm ? document.startViewTransition(fn) : fn();
  function render(code) {
    const c = who[code], z = land[c.땅], same = c.헌터 === c.히어로; cur = code;
    $("#fileno").textContent = `${String(order.indexOf(code) + 1).padStart(2, "0")} / ${order.length}`;
    body.innerHTML = `<article class="file" style="--z:${z.색}">
      <div class="file-top">
        <div class="file-card"><img src="${src("카드", c.코드 + "_1")}" alt="${c.이명} 첫등장 카드"></div>
        <div class="file-id">
          <h2 style="--i:0">${tall(c.영문)}</h2>
          <p class="idline" style="--i:1">${c.이명}<small>${c.직함} · ${c.성별} ${c.나이}</small></p>
          <q style="--i:2">${c.대사}</q>
          <p class="lede" style="--i:3">${c.소개}</p>
          <dl style="--i:4">
            <dt>CLASS</dt><dd><b>${glyph(c)}</b> ${CLASS[c.등급][0]}</dd>
            <dt>SERIES</dt><dd>${series(c)}<small>${c.이능}</small></dd>
            <dt>BOUNTY</dt><dd><b>${D.화폐기호} <span data-count="${c.현상금}">${num(c.현상금)}</span></b><small>${won(c.현상금)}${c.값사유 ? " · " + c.값사유 : ""}</small></dd>
            ${c.본명 ? `<dt>NAME</dt><dd>${c.본명}</dd>` : ""}
            <dt>BASE</dt><dd><button type="button" class="tab" data-zone="${z.id}" data-cur="MAP">${z.영문}</button></dd>
          </dl>
        </div>
      </div>
      <div class="file-mid">
        <div><h3>PROFILE</h3><dl><dt>TRAIT</dt><dd>${c.성격}</dd><dt>INSIDE</dt><dd>${c.이면}</dd><dt>POWER</dt><dd>${c.이능글}</dd><dt>RECORD</dt><dd>${c.사정}</dd>${c.질투 ? `<dt>JEALOUS</dt><dd>${c.질투}</dd>` : ""}<dt>VOICE</dt><dd>${c.말투}</dd></dl></div>
        <div><h3>HOW THEY SEE YOU</h3><div class="eyes">${same ? `<p><b>ANYONE</b>${c.헌터}</p>` : `<p><b>AS A HUNTER</b>${c.헌터}</p><p><b>AS A HERO</b>${c.히어로}</p>`}</div></div>
        <div><h3>TIES</h3><ul class="ties">${c.사이.map(([k, t]) => `<li>${chip(who[k])}<span>${t}</span></li>`).join("")}</ul></div>
      </div>
      <div class="moods"><h3>EXPRESSIONS <small>같은 단추를 다시 누르면 두 번째 컷</small></h3>
        <div class="screen"><img src="${face(c)}" alt="${c.이명} 표정"></div>
        <div class="moodbar">${MOODS.map(([label], i) => `<button type="button" class="tab" data-mood="${i}"${i ? "" : ' data-n="2"'} aria-pressed="${!i}">${i === 1 && !CLASS[c.등급][1] ? "COMBAT" : label}</button>`).join("")}</div>
      </div></article>`;
    count($("[data-count]", body)); scramble($(".file-id .tall", body)); dlg.scrollTop = 0;
  }
  body.addEventListener("click", async e => {    // 표정 전환: 새 컷이 왼쪽에서 밀고 들어온다
    const b = e.target.closest("[data-mood]"); if (!b) return;
    const [, a, alt] = MOODS[+b.dataset.mood], n = alt && +b.dataset.n === a ? alt : a;
    b.dataset.n = n; press($$("[data-mood]", body), x => x === b);
    const scr = $(".screen", body), img = new Image();
    img.src = face(who[cur], n); img.alt = $("img", scr).alt;
    try { await img.decode(); } catch { return; }
    if (!scr.isConnected) return;
    sound?.cue("image");
    scr.style.setProperty("--ar", n === 20 ? "1856/1280" : "2304/960");
    scr.append(img);
    const done = () => { while (img.previousSibling) img.previousSibling.remove(); };
    if (calm) done(); else img.animate([{ clipPath: "inset(0 100% 0 0)", translate: "-3% 0" }, { clipPath: "inset(0 0 0 0)", translate: "0 0" }], { duration: 750, easing: EASE }).finished.then(done);
  });
  function open(code, from) {
    const img = !dlg.open && from?.querySelector("img");      // 누른 그림이 파일의 카드로 이어진다
    if (img) img.style.viewTransitionName = "portrait";
    vt(() => { if (img) img.style.viewTransitionName = ""; sound?.cue(dlg.open?"file-step":"file");render(code); if (!dlg.open) { dlg.showModal(); dlg.append(cursor);sound?.attach(dlg); } });
  }
  const step = d => vt(() => {sound?.cue("file-step");render(order[(order.indexOf(cur) + d + order.length) % order.length]);});
  $("#prev").addEventListener("click", () => step(-1)); $("#next").addEventListener("click", () => step(1));
  $("#close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("keydown", e => { if(e.target.closest("[data-sound-control],input,textarea,select"))return;if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
  dlg.addEventListener("close", () => {document.body.append(cursor);sound?.attach(document.body);sound?.cue("close");});   // 커서와 소리 조절은 대화상자의 위층을 따라간다
  return { open, close: () => dlg.open && dlg.close() };
}

/* ── 이능 · 현상금 ── */
function power() {
  const sbox = $("#series");
  sbox.innerHTML = D.계열.map((s, i) => `<div class="acc${i ? "" : " on"}">
    <button type="button" class="acc-h" aria-expanded="${!i}"><b>${s.영문}</b><span>${s.이름} · ${s.한줄}</span></button>
    <div class="acc-b"${i ? " inert" : ""}><div><p>${s.글}</p><div class="people">${D.인물.filter(c => c.계열 === s.이름).map(c => chip(c, c.이능)).join("")}</div></div></div></div>`).join("");
  sbox.addEventListener("click", e => {
    const h = e.target.closest(".acc-h"); if (!h) return;
    sound?.cue("expand",{open:!h.parentElement.classList.contains("on")});
    $$(".acc", sbox).forEach(a => { const on = a === h.parentElement && !a.classList.contains("on"); a.classList.toggle("on", on); $(".acc-h", a).setAttribute("aria-expanded", on); $(".acc-b", a).inert = !on; });
  });

  const sc = $("#scale"), G = D.등급;
  sc.innerHTML = `<div class="reach"><canvas aria-hidden="true"></canvas><div class="rank-insignia" aria-hidden="true"><small></small><b class="tall"></b></div><div class="reach-caption" aria-hidden="true"></div></div>
    <input type="range" min="0" max="${G.length - 1}" step="1" aria-label="등급">
    <div class="ticks">${G.map((g, i) => `<button type="button" data-g="${i}" aria-label="${g.이름}"><b>${g.기호}</b><small>${g.영문}</small></button>`).join("")}</div>
    <div class="now" aria-live="polite"></div><p class="foot">${D.등급주석}</p>`;
  const range = $("input", sc), mark = $(".reach .tall", sc);
  function setG(i) {               // 등급을 올리면 힘이 미치는 범위가 한 겹씩 넓어진다
    const g = G[i];
    if(!g)return;
    const previous=$(".reach",sc).dataset.rank;
    if(previous===String(i))return;
    if(previous!==undefined)sound?.cue("rank",{index:i});
    const m = D.인물.filter(c => c.등급 === g.기호);
    sc.style.setProperty("--rank-color",["#89b9db","#6bddd5","#aa9eff","#efbd76","#ff687d"][i]);
    sc.style.setProperty("--rank-progress",`${i/(G.length-1)*100}%`);
    $(".rank-insignia small",sc).textContent=g.영문;
    $(".reach-caption",sc).textContent=g.범위;
    range.value = i; range.setAttribute("aria-valuetext", g.이름);
    $(".reach", sc).dataset.rank = i;
    mark.textContent = g.기호; mark.classList.remove("flip"); void mark.offsetWidth; mark.classList.add("flip");
    press($$(".ticks button", sc), x => +x.dataset.g === i);
    $(".now", sc).innerHTML = `<h4>${g.영문}<small>${g.이름} · ${g.범위}</small></h4><p>${g.글}</p><div class="people">${m.map(c => chip(c)).join("") || "<span>등록 인물 가운데는 없다.</span>"}</div>`;
  }
  range.addEventListener("input", () => setG(+range.value));
  sc.addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (b) setG(+b.dataset.g); });
  setG(G.length - 1);

  // 현상금 막대는 로그 눈금(100만~100억). 정렬을 바꾸면 등급과 값이 어긋나는 사람이 드러난다
  const board = $("#board"), lo = 6, hi = 10;
  $("#boardnote").textContent = D.현상금주석;
  board.innerHTML = D.인물.map(c => `<button type="button" class="row" data-open="${c.코드}" data-cur="FILE" style="--z:${zc(c)};--w:${((Math.log10(c.현상금) - lo) / (hi - lo)).toFixed(3)}">
    <span class="rank"></span><span class="nm"><b>${c.이명}</b><small>${c.영문}</small></span><span class="g">${glyph(c)}</span>
    <span class="trk"><span class="track"><i></i></span><small>${series(c)}${c.값사유 ? " · " + c.값사유 : ""}</small></span>
    <span class="amt">${D.화폐기호} ${num(c.현상금)}<small>${won(c.현상금)}</small></span></button>`).join("");
  function sort(by) {
    const rows = $$(".row", board), before = new Map(rows.map(r => [r, r.getBoundingClientRect().top]));
    const key = r => { const c = who[r.dataset.open]; return (by === "class" ? CLASS[c.등급][1] * 1e11 : 0) + c.현상금; };
    rows.sort((a, b) => key(b) - key(a)).forEach((r, i) => { board.append(r); r.style.setProperty("--i", i); $(".rank", r).textContent = String(i + 1).padStart(2, "0"); });
    press($$(".sort button"), b => b.dataset.sort === by);
    if (!calm) rows.forEach(r => { const d = before.get(r) - r.getBoundingClientRect().top; if (d) r.animate([{ translate: `0 ${d}px` }, { translate: "0 0" }], { duration: 900, easing: EASE }); });
  }
  $$(".sort button").forEach(b => b.addEventListener("click", () => {if(b.getAttribute("aria-pressed")!=="true")sound?.cue("sort");sort(b.dataset.sort);}));
  sort("bounty");
}

/* ── 시작 상황 ── */
function start() {
  const modes = $("#modes"), brief = $("#brief");
  let currentMode="";
  modes.innerHTML = D.시작.map((m, i) => `<button type="button" class="mode" data-mode="${m.id}" aria-pressed="${!i}">${tall(m.영문)}<small>${m.이름}</small></button>`).join("");
  function set(id) {
    if(id!==currentMode&&currentMode)sound?.cue("mode");currentMode=id;
    const m = D.시작.find(x => x.id === id), key = id === "hunter" ? "헌터" : "히어로";
    press($$(".mode", modes), b => b.dataset.mode === id);
    const left = `<div><p class="say">${m.글}</p>${m.접점글 ? `<p class="sub">${m.접점글}</p><div class="people">${m.접점.map(k => chip(who[k], who[k].직함)).join("")}</div>` : ""}</div>`;
    const right = m.자리
      ? `<div><h3>YOUR SEAT <small>설 수 있는 자리</small></h3><ul class="seats" style="margin-top:1rem">${m.자리.map((s, i) => `<li style="--i:${i}">${s}</li>`).join("")}</ul></div>`
      : `<div class="views"><h3>HOW THEY SEE YOU <small>${m.이름}일 때</small></h3>${D.인물.filter(c => c.헌터 !== c.히어로).map((c, i) =>
          `<button type="button" class="view" data-open="${c.코드}" data-cur="FILE" style="--z:${zc(c)};--i:${i}"><img src="${face(c)}" alt="" loading="lazy" style="object-position:${fx(c)} 25%"><b>${c.이명}</b><span>${c[key]}</span></button>`).join("")}</div>`;
    brief.innerHTML = left + right;
  }
  modes.addEventListener("click", e => { const b = e.target.closest("[data-mode]"); if (b) set(b.dataset.mode); });
  set(D.시작[0].id);
  $("#rules").innerHTML = D.시작주석.map(t => `<li>${t}</li>`).join("");
  const play = $("#play");
  if (D.크랙주소) { play.href = D.크랙주소; play.target = "_blank"; play.rel = "noopener"; }
  else { play.classList.add("locked"); play.textContent = "PLAY ON CRACK · 주소 준비 중"; play.setAttribute("aria-disabled", "true"); }
}

/* ── 조립 ── */
hero(); ticker();
const onTimeline = timeline(), selectZone = city();
cast();
const file = fileUI();
power(); start();
$$("[data-scramble]").forEach(el => el.style.setProperty("--n", el.textContent.length));
$$("[data-rise]").forEach(el => io.observe(el));
scramble($(".hero-intro .tall"));

document.addEventListener("click", e => {
  const z = e.target.closest("[data-zone]");
  if (z) { const far = !z.closest("#map"); file.close(); selectZone(z.dataset.zone); if (far) $("#city").scrollIntoView(); return; }
  const o = e.target.closest("[data-open]");
  if (o) file.open(o.dataset.open, o);
});

const links = $$("#nav nav a"), targets = links.map(a => $(a.getAttribute("href")));
let lastY = scrollY, queued = false, calmSkew = 0;
function onScroll() {
  queued = false;
  document.documentElement.style.setProperty("--p", scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  let on = 0; targets.forEach((t, i) => { if (t.getBoundingClientRect().top <= innerHeight * .4) on = i; });
  links.forEach((a, i) => a.classList.toggle("on", i === on));
  onTimeline();
  if (!calm) {                    // 스크롤 속도만큼 현상금 띠가 기운다
    $("#ticker").style.setProperty("--skew", Math.max(-14, Math.min(14, (scrollY - lastY) * -.25)) + "deg");
    clearTimeout(calmSkew); calmSkew = setTimeout(() => $("#ticker").style.setProperty("--skew", "0deg"), 120);
  }
  lastY = scrollY;
}
addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", onScroll);
onScroll();

if (fine && !calm) {              // 따라오는 고리 커서: 누를 수 있는 것 위에서 커지고 이름표를 단다
  const cur = $("#cursor"), tag = $("b", cur);
  let x = -100, y = -100, tx = x, ty = y;
  addEventListener("pointermove", e => {
    tx = e.clientX; ty = e.clientY;
    const t = e.target.closest?.("button,a[href],input,[data-cur]");
    cur.classList.toggle("on", !!t); tag.textContent = t?.dataset.cur || "";
  });
  addEventListener("pointerdown", () => cur.classList.add("down"));
  addEventListener("pointerup", () => cur.classList.remove("down"));
  (function loop() { x += (tx - x) * .22; y += (ty - y) * .22; cur.style.setProperty("--x", x + "px"); cur.style.setProperty("--y", y + "px"); requestAnimationFrame(loop); })();
}
})();
