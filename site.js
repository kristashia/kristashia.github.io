{
/* ---------- settings ---------- */
// Contact form: messages are saved to a Google Form owned by hello@kristashia.com, which emails each new one.
// "action" is the form's formResponse address; each field maps to the Google Form question's entry id.
const FORM = {
  action: "https://docs.google.com/forms/d/e/1FAIpQLScNsXYGZmJvkIlGITt8xinxs74t4k1vPffB7t_2OFwxa2Uhxg/formResponse",
  fields: { name: "entry.499329936", email: "entry.487332401", org: "entry.1518878511", topic: "entry.563377145", msg: "entry.2132367441" },
};
// The résumé PDF sits next to the page on kristashia.com; anywhere else, link to it there.
const OWN_DOMAIN = /(^|\.)kristashia\.(com|github\.io)$/.test(location.hostname);
const PDF = (OWN_DOMAIN ? "" : "https://kristashia.com/") + "Kristashia_Murray_Resume.pdf";

const D = window.PF, P = D.person, $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const link = (href, label, ext) => `<a class="tlink" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`;

/* ---------- media ---------- */
const DIR = { along: "along", trip: "trip", tw: "tw", lab: "lab" };
const ALT = { Feed: "Along plan feed", PlanDetails: "Along plan details", GroupChat: "Along group chat", home: "TripMate home", "trip-overview": "TripMate trip overview", "trip-budget": "TripMate budget and settle-up", dashboard: "Tradewind HR dashboard", top: "Along AI Lab overview" };
// Status bar color sampled from the top of each screen, so the bar blends into the app.
const SB = { "along/Feed": "#FBF6FA", "along/PlanDetails": "#EFE4FC", "along/GroupChat": "#FFFFFF", "along/JoinRequests": "#FBF6FA", "along/Arrival": "#FBF6FA", "along/SafetyCheckIn": "#FBF6FA",
  "along/Verify": "#FBF6FA", "along/VerifyResult": "#FBF6FA", "along/ProfileSetup": "#FBF6FA", "along/CreatePlan": "#FBF6FA", "along/ReportBlock": "#4A3A57", "along/Reminders": "#FBF6FA",
  "trip/home": "#F9F5F0", "trip/trip-overview": "#F9F5F0", "trip/trip-budget": "#F9F5F0", "trip/trip-plan": "#F9F5F0", "trip/trip-packing": "#F9F5F0", "trip/trip-journal": "#F4F0ED",
  "video/along": "#EFE3FB", "video/tripmate": "#F9F6F1" };
const DARK_SB = new Set(["along/ReportBlock"]);
const STATUS = '<svg class="ic" viewBox="0 0 68 12" aria-hidden="true"><g fill="#111"><rect x="0" y="8" width="3" height="4" rx=".8"/><rect x="4.5" y="6" width="3" height="6" rx=".8"/><rect x="9" y="3.5" width="3" height="8.5" rx=".8"/><rect x="13.5" y="1" width="3" height="11" rx=".8"/><circle cx="28.5" cy="10.2" r="1.5"/><rect x="44.2" y="2.6" width="15.5" height="6.8" rx="1.4"/><path d="M65 4.2v3.6c.8-.3 1.3-1 1.3-1.8s-.5-1.5-1.3-1.8z" fill-opacity=".45"/></g><g fill="none" stroke="#111" stroke-width="1.7" stroke-linecap="round"><path d="M22.4 4.7a8.6 8.6 0 0 1 12.2 0"/><path d="M24.7 7.1a5.3 5.3 0 0 1 7.6 0"/></g><rect x="42.5" y=".9" width="21" height="10.2" rx="2.8" fill="none" stroke="#111" stroke-opacity=".45"/></svg>';
const phoneInner = (key, media) => `<div class="fr"><i class="pb a"></i><i class="pb u"></i><i class="pb d"></i><i class="pb p"></i><div class="bez"><div class="scr" style="--sb:${SB[key] || "#fff"}"><div class="sb${DARK_SB.has(key) ? " dk" : ""}" aria-hidden="true"><span class="tm">9:41</span><span class="isl"></span>${STATUS}</div>${media}</div></div></div>`;
const phoneImg = (src, alt) => phoneInner(src.replace(/^shots\//, "").replace(/\.webp$/, ""), `<img src="${src}" alt="${esc(alt)}" loading="lazy">`);
const phoneVid = (name, label) => phoneInner("video/" + name, `<video src="shots/video/${name}.mp4" poster="shots/video/${name}.jpg" controls muted loop playsinline preload="metadata" aria-label="${esc(label)}"></video>`);
const phone = (app, id) => `<figure class="phone">${phoneImg(`shots/${DIR[app]}/${id}.webp`, ALT[id] || id)}</figure>`;
function hydrate(root) {
  root.querySelectorAll("figure.phone[data-img]").forEach((f) => { f.innerHTML = phoneImg(f.dataset.img, f.dataset.alt || ""); f.removeAttribute("data-img"); });
  root.querySelectorAll("figure.phone[data-video]").forEach((f) => { f.innerHTML = phoneVid(f.dataset.video, f.dataset.alt || ""); f.removeAttribute("data-video"); });
}
const browser = (app, id) => `<figure class="browser"><span class="bar" aria-hidden="true"><i></i><i></i><i></i></span><img src="shots/${DIR[app]}/${id}.webp" alt="${esc(ALT[id] || id)}" loading="lazy"></figure>`;
const heroMedia = (h) => h.kind === "phones"
  ? `<div class="panel p3">${h.ids.map((id) => phone(h.app, id)).join("")}</div>`
  : `<div class="panel p1">${browser(h.app, h.ids[0])}</div>`;

const liveLink = ([l, u], cls) => { const h = u, ext = /^https?:/.test(h); return `<a class="${cls}" href="${h}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(l)}</a>`; };

/* ---------- home ---------- */
$("#intro").textContent = P.intro;
const SHOW = [["along", "phones", "Feed", "Friendship app prototype"], ["tripmate", "phones", "home", "Group trip planner, live"], ["tradewind", "browser", "dashboard", "HR and payroll prototype"]];
$("#showcase").innerHTML = SHOW.map(([id, kind, shot, k]) => {
  const c = D.cases.find((x) => x.id === id);
  const media = kind === "phones" ? phone(c.hero.app, shot) : browser(c.hero.app, shot);
  return `<a class="sc${kind === "browser" ? " wide" : ""}" href="#${id}">${media}<span class="nm2">${esc(c.n)}</span><span class="kd">${esc(k)}</span></a>`;
}).join("");
$("#process").innerHTML = `<h2>My <em>process</em></h2><ol class="steps">${D.process.map(([t, d, ev], i) => `<li><span class="no">${String(i + 1).padStart(2, "0")}</span><h3>${esc(t)}</h3><p>${esc(d)}</p><p class="seen">Seen in ${ev.map(([l, h]) => `<a href="#${h}">${esc(l)}</a>`).join(", ")}</p></li>`).join("")}</ol>`;

/* ---------- pages ---------- */
const CAT = Object.fromEntries(D.cats);
const back = (cat) => `<a class="back" href="#${cat}"><span aria-hidden="true">←</span> All projects</a>`;

function aboutPage() {
  return `<article class="page about"><h1 tabindex="-1">About <em>me</em></h1>
    <div class="ab"><div class="prose">${D.about.map((x) => `<p>${x}</p>`).join("")}</div>
    <figure class="me"><img src="shots/kristashia-murray.webp" alt="Kristashia Murray" width="780" height="975"></figure></div>
    <section class="tools"><h2>Tools I use</h2>${D.tools.map(([k, v]) => `<div class="trow"><h3>${esc(k)}</h3><p>${v.map((t) => `<span class="ti">${esc(t)}</span>`).join('<span class="dot" aria-hidden="true">·</span>')}</p></div>`).join("")}</section></article>`;
}

const card = (c, wide) => `<article class="card${wide ? " wide" : ""} rv"><a class="cimg" href="#${c.id}" aria-label="${esc(c.n)} case study">${heroMedia(c.hero)}</a><h3>${esc(c.n)}</h3><p>${esc(c.one)}</p><p class="acts"><a class="tl" href="#${c.id}">View case study</a>${c.live ? liveLink(c.live, "tl") : ""}</p></article>`;
const docCard = (d) => `<article class="doc rv"><h3>${esc(d.n)}</h3><p>${esc(d.one)}</p><p class="acts"><a class="tl" href="#${d.id}">Read the document</a></p></article>`;
const tile = (it, i) => `<button class="tile rv" type="button" data-di="${i}" aria-label="${esc(it.n)}, ${esc(it.k)}: open larger"><span class="timg"><img src="shots/design/${it.p[0]}-t.webp" alt="" width="${it.wh[0]}" height="${it.wh[1]}" loading="lazy" decoding="async"></span><span class="tn">${esc(it.n)}</span><span class="tk">${esc(it.k)}</span></button>`;
function catBody(id) {
  if (id === "design") return `<p class="dintro">${esc(D.design.intro)}</p><div class="gal">${D.design.items.map(tile).join("")}</div>`;
  const cs = D.cases.filter((c) => c.cat === id), ds = D.docs.filter((d) => d.cat === id);
  const grid = cs.length ? `<div class="grid">${cs.map((c) => card(c, cs.length === 1)).join("")}</div>` : "";
  return grid + (ds.length ? `<div class="docs">${ds.map(docCard).join("")}</div>` : "");
}
function projectsPage() {
  return `<article class="page pj"><h1 tabindex="-1">Projects</h1>
    <ul class="jump">${D.cats.map(([id, n]) => `<li><a href="#${id}">${esc(n)}</a></li>`).join("")}</ul>
    ${D.cats.map(([id, n]) => `<section class="cat" id="cat-${id}" aria-labelledby="h-${id}"><h2 id="h-${id}">${esc(n)}</h2>${catBody(id)}</section>`).join("")}</article>`;
}

const slug = (h) => "s-" + h.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toc = (secs) => `<nav class="toc" aria-label="On this page"><p>On this page</p><ol>${secs.map(([h]) => `<li><button type="button" data-sec="${slug(h)}">${esc(h)}</button></li>`).join("")}</ol></nav>`;
const sections = (secs) => `<div class="body">${toc(secs)}<div class="secs">${secs.map(([h, html]) => `<section class="sec" id="${slug(h)}"><h2>${esc(h)}</h2>${html}</section>`).join("")}</div></div>`;
function casePage(c) {
  const cta = (c.cta || []).map((x, i) => liveLink(x, "btn" + (i ? " o" : ""))).join("");
  const stats = c.stats ? `<dl class="stats">${c.stats.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join("")}</dl>` : "";
  const glance = c.glance ? `<div class="glance">${c.glance.map(([h, t]) => `<div><h2>${esc(h)}</h2><p>${esc(t)}</p></div>`).join("")}</div>` : "";
  return `<article class="page case">${back(c.cat)}
    <h1 tabindex="-1">${esc(c.n)}</h1><p class="lead">${esc(c.one)}</p>
    ${cta ? `<div class="btns top">${cta}</div>` : ""}
    ${glance}
    <div class="hero-m">${heroMedia(c.hero)}</div>
    ${stats}
    <dl class="facts">${c.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    ${sections(c.secs)}</article>`;
}
function docPage(d) {
  return `<article class="page case">${back(d.cat)}
    <h1 tabindex="-1">${esc(d.n)}</h1><p class="lead">${esc(d.one)}</p>
    ${sections(d.secs)}
    <div class="cta"><a class="btn o" href="#${d.about === "Along" ? "along" : "tripmate"}">Read the ${esc(d.about)} case study</a></div></article>`;
}
function resumePage() {
  const R = D.resume;
  const ctc = [esc(R.contact[0]), `<a href="mailto:${esc(P.email)}">${esc(R.contact[1])}</a>`, `<a href="${P.linkedin}" target="_blank" rel="noopener">${esc(R.contact[2])}</a>`, `<a href="${P.github}" target="_blank" rel="noopener">${esc(R.contact[3])}</a>`];
  return `<article class="page rs"><div class="rhead"><div><h1 tabindex="-1">${esc(P.name)}</h1><p class="ctc">${ctc.map((x) => `<span>${x}</span>`).join("")}</p></div>
    <div class="noprint"><a class="btn o" href="${PDF}" target="_blank" rel="noopener" download>Download PDF</a></div></div>
    <section class="sec"><h2>Experience</h2>${R.xp.map(([t, o, loc, d, b]) => `<div class="job"><div class="jh"><h3>${esc(t)}</h3><span class="dt">${esc(d)}</span></div><p class="org">${esc(o)}, ${esc(loc)}</p><ul>${b.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</section>
    <section class="sec"><h2>Projects</h2>${R.proj.map(([n, k, d, t]) => `<div class="job"><div class="jh"><h3>${esc(n)}</h3><span class="dt">${esc(d)}</span></div><p class="org">${esc(k)}</p><p>${esc(t)}</p></div>`).join("")}</section>
    <section class="sec"><h2>Skills</h2>${R.skills.map(([k, v]) => `<div class="job"><h3>${esc(k)}</h3><p>${esc(v)}</p></div>`).join("")}</section>
    <section class="sec"><h2>Education</h2><div class="job"><div class="jh"><h3>${esc(R.edu[0])}</h3><span class="dt">${esc(R.edu[1])}</span></div><p class="org">${esc(R.edu[2])}</p><p>${esc(R.edu[3])}</p></div></section>
    <section class="sec"><h2>Certification</h2>${R.certs.map(([n, d]) => `<div class="job"><div class="jh"><h3>${esc(n)}</h3><span class="dt">${esc(d)}</span></div></div>`).join("")}</section></article>`;
}
function contactPage() {
  const form = `<form id="cf" novalidate>
        <label>Name<input name="name" autocomplete="name" required></label>
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Company or organization<input name="org" autocomplete="organization" required></label>
        <label>What is this about?<select name="topic" required><option>A role on my team</option><option>A project</option><option>Something else</option></select></label>
        <label>Message<textarea name="msg" required></textarea></label>
        <label class="hp" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
        <div><button class="btn" type="submit">Send message</button></div>
        <p class="note" id="cfmsg" role="status"></p></form>
      <div class="sent" id="sent" hidden tabindex="-1"><h2>Message sent</h2><p id="sentTo"></p><button class="btn o" type="button" id="again">Send another message</button></div>`;
  return `<article class="page"><h1 tabindex="-1">Let’s <em>connect</em>.</h1>
    <p class="lead">Send me a message and I will reply by email.</p>
    <div class="cform">${form}</div>
    <div class="elsewhere">${link("mailto:" + P.email, esc(P.email))}${link(P.linkedin, "LinkedIn", 1)}${link(P.github, "GitHub", 1)}</div></article>`;
}

/* ---------- routing ---------- */
// Each menu item is its own page. Category names (#product, #design…) open Projects at that category.
const pages = { about: aboutPage, projects: projectsPage, resume: resumePage, contact: contactPage };
D.cats.forEach(([id]) => (pages[id] = projectsPage));
D.cases.forEach((c) => (pages[c.id] = () => casePage(c)));
D.docs.forEach((d) => (pages[d.id] = () => docPage(d)));
const TITLES = { about: "About", projects: "Projects", resume: "Resume", contact: "Contact" };
const view = (h) => (h in CAT ? "projects" : h);
const section = (h) => {
  if (h === "about" || h === "resume" || h === "contact" || h === "projects" || h in CAT) return h in CAT ? "projects" : h;
  const x = D.cases.find((c) => c.id === h) || D.docs.find((d) => d.id === h);
  return x ? "projects" : "";
};

let observer = null;
function reveal(root) {
  const els = root.querySelectorAll(".rv:not(.on)");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { els.forEach((e) => e.classList.add("on")); return; }
  observer = observer || new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("on"); observer.unobserve(x.target); } }), { rootMargin: "0px 0px -6% 0px" });
  els.forEach((e) => observer.observe(e));
}
let tocWatch = null;
function wireToc(root) {
  const btns = root.querySelectorAll(".toc button");
  if (!btns.length) return;
  if (tocWatch) tocWatch.disconnect();
  if (!("IntersectionObserver" in window)) return;
  tocWatch = new IntersectionObserver((en) => en.forEach((x) => {
    if (!x.isIntersecting) return;
    btns.forEach((b) => (b.dataset.sec === x.target.id ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  }), { rootMargin: "-20% 0px -70% 0px" });
  root.querySelectorAll(".secs > .sec").forEach((s) => tocWatch.observe(s));
}
let videoWatch = null;
function wireVideos(root) {
  root.querySelectorAll("figure.clip video").forEach((v) => {
    const drop = () => { const f = v.closest("figure"), h = f && f.previousElementSibling; if (h && h.tagName === "H3") h.remove(); if (f) f.remove(); };
    if (v.error) drop(); else v.addEventListener("error", drop, { once: true });
  });
  const vids = root.querySelectorAll("video:not([data-noauto])");
  if (!vids.length || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  videoWatch = videoWatch || new IntersectionObserver((en) => en.forEach((x) => { const v = x.target; if (x.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause(); }), { threshold: 0.5 });
  vids.forEach((v) => videoWatch.observe(v));
}
function setNav(h) {
  const s = section(h);
  document.querySelectorAll("#nav a").forEach((a) => {
    if (a.getAttribute("href").slice(1) === s) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const home = $("#home"), page = $("#page");
  if (pages[h]) {
    const v = view(h), same = page.dataset.v === v && !page.hidden;
    if (!same) {
      page.innerHTML = pages[h]();
      page.dataset.v = v;
      home.hidden = true; page.hidden = false;
      const x = D.cases.find((c) => c.id === h) || D.docs.find((d) => d.id === h);
      document.title = (x ? x.n : TITLES[v]) + " – Kristashia Murray";
      hydrate(page); wireVideos(page); reveal(page); wireToc(page);
    }
    const target = h in CAT ? document.getElementById("cat-" + h) : null;
    if (target) target.scrollIntoView({ behavior: same ? "smooth" : "instant" }); else window.scrollTo({ top: 0, behavior: same ? "smooth" : "instant" });
    if (!same) { const t = page.querySelector("h1"); if (t) t.focus({ preventScroll: true }); }
  } else {
    home.hidden = false; page.hidden = true; page.innerHTML = ""; page.dataset.v = "";
    document.title = "Kristashia Murray – Product Manager";
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  setNav(h);
  // "Back to top" only on pages long enough to need it
  const tt = $("#toTop"); if (tt) tt.hidden = !pages[h] || document.documentElement.scrollHeight < innerHeight * 1.8;
  side.removeAttribute("data-open"); mb.setAttribute("aria-expanded", "false");
}

/* ---------- events ---------- */
const side = $("#side"), mb = $("#mb");
mb.addEventListener("click", () => { const o = side.hasAttribute("data-open"); if (o) side.removeAttribute("data-open"); else side.setAttribute("data-open", ""); mb.setAttribute("aria-expanded", String(!o)); });
document.addEventListener("click", (e) => {
  const tb = e.target.closest(".toc button");
  if (tb) { const s = document.getElementById(tb.dataset.sec); if (s) s.scrollIntoView({ behavior: "smooth" }); return; }
  if (e.target.closest("#toTop")) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  // Clicking a link to the page that is already open still takes you to its top (or its category).
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); route(); }
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "cf") return;
  e.preventDefault();
  const f = e.target, v = (n) => f.elements[n].value.trim(), msg = $("#cfmsg"), btn = f.querySelector('button[type="submit"]');
  if (!v("name") || !v("email") || !v("org") || !v("topic") || !v("msg")) { msg.textContent = "Please fill in every field."; return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v("email"))) { msg.textContent = "Please check the email address."; return; }
  const done = () => {
    f.hidden = true; f.reset(); msg.textContent = "";
    const s = $("#sent"); $("#sentTo").textContent = "Thank you. I will reply to you by email soon.";
    s.hidden = false; s.focus();
  };
  if (v("website")) { done(); return; } // filled only by spam bots
  btn.disabled = true; btn.textContent = "Sending…"; msg.textContent = "";
  try {
    if (!FORM.action) throw new Error("not set up");
    const body = new URLSearchParams();
    for (const k of Object.keys(FORM.fields)) if (FORM.fields[k]) body.append(FORM.fields[k], v(k));
    await fetch(FORM.action, { method: "POST", mode: "no-cors", body });
    done();
  } catch (x) {
    msg.innerHTML = `Your message could not be sent. Please try again, or email me at <a href="mailto:${P.email}">${P.email}</a>.`;
  } finally { btn.disabled = false; btn.textContent = "Send message"; }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("#again")) return;
  $("#sent").hidden = true; const f = $("#cf"); f.hidden = false; f.elements.name.focus();
});
/* label table cells for the stacked phone layout */
new MutationObserver(() => {
  for (const c of document.querySelectorAll(".stack td:not([data-l])")) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = (c.closest("table").rows[0].cells[i] || {}).textContent || ""; }
}).observe(document.body, { childList: true, subtree: true });

/* ---------- graphic design viewer ---------- */
const DS = D.design, lb = $("#lb"), img = $("#lbImg");
let cur = 0, pg = 0, opener = null;
const show = () => {
  const it = DS.items[cur], many = it.p.length > 1;
  img.src = `shots/design/${it.p[pg]}.webp`;
  img.alt = `${it.n}, ${it.k}${many ? `, page ${pg + 1} of ${it.p.length}` : ""}`;
  $("#lbT").textContent = it.n; $("#lbK").textContent = it.k; $("#lbN").textContent = many ? `${pg + 1} / ${it.p.length}` : "";
  $("#lbPrev").hidden = $("#lbNext").hidden = !many;
  if (many) new Image().src = `shots/design/${it.p[(pg + 1) % it.p.length]}.webp`;
};
const step = (d) => { const n = DS.items[cur].p.length; pg = (pg + d + n) % n; show(); };
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-di]");
  if (t) { opener = t; cur = +t.dataset.di; pg = 0; show(); if (lb.showModal) lb.showModal(); else lb.setAttribute("open", ""); return; }
  if (!lb.open) return;
  if (e.target.closest("#lbClose") || e.target === lb) lb.close();
  else if (e.target.closest("#lbPrev")) step(-1);
  else if (e.target.closest("#lbNext")) step(1);
});
lb.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
lb.addEventListener("close", () => { img.removeAttribute("src"); if (opener) opener.focus(); });

document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (!d.matches || !d.matches("details.more")) return;
  const s = d.querySelector("summary");
  s.textContent = d.open ? s.textContent.replace(/^Show/, "Hide") : s.textContent.replace(/^Hide/, "Show");
}, true);
addEventListener("hashchange", route);
route();
}
