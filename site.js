{
/* ---------- settings ---------- */
// Contact form: messages are saved to a Google Form owned by hello@kristashia.com, which emails each new one.
// "action" is the form's formResponse address; each field maps to the Google Form question's entry id.
const FORM = {
  action: "https://docs.google.com/forms/d/e/1FAIpQLScNsXYGZmJvkIlGITt8xinxs74t4k1vPffB7t_2OFwxa2Uhxg/formResponse",
  fields: { name: "entry.499329936", email: "entry.487332401", org: "entry.1518878511", topic: "entry.563377145", msg: "entry.2132367441" },
};
// The resume PDF sits next to the page on kristashia.com; anywhere else, link to it there.
const OWN_DOMAIN = /(^|\.)kristashia\.(com|github\.io)$/.test(location.hostname);
const PDF = (OWN_DOMAIN ? "" : "https://kristashia.com/") + "Kristashia_Murray_Resume.pdf";

const D = window.PF, P = D.person, $ = (s) => document.querySelector(s);
/* Projects marked hidden in data.js stay out of every list, link and page until the flag is removed. */
const ALL_CASES = D.cases;
const HIDE = new Set(D.cases.filter((c) => c.hidden).map((c) => c.id));
if (HIDE.size) {
  const names = new Set(D.cases.filter((c) => HIDE.has(c.id)).map((c) => c.n));
  D.cases = D.cases.filter((c) => !HIDE.has(c.id));
  if (D.resume && D.resume.proj) D.resume.proj = D.resume.proj.filter((p) => !names.has(p[0]));
  (D.process || []).forEach((step) => { if (Array.isArray(step[2])) step[2] = step[2].filter((l) => !HIDE.has(l[1])); });
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const link = (href, label, ext) => `<a class="tlink" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`;

/* ---------- media ---------- */
const DIR = { along: "along", trip: "trip", tw: "tw", lab: "lab", prep: "prep", newton: "newton", shell: "shell", scam: "scam" };
const ALT = { Feed: "Along plan feed", PlanDetails: "Along plan details", GroupChat: "Along group chat", home: "TripMate home", "trip-overview": "TripMate trip overview", "trip-budget": "TripMate budget and settle-up", dashboard: "Tradewind HR dashboard", top: "Along AI Lab overview", CreatePlan: "Along create a plan", SafetyCheckIn: "Along safety check-in", plans: "Along AI Lab plan suggestions", practice: "Interview Prep daily plan and a practice question card", park: "Newton’s Playground park seen through the rainbow archway, with Newt the robot guide and the three zone gates", title: "Pixel’s Safe Shell start screen with Pixel the hermit crab and a Play button", start: "Is This a Scam? start screen with three large choices: a text or email, a phone call or a pop-up" };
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

/* ---------- pages ---------- */
const CAT = Object.fromEntries(D.cats);
const back = (cat) => `<a class="back" href="#${cat}"><span aria-hidden="true">←</span> All projects</a>`;
const pad = (n) => String(n).padStart(2, "0");
// Each project has its own color, used on the home page, the project index and its case study.
const THEME = { along: "t-along", tripmate: "t-trip", tradewind: "t-tw", "ar-circuit-builder": "t-circuit", "fishing-voyage": "t-fish", "newtons-playground": "t-newton", "interview-prep": "t-prep", design: "t-design", "doc-along-mvp": "t-along", "doc-tripmate-collab": "t-trip", "safe-shell": "t-shell", "scam-check": "t-scam", "doc-parent-guide": "t-shell", "doc-scam-card": "t-scam", "doc-workshop": "t-scam" };
const HOME = {
  along: { when: "October 2026 – Present", short: "Along", txt: "Adults in South Florida skip everyday plans because they have no one to go with. I led the research, strategy and UX for a friendship app with safety designed in.", about: "Product lead since October 2026. The clickable prototype is finished, and development of the MVP is in progress.", role: "Product lead", now: "Prototype finished, MVP in development", what: "Friendship app for everyday plans", doc: ["doc-along-mvp", "Read the delivery roadmap"] },
  tripmate: { when: "May – August 2025, version 2 in 2026", short: "TripMate", txt: "Group trips get split across documents, spreadsheets and chats. TripMate keeps the plan and the shared costs in one place. Version 2 is live.", about: "Designed and built on my own. Version 1 came out in 2025, and version 2 is live today.", role: "Designed and built it", now: "Live app", what: "Group trip planner", doc: ["doc-tripmate-collab", "Read the shared editing requirements"] },
  tradewind: { when: "August 2025 – Present", short: "Tradewind", txt: "Jamaican employers juggle an HR system, a payroll bureau and an accountant. I researched seven countries’ payroll rules and built a working prototype around them.", about: "Designed and built on my own since August 2025. The prototype is ready to try.", role: "Designed and built it", now: "Working prototype you can try", what: "HR and payroll for Caribbean employers" },
  "ar-circuit-builder": { short: "AR Circuit Builder", txt: "An augmented reality learning game. Build working electrical circuits on a real table and watch the physics happen, from glowing bulbs to burnt-out LEDs.", about: "Built in Unity with C# for Android phones and iPhones. In progress, and you can play it in your browser.", role: "Design and development", now: "In progress, playable in your browser", what: "Augmented reality game for learning circuits" },
  "safe-shell": { when: "December 2026", short: "Pixel’s Safe Shell", txt: "A free browser game that teaches kids aged 8 to 12 to keep private things private, spot tricks, build strong passwords and handle mean messages.", about: "Designed, written and built in December 2026, in English, Spanish and Haitian Creole.", role: "Design, writing and development", now: "Ready to test with kids", what: "Internet safety game for kids", doc: ["doc-parent-guide", "Read the parent guide"] },
  "scam-check": { when: "December 2026", short: "Is This a Scam?", txt: "A private scam checker for older adults that spots the warning signs in a text, email, phone call or pop-up and says who to call.", about: "Researched, designed and built in December 2026, in English, Spanish and Haitian Creole.", role: "Research, design and development", now: "Ready to test with older adults", what: "Scam checker for older adults", doc: ["doc-workshop", "Read the workshop plan"] },
  "newtons-playground": { short: "Newton’s Playground", txt: "A cartoon 3D game that teaches kids Newton’s three laws of motion. Push sled buddies across ice, race rocket cars and launch balloon rockets, with quizzes, stars and badges along the way.", about: "Built in Unity with C# for phones, computers and Cardboard viewers. In progress, and you can play it in your browser.", role: "Design and development", now: "In progress, playable in your browser", what: "3D game that teaches Newton’s laws of motion" },
  "fishing-voyage": { short: "VR Fishing Voyage", txt: "A sailing and fishing game you can play in virtual reality with a Cardboard viewer. Sail to glowing fishing spots, catch fish and learn real facts about each of ten species.", about: "Built in Unity with C# for computers, phones and Cardboard viewers. In progress, and you can play it in your browser.", role: "Design and development", now: "In progress, playable in your browser", what: "Sailing and fishing game with real fish facts" },
  "interview-prep": { when: "December 2026 – Present", short: "Interview Prep", txt: "Interview advice is generic, and most AI tools write the answers for you. This app researches the real interview and lets you practice out loud, with tips instead of scripts.", about: "Defined, designed and built on my own in December 2026. A working app anyone can try.", role: "Designed and built it", now: "Working app you can try", what: "Interview research and practice" },
};

// "Beyond work": a short personal section on the About page, from D.beyond.
function beyondSection() {
  const B = D.beyond;
  if (!B || B.hidden) return ""; // set "hidden": false in data.js to show it
  return `<section class="tools beyond"><h2>Beyond <em>work</em></h2><p class="bintro">${esc(B.intro)}</p>${B.items.map(([k, v]) => `<div class="trow"><h3>${esc(k)}</h3><p>${v}</p></div>`).join("")}</section>`;
}

function aboutPage() {
  return `<article class="page about"><h1 tabindex="-1">About <em>me</em></h1>
    <div class="ab"><div class="prose">${D.about.map((x) => `<p>${x}</p>`).join("")}</div></div>
    ${beyondSection()}
    <section class="tools"><h2>Tools I use</h2>${D.tools.map(([k, v]) => `<div class="trow"><h3>${esc(k)}</h3><p>${v.map((t, i) => `<span class="ti">${esc(t)}${i < v.length - 1 ? '<span class="dot" aria-hidden="true">·</span>' : ""}</span>`).join(" ")}</p></div>`).join("")}</section></article>`;
}

const codeLink = (c, cls) => (c.code && !(c.live && c.live[1] === c.code) ? `<a class="${cls}" href="${c.code}" target="_blank" rel="noopener">View the code on GitHub</a>` : "");
const soon = (c) => (c.soon ? '<span class="soon">Demo coming soon</span>' : "");
// Short project pages (the games) are not case studies, so their links say so.
const readLabel = (c) => (c.short ? "See the project" : "Read case study");
const pageKind = (c) => (c.short ? "project page" : "case study");
// A project's own document (requirements, roadmap), linked from its card and its page.
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const docOf = (c) => { const x = HOME[c.id] && HOME[c.id].doc; return x ? D.docs.find((d) => d.id === x[0]) && x : null; };
const docLink = (c, cls) => { const x = docOf(c); return x ? `<a class="${cls}" href="#${x[0]}">${esc(x[1])}</a>` : ""; };
const card = (c, wide) => `<article class="card${wide ? " wide" : ""}${c.hero ? "" : " noimg"} rv">${c.hero ? `<a class="cimg" href="#${c.id}" aria-label="${esc(c.n)} ${pageKind(c)}">${heroMedia(c.hero)}</a>` : ""}<h3>${esc(c.n)}</h3>${HOME[c.id].when ? `<p class="when">${esc(HOME[c.id].when)}</p>` : ""}<p>${esc(c.one)}</p><p class="acts"><a class="tl" href="#${c.id}">${readLabel(c)}</a>${c.live ? liveLink(c.live, "tl") : ""}${codeLink(c, "tl")}${docLink(c, "tl")}${soon(c)}</p></article>`;
const docCard = (d) => `<article class="doc rv"><h3>${esc(d.kind)} · ${esc(d.about)}</h3>${d.when ? `<p class="when">${esc(d.when)}</p>` : ""}<p>${esc(d.one)}</p><p class="acts"><a class="tl" href="#${d.id}">Read the document</a></p></article>`;
const tile = (it, i) => `<button class="tile rv" type="button" data-di="${i}" aria-label="${esc(it.n)}, ${esc(it.k)}: open larger"><span class="timg"><img src="shots/design/${it.p[0]}-t.webp" alt="" width="${it.wh[0]}" height="${it.wh[1]}" loading="lazy" decoding="async"></span><span class="tn">${esc(it.n)}</span><span class="tk">${esc(it.k)}</span></button>`;
function catBody(id) {
  if (id === "design") return `<p class="dintro">${esc(D.design.intro)}</p><div class="gal">${D.design.items.map(tile).join("")}</div><p class="acts"><a class="tl" href="#design">View the graphic design page</a></p>`;
  if (id === "writing") return `<p class="dintro">Documents I wrote for my projects, my community work and a software engineering class: requirements, architecture, a roadmap, handouts and a workshop plan.</p><div class="docs">${D.docs.map(docCard).join("")}</div>`;
  const cs = D.cases.filter((c) => c.cat === id);
  const grid = cs.length ? `<div class="grid">${cs.map((c) => card(c, cs.length === 1)).join("")}</div>` : "";
  return grid;
}
const INDEX = () => {
  const row = (c) => [c.id, c.n, HOME[c.id].when || "", HOME[c.id].what, HOME[c.id].role, HOME[c.id].now];
  const before = D.cases.filter((c) => c.cat === "product" || c.cat === "fullstack"), after = D.cases.filter((c) => c.cat !== "product" && c.cat !== "fullstack");
  return [...before.map(row), ...after.map(row)];
};
function projectsPage() {
  return `<article class="page pj"><h1 tabindex="-1">Projects</h1>
    <div class="tblw ix"><table><thead><tr><th scope="col">No.</th><th scope="col">Project</th><th scope="col">When</th><th scope="col">What it is</th><th scope="col">My role</th><th scope="col">Where it is now</th></tr></thead>
    <tbody>${INDEX().map(([id, n, d, w, k, st], i) => `<tr><td class="ino">${pad(i + 1)}</td><td class="inm"><a href="#${id}">${esc(n)}</a></td><td class="iwhen">${esc(d)}</td><td>${esc(w)}</td><td>${esc(k)}</td><td>${esc(st)}</td></tr>`).join("")}</tbody></table></div>
    ${D.cats.map(([id, n]) => `<section class="cat c-${id}" id="cat-${id}" aria-labelledby="h-${id}"><h2 id="h-${id}">${esc(n)}</h2>${catBody(id)}</section>`).join("")}</article>`;
}

const slug = (h) => "s-" + h.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toc = (secs) => `<nav class="toc" aria-label="On this page"><p>On this page</p><ol>${secs.map(([h]) => `<li><button type="button" data-sec="${slug(h)}">${esc(h)}</button></li>`).join("")}</ol></nav>`;
const words = (html) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
// Full case studies open in a short version: each section shows its opening and folds the rest.
function fold(html) {
  if (words(html) < 110) return html;
  const box = document.createElement("div"); box.innerHTML = html;
  const kids = [...box.children]; let n = 0, cut = 0;
  while (cut < kids.length && (cut === 0 || n < 45)) { n += words(kids[cut].outerHTML); cut++; }
  const rest = kids.slice(cut).map((k) => k.outerHTML).join("");
  if (cut >= kids.length || words(rest) < 40) return html;
  return kids.slice(0, cut).map((k) => k.outerHTML).join("") +
    `<details class="fold"><summary><span class="sm">Show the rest of this section</span><span class="sl">Show less</span></summary>${rest}</details>`;
}
const sections = (secs, short) => `<div class="body">${toc(secs)}<div class="secs">${secs.map(([h, html]) => `<section class="sec" id="${slug(h)}"><h2>${esc(h)}</h2>${short ? html : fold(html)}</section>`).join("")}</div></div>`;
const mins = (n) => Math.max(1, Math.round(n / 230));
const fullWords = (c) => words(c.secs.map(([, x]) => x).join(" ")) + words((c.glance || []).map(([, x]) => x).join(" "));
const shortWords = (c) => words(c.secs.map(([, x]) => fold(x).replace(/<details class="fold">[\s\S]*<\/details>/, "")).join(" ")) + words((c.glance || []).map(([, x]) => x).join(" "));
const folds = (c) => !c.short && c.secs.some(([, x]) => fold(x) !== x);
const readTime = (c) => !folds(c) ? `${mins(fullWords(c))} minute read` : `${mins(shortWords(c))} minute short version, ${mins(fullWords(c))} minutes in full`;
function casePage(c) {
  const cta = (c.cta || []).map((x, i) => liveLink(x, "btn" + (i ? " o" : ""))).join("");
  const glance = c.glance ? `<div class="glance">${c.glance.map(([h, t]) => `<div><h2>${esc(h)}</h2><p>${esc(t)}</p></div>`).join("")}</div>` : "";
  return `<article class="page case"><header class="chead ${THEME[c.id] || ""}">${back(c.cat)}
    <h1 tabindex="-1">${esc(c.n)}</h1><p class="lead">${esc(c.one)}</p>
    <p class="rtime">${readTime(c)}</p>
    ${cta || c.soon ? `<div class="btns top">${cta}${soon(c)}</div>` : ""}
    ${docOf(c) ? `<p class="rdoc">Related document: <a href="#${docOf(c)[0]}">${esc(cap(D.docs.find((d) => d.id === docOf(c)[0]).n.replace(/^[^:]*:\s*/, "")))}</a></p>` : ""}
    ${c.hero ? `<div class="hero-m">${heroMedia(c.hero)}</div>` : ""}</header>
    ${glance}
    <dl class="facts">${c.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    ${!folds(c) ? "" : `<div class="skim"><p>You are reading the short version. Each section shows its opening.</p><button type="button" class="btn o sm" data-allfold aria-pressed="false">Open every section</button></div>`}
    ${sections(c.secs, c.short)}</article>`;
}
// Graphic design has its own page in the same layout as a case study: one section per piece.
function designPage() {
  const DI = D.design.items;
  const secs = DI.map((x, i) => [x.n, `<p class="dk">${esc(x.k)}</p><div class="dshots${x.p.length > 1 ? " two" : ""}">${x.p.map((f, j) => `<button class="dshot" type="button" data-di="${i}" data-pg="${j}" aria-label="${esc(x.n)}${x.p.length > 1 ? `, page ${j + 1}` : ""}: open larger"><img src="shots/design/${f}.webp" alt="${esc(x.n)}, ${esc(x.k)}" width="${x.wh[0]}" height="${x.wh[1]}" loading="lazy" decoding="async"></button>`).join("")}</div>`]);
  return `<article class="page case"><header class="chead t-design">${back("projects")}
    <h1 tabindex="-1">Graphic design</h1><p class="lead">${esc(D.design.intro)}</p></header>
    ${sections(secs)}</article>`;
}
function docPage(d) {
  const cs = D.cases.find((c) => c.n === d.about);
  return `<article class="page case"><header class="chead ${THEME[d.id] || ""}">${back(d.cat)}
    <h1 tabindex="-1">${esc(d.n)}</h1><p class="lead">${esc(d.one)}</p>${d.when ? `<p class="rtime">${esc(d.when)}</p>` : ""}</header>
    ${sections(d.secs)}
    ${cs ? `<div class="cta"><a class="btn o" href="#${cs.id}">Read the ${esc(d.about)} case study</a></div>` : ""}</article>`;
}
function resumePage() {
  const R = D.resume;
  const ctc = [`<a href="mailto:${esc(P.email)}">${esc(R.contact[0])}</a>`, `<a href="${P.linkedin}" target="_blank" rel="noopener">${esc(R.contact[1])}</a>`, `<a href="${P.github}" target="_blank" rel="noopener">${esc(R.contact[2])}</a>`];
  return `<article class="page rs"><div class="rhead"><div><h1 tabindex="-1">${esc(P.name)}</h1><p class="ctc">${ctc.map((x) => `<span>${x}</span>`).join("")}</p></div>
    <div class="noprint"><a class="btn o" href="${PDF}" target="_blank" rel="noopener" download>Download PDF</a></div></div>
    <section class="sec"><h2>Experience</h2>${R.xp.map(([t, o, loc, d, b]) => `<div class="job"><div class="jh"><h3>${esc(t)}</h3><span class="dt">${esc(d)}</span></div><p class="org">${esc(o)}, ${esc(loc)}</p><ul>${b.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</section>
    <section class="sec"><h2>Projects</h2>${R.proj.map(([n, k, d, t]) => `<div class="job"><div class="jh"><h3>${esc(n)}</h3><span class="dt">${esc(d)}</span></div><p class="org">${esc(k)}</p><p>${esc(t)}</p></div>`).join("")}</section>
    <section class="sec"><h2>Awards</h2>${R.awards.map(([t, o, w, d]) => `<div class="job"><div class="jh"><h3>${esc(t)}</h3><span class="dt">${esc(d)}</span></div><p class="org">${esc(o)}</p><p>${esc(w)}</p></div>`).join("")}</section>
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
      <div class="sent" id="sent" hidden tabindex="-1"><h2>Thank you, your message has been sent.</h2><button class="btn o again" type="button" id="again">Send another message</button></div>`;
  return `<article class="page"><h1 tabindex="-1">Let’s <em>connect</em>.</h1>
    <p class="direct">Email me at <a href="mailto:${esc(P.email)}">${esc(P.email)}</a> or connect on <a href="${P.linkedin}" target="_blank" rel="noopener">LinkedIn</a>. You can also send a message here.</p>
    <div class="cform">${form}</div></article>`;
}

/* ---------- services ---------- */
const NEEDS = ["Logo and brand identity", "Social media and content", "Website or web app", "Product management and design", "Something else"];
const BUDGETS = ["Under $1,000", "$1,000 – $3,000", "$3,000 – $7,500", "$7,500 – $15,000", "$15,000 or more", "Monthly plan", "Not sure yet"];
const SVC = [
  { id: "branding", t: "Logos and brand identity", th: "t-design", d: "Logos, colors and type that make your business look the same everywhere, from your sign to your social posts.", inc: ["Logo and variations", "Colors and type", "Brand guidelines", "Business cards, flyers and print"], price: "Logos from $100, with 3 concepts and 2 rounds of changes. Full brand identities are quoted per project.", time: "1 to 3 weeks", rel: [["design", "Graphic design work"]] },
  { id: "social", t: "Social media management and content", th: "t-trip", d: "Planned, on-brand posts for your accounts, so your business shows up consistently without you doing it all yourself. Choose a monthly plan, then add a content day or content planning when you need them.", plans: [["Essentials", "From $800 a month", "3 posts a week, 1 to 3 hours a week replying to direct messages and hashtag research"], ["Daily", "Price on request", "A post every day, plus everything in Essentials"], ["Content day", "From $1,000", "A full day of photo and video capture, plus editing, so you have content ready to post. Book in advance to leave time for editing."], ["Content planning", "Added to any plan, price on request", "What goes on each platform and in stories, a content calendar and captions"]], time: "Monthly, with a 3-month minimum", rel: [["design", "Social graphics"]] },
  { id: "websites", t: "Websites and web apps", th: "t-prep", d: "Clear, fast sites and web apps that work on every screen and are easy to update. Need something smarter, like an assistant? I can add AI features with clear limits and test them before anyone relies on them.", inc: ["Content structure", "Design and build", "AI features, if you need them", "Launch and handoff"], price: "Quoted per project after a short call", time: "3 to 8 weeks", rel: [["tripmate", "TripMate"], ["interview-prep", "Interview Prep AI assistant"]] },
  { id: "product", t: "Product management and design", th: "t-tw", d: "For founders and teams with an idea or an early product. I take it from discovery to launch, with screens tested as a clickable prototype before anything is built. Available by project or as a part-time product manager or product owner.", inc: ["Discovery and user research", "Requirements and roadmap", "Screen design and clickable prototype", "Usability testing", "Build, testing and launch"], price: "Quoted per project, or hourly for part-time work", time: "8 to 16 weeks, or part time ongoing", rel: [["along", "Along"], ["tradewind", "Tradewind HR"]] },
];
function servicesPage() {
  const band = (x) => `<section class="band words ${x.th}" id="${x.id}"><h2>${esc(x.t)}</h2><div class="bt"><p>${esc(x.d)}</p>
    ${x.plans ? `<div class="plans">${x.plans.map(([n, p, d]) => `<div class="plan"><h3>${esc(n)}</h3><b>${esc(p)}</b><p>${esc(d)}</p></div>`).join("")}</div>` : `<ul class="inc">${x.inc.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`}
    <div class="bmeta">${x.price ? `<div class="bprice"><span>Price</span><b>${esc(x.price)}</b></div>` : ""}<div><span>Typical timeline</span><b>${esc(x.time)}</b></div><div><span>Related work</span><b>${x.rel.filter(([id]) => !HIDE.has(id)).map(([id, n]) => `<a href="#${id}">${esc(n)}</a>`).join(" · ")}</b></div></div></div></section>`;
  const steps = [["A short call", "What you need, who it is for and what a good result looks like."], ["A written proposal", "Scope, timeline and price, agreed before work starts."], ["Design and build", "Regular check-ins so you see progress as it happens."], ["Launch and handoff", "Every file and login is yours, with a walkthrough."]];
  const form = `<form id="pf" novalidate>
      <label>Name<input name="name" autocomplete="name" required></label>
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label class="full">Business or organization<input name="org" autocomplete="organization" required></label>
      <fieldset class="full"><legend>What do you need?</legend><div class="opts">${NEEDS.map((x) => `<label class="ck"><input type="checkbox" name="need" value="${esc(x)}">${esc(x)}</label>`).join("")}</div></fieldset>
      <fieldset class="full"><legend>Budget range</legend><div class="opts">${BUDGETS.map((x, i) => `<label class="ck"><input type="radio" name="budget" value="${esc(x)}"${i === BUDGETS.length - 1 ? " checked" : ""}>${esc(x)}</label>`).join("")}</div></fieldset>
      <label class="full">Message<textarea name="msg" required></textarea></label>
      <label class="hp" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
      <div><button class="btn" type="submit">Send</button></div>
      <p class="note" role="status"></p></form>
    <div class="sent" hidden tabindex="-1"><h2>Thank you, your message has been sent.</h2><button class="btn o again" type="button">Send another message</button></div>`;
  return `<article class="page svc"><header class="shead"><h1 tabindex="-1">From a first logo to a launched <em>product.</em></h1>
    <p class="lead">I work with small businesses, founders and programs. Every project starts with a conversation and a written proposal, so you know the scope, timeline and price before any work begins.</p>
    <div class="btns top"><button class="btn" type="button" data-go="start">Tell me about your project</button></div></header>
    ${SVC.map(band).join("")}
    <section class="process"><h2>How we work <em>together</em></h2><ol class="steps">${steps.map(([t, d], i) => `<li><span class="no">${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("")}</ol></section>
    <section class="start" id="start"><h2>Tell me about your <em>project.</em></h2><div class="cform">${form}</div></section></article>`;
}

/* ---------- home ---------- */
function renderHome() {
  $("#intro").textContent = P.intro;
  const media = (c) => !c.hero ? "" : c.hero.kind === "phones"
    ? `<div class="fan">${c.hero.ids.map((id) => phone(c.hero.app, id)).join("")}</div>`
    : `<div class="wideshot">${browser(c.hero.app, c.hero.ids[0])}</div>`;
  const chapter = (c, i) => {
    const h = HOME[c.id];
    const links = [`<a href="#${c.id}">${readLabel(c)}</a>`, c.live ? liveLink(c.live, "") : "", codeLink(c, ""), h.doc ? `<a href="#${h.doc[0]}">${esc(h.doc[1])}</a>` : "", soon(c)].join("");
    return `<section class="ch ${THEME[c.id]}" id="ch-${c.id}"><div class="chh"><div class="cht"><span class="no" aria-hidden="true">${pad(i + 1)}</span><h2><a href="#${c.id}">${esc(c.n)}</a></h2></div>
      <div class="chb"><p>${esc(h.txt)}</p><p class="meta">${esc(h.about)}</p><p class="lk">${links}</p></div></div>${media(c)}</section>`;
  };
  const design = `<section class="ch t-design" id="ch-design"><div class="chh"><div class="cht"><span class="no" aria-hidden="true">${pad(D.cases.length + 1)}</span><h2><a href="#design">Graphic design</a></h2></div>
    <div class="chb"><p>${esc(D.design.intro)}</p></div></div><div class="gal">${D.design.items.map(tile).join("")}</div></section>`;
  // The main product work gets full chapters; the games and graphic design are compact cards, to keep the page short.
  const FEATURED = 4 - ALL_CASES.slice(0, 4).filter((c) => HIDE.has(c.id)).length;
  const thumb = (c) => c.hero && c.hero.kind === "browser" ? `<span class="mthumb"><img src="shots/${DIR[c.hero.app]}/${c.hero.ids[0]}.webp" alt="" loading="lazy" decoding="async"></span>` : "";
  const mcard = (c, i) => { const h = HOME[c.id];
    const links = [`<a href="#${c.id}">${readLabel(c)}</a>`, c.live ? liveLink(c.live, "") : "", codeLink(c, ""), soon(c)].join("");
    return `<article class="mcard ${THEME[c.id]}">${thumb(c)}<div class="mtx"><span class="no" aria-hidden="true">${pad(i + 1)}</span><h3><a href="#${c.id}">${esc(c.n)}</a></h3><p>${esc(h.txt)}</p><p class="lk">${links}</p></div></article>`; };
  const dcard = `<article class="mcard t-design"><span class="mthumb mstrip">${D.design.items.slice(0, 3).map((it) => `<img src="shots/design/${it.p[0]}-t.webp" alt="" loading="lazy" decoding="async">`).join("")}</span><div class="mtx"><span class="no" aria-hidden="true">${pad(D.cases.length + 1)}</span><h3><a href="#design">Graphic design</a></h3><p>${esc(D.design.intro)}</p><p class="lk"><a href="#design">See the work</a></p></div></article>`;
  const more = `<section class="morep" aria-labelledby="h-more"><h2 id="h-more">More <em>projects</em></h2><p class="msub">Games that teach science, and graphic design.</p>
    <div class="mgrid">${D.cases.slice(FEATURED).map((c, j) => mcard(c, FEATURED + j)).join("")}${dcard}</div></section>`;
  void design;
  $("#chapters").innerHTML = D.cases.slice(0, FEATURED).map(chapter).join("") + more;
  $("#process").innerHTML = `<h2>How I <em>work</em></h2><ol class="steps">${D.process.map(([t, d], i) => `<li><span class="no">${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("")}</ol>`;
  $("#idx").innerHTML = [...D.cases.map((c) => [c.id, c.n]), ["design", "Graphic design"]].map(([id, n], i) => `<li class="${THEME[id]}"><a href="#${id}"><span>${pad(i + 1)}</span>${esc(n)}</a></li>`).join("");
  hydrate($("#home"));
}
renderHome();

/* ---------- visit counts: GoatCounter, free and cookie-free ---------- */
const STATS = "kristashia"; // the GoatCounter site code; empty turns counting off
let counted = "";
function countView() {
  const path = "/" + (location.hash.slice(1) || "");
  if (!STATS || path === counted || !window.goatcounter || !window.goatcounter.count) return;
  counted = path;
  window.goatcounter.count({ path, title: document.title });
}
if (STATS && location.protocol === "https:") {
  const gc = document.createElement("script");
  gc.async = true; gc.src = "https://gc.zgo.at/count.js";
  gc.dataset.goatcounter = `https://${STATS}.goatcounter.com/count`;
  gc.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
  gc.onload = countView;
  document.head.appendChild(gc);
}

/* ---------- engagement: time on each page, how far people scroll and key clicks ----------
   Sent to GoatCounter as events (not page views). Time only counts while the page is on screen. */
const BANDS = [[10, "under 10 seconds"], [30, "10 to 30 seconds"], [60, "30 seconds to 1 minute"], [180, "1 to 3 minutes"], [600, "3 to 10 minutes"], [Infinity, "over 10 minutes"]];
const seen = { key: "", name: "", since: 0, ms: 0, depth: 0 };
function track(name) {
  if (STATS && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true });
}
const pageName = () => document.title.replace(/ – Kristashia Murray$/, "").replace(/^Kristashia Murray – .*/, "Home");
function startView() {
  seen.key = location.hash.slice(1) || "home"; seen.name = pageName();
  seen.ms = 0; seen.depth = 0; seen.since = document.visibilityState === "visible" ? Date.now() : 0;
  measureDepth();
}
function endView() {
  if (!seen.key) return;
  if (seen.since) seen.ms += Date.now() - seen.since;
  const sec = seen.ms / 1000;
  if (sec >= 2) {
    track(`Time on ${seen.name}: ${BANDS.find(([max]) => sec < max)[1]}`);
    if (seen.depth) track(`Scrolled on ${seen.name}: ${seen.depth === 100 ? "to the end" : seen.depth + "%"}`);
  }
  seen.key = ""; seen.since = 0;
}
function measureDepth() {
  const h = document.documentElement.scrollHeight;
  const pct = h <= innerHeight ? 100 : Math.floor(((scrollY + innerHeight) / h) * 100);
  const step = pct >= 98 ? 100 : pct >= 75 ? 75 : pct >= 50 ? 50 : pct >= 25 ? 25 : 0;
  if (step > seen.depth) seen.depth = step;
}
let depthTick = 0;
addEventListener("scroll", () => { if (!depthTick) depthTick = requestAnimationFrame(() => { depthTick = 0; measureDepth(); }); }, { passive: true });
// Leaving the tab or closing it ends the view; coming back starts a new one.
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") endView(); else if (!seen.key) startView(); });
addEventListener("pagehide", endView);
// Key clicks: opening a live app, prototype, code or game, and opening a full case study.
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="http"]');
  if (a && !a.href.startsWith(location.origin)) track(`Opened from ${pageName()}: ${a.textContent.trim().slice(0, 60)}`);
  const af = e.target.closest("[data-allfold]");
  if (af && af.getAttribute("aria-pressed") !== "true") track(`Opened every section: ${pageName()}`);
}, true);

/* ---------- routing ---------- */
// Each menu item is its own page. Category names (#product, #design…) open Projects at that category.
const pages = { about: aboutPage, projects: projectsPage, resume: resumePage, contact: contactPage, services: servicesPage };
D.cats.forEach(([id]) => (pages[id] = projectsPage));
pages.design = designPage;
D.cases.forEach((c) => (pages[c.id] = () => casePage(c)));
D.docs.forEach((d) => (pages[d.id] = () => docPage(d)));
const TITLES = { about: "About", projects: "Projects", resume: "Resume", contact: "Contact", services: "Services", design: "Graphic design" };
const isCat = (h) => h in CAT && h !== "design"; // #design is its own page; other category names open Projects
const view = (h) => (isCat(h) ? "projects" : h);
const section = (h) => {
  if (h === "about" || h === "resume" || h === "contact" || h === "services" || h === "projects" || h in CAT) return h in CAT ? "projects" : h;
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
  document.querySelectorAll("#idx a").forEach((a) => {
    if (a.getAttribute("href").slice(1) === h) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}
// Pages that became sections of another page. Old links still land in the right place.
const ALIAS = { "ai-lab": ["along", "s-testing-the-ai-features"], nda: ["projects", null] };
HIDE.forEach((id) => { ALIAS[id] = ["projects", null]; });
function route() {
  let h = decodeURIComponent(location.hash.slice(1)), anchor = null;
  const prev = seen.key;
  if (ALIAS[h]) { [h, anchor] = ALIAS[h]; history.replaceState(null, "", "#" + h); }
  const home = $("#home"), page = $("#page");
  document.body.dataset.v = pages[h] ? "page" : "home";
  document.body.dataset.r = pages[h] ? view(h) : "home";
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
    const target = isCat(h) ? document.getElementById("cat-" + h) : anchor ? document.getElementById(anchor) : null;
    if (target) target.scrollIntoView({ behavior: same ? "smooth" : "instant" }); else window.scrollTo({ top: 0, behavior: same ? "smooth" : "instant" });
    if (!same) { const t = page.querySelector("h1"); if (t) t.focus({ preventScroll: true }); }
  } else {
    home.hidden = false; page.hidden = true; page.innerHTML = ""; page.dataset.v = "";
    document.title = "Kristashia Murray – Product Manager";
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  setNav(h);
  countView();
  if (prev !== (location.hash.slice(1) || "home")) { if (prev) endView(); startView(); }
  // "Back to top" only on pages long enough to need it
  const tt = $("#toTop"); if (tt) tt.hidden = !pages[h] || document.documentElement.scrollHeight < innerHeight * 1.8;
  side.removeAttribute("data-open"); mb.setAttribute("aria-expanded", "false");
}

/* ---------- events ---------- */
const side = $("#side"), mb = $("#mb");
mb.addEventListener("click", () => { const o = side.hasAttribute("data-open"); if (o) side.removeAttribute("data-open"); else side.setAttribute("data-open", ""); mb.setAttribute("aria-expanded", String(!o)); });
document.addEventListener("click", (e) => {
  const af = e.target.closest("[data-allfold]");
  if (af) { const open = af.getAttribute("aria-pressed") !== "true"; document.querySelectorAll("#page details.fold").forEach((d) => (d.open = open));
    af.setAttribute("aria-pressed", String(open)); af.textContent = open ? "Back to the short version" : "Open every section";
    af.previousElementSibling.textContent = open ? "You are reading the full case study." : "You are reading the short version. Each section shows its opening."; return; }
  const tb = e.target.closest(".toc button");
  if (tb) { const s = document.getElementById(tb.dataset.sec); if (s) s.scrollIntoView({ behavior: "smooth" }); return; }
  if (e.target.closest("#toTop")) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  // Clicking a link to the page that is already open still takes you to its top (or its category).
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); route(); }
});
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (f.id !== "cf" && f.id !== "pf") return;
  e.preventDefault();
  const pf = f.id === "pf", v = (n) => (f.elements[n] ? f.elements[n].value.trim() : ""), note = f.querySelector(".note"), btn = f.querySelector('button[type="submit"]'), label = btn.textContent;
  const needs = pf ? [...f.querySelectorAll('input[name="need"]:checked')].map((x) => x.value) : [];
  const budget = pf ? (f.querySelector('input[name="budget"]:checked') || {}).value || "Not sure yet" : "";
  if (!v("name") || !v("email") || !v("org") || !v("msg") || (!pf && !v("topic"))) { note.textContent = "Please fill in every field."; return; }
  if (pf && !needs.length) { note.textContent = "Please choose what you need."; return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v("email"))) { note.textContent = "Please check the email address."; return; }
  // Project inquiries go to the same Google Form, with the services and budget at the top of the message.
  const data = { name: v("name"), email: v("email"), org: v("org"), topic: pf ? "A project" : v("topic"), msg: pf ? `Services: ${needs.join(", ")}\nBudget: ${budget}\n\n${v("msg")}` : v("msg") };
  const done = () => {
    f.hidden = true; f.reset(); note.textContent = "";
    const s = f.nextElementSibling;
    s.hidden = false; s.focus();
  };
  if (v("website")) { done(); return; } // filled only by spam bots
  btn.disabled = true; btn.textContent = "Sending…"; note.textContent = "";
  try {
    if (!FORM.action) throw new Error("not set up");
    const body = new URLSearchParams();
    for (const k of Object.keys(FORM.fields)) if (FORM.fields[k]) body.append(FORM.fields[k], data[k]);
    await fetch(FORM.action, { method: "POST", mode: "no-cors", body });
    done();
  } catch (x) {
    note.innerHTML = `Your message could not be sent. Please try again, or email me at <a href="mailto:${P.email}">${P.email}</a>.`;
  } finally { btn.disabled = false; btn.textContent = label; }
});
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-go]");
  if (g) { const t = document.getElementById(g.dataset.go); if (t) t.scrollIntoView({ behavior: "smooth" }); return; }
  const a = e.target.closest(".again");
  if (!a) return;
  const s = a.closest(".sent"); s.hidden = true; const f = s.previousElementSibling; f.hidden = false; f.elements.name.focus();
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
  if (t) { opener = t; cur = +t.dataset.di; pg = +(t.dataset.pg || 0); show(); if (lb.showModal) lb.showModal(); else lb.setAttribute("open", ""); return; }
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
