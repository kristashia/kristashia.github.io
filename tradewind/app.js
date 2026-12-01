const R = window.TradewindRules, C = R.COUNTRIES, KEY = "tradewind.v3";
const APP = "Tradewind HR"; /* rename the product here */
const SEEDERS = [], ALERTS = { hr: [], emp: [] }, FORMS = {};
const root = document.getElementById("root"), overlay = document.getElementById("overlay"), tourEl = document.getElementById("tour"), toastsEl = document.getElementById("toasts");

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SYM = {}; Object.values(C).forEach((c) => (SYM[c.currency] = c.symbol));
const fmt = (n, d = 2) => Number(n || 0).toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const money = (n, ccy, d = 2) => (SYM[ccy] || ccy + " ") + fmt(n, d);
const pd = (s) => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const dshort = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dday = (d) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const dlong = (d) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const uid = (p) => p + Math.random().toString(36).slice(2, 8);
const initials = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const fullName = (e) => (e ? e.first + " " + e.last : "Unknown");
const years = (e) => { const s = pd(e.start); return s ? Math.max(0, (today() - s) / (365.25 * 86400000)) : 0; };
const AVC = ["#0b6b57", "#22609f", "#8a4fb3", "#b93a28", "#a26a12", "#2b7d6a", "#5a6f9a", "#9b3f6b"];
const avc = (s) => AVC[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVC.length];
const av = (name, cls = "") => `<span class="avatar ${cls}" style="background:${avc(name)}" aria-hidden="true">${esc(initials(name))}</span>`;
const hm = (d) => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
const toMin = (s) => { const [h, m] = String(s || "0:0").split(":").map(Number); return h * 60 + m; };
const dur = (m) => { m = Math.max(0, Math.round(m)); return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m"; };
const hrs = (m) => (m / 60).toFixed(m % 60 ? 2 : 0).replace(/\.?0+$/, "") + " h";
const ago = (s) => { const d = daysBetween(pd(s.slice(0, 10)), today()); return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? d + " days ago" : dshort(pd(s.slice(0, 10))); };
function weekdays(from, to) { let n = 0; const d = pd(from), e = pd(to); if (!d || !e || e < d) return 0; for (let x = new Date(d); x <= e; x.setDate(x.getDate() + 1)) { const w = x.getDay(); if (w && w !== 6) n++; } return n; }

const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  users: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/>',
  pay: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>',
  cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  shield: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/>',
  chart: '<path d="M3 3v18h18M8 16v-5M13 16V8M18 16v-9"/>',
  term: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 9l4 3-4 3M12 15h6"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12l5 5L20 7"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  alert: '<path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3"/>',
  mega: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3 3 0 0 1 0 6M18 6a7 7 0 0 1 0 12"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  userplus: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/>',
  heart: '<path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
  pin: '<path d="M12 17v5M8 3h8l-1 6 3 3H6l3-3z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  wave: '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'
};
const ic = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;
const LOGO = `<svg class="mark" width="30" height="22" viewBox="0 0 30 22" aria-hidden="true"><path d="M2 8c4-4 8-4 13 0s9 4 13 0" stroke="currentColor" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M2 16c4-4 8-4 13 0s9 4 13 0" stroke="currentColor" stroke-width="2.8" fill="none" stroke-linecap="round" opacity=".55"/></svg>`;

/* ---------- state ---------- */
let st = null;
const ui = { modal: null, runId: null, tab: {}, f: { q: "", country: "", dept: "", status: "active" }, term: [], hist: [], hi: -1, pal: { q: "", sel: 0 }, tour: -1, onb: 0, draft: null, monthOff: 0, rptCcy: "", lib: "JM", libPay: "", helpQ: "", chan: "all", jobId: null, careerC: "", notifs: false, drawer: false, tsView: "pending" };
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage unavailable */ } }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.v === 3) return s; } catch (e) { /* ignore */ } return null; }
const emp = (id) => st.employees.find((e) => e.id === id);
const active = () => st.employees.filter((e) => e.status === "active");
const homeCcy = () => C[st.company.country].currency;
const actorId = () => st.me;
const nameOf = (id) => (id === "hr" ? "People team" : fullName(emp(id)));
function roleName() { return fullName(emp(actorId())) + (st.role === "hr" ? " (HR)" : "") + (st.proxy ? " — viewed by " + fullName(emp(st.proxy)) : ""); }
function log(what) { st.audit.unshift({ t: new Date().toISOString(), who: roleName(), what }); st.audit = st.audit.slice(0, 250); }

function blank() {
  return { v: 3, onboarded: false, toured: false, consoleUsed: false, visitedCompliance: false, visitedCareers: false, dismissedChecklist: false, role: "hr", me: null, proxy: null,
    company: { name: "", contact: "", country: "JM", industry: "", size: "", frequency: "monthly", payDay: 25, anchor: "2026-01-09", healthPremium: 0 },
    employees: [], runs: [], leave: [], filed: {}, invites: [], audit: [], punches: [], clock: {}, ts: {}, tsPaid: {}, jobs: [], cands: [], onboard: [], goals: [], reviews: { cycle: "", due: "", emp: {} }, meetings: [], posts: [],
    inbox: [], outbox: [], shifts: [], expenses: [], plans: [], enroll: [], docs: [], courses: [], learn: {}, surveys: [], bands: [], holidays: [], sites: [], raises: {}, benefitsWindow: null,
    compCycle: { name: (new Date().getFullYear() + 1) + " merit review", budgetPct: 3, effective: (new Date().getFullYear() + 1) + "-01-01", status: "planning" } };
}

const STAGES = ["Applied", "Screening", "Interview", "Offer", "Hired"];
function taskList(country) {
  const ids = C[country].ids;
  return [["Send offer letter and contract", "HR"], ["Collect " + ids[0] + (ids[1] ? " and " + ids[1] : ""), "HR"], ["Add to payroll and set pay", "HR"], ["Set up email and system accounts", "IT"], ["Prepare laptop or phone", "IT"], ["Plan the first-week schedule", "Manager"], ["Assign a buddy", "Manager"], ["Sign the contract", "New hire"], ["Submit bank details for pay", "New hire"], ["Read and accept company policies", "New hire"]].map(([t, o]) => ({ id: uid("k"), t, owner: o, done: false }));
}

function seedDemo(role) {
  const s = blank(); s.onboarded = true; s.demo = true; s.role = role || "hr";
  Object.assign(s.company, { name: "Sea Grape Hospitality Group", contact: "Tanisha", country: "JM", industry: "Hospitality and tourism", size: "11–50", payDay: 25, healthPremium: 380 });
  const E = (id, first, last, title, dept, country, salary, start, taxId, nisId, extra) => Object.assign({ id, first, last, title, dept, country, salary, start, taxId, nisId, email: (first + "." + last).toLowerCase().replace(/[^a-z.]/g, "") + "@seagrape.example", pensionPct: 0, hoursPerWeek: 40, status: "active", manager: "" }, extra || {});
  s.employees = [
    E("e1", "Tanisha", "Campbell", "People and Culture Lead", "People", "JM", 420000, "2019-03-04", "112-408-331", "B204417", { pensionPct: 5, manager: "e2", access: "hr" }),
    E("e2", "Andre", "Williams", "Finance Manager", "Finance", "JM", 520000, "2016-08-15", "104-552-908", "A881203", { pensionPct: 5, access: "hr" }),
    E("e3", "Kimone", "Brown", "Front Desk Supervisor", "Operations", "JM", 165000, "2021-06-01", "118-230-774", "C330981", { manager: "e2" }),
    E("e4", "Rohan", "Clarke", "Line Cook", "Kitchen", "JM", 97070, "2024-02-12", "121-907-115", "D118842", { manager: "e10", payType: "hourly", rate: 560, otEligible: true }),
    E("e5", "Shanice", "Thompson", "Guest Experience Agent", "Operations", "JM", 130000, "2025-09-01", "125-331-602", "D402276", { manager: "e3", payType: "hourly", rate: 750, otEligible: true }),
    E("e6", "Marcus", "Reid", "Maintenance Technician", "Facilities", "JM", 70000, "2026-07-20", "127-662-019", "", { manager: "e3", otEligible: true }),
    E("e7", "Kavita", "Ramdass", "Sales Manager", "Sales", "TT", 18500, "2020-01-06", "BIR 430217", "NIS 6623108", { manager: "e2" }),
    E("e8", "Darius", "Joseph", "Reservations Agent", "Operations", "TT", 8320, "2023-04-17", "BIR 518840", "NIS 7720456", { manager: "e3", payType: "hourly", rate: 48, otEligible: true }),
    E("e9", "Aaliyah", "Greaves", "Events Coordinator", "Sales", "BB", 5200, "2022-10-03", "TIN 8812045", "NIS 220913", { manager: "e7" }),
    E("e10", "Jamal", "Cumberbatch", "Head Chef", "Kitchen", "BB", 6400, "2018-05-14", "TIN 7730118", "NIS 180552", { manager: "e2" }),
    E("e11", "Natalie", "Joseph", "Spa Therapist", "Wellness", "LC", 3600, "2024-11-11", "TIN 300982", "NIC 552019", { manager: "e1" }),
    E("e12", "Devon", "Persaud", "IT Support Specialist", "IT", "GY", 310000, "2023-01-09", "TIN 10228871", "NIS 4410998", { manager: "e2" })
  ];
  s.me = null; st = s;
  const T0 = today(), D = (n) => iso(addDays(T0, n)), TS = (n, h = 9) => { const d = addDays(T0, n); d.setHours(h); return d.toISOString(); };
  s.leave = [
    { id: "l1", empId: "e5", type: "vacation", from: "2026-12-21", to: "2026-12-24", status: "pending", note: "Family visit in Montego Bay" },
    { id: "l2", empId: "e8", type: "sick", from: "2026-11-23", to: "2026-11-24", status: "approved", note: "" },
    { id: "l3", empId: "e9", type: "vacation", from: "2027-01-05", to: "2027-01-08", status: "pending", note: "" },
    { id: "l4", empId: "e3", type: "vacation", from: "2026-10-12", to: "2026-10-16", status: "approved", note: "" },
    { id: "l5", empId: "e5", type: "vacation", from: "2026-06-15", to: "2026-06-17", status: "approved", note: "" }
  ];
  // time clock: two weeks of punches for a few people
  const ws = weekStart(T0), prev = addDays(ws, -7);
  ["e5", "e4", "e8", "e3"].forEach((id, k) => { for (let d = addDays(prev, 0); d < T0; d = addDays(d, 1)) { const w = d.getDay(); if (!w || w === 6) continue; s.punches.push({ id: uid("p"), empId: id, date: iso(d), in: ["08:00", "07:00", "08:30", "07:45"][k], out: ["16:30", "15:45", d.getDay() === 5 ? "18:30" : "17:00", "16:15"][k], breakMin: 30 }); } });
  s.ts = { ["e5|" + iso(prev)]: "approved", ["e3|" + iso(prev)]: "approved", ["e4|" + iso(prev)]: "submitted", ["e8|" + iso(prev)]: "submitted" };
  // recruiting
  s.jobs = [
    { id: "j1", title: "Front Desk Agent", dept: "Operations", country: "JM", city: "Kingston", type: "Full-time", openings: 2, range: "J$110,000–130,000 a month", status: "open", internal: true, external: true, posted: D(-12), manager: "e3", desc: "Welcome guests, manage check-ins and keep the lobby running smoothly. Shift work including weekends. Hospitality experience preferred." },
    { id: "j2", title: "Revenue Analyst", dept: "Finance", country: "JM", city: "Kingston (hybrid)", type: "Full-time", openings: 1, range: "J$280,000–340,000 a month", status: "open", internal: true, external: true, posted: D(-20), manager: "e2", desc: "Own pricing and occupancy reports across our properties. Strong Excel or SQL skills; hotel revenue experience a plus." },
    { id: "j3", title: "Sous Chef", dept: "Kitchen", country: "BB", city: "Bridgetown", type: "Full-time", openings: 1, range: "Bds$4,800–5,600 a month", status: "open", internal: true, external: true, posted: D(-8), manager: "e10", desc: "Run the line with our Head Chef, train cooks and lead the Sunday brunch service." },
    { id: "j4", title: "Sales Executive", dept: "Sales", country: "TT", city: "Port of Spain", type: "Full-time", openings: 1, range: "TT$9,000–12,000 a month plus commission", status: "open", internal: true, external: true, posted: D(-30), manager: "e7", desc: "Win corporate and events business across Trinidad. Driver's licence required." },
    { id: "j5", title: "IT Support Lead", dept: "IT", country: "GY", city: "Georgetown", type: "Full-time", openings: 1, range: "G$380,000–450,000 a month", status: "draft", internal: true, external: false, posted: "", manager: "e12", desc: "Lead IT support for our Guyana office and remote properties." }
  ];
  const CD = (id, jobId, name, source, stage, rating, days, extra) => Object.assign({ id, jobId, name, email: name.toLowerCase().replace(/[^a-z]+/g, ".") + "@mail.example", source, stage, rating, applied: D(-days), notes: "" }, extra || {});
  s.cands = [
    CD("c1", "j1", "Jordan Bailey", "Referral", "Hired", 5, 11, { notes: "Referred by Kimone. Strong service background." }),
    CD("c2", "j1", "Tamara Edwards", "Careers site", "Offer", 4, 10), CD("c3", "j1", "Omar Grant", "Job fair", "Interview", 3, 9),
    CD("c4", "j1", "Sasha-Kay Lewis", "LinkedIn", "Screening", 4, 6), CD("c5", "j1", "Ricardo Henry", "Careers site", "Applied", 0, 2),
    CD("c6", "j1", "Ava Morrison", "Careers site", "Rejected", 2, 12),
    CD("c7", "j2", "Kimone Brown", "Internal", "Interview", 4, 15, { internalEmp: "e3" }), CD("c8", "j2", "Nathaniel Ellis", "LinkedIn", "Screening", 3, 14), CD("c9", "j2", "Priya Singh", "Referral", "Applied", 0, 3),
    CD("c10", "j3", "Rohan Clarke", "Internal", "Screening", 4, 5, { internalEmp: "e4" }), CD("c11", "j3", "Kemar Alleyne", "Careers site", "Interview", 4, 7),
    CD("c12", "j4", "Anika Mohammed", "LinkedIn", "Offer", 5, 25), CD("c13", "j4", "Brandon Ali", "Job fair", "Interview", 3, 20), CD("c14", "j4", "Celeste Pierre", "Careers site", "Applied", 0, 1)
  ];
  const o1 = { id: "o1", name: "Jordan Bailey", title: "Front Desk Agent", dept: "Operations", country: "JM", start: D(7), salary: 115000, manager: "e3", candId: "c1", status: "active", tasks: taskList("JM") };
  o1.tasks.forEach((t, i) => (t.done = [0, 1, 3, 5, 7].includes(i)));
  const o2 = { id: "o2", name: "Renée Charles", title: "Events Assistant", dept: "Sales", country: "BB", start: D(14), salary: 3800, manager: "e9", status: "active", tasks: taskList("BB") };
  o2.tasks.forEach((t, i) => (t.done = [0].includes(i)));
  s.onboard = [o1, o2];
  s.goals = [
    { id: "g1", empId: "e5", title: "Raise our guest satisfaction score from 4.4 to 4.7", progress: 60, due: "2026-12-31", updates: [{ date: D(-9), text: "October survey came in at 4.6. Working on faster late check-ins." }] },
    { id: "g2", empId: "e5", title: "Complete the Front Office Operations certificate", progress: 35, due: "2027-03-31", updates: [] },
    { id: "g3", empId: "e5", title: "Lead two new-hire orientations", progress: 50, due: "2027-01-31", updates: [{ date: D(-20), text: "Led the first one for the November intake." }] }
  ];
  s.reviews = { cycle: "2026 year-end review", due: D(15), emp: {} };
  s.meetings = [
    { id: "m1", title: "Front desk daily huddle", date: D(0), time: "09:30", dur: 15, who: ["e3", "e5", "e8"], where: "Lobby office", by: "e3" },
    { id: "m2", title: "1:1 with Kimone", date: D(0), time: "15:00", dur: 30, who: ["e3", "e5"], where: "Kimone's office", by: "e3" },
    { id: "m3", title: "Guest experience workshop", date: D(1), time: "11:00", dur: 90, who: ["e5", "e3", "e1", "e8"], where: "Training room", by: "e1" },
    { id: "m4", title: "Interview: Omar Grant (Front Desk Agent)", date: D(1), time: "10:00", dur: 45, who: ["e1", "e3"], where: "Video call", by: "e1", candId: "c3" },
    { id: "m5", title: "Town hall: our 2027 plans", date: D(2), time: "16:00", dur: 60, who: ["all"], where: "Video call and pool deck", by: "e2" },
    { id: "m6", title: "Interview: Kemar Alleyne (Sous Chef)", date: D(3), time: "14:00", dur: 45, who: ["e1", "e10"], where: "Video call", by: "e1", candId: "c11" },
    { id: "m7", title: "Year-end review check-in", date: D(6), time: "10:00", dur: 30, who: ["e5", "e1"], where: "HR office", by: "e1" }
  ];
  s.posts = [
    { id: "p1", chan: "Announcements", by: "e1", title: "December pay day and timesheets", body: "December payroll goes out on Friday 25 December. Please submit your timesheets by Friday 18 December so everyone is paid on time.", at: TS(-1), pinned: true, likes: ["e3", "e4", "e8"], comments: [] },
    { id: "p2", chan: "Events", by: "e1", title: "Staff Christmas lime — 19 December", body: "Pool deck, Kingston, from 6 pm. Families welcome. Tell us about any dietary needs in the comments.", at: TS(-3), likes: ["e3", "e5", "e4", "e6"], comments: [{ by: "e4", text: "Count me in! Bringing my sorrel.", at: TS(-2) }, { by: "e8", text: "Wish I could fly over for this one.", at: TS(-2, 14) }] },
    { id: "p3", chan: "Kudos", by: "e3", about: "e4", body: "Shout-out to Rohan for covering the Sunday brunch rush when we were two cooks short. Guests noticed!", at: TS(-2), likes: ["e1", "e5", "e10", "e2", "e6"], comments: [] },
    { id: "p4", chan: "Announcements", by: "e1", title: "2027 health plan enrolment closes 12 December", body: "Review your options in the benefits pack emailed last week. Questions? Book time with the People team.", at: TS(-6), likes: ["e7"], comments: [] },
    { id: "p5", chan: "Social", by: "e9", body: "Beach clean-up at Brandons, Barbados — Saturday 8 am. Gloves and bags provided. Who's in?", at: TS(-4), likes: ["e10", "e11"], comments: [] },
    { id: "p6", chan: "Kudos", by: "e1", about: "e5", body: "Thank you Shanice for the 5-star review from the Morales family — they named you personally.", at: TS(-5), likes: ["e3", "e2", "e8", "e4"], comments: [{ by: "e5", text: "That made my week, thank you!", at: TS(-5, 15) }] }
  ];
  s.audit = [
    { t: TS(-1, 10), who: "Tanisha Campbell (HR)", what: "Posted: December pay day and timesheets" },
    { t: TS(-3, 11), who: "Tanisha Campbell (HR)", what: "Moved Jordan Bailey to Hired for Front Desk Agent" },
    { t: "2026-11-25T14:10:00", who: "Andre Williams (HR)", what: "Marked November 2026 payroll as paid" },
    { t: "2026-11-20T16:05:00", who: "Tanisha Campbell (HR)", what: "Approved November 2026 payroll" },
    { t: "2026-11-12T11:40:00", who: "Andre Williams (HR)", what: "Marked S01 for October 2026 as filed" }
  ];
  s.employees.forEach((e) => { e.payType = e.payType || "salary"; e.access = e.access || "employee"; if (e.otEligible == null) e.otEligible = false; e.payHistory = e.payHistory || []; });
  SEEDERS.forEach((f) => f(s, D, TS));
  ["2026-10-25", "2026-11-25"].forEach((d) => { const r = makeRun(d, { assume: true }); r.status = "paid"; r.paidAt = d; r.preparedBy = "e1"; r.approvedBy = "e2"; s.runs.push(r); });
  ["JM", "TT", "BB", "GY", "LC"].forEach((c) => R.filingsFor(c, new Date(2026, 10, 1), 1).forEach((f) => (s.filed[fkey(f)] = "2026-11-12")));
  return s;
}

/* ---------- payroll ---------- */
function payDates(fromDate, count) {
  const out = [], f = st.company.frequency;
  if (f === "monthly") { for (let i = 0; out.length < count && i < 60; i++) { const y = fromDate.getFullYear(), m = fromDate.getMonth() + i, last = new Date(y, m + 1, 0).getDate(); const d = new Date(y, m, Math.min(st.company.payDay || 25, last)); if (d >= fromDate) out.push(d); } }
  else { const step = f === "weekly" ? 7 : 14; let d = pd(st.company.anchor || "2026-01-09"); while (d < fromDate) d = addDays(d, step); while (out.length < count) { out.push(d); d = addDays(d, step); } }
  return out;
}
function nextRunDate() { const done = st.runs.map((r) => pd(r.payDate)).sort((a, b) => b - a)[0]; return payDates(done ? addDays(done, 1) : today(), 1)[0]; }
function periodLabel(dateStr, freq) { const d = pd(dateStr); return (freq || st.company.frequency) === "monthly" ? d.toLocaleString("en", { month: "long", year: "numeric" }) : "Pay date " + dshort(d); }
function makeRun(dateStr, opts) { const run = { id: uid("r"), payDate: dateStr, frequency: st.company.frequency, status: "draft", created: new Date().toISOString(), preparedBy: st.me, lines: [] }; run.lines = active().map((e) => payLine(e, run, opts || {})); return run; }
function totals(lines) { const g = {}; lines.forEach((l) => { const c = l.slip.currency; g[c] = g[c] || { ccy: c, n: 0, gross: 0, ee: 0, net: 0, er: 0, cost: 0 }; const t = g[c]; t.n++; t.gross += l.slip.gross; t.ee += l.slip.eeTotal; t.net += l.slip.net; t.er += l.slip.erTotal; t.cost += l.slip.cost; }); return Object.values(g).sort((a, b) => (a.ccy === homeCcy() ? -1 : b.ccy === homeCcy() ? 1 : b.n - a.n)); }
const preview = () => totals(active().map((e) => ({ slip: estSlip(e) })));
const draftRun = () => st.runs.find((r) => r.status !== "paid");
const stdWeek = (code) => (R.OT[code] || R.OT.JM).std;
function estSlip(e) { const p = R.PERIODS[st.company.frequency] || 12; return e.payType === "hourly" ? R.payslip(e, st.company.frequency, st.company, { gross: (e.rate || 0) * stdWeek(e.country) * 52 / p, earn: [{ label: "Estimated " + Math.round(stdWeek(e.country) * 52 / p) + " hours at " + money(e.rate, C[e.country].currency), amount: (e.rate || 0) * stdWeek(e.country) * 52 / p }] }) : R.payslip(e, st.company.frequency, st.company); }
const payLabel = (e) => e.payType === "hourly" ? money(e.rate, C[e.country].currency) + " an hour" : money(e.salary, C[e.country].currency, 0) + " a month";
const ytd = (empId) => { const y = today().getFullYear(), t = { gross: 0, ee: 0, net: 0 }; st.runs.filter((r) => r.status === "paid" && pd(r.payDate).getFullYear() === y).forEach((r) => r.lines.filter((l) => l.empId === empId).forEach((l) => { t.gross += l.slip.gross; t.ee += l.slip.eeTotal; t.net += l.slip.net; })); return t; };

/* ---------- compliance ---------- */
const fkey = (f) => f.country + "|" + f.name + "|" + iso(f.due);
const inUse = () => [...new Set([st.company.country, ...active().map((e) => e.country)])];
function filings(months = 3) { const t = today(); return inUse().flatMap((c) => R.filingsFor(c, new Date(t.getFullYear(), t.getMonth(), 1), months + 1)).map((f) => { const k = fkey(f), left = daysBetween(t, f.due); return Object.assign(f, { key: k, filed: st.filed[k] || null, left, weekend: [0, 6].includes(f.due.getDay()) }); }).sort((a, b) => a.due - b.due); }
function fstatus(f) { if (f.filed) return '<span class="tag ok">Filed</span>'; if (f.left < 0) return '<span class="tag bad">Overdue ' + -f.left + " d</span>"; if (f.left <= 7) return '<span class="tag warn">Due in ' + f.left + " d</span>"; return '<span class="tag">In ' + f.left + " days</span>"; }

/* ---------- leave ---------- */
function balance(e) {
  const c = C[e.country], y = today().getFullYear(), mine = st.leave.filter((l) => l.empId === e.id && pd(l.from).getFullYear() === y);
  const used = (type, status) => mine.filter((l) => l.type === type && l.status === status).reduce((s, l) => s + weekdays(l.from, l.to), 0);
  const ent = c.leave.vacation(years(e));
  return { ent, used: used("vacation", "approved"), pending: used("vacation", "pending"), left: ent - used("vacation", "approved"), sickEnt: c.leave.sick, sickUsed: used("sick", "approved"), maternity: c.leave.maternity };
}

/* ---------- time clock ---------- */
const weekStart = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const w = (x.getDay() + 6) % 7; return addDays(x, -w); };
const pMin = (p) => { let m = toMin(p.out) - toMin(p.in); if (m < 0) m += 1440; return Math.max(0, m - (Number(p.breakMin) || 0)); };
const punchesIn = (id, ws) => { const a = iso(ws), b = iso(addDays(ws, 7)); return st.punches.filter((p) => p.empId === id && p.date >= a && p.date < b).sort((x, y) => (x.date + x.in).localeCompare(y.date + y.in)); };
const weekMin = (id, ws) => punchesIn(id, ws).reduce((s, p) => s + pMin(p), 0);
const tsKey = (id, ws) => id + "|" + iso(ws);
function elapsed(id) { const c = st.clock[id]; if (!c) return 0; const now = Date.now(); let m = (now - Date.parse(c.start)) / 60000 - (c.breakMin || 0); if (c.breakStart) m -= (now - Date.parse(c.breakStart)) / 60000; return Math.max(0, m); }
function tsTag(s) { return s === "approved" ? '<span class="tag ok">Approved</span>' : s === "submitted" ? '<span class="tag info">Submitted</span>' : s === "returned" ? '<span class="tag bad">Returned</span>' : '<span class="tag">Not submitted</span>'; }

/* ---------- recruiting + onboarding ---------- */
const job = (id) => st.jobs.find((j) => j.id === id);
const cand = (id) => st.cands.find((c) => c.id === id);
const activeCands = () => st.cands.filter((c) => !["Hired", "Rejected"].includes(c.stage) && job(c.jobId) && job(c.jobId).status === "open");
const stageCount = (list) => STAGES.map((s) => list.filter((c) => c.stage === s).length);
// Funnel view: how many candidates reached each stage (their current stage or a later one).
const reachedCount = (list) => STAGES.map((s, i) => list.filter((c) => STAGES.indexOf(c.stage) >= i).length);
const onbPct = (o) => Math.round(o.tasks.filter((t) => t.done).length / Math.max(1, o.tasks.length) * 100);
const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);

/* ---------- alerts + checklists ---------- */
function hrAlerts() {
  const a = [];
  active().forEach((e) => { const c = C[e.country];
    if (R.belowMinimum(e)) a.push({ lvl: "bad", t: fullName(e) + "'s pay is below " + c.name + "'s minimum wage.", act: "edit-emp", id: e.id, btn: "Fix pay" });
    if (!e.taxId) a.push({ lvl: "warn", t: "Missing " + c.ids[0] + " for " + fullName(e) + ".", act: "edit-emp", id: e.id, btn: "Add" });
    if (c.ids[1] && !e.nisId) a.push({ lvl: "warn", t: "Missing " + c.ids[1] + " for " + fullName(e) + ".", act: "edit-emp", id: e.id, btn: "Add" }); });
  const tsp = Object.values(st.ts).filter((x) => x === "submitted").length; if (tsp) a.push({ lvl: "info", t: tsp + " timesheet" + (tsp > 1 ? "s" : "") + " waiting for approval.", act: "go", id: "timesheets", btn: "Review" });
  const pend = st.leave.filter((l) => l.status === "pending").length; if (pend) a.push({ lvl: "info", t: pend + " time-off request" + (pend > 1 ? "s" : "") + " waiting for a decision.", act: "go", id: "time-off", btn: "Review" });
  const offers = st.cands.filter((c) => c.stage === "Offer").length; if (offers) a.push({ lvl: "pri", t: offers + " candidate" + (offers > 1 ? "s have" : " has") + " an offer out. Follow up or mark as hired.", act: "go", id: "recruiting", btn: "Open" });
  st.onboard.filter((o) => o.status === "active" && daysBetween(today(), pd(o.start)) <= 7 && onbPct(o) < 100).forEach((o) => a.push({ lvl: "warn", t: o.name + " starts " + dday(pd(o.start)) + " — onboarding is " + onbPct(o) + "% done.", act: "onb-open", id: o.id, btn: "Open" }));
  const dr = draftRun(); if (dr) a.push({ lvl: "warn", t: periodLabel(dr.payDate, dr.frequency) + " payroll is " + (dr.status === "draft" ? "waiting for approval." : "approved — mark as paid when the transfer goes out."), act: "open-run", id: dr.id, btn: "Open" });
  filings(1).filter((f) => !f.filed && f.left <= 7).forEach((f) => a.push({ lvl: f.left < 0 ? "bad" : "warn", t: f.name + " (" + C[f.country].name + ") " + (f.left < 0 ? "was due " : "is due ") + dshort(f.due) + ".", act: "go", id: "compliance", btn: "View" }));
  ALERTS.hr.forEach((f) => f(a));
  return a;
}
function empAlerts() {
  const a = [], id = st.me; if (!id) return a;
  const prev = addDays(weekStart(today()), -7), sPrev = st.ts[tsKey(id, prev)];
  if (punchesIn(id, prev).length && !["submitted", "approved"].includes(sPrev)) a.push({ lvl: "warn", t: "Submit your timesheet for the week of " + dday(prev) + ".", act: "go", id: "clock", btn: "Open" });
  if (st.reviews && st.reviews.cycle && (!st.reviews.emp[id] || !st.reviews.emp[id].self || st.reviews.emp[id].self.status !== "submitted")) a.push({ lvl: "pri", t: "Your " + st.reviews.cycle + " self-assessment is due " + dday(pd(st.reviews.due)) + ".", act: "go", id: "goals", btn: "Start" });
  st.leave.filter((l) => l.empId === id && l.status !== "pending" && l.decidedAt && daysBetween(pd(l.decidedAt), today()) <= 7).forEach((l) => a.push({ lvl: l.status === "approved" ? "pri" : "bad", t: "Your " + l.type + " request for " + dday(pd(l.from)) + " was " + l.status + ".", act: "go", id: "my-time-off", btn: "View" }));
  const ann = st.posts.filter((p) => p.chan === "Announcements" && daysBetween(pd(p.at.slice(0, 10)), today()) <= 7)[0]; if (ann) a.push({ lvl: "info", t: "New announcement: " + (ann.title || ann.body.slice(0, 60)), act: "go", id: "community", btn: "Read" });
  ALERTS.emp.forEach((f) => f(a));
  return a;
}
function hrChecklist() {
  return [{ t: "Add your company details", d: !!st.company.name, act: "go", id: "company-settings" }, { t: "Add at least 3 employees", d: st.employees.length >= 3, act: "add-emp" }, { t: "Post your first job", d: st.jobs.length > 0, act: "new-job" }, { t: "Start onboarding a new hire", d: st.onboard.length > 0, act: "new-hire" }, { t: "Preview a payroll run", d: st.runs.length > 0, act: "start-run" }, { t: "Review your filing calendar", d: !!st.visitedCompliance, act: "go", id: "compliance" }, { t: "Post an announcement", d: st.posts.some((p) => p.chan === "Announcements"), act: "go", id: "community" }, { t: "Take the tour", d: !!st.toured, act: "tour" }];
}
function empChecklist() {
  const id = st.me;
  return [{ t: "Clock in for the first time", d: st.punches.some((p) => p.empId === id) || !!st.clock[id], act: "go", id: "clock" }, { t: "Check your time-off balance", d: !!st.seenLeave, act: "go", id: "my-time-off" }, { t: "Set a goal", d: st.goals.some((g) => g.empId === id), act: "new-goal" }, { t: "Say hello in the community", d: st.posts.some((p) => p.by === id || p.likes.includes(id) || p.comments.some((c) => c.by === id)), act: "go", id: "community" }, { t: "Browse open roles", d: !!st.visitedCareers, act: "go", id: "careers" }, { t: "Take the tour", d: !!st.toured, act: "tour" }];
}

/* ---------- navigation ---------- */
const NAV = {
  employee: [["Me", [["home", "Home", "home"], ["clock", "Time clock", "clock"], ["my-schedule", "My schedule", "cal"], ["my-time-off", "Time off", "cal"], ["my-pay", "Pay", "pay"], ["my-expenses", "Expenses", "pay"], ["my-benefits", "Benefits", "heart"], ["my-documents", "Documents", "shield"], ["meetings", "Meetings", "video"]]], ["Growth", [["goals", "Goals and reviews", "target"], ["my-learning", "Learning", "spark"]]], ["Company", [["community", "Community", "mega"], ["careers", "Careers", "brief"], ["directory", "Directory", "users"], ["org-chart", "Org chart", "users"], ["my-surveys", "Surveys", "chat"]]], ["Support", [["my-profile", "My profile", "user"], ["help", "Help", "help"]]]],
  team: [["My team", [["team", "Team", "users"], ["approvals", "Approvals", "check"], ["schedule", "Team schedule", "cal"], ["team-reviews", "Team reviews", "target"]]]],
  hr: [["Overview", [["dashboard", "Dashboard", "home"]]], ["Talent", [["recruiting", "Recruiting", "brief"], ["onboarding", "Onboarding", "userplus"], ["people", "People", "users"], ["org-chart", "Org chart", "users"]]], ["Pay and time", [["payroll", "Payroll", "pay"], ["timesheets", "Timesheets", "clock"], ["schedule", "Schedule", "cal"], ["time-off", "Time off", "cal"], ["expenses", "Expenses", "pay"]]], ["Benefits and rewards", [["benefits", "Benefits", "heart"], ["compensation", "Compensation", "chart"]]], ["Performance and growth", [["performance", "Performance", "target"], ["learning", "Learning", "spark"], ["surveys", "Surveys", "chat"]]], ["Compliance", [["compliance", "Filings and rules", "shield"], ["documents", "Documents", "shield"], ["reports", "Reports", "chart"]]], ["Company", [["community", "Community", "mega"]]], ["Admin", [["console", "Admin console", "term"], ["email-log", "Email log", "mega"], ["company-settings", "Company settings", "sliders"], ["help", "Help", "help"]]]]
};
const isManager = (id) => !!id && st.employees.some((e) => e.manager === id && e.status === "active");
const isHR = (id) => { const e = emp(id); return !!e && e.access === "hr"; };
const reports = (id) => active().filter((e) => e.manager === id);
const navGroups = () => (st.role === "hr" ? NAV.hr : NAV.employee.concat(isManager(st.me) ? NAV.team : []));
const NAVCOUNT = {};
const flat = () => navGroups().flatMap((g) => g[1]);
const route = () => { const h = (location.hash || "").slice(1), ok = flat().map((n) => n[0]); return ok.includes(h) ? h : ok[0]; };
const go = (r) => { ui.drawer = false; ui.notifs = false; if (location.hash.slice(1) === r) render(); else location.hash = r; };
function navCount(id) {
  if (NAVCOUNT[id]) return NAVCOUNT[id]();
  if (id === "timesheets") return Object.values(st.ts).filter((x) => x === "submitted").length;
  if (id === "time-off") return st.leave.filter((l) => l.status === "pending").length;
  if (id === "recruiting") return st.cands.filter((c) => c.stage === "Applied").length;
  return 0;
}
function navHtml() {
  const r = route();
  return `<nav class="nav" aria-label="Main menu" data-tour="nav">${navGroups().map(([g, items]) => `<div class="grp">${g}</div>${items.map((n) => { const c = navCount(n[0]); return `<a href="#${n[0]}" ${r === n[0] ? 'aria-current="page"' : ""} data-tour="nav-${n[0]}">${ic(n[2])}<span>${esc(n[1])}</span>${c ? `<span class="count">${c}</span>` : ""}</a>`; }).join("")}`).join("")}
    <div class="co"><b>${esc(st.company.name || "Your company")}</b>${esc(C[st.company.country].name)} · ${esc(st.company.frequency)} payroll</div></nav>`;
}
function shell() {
  const r = route(), al = st.role === "hr" ? hrAlerts() : empAlerts(), me = emp(actorId());
  const clk = st.role === "employee" && st.me && !st.proxy ? (st.clock[st.me] ? `<button class="clockpill" data-act="go" data-id="clock" aria-label="Clocked in, open time clock"><i></i><span class="lbl">Clocked in · </span><span data-timer="${st.me}">${dur(elapsed(st.me))}</span></button>` : `<button class="clockpill off" data-act="clock-in" aria-label="Clock in"><i></i><span>Clock in</span></button>`) : "";
  return `<header class="hdr"><button class="hbtn menu" data-act="drawer" aria-label="Open menu">${ic("menu", 22)}</button>
    <a class="logo" href="#${flat()[0][0]}">${LOGO}<span>${esc(APP)}</span></a>
    <button class="gsearch" data-act="pal" data-tour="search" aria-label="Search">${ic("search", 18)}<span class="lbl">Search people, jobs, pages, actions</span><kbd>Ctrl K</kbd></button>
    <div class="grow"></div>${clk}
    ${wsSwitch()}
    <button class="hbtn" data-act="notifs" aria-label="Notifications, ${al.length + unread()} new" data-tour="bell">${ic("bell", 20)}${al.length + unread() ? `<span class="dot">${al.length + unread()}</span>` : ""}</button>
    <button class="hbtn me" data-act="usermenu" aria-label="Account menu for ${esc(fullName(me))}" aria-expanded="${!!ui.userMenu}">${me ? av(fullName(me)) : ic("user", 20)}</button></header>${proxyBar()}
  <div class="app">${navHtml()}<main class="content" id="main">${(V[r] || V.home)()}</main></div>`;
}
const head = (title, sub, actions = "", crumb = "") => `<div class="pagehead"><div>${crumb ? `<div class="crumb">${crumb}</div>` : ""}<h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="row">${actions}</div></div>`;
const kpi = (l, v, d, href) => `<div class="card kpi">${href ? `<a href="#${href}">` : ""}<div class="l">${l}</div><div class="v">${v}</div>${d ? `<div class="d">${d}</div>` : ""}${href ? "</a>" : ""}</div>`;
const empty = (t, d, btn) => `<div class="empty"><h3>${t}</h3><p>${d}</p>${btn || ""}</div>`;
const meter = (p, cls = "") => `<div class="meter" role="img" aria-label="${Math.round(p)}%"><i class="${cls}" style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const alertList = (al) => al.length ? `<div class="list">${al.map((x) => `<div class="row spread nowrap alrt ${x.lvl}"><div class="row nowrap grow"><span>${esc(x.t)}</span></div><button class="btn sm" data-act="${x.act}" data-id="${x.id}">${x.btn}</button></div>`).join("")}</div>` : empty("You're all caught up", "Nothing needs your attention right now.");
const checklistCard = (list) => { const done = list.filter((x) => x.d).length; if (done === list.length || st.dismissedChecklist) return ""; return `<section class="card" data-tour="checklist"><header><div><h2>Get started</h2><span class="sub">${done} of ${list.length} done</span></div><button class="btn ghost sm" data-act="dismiss-check">Hide</button></header>${meter(done / list.length * 100)}<div style="margin-top:6px">${list.map((x) => `<div class="check ${x.d ? "done" : ""}"><span class="tag ${x.d ? "ok" : ""}">${x.d ? "Done" : "To do"}</span><span class="grow tt">${esc(x.t)}</span>${x.d ? "" : `<button class="btn sm" data-act="${x.act}" data-id="${x.id || ""}">Start</button>`}</div>`).join("")}</div></section>`; };
const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

/* ---------- views ---------- */
const V = {};

/* employee home */
V.home = () => {
  const e = emp(st.me); if (!e) return head("Home", "") + `<section class="card">${empty("No employee profile yet", "Ask HR to add you, or switch to the HR view to add people.")}</section>`;
  const b = balance(e), mtg = myMeetings(e.id).filter((m) => m.date === iso(today())), wk = weekMin(e.id, weekStart(today())) + (st.clock[e.id] ? elapsed(e.id) : 0);
  const posts = sortedPosts().slice(0, 3), paid = st.runs.filter((r) => r.status === "paid").sort((a, x) => pd(x.payDate) - pd(a.payDate))[0], last = paid && paid.lines.find((l) => l.empId === e.id);
  const goals = st.goals.filter((g) => g.empId === e.id), gp = goals.length ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length) : 0;
  const jobs = st.jobs.filter((j) => j.status === "open" && j.internal).length;
  return head(`${greet()}, ${esc(e.first)}`, `${dlong(today())} · ${esc(e.title)}, ${esc(e.dept)}`)
  + clockCard(e)
  + checklistCard(empChecklist())
  + `<div class="grid g4">
      <a class="card tile" href="#my-time-off"><div class="l small muted">Vacation left</div><b style="font-size:22px">${b.left} days</b><span class="tiny muted">${b.pending ? b.pending + " pending · " : ""}${b.ent} a year</span></a>
      <a class="card tile" href="#my-pay"><div class="l small muted">Next pay day</div><b style="font-size:22px">${dday(nextRunDate())}</b><span class="tiny muted">${last ? "Last net pay " + money(last.slip.net, last.slip.currency, 0) : "No payslips yet"}</span></a>
      <a class="card tile" href="#goals"><div class="l small muted">Goals progress</div><b style="font-size:22px">${gp}%</b><span class="tiny muted">${goals.length} active goal${goals.length === 1 ? "" : "s"}</span></a>
      <a class="card tile" href="#careers"><div class="l small muted">Open roles</div><b style="font-size:22px">${jobs}</b><span class="tiny muted">Internal applicants welcome</span></a>
    </div>
    <div class="grid g2">
      <section class="card"><header><h2>Today's meetings</h2><a class="btn ghost sm" href="#meetings">All meetings</a></header>${mtg.length ? `<div class="list">${mtg.map(meetingRow).join("")}</div>` : empty("No meetings today", "Enjoy the focus time.")}</section>
      <section class="card"><header><h2>Needs your attention</h2></header>${alertList(empAlerts())}</section>
    </div>
    <section class="card"><header><h2>From the community</h2><a class="btn ghost sm" href="#community">Open community</a></header>${posts.length ? posts.map((p) => postHtml(p, true)).join("") : empty("No posts yet", "Announcements and shout-outs appear here.")}</section>
    <section class="card"><header><h2>Hours this week</h2><span class="sub">${dur(wk)} of 40h</span></header>${meter(wk / 2400 * 100, wk > 2400 ? "warn" : "")}</section>`;
};
function clockCard(e) {
  const c = st.clock[e.id], wk = weekMin(e.id, weekStart(today()));
  return `<section class="clock" data-tour="clock" aria-label="Time clock"><div><div class="s">${c ? (c.breakStart ? "On a break" : "Clocked in since " + hm(new Date(c.start))) : "You're clocked out" + nextShiftText(e.id)}</div><div class="t" ${c ? `data-timer="${e.id}"` : ""}>${c ? dur(elapsed(e.id)) : dur(wk)}</div><div class="s">${c ? "Today so far, not counting breaks" : "Logged this week. Clock in when you start work."}</div></div>
    <div class="row">${c ? `<button class="btn alt lg" data-act="clock-break">${ic(c.breakStart ? "play" : "pause", 18)} ${c.breakStart ? "End break" : "Start break"}</button><button class="btn out lg" data-act="clock-out">${ic("stop", 18)} Clock out</button>` : `<button class="btn primary lg" data-act="clock-in">${ic("play", 18)} Clock in</button>`}</div></section>`;
}

V.clock = () => {
  const e = emp(st.me); if (!e) return head("Time clock", "");
  const ws = weekStart(today()), wk = ui.tsWeek ? pd(ui.tsWeek) : ws, ps = punchesIn(e.id, wk), tot = weekMin(e.id, wk), status = st.ts[tsKey(e.id, wk)];
  const days = Array.from({ length: 7 }, (_, i) => addDays(wk, i)), weeks = Array.from({ length: 4 }, (_, i) => addDays(ws, -7 * i));
  const editable = !["submitted", "approved"].includes(status);
  return head("Time clock and timesheets", "Clock in and out as you work. At the end of the week, check your hours and submit them to HR for approval.", pickMe())
  + clockCard(e)
  + `<section class="card"><header><div><h2>Week of ${dday(wk)}</h2><span class="sub">${dur(tot)} logged${otHours(e.id, wk) ? " · " + fmt(otHours(e.id, wk), 1) + " h at overtime or holiday rates" : ""}</span></div><div class="row">${tsTag(status)}${editable ? `<button class="btn sm" data-act="punch-add" data-id="${iso(wk)}">${ic("plus", 16)} Add missed time</button>${ps.length ? `<button class="btn primary sm" data-act="ts-submit" data-id="${iso(wk)}">Submit timesheet</button>` : ""}` : ""}</div></header>
    <div class="seg" role="group" aria-label="Week" style="margin-bottom:12px">${weeks.map((w) => `<button data-act="ts-week" data-id="${iso(w)}" aria-pressed="${iso(w) === iso(wk)}">${iso(w) === iso(ws) ? "This week" : dday(w)}</button>`).join("")}</div>
    <div class="scroll"><table class="stack"><thead><tr><th>Day</th><th>In</th><th>Out</th><th>Break</th><th class="num">Hours</th><th></th></tr></thead><tbody>
    ${days.map((d) => { const dp = ps.filter((p) => p.date === iso(d)); const live = iso(d) === iso(today()) && st.clock[e.id];
      if (!dp.length && !live) return `<tr><td><b>${dday(d)}</b></td><td class="muted">—</td><td></td><td></td><td class="num muted">0 h</td><td></td></tr>`;
      return dp.map((p, i) => `<tr><td>${i ? "" : `<b>${dday(d)}</b>`}</td><td>${esc(p.in)}${locTag(p)}</td><td>${esc(p.out)}</td><td>${p.breakMin ? p.breakMin + " min" : "—"}</td><td class="num">${hrs(pMin(p))}</td><td>${editable ? `<button class="btn icon ghost" aria-label="Remove entry" data-act="punch-del" data-id="${p.id}">×</button>` : ""}</td></tr>`).join("") + (live ? `<tr><td>${dp.length ? "" : `<b>${dday(d)}</b>`}</td><td>${hm(new Date(st.clock[e.id].start))}</td><td><span class="tag pri">Clocked in</span></td><td></td><td class="num" data-timer="${e.id}">${dur(elapsed(e.id))}</td><td></td></tr>` : ""); }).join("")}
    <tr><td><b>Total</b></td><td></td><td></td><td></td><td class="num"><b>${hrs(tot)}</b></td><td></td></tr></tbody></table></div>
    ${status === "returned" ? `<p class="note warn" style="margin-top:10px">HR returned this timesheet. Check your entries and submit it again.</p>` : ""}</section>`;
};

V["my-time-off"] = () => {
  const e = emp(st.me); if (!e) return head("Time off", "");
  if (!st.seenLeave) { st.seenLeave = true; save(); }
  const b = balance(e), mine = st.leave.filter((l) => l.empId === e.id).sort((a, x) => pd(x.from) - pd(a.from));
  return head("Time off", `Your balance follows ${esc(C[e.country].name)}'s rules for ${Math.floor(years(e))} year${Math.floor(years(e)) === 1 ? "" : "s"} of service.`, pickMe() + `<button class="btn primary" data-act="new-leave">${ic("plus")} Request time off</button>`)
  + `<div class="grid g3">${kpi("Vacation left", b.left + " days", `${b.ent} a year · ${b.used} used · ${b.pending} pending`)}${kpi("Sick leave", b.sickEnt ? b.sickEnt - b.sickUsed + " days" : "Through NIS", b.sickEnt ? "Paid days left this year" : "Paid by national insurance")}${kpi("Maternity", esc(b.maternity), "Statutory minimum")}</div>
  <section class="card"><header><h2>My requests</h2></header>${mine.length ? leaveList(mine, false) : empty("No requests yet", "Plan a break — HR gets notified.")}</section>`;
};

V["my-pay"] = () => {
  const e = emp(st.me); if (!e) return head("Pay", "");
  const paid = st.runs.filter((r) => r.status === "paid").sort((a, b) => pd(b.payDate) - pd(a.payDate));
  const last = paid.map((r) => ({ r, l: r.lines.find((x) => x.empId === e.id) })).filter((x) => x.l);
  const slip = last[0] ? last[0].l.slip : estSlip(e);
  return head("Pay", last[0] ? `Your latest payslip is for ${esc(periodLabel(last[0].r.payDate, last[0].r.frequency))}. Next pay day is ${dday(nextRunDate())}.` : "Here's an estimate of your next payslip.", pickMe())
  + `<div class="grid g2"><section class="card"><header><h2>${last[0] ? "Latest payslip" : "Estimated payslip"}</h2>${last[0] ? `<span class="tag ok">Paid ${dshort(pd(last[0].r.payDate))}</span>` : '<span class="tag">Estimate</span>'}</header><div class="slip">${slipLines(slip, ytd(e.id))}</div>${last[0] ? `<div class="row" style="margin-top:12px"><button class="btn" data-act="copy-slip" data-id="${last[0].r.id}|${e.id}">${ic("copy", 16)} Copy payslip</button></div>` : ""}</section>
    <section class="card"><header><h2>Payslip history</h2></header>${last.length ? `<div class="list">${last.map((x) => `<div class="row spread"><span><b>${esc(periodLabel(x.r.payDate, x.r.frequency))}</b><br><span class="small muted">Net ${money(x.l.slip.net, x.l.slip.currency)}</span></span><button class="btn sm" data-act="slip" data-id="${x.r.id}|${e.id}">View</button></div>`).join("")}</div>` : empty("No payslips yet", "They'll appear here after your first pay day.")}
    <p class="note small" style="margin-top:12px">Each deduction explains how it was worked out. Questions? Message the People team in Community.</p></section></div>`;
};

V.goals = () => {
  const e = emp(st.me); if (!e) return head("Goals", "");
  const goals = st.goals.filter((g) => g.empId === e.id), rv = st.reviews[e.id] || { status: "not started" };
  const kudos = st.posts.filter((p) => p.chan === "Kudos" && p.about === e.id);
  return head("Goals and reviews", "Track progress on what matters this year and get ready for your review.", pickMe() + `<button class="btn primary" data-act="new-goal">${ic("plus")} Add goal</button>`)
  + (st.reviews.cycle ? `<section class="card"><div class="row spread"><div class="row nowrap"><div><b>${esc(st.reviews.cycle)}</b><div class="small muted">Self-assessment due ${dlong(pd(st.reviews.due))}</div></div></div><div class="row">${rv.status === "submitted" ? '<span class="tag ok">Submitted</span>' : `<span class="tag warn">${esc(rv.status === "draft" ? "Draft saved" : "Not started")}</span><button class="btn primary sm" data-act="review">${rv.status === "draft" ? "Continue" : "Start self-assessment"}</button>`}</div></div></section>` : "")
  + `<section class="card"><header><h2>My goals</h2><span class="sub">${goals.length} active</span></header>${goals.length ? `<div class="list">${goals.map((g) => `<div class="goal"><div class="top"><b>${esc(g.title)}</b><span class="num"><b>${g.progress}%</b></span></div>${meter(g.progress, g.progress < 30 && pd(g.due) && daysBetween(today(), pd(g.due)) < 45 ? "warn" : "")}<div class="row spread small" style="margin-top:6px"><span class="muted">Due ${g.due ? dshort(pd(g.due)) : "—"}${g.updates.length ? " · Last update: " + esc(g.updates[g.updates.length - 1].text) : ""}</span><button class="btn sm" data-act="goal-upd" data-id="${g.id}">Update progress</button></div></div>`).join("")}</div>` : empty("No goals yet", "Add one or two goals to talk through with your manager.", `<button class="btn primary" data-act="new-goal">Add a goal</button>`)}</section>
  <section class="card"><header><h2>Kudos you've received</h2></header>${kudos.length ? kudos.map((p) => postHtml(p, true)).join("") : empty("None yet", "Shout-outs from colleagues land here.")}</section>`;
};

function myMeetings(id) { return st.meetings.filter((m) => m.who.includes("all") || m.who.includes(id)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); }
function meetingRow(m) {
  const who = m.who.includes("all") ? ["Everyone"] : m.who.map(nameOf);
  return `<div class="row nowrap" style="align-items:flex-start"><span class="when">${esc(m.time)}</span><div class="grow"><b>${esc(m.title)}</b><div class="small muted">${m.dur} min · ${esc(m.where || "")} · ${esc(who.slice(0, 3).join(", "))}${who.length > 3 ? " +" + (who.length - 3) : ""}</div></div><span class="pills">${m.where && /video/i.test(m.where) ? `<span class="tag info">Video</span>` : ""}<button class="btn sm ghost" data-act="ics" data-id="${m.id}">Add to calendar</button></span></div>`;
}
V.meetings = () => {
  const id = actorId(), list = myMeetings(id).filter((m) => m.date >= iso(today()));
  const groups = {}; list.forEach((m) => (groups[m.date] = groups[m.date] || []).push(m));
  const label = (d) => { const n = daysBetween(today(), pd(d)); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : dlong(pd(d)); };
  return head("Meetings", "Your upcoming meetings. Schedule one with anyone in the company.", (st.role === "employee" ? pickMe() : "") + `<button class="btn primary" data-act="new-meeting">${ic("plus")} Schedule meeting</button>`)
  + (Object.keys(groups).length ? Object.entries(groups).map(([d, ms]) => `<section class="card"><header><h2>${label(d)}</h2><span class="sub">${ms.length} meeting${ms.length > 1 ? "s" : ""}</span></header><div class="list">${ms.map(meetingRow).join("")}</div></section>`).join("") : `<section class="card">${empty("Nothing scheduled", "Your calendar is clear.")}</section>`);
};

/* community */
const CHANS = ["Announcements", "Kudos", "Events", "Social"];
const sortedPosts = () => st.posts.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.at.localeCompare(a.at));
function postHtml(p, compact) {
  const me = actorId(), liked = p.likes.includes(me), author = p.by === "hr" ? "People team" : fullName(emp(p.by));
  return `<article class="post ${p.pinned && !compact ? "pinned" : ""}">${av(author)}<div class="bd"><div class="meta"><b>${esc(author)}</b><span class="tag ${p.chan === "Announcements" ? "pri" : p.chan === "Kudos" ? "warn" : p.chan === "Events" ? "info" : ""}">${esc(p.chan)}</span>${p.pinned ? `<span class="tag">${ic("pin", 12)} Pinned</span>` : ""}<span>${ago(p.at)}</span></div>
    ${p.title ? `<h3>${esc(p.title)}</h3>` : ""}${p.about ? `<div class="small"><b>For ${esc(fullName(emp(p.about)))}</b></div>` : ""}<p>${esc(p.body).replace(/\n/g, "<br>")}</p>
    <div class="acts"><button class="btn sm ${liked ? "primary" : ""}" data-act="like" data-id="${p.id}" aria-pressed="${liked}">${ic("heart", 14)} ${p.likes.length}</button><span class="small muted">${ic("chat", 14)} ${p.comments.length}</span>${st.role === "hr" && !compact ? `<button class="btn sm ghost" data-act="pin" data-id="${p.id}">${p.pinned ? "Unpin" : "Pin"}</button><button class="btn sm ghost" data-act="del-post" data-id="${p.id}">Remove</button>` : ""}</div>
    ${!compact ? `${p.comments.length ? `<div class="comments">${p.comments.map((c) => `<div><b>${esc(nameOf(c.by))}</b> ${esc(c.text)} <span class="tiny muted">${ago(c.at)}</span></div>`).join("")}</div>` : ""}<form class="row nowrap" data-form="comment" data-id="${p.id}"><label class="sr" for="cm-${p.id}">Comment</label><input id="cm-${p.id}" name="text" class="inp" placeholder="Write a comment" required><button class="btn sm">Reply</button></form>` : ""}</div></article>`;
}
V.community = () => {
  const list = sortedPosts().filter((p) => ui.chan === "all" || p.chan === ui.chan), hr = st.role === "hr";
  const chans = hr ? CHANS : CHANS.filter((c) => c !== "Announcements");
  return head("Community", "Company news, shout-outs and events — one place for everyone across the islands.", st.role === "employee" ? pickMe() : "")
  + `<form class="card" data-form="post"><header><h2>Share something</h2></header><div class="grid g3"><label class="f">Channel<select name="chan">${chans.map((c) => `<option>${c}</option>`).join("")}</select></label><label class="f">Title (optional)<input name="title" placeholder="Short headline"></label><label class="f">Kudos for (optional)<select name="about"><option value="">No one in particular</option>${active().filter((e) => e.id !== actorId()).map((e) => `<option value="${e.id}">${esc(fullName(e))}</option>`).join("")}</select></label></div>
    <label class="f" style="margin-top:10px">Message<textarea name="body" required placeholder="${hr ? "Share news with the whole company" : "Thank a colleague, share an event, ask a question"}"></textarea></label>
    <div class="row spread" style="margin-top:10px">${hr ? `<label class="row small" style="font-weight:600"><input type="checkbox" name="pinned" style="width:18px;height:18px"> Pin to the top</label>` : "<span></span>"}<button class="btn primary">Post</button></div></form>
  <div class="seg" role="group" aria-label="Channel">${[["all", "All"], ...CHANS.map((c) => [c, c])].map(([k, l]) => `<button data-act="chan" data-id="${k}" aria-pressed="${ui.chan === k}">${l}</button>`).join("")}</div>
  <section class="card">${list.length ? list.map((p) => postHtml(p, false)).join("") : empty("Nothing here yet", "Be the first to post.")}</section>`;
};

/* careers (internal mobility) */
V.careers = () => {
  if (!st.visitedCareers) { st.visitedCareers = true; save(); }
  const jobs = st.jobs.filter((j) => j.status === "open" && j.internal && (!ui.careerC || j.country === ui.careerC));
  const mine = st.cands.filter((c) => c.internalEmp === st.me);
  return head("Careers", "Open roles across the group. Internal candidates are reviewed first, and your manager is told only if you move to interview.", pickMe())
  + (mine.length ? `<section class="card"><header><h2>My applications</h2></header><div class="list">${mine.map((c) => `<div class="row spread"><span><b>${esc(job(c.jobId) ? job(c.jobId).title : "Role")}</b><br><span class="small muted">Applied ${dshort(pd(c.applied))}</span></span><span class="tag ${c.stage === "Rejected" ? "bad" : c.stage === "Hired" ? "ok" : "info"}">${esc(c.stage === "Rejected" ? "Not progressed" : c.stage)}</span></div>`).join("")}</div></section>` : "")
  + `<div class="chips" role="group" aria-label="Country"><button class="chip" data-act="career-c" data-id="" aria-pressed="${!ui.careerC}">All countries</button>${[...new Set(st.jobs.filter((j) => j.status === "open").map((j) => j.country))].map((k) => `<button class="chip" data-act="career-c" data-id="${k}" aria-pressed="${ui.careerC === k}">${esc(C[k].name)}</button>`).join("")}</div>
  ${jobs.length ? `<div class="grid g2">${jobs.map((j) => { const applied = mine.some((c) => c.jobId === j.id); return `<section class="card"><header><div><h2>${esc(j.title)}</h2><span class="sub">${esc(j.dept)} · ${esc(j.city)}, ${esc(C[j.country].name)} · ${esc(j.type)}</span></div>${applied ? '<span class="tag ok">Applied</span>' : ""}</header><p class="small">${esc(j.desc)}</p><p class="small muted">${esc(j.range)} · Posted ${j.posted ? ago(j.posted) : ""}</p><div class="row" style="margin-top:8px">${applied ? "" : `<button class="btn primary sm" data-act="apply" data-id="${j.id}">Apply internally</button>`}<button class="btn sm" data-act="refer" data-id="${j.id}">Refer someone</button></div></section>`; }).join("")}</div>` : `<section class="card">${empty("No open roles right now", "Check back soon.")}</section>`}`;
};

V.directory = () => peopleView(true);
V["my-profile"] = () => {
  const e = emp(st.me); if (!e) return head("My profile", "");
  const c = C[e.country], m = emp(e.manager), row = (k, v) => `<div class="row spread"><span class="muted">${k}</span><b>${esc(v || "Not on file")}</b></div>`;
  return head("My profile", "Check your details — they appear on your payslips and filings.", pickMe())
  + `<div class="grid g2"><section class="card"><div class="row" style="margin-bottom:12px">${av(fullName(e), "lg")}<div><h2>${esc(fullName(e))}</h2><span class="muted">${esc(e.title)} · ${esc(e.dept)}</span></div></div><div class="list">${row("Country of employment", c.name)}${row("Work email", e.email)}${row("Manager", m ? fullName(m) : "")}${row("Start date", e.start ? dshort(pd(e.start)) : "")}${row(c.ids[0], e.taxId)}${c.ids[1] ? row(c.ids[1], e.nisId) : ""}</div></section>
  <section class="card"><header><h2>Something wrong?</h2></header><p class="small">Tell the People team so they can fix it before the next payroll.</p><form class="grid" data-form="profile-req"><label class="f">What needs changing?<textarea name="text" required></textarea></label><div class="row"><button class="btn primary">Send to HR</button></div></form></section></div>`;
};
const pickMe = () => "";

/* ---------- HR views ---------- */
V.dashboard = () => {
  const me = emp(st.me), nd = nextRunDate(), pv = preview()[0], al = hrAlerts();
  const open = st.jobs.filter((j) => j.status === "open"), ac = activeCands(), soon = st.onboard.filter((o) => o.status === "active").sort((a, b) => pd(a.start) - pd(b.start));
  const appr = Object.values(st.ts).filter((x) => x === "submitted").length + st.leave.filter((l) => l.status === "pending").length;
  const counts = reachedCount(st.cands.filter((c) => job(c.jobId) && job(c.jobId).status === "open")), mx = Math.max(...counts, 1);
  const interviews = st.meetings.filter((m) => m.candId && m.date >= iso(today()) && daysBetween(today(), pd(m.date)) <= 7).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return head(`${greet()}${me ? ", " + esc(me.first) : ""}`, `${dlong(today())}. Here's what needs HR today.`, `<button class="btn" data-act="new-job">${ic("brief", 16)} Post a job</button><button class="btn primary" data-act="${draftRun() ? "open-run" : "start-run"}" data-id="${draftRun() ? draftRun().id : ""}">${ic("pay", 16)} ${draftRun() ? "Open payroll run" : "Run " + esc(periodLabel(iso(nd))) + " payroll"}</button>`)
  + checklistCard(hrChecklist())
  + `<div class="grid g3" data-tour="kpis">${kpi("Headcount", active().length, `${inUse().length} countries · ${st.onboard.filter((o) => o.status === "active").length} starting soon`, "people")}${kpi("Open roles", open.length, `${ac.length} candidates in progress`, "recruiting")}${kpi("Approvals waiting", appr, "Timesheets and time off", appr ? "timesheets" : "")}${kpi("Next payroll", pv ? money(pv.gross, pv.ccy, 0) : "—", `${dday(nd)} · ${pv ? pv.n + " people in " + pv.ccy : ""}`, "payroll")}${kpi("Interviews this week", interviews.length, interviews[0] ? "Next: " + esc(interviews[0].title.replace("Interview: ", "")) : "None scheduled", "recruiting")}${kpi("Next filing", (() => { const f = filings(2).filter((x) => !x.filed)[0]; return f ? (f.left <= 0 ? "Due now" : f.left + " days") : "All clear"; })(), (() => { const f = filings(2).filter((x) => !x.filed)[0]; return f ? esc(f.name.split(" (")[0]) + " · " + esc(C[f.country].name) : ""; })(), "compliance")}</div>
  <div class="grid g2"><section class="card"><header><h2>Needs your attention</h2><span class="tag ${al.length ? "warn" : "ok"}">${al.length || "None"}</span></header>${alertList(al)}</section>
    <section class="card" data-tour="funnel"><header><div><h2>Hiring funnel</h2><span class="sub">All open roles</span></div><a class="btn ghost sm" href="#recruiting">Recruiting</a></header><div class="funnel">${STAGES.map((s, i) => `<div class="st"><span>${s}</span><span><span class="b" style="width:${Math.max(8, counts[i] / mx * 100)}%">${counts[i]}</span></span><span class="small muted num">${i && counts[i - 1] ? Math.round(counts[i] / counts[i - 1] * 100) + "%" : ""}</span></div>`).join("")}</div><p class="tiny muted" style="margin-top:8px">Each bar counts candidates who reached that stage. Percentages show conversion from the stage before.</p></section></div>
  <div class="grid g2"><section class="card"><header><h2>Starting soon</h2><a class="btn ghost sm" href="#onboarding">Onboarding</a></header>${soon.length ? `<div class="list">${soon.map((o) => `<div class="row spread nowrap"><div class="row nowrap grow">${av(o.name)}<div class="grow"><b>${esc(o.name)}</b> <span class="small muted">· ${esc(o.title)}</span>${meter(onbPct(o), onbPct(o) < 50 && daysBetween(today(), pd(o.start)) <= 7 ? "warn" : "")}</div></div><span class="small num">${dday(pd(o.start))}</span></div>`).join("")}</div>` : empty("No one starting soon", "Hire someone in Recruiting to start onboarding.")}</section>
    <section class="card"><header><h2>Interviews this week</h2></header>${interviews.length ? `<div class="list">${interviews.map((m) => `<div class="row nowrap"><span class="when">${esc(dday(pd(m.date)).split(" ")[0])} ${esc(m.time)}</span><div class="grow"><b>${esc(m.title.replace("Interview: ", ""))}</b><div class="small muted">${esc(m.who.map(nameOf).join(", "))}</div></div></div>`).join("")}</div>` : empty("No interviews booked", "Schedule them from a candidate's profile.")}</section></div>
  ${monthCard()}
  <section class="card"><header><h2>Recent activity</h2><a class="btn ghost sm" href="#console">Audit log</a></header>${st.audit.length ? `<div class="list">${st.audit.slice(0, 6).map((a) => `<div class="row spread"><span>${esc(a.what)}<br><span class="tiny muted">${esc(a.who)}</span></span><span class="tiny muted">${dshort(new Date(a.t))}</span></div>`).join("")}</div>` : empty("Nothing yet", "Changes show up here.")}</section>`;
};

function monthCard() {
  const t = today(), base = new Date(t.getFullYear(), t.getMonth() + ui.monthOff, 1), D = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const pos = (d) => ((d - 0.5) / D * 100).toFixed(2) + "%";
  const pays = payDates(base, 6).filter((d) => d.getMonth() === base.getMonth());
  const fs = inUse().flatMap((c) => R.filingsFor(c, base, 1)).filter((f) => f.due.getMonth() === base.getMonth()).sort((a, b) => a.due - b.due);
  const groups = []; fs.forEach((f) => { const g = groups[groups.length - 1]; if (g && f.due.getDate() - g.d0 <= 2) { g.items.push(f); g.d1 = f.due.getDate(); } else groups.push({ d0: f.due.getDate(), d1: f.due.getDate(), items: [f] }); });
  return `<section class="card" data-tour="month"><header><div><h2>${base.toLocaleString("en", { month: "long", year: "numeric" })}: pay and filings</h2><span class="sub">Pay days and statutory deadlines for every country you employ in</span></div><div class="seg" role="group" aria-label="Month"><button data-act="month" data-id="0" aria-pressed="${ui.monthOff === 0}">This month</button><button data-act="month" data-id="1" aria-pressed="${ui.monthOff === 1}">Next month</button></div></header>
    <div class="track" role="img" aria-label="${esc(pays.map((d) => "Pay day " + dshort(d)).concat(groups.map((g) => g.items.length + " filing(s) due on day " + g.d0)).join("; "))}">${[8, 15, 22, 29].filter((d) => d <= D).map((d) => `<span class="wk" style="left:${pos(d - 0.5)}"></span>`).join("")}${pays.map((d) => `<span class="pin pay" style="left:${pos(d.getDate())}"><i></i><b>Pay day ${d.getDate()}</b></span>`).join("")}${groups.map((g) => `<span class="pin file" style="left:${pos(g.d0)}"><i></i><b>${g.d0}${g.d1 !== g.d0 ? "–" + g.d1 : ""} · ${g.items.length > 1 ? g.items.length + " filings" : esc(g.items[0].name.split(" ")[0]) + " " + g.items[0].country}</b></span>`).join("")}${ui.monthOff === 0 ? `<span class="today" style="left:${pos(t.getDate())}"><span>Today</span></span>` : ""}</div>
    <div class="axis"><span>1</span><span>8</span><span>15</span><span>22</span><span>${D}</span></div><div class="legend"><span style="color:var(--pri)">Pay day</span><span style="color:var(--coral)">Filing deadline</span></div></section>`;
}

function peopleView(dir) {
  const f = ui.f, q = f.q.toLowerCase(), base = dir ? active() : st.employees;
  const list = base.filter((e) => (dir || f.status === "all" || e.status === f.status) && (!f.country || e.country === f.country) && (!f.dept || e.dept === f.dept) && (!q || (fullName(e) + " " + e.title + " " + e.dept).toLowerCase().includes(q)));
  const depts = [...new Set(st.employees.map((e) => e.dept))].sort();
  return head(dir ? "Directory" : "People", dir ? "Find colleagues across every island." : `${active().length} active across ${inUse().length} countries. Open anyone to see their pay, time off and details.`, dir ? pickMe() : `<button class="btn primary" data-act="add-emp">${ic("plus")} Add employee</button>`)
  + `<section class="card"><div class="row" style="margin-bottom:12px"><label class="sr" for="pq">Search</label><input id="pq" class="inp" style="max-width:280px" placeholder="Search name, role or team" value="${esc(f.q)}" data-bind="q">
    <label class="sr" for="pc">Country</label><select id="pc" class="inp" style="max-width:200px" data-bind="country"><option value="">All countries</option>${Object.entries(C).map(([k, c]) => `<option value="${k}" ${f.country === k ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
    <label class="sr" for="pdp">Team</label><select id="pdp" class="inp" style="max-width:180px" data-bind="dept"><option value="">All teams</option>${depts.map((d) => `<option ${f.dept === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select>
    ${dir ? "" : `<div class="seg" role="group" aria-label="Status"><button data-act="fstatus" data-id="active" aria-pressed="${f.status === "active"}">Active</button><button data-act="fstatus" data-id="all" aria-pressed="${f.status === "all"}">Everyone</button></div>`}</div>
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Name</th><th>Team</th><th>Country</th>${dir ? "<th>Email</th><th>Manager</th>" : '<th class="num">Pay</th><th>Started</th><th>Status</th>'}</tr></thead><tbody>
    ${list.map((e) => { const fl = []; if (e.status !== "active") fl.push('<span class="tag">Left</span>'); else { if (R.belowMinimum(e)) fl.push('<span class="tag bad">Below min. wage</span>'); if (!e.taxId || (C[e.country].ids[1] && !e.nisId)) fl.push('<span class="tag warn">Missing ID</span>'); if (!fl.length) fl.push('<span class="tag ok">Ready</span>'); }
      return `<tr class="clickable" data-act="view-emp" data-id="${e.id}" tabindex="0"><td><div class="row nowrap">${av(fullName(e))}<span><b>${esc(fullName(e))}</b><br><span class="tiny muted">${esc(e.title)}</span></span></div></td><td>${esc(e.dept)}</td><td>${esc(C[e.country].name)}</td>${dir ? `<td>${esc(e.email)}</td><td>${esc(e.manager ? fullName(emp(e.manager)) : "")}</td>` : `<td class="num">${payLabel(e)}</td><td>${e.start ? dshort(pd(e.start)) : ""}</td><td><div class="pills">${fl.join("")}</div></td>`}</tr>`; }).join("")}
  </tbody></table></div>` : st.employees.length ? empty("No one matches", "Try a different search or filter.") : empty("No employees yet", "Add your team to start running payroll.", dir ? "" : `<button class="btn primary" data-act="add-emp">${ic("plus")} Add employee</button>`)}</section>`;
}
V.people = () => peopleView(false);

V.recruiting = () => {
  const tab = ui.tab.rec || "overview", open = st.jobs.filter((j) => j.status === "open");
  const tabs = `<div class="seg" role="tablist" aria-label="Recruiting">${[["overview", "Overview"], ["pipeline", "Pipeline"], ["jobs", "Jobs"]].map(([k, l]) => `<button role="tab" data-act="tab" data-id="rec|${k}" aria-pressed="${tab === k}">${l}</button>`).join("")}</div>`;
  let body = "";
  if (tab === "overview") {
    const all = st.cands.filter((c) => job(c.jobId) && job(c.jobId).status === "open"), counts = reachedCount(all), mx = Math.max(...counts, 1);
    const src = {}; all.forEach((c) => (src[c.source] = (src[c.source] || 0) + 1)); const smx = Math.max(...Object.values(src), 1);
    const hired = st.cands.filter((c) => c.stage === "Hired"), offers = all.filter((c) => c.stage === "Offer").length;
    body = `<div class="grid g4">${kpi("Open roles", open.length, open.reduce((s, j) => s + j.openings, 0) + " openings")}${kpi("Active candidates", activeCands().length, all.filter((c) => c.stage === "Applied").length + " new to review")}${kpi("Offers out", offers, "Waiting on a yes")}${kpi("Hired this quarter", hired.length, "From all sources")}</div>
    <div class="grid g2"><section class="card"><header><h2>Hiring funnel</h2><span class="sub">Candidates who reached each stage</span></header><div class="funnel">${STAGES.map((s, i) => `<div class="st"><span>${s}</span><span><span class="b" style="width:${Math.max(8, counts[i] / mx * 100)}%">${counts[i]}</span></span><span class="small muted num">${i && counts[i - 1] ? Math.round(counts[i] / counts[i - 1] * 100) + "%" : ""}</span></div>`).join("")}</div></section>
      <section class="card"><header><h2>Where candidates come from</h2></header>${Object.entries(src).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><span class="t"><i class="${k === "Internal" ? "c" : ""}" style="width:${v / smx * 100}%"></i></span><span class="num">${v}</span></div>`).join("") || empty("No candidates yet", "")}</section></div>
    <section class="card"><header><h2>Open roles</h2></header>${jobsTable(open)}</section>`;
  }
  if (tab === "pipeline") {
    const j = job(ui.jobId) || open[0];
    if (!j) body = `<section class="card">${empty("No open roles", "Post a job to start a pipeline.", `<button class="btn primary" data-act="new-job">Post a job</button>`)}</section>`;
    else { const cs = st.cands.filter((c) => c.jobId === j.id);
      body = `<div class="row"><label class="sr" for="pj">Role</label><select id="pj" class="inp" style="max-width:340px" data-bind="jobId">${open.map((x) => `<option value="${x.id}" ${x.id === j.id ? "selected" : ""}>${esc(x.title)} · ${esc(C[x.country].name)}</option>`).join("")}</select><button class="btn" data-act="add-cand" data-id="${j.id}">${ic("plus", 16)} Add candidate</button></div>
      <div class="board" data-tour="board">${STAGES.map((s, si) => { const list = cs.filter((c) => c.stage === s); return `<div class="col" data-drop="${s}"><h3>${s}<span class="tag">${list.length}</span></h3>${list.map((c) => `<div class="cand" role="button" tabindex="0" draggable="true" data-drag="${c.id}" data-act="cand" data-id="${c.id}"><div class="row nowrap">${av(c.name)}<div class="grow"><b>${esc(c.name)}</b><div class="tiny muted">${esc(c.source)} · ${ago(c.applied)}</div></div></div><span class="stars" aria-label="${c.rating} of 5">${stars(c.rating)}</span><div class="acts"><button class="btn icon sm" data-act="mv-cand" data-id="${c.id}|-1" aria-label="Move back" ${si === 0 ? "disabled" : ""}>${ic("left", 16)}</button><button class="btn icon sm" data-act="mv-cand" data-id="${c.id}|1" aria-label="Move forward" ${si === STAGES.length - 1 ? "disabled" : ""}>${ic("right", 16)}</button></div></div>`).join("") || '<p class="tiny muted" style="padding:4px">No one here</p>'}</div>`; }).join("")}</div>
      ${cs.some((c) => c.stage === "Rejected") ? `<details class="faq"><summary>${cs.filter((c) => c.stage === "Rejected").length} not progressed</summary><div class="list">${cs.filter((c) => c.stage === "Rejected").map((c) => `<div class="row spread"><span>${esc(c.name)} <span class="small muted">· ${esc(c.source)}</span></span><button class="btn sm" data-act="cand" data-id="${c.id}">Open</button></div>`).join("")}</div></details>` : ""}`; }
  }
  if (tab === "jobs") body = `<section class="card"><header><h2>All jobs</h2><button class="btn primary sm" data-act="new-job">${ic("plus", 16)} Post a job</button></header>${jobsTable(st.jobs)}</section>`;
  return head("Recruiting", "Post roles, drag candidates through each stage and hand new hires straight to onboarding.", `<a class="btn" href="#jobs">Careers page</a><button class="btn" data-act="copy-careers">${ic("copy", 16)} Copy link</button><button class="btn primary" data-act="new-job">${ic("plus")} Post a job</button>`) + tabs + body;
};
function jobsTable(jobs) {
  if (!jobs.length) return empty("No jobs yet", "Post your first role — internal staff see it in Careers.", `<button class="btn primary" data-act="new-job">Post a job</button>`);
  return `<div class="scroll"><table class="stack"><thead><tr><th>Role</th><th>Location</th><th class="num">Openings</th><th class="num">Candidates</th><th>Posted</th><th>Status</th><th></th></tr></thead><tbody>${jobs.map((j) => { const cs = st.cands.filter((c) => c.jobId === j.id && c.stage !== "Rejected"); return `<tr><td><b>${esc(j.title)}</b><br><span class="tiny muted">${esc(j.dept)} · hiring manager ${esc(nameOf(j.manager))}</span></td><td>${esc(j.city)}, ${esc(C[j.country].name)}</td><td class="num">${j.openings}</td><td class="num">${cs.length}</td><td>${j.posted ? dshort(pd(j.posted)) : "—"}</td><td><div class="pills"><span class="tag ${j.status === "open" ? "ok" : j.status === "draft" ? "warn" : ""}">${esc(j.status[0].toUpperCase() + j.status.slice(1))}</span>${j.external ? "" : '<span class="tag">Internal only</span>'}</div></td><td><div class="row nowrap">${j.status === "open" ? `<button class="btn sm" data-act="pipeline" data-id="${j.id}">Pipeline</button>` : ""}<button class="btn sm ghost" data-act="edit-job" data-id="${j.id}">Edit</button></div></td></tr>`; }).join("")}</tbody></table></div>`;
}

V.onboarding = () => {
  const act = st.onboard.filter((o) => o.status === "active").sort((a, b) => pd(a.start) - pd(b.start)), done = st.onboard.filter((o) => o.status === "done");
  return head("Onboarding", "Every new hire gets the same checklist across HR, IT, their manager and themselves, so nothing is missed before day one.", `<button class="btn primary" data-act="new-hire">${ic("userplus", 16)} Add new hire</button>`)
  + (act.length ? `<div class="grid g2">${act.map((o) => { const p = onbPct(o), left = daysBetween(today(), pd(o.start)), by = (w) => o.tasks.filter((t) => t.owner === w); return `<section class="card"><header><div class="row nowrap">${av(o.name, "lg")}<div><h2>${esc(o.name)}</h2><span class="sub">${esc(o.title)} · ${esc(o.dept)} · ${esc(C[o.country].name)}</span></div></div><span class="tag ${left <= 7 && p < 100 ? "warn" : "pri"}">${left > 0 ? "Starts in " + left + " day" + (left > 1 ? "s" : "") : left === 0 ? "Starts today" : "Started"}</span></header>
      ${meter(p, p < 50 && left <= 7 ? "warn" : "")}<p class="small" style="margin-top:6px"><b>${p}%</b> done · starts ${dlong(pd(o.start))}</p><div class="pills" style="margin:8px 0 12px">${["HR", "IT", "Manager", "New hire"].map((w) => `<span class="tag ${by(w).every((t) => t.done) ? "ok" : ""}">${w} ${by(w).filter((t) => t.done).length}/${by(w).length}</span>`).join("")}</div>
      <div class="row"><button class="btn primary sm" data-act="onb-open" data-id="${o.id}">Open checklist</button></div></section>`; }).join("")}</div>` : `<section class="card">${empty("No one is onboarding", "Hire a candidate in Recruiting, or add a new hire directly.", `<button class="btn primary" data-act="new-hire">Add new hire</button>`)}</section>`)
  + (done.length ? `<section class="card"><header><h2>Completed</h2></header><div class="list">${done.map((o) => `<div class="row spread"><span><b>${esc(o.name)}</b> · ${esc(o.title)}</span><span class="tag ok">Added to People</span></div>`).join("")}</div></section>` : "");
};

V.timesheets = () => {
  const rows = Object.entries(st.ts).map(([k, s]) => { const [id, w] = k.split("|"); return { id, w, s, e: emp(id), min: weekMin(id, pd(w)) }; }).filter((x) => x.e && (ui.tsView === "all" || x.s === "submitted")).sort((a, b) => b.w.localeCompare(a.w));
  return head("Timesheets", "Hours your team has clocked. Approve them before payroll, or send them back with a note.")
  + `<div class="seg" role="group" aria-label="Show"><button data-act="ts-view" data-id="pending" aria-pressed="${ui.tsView === "pending"}">Waiting for approval</button><button data-act="ts-view" data-id="all" aria-pressed="${ui.tsView === "all"}">All submitted weeks</button></div>
  <section class="card">${rows.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Employee</th><th>Week of</th><th class="num">Hours</th><th class="num">Overtime</th><th>Status</th><th></th></tr></thead><tbody>${rows.map((x) => `<tr><td><div class="row nowrap">${av(fullName(x.e))}<span><b>${esc(fullName(x.e))}</b><br><span class="tiny muted">${esc(x.e.title)}</span></span></div></td><td>${dday(pd(x.w))}</td><td class="num">${hrs(x.min)}</td><td class="num">${otHours(x.id, pd(x.w)) ? `<span class="tag warn">${fmt(otHours(x.id, pd(x.w)), 1)} h</span>` : "—"}${locFlags(x.id, pd(x.w)) ? `<br><span class="tiny muted">${esc(locFlags(x.id, pd(x.w)).slice(3))}</span>` : ""}</td><td>${tsTag(x.s)}</td><td><div class="row nowrap"><button class="btn sm" data-act="ts-open" data-id="${x.id}|${x.w}">View</button>${x.s === "submitted" ? `<button class="btn sm primary" data-act="ts-ok" data-id="${x.id}|${x.w}">Approve</button><button class="btn sm ghost" data-act="ts-back" data-id="${x.id}|${x.w}">Return</button>` : ""}</div></td></tr>`).join("")}</tbody></table></div>` : empty(ui.tsView === "pending" ? "Nothing to approve" : "No timesheets yet", "Submitted timesheets show up here.")}</section>
  <p class="tiny muted">Overtime and public-holiday hours follow each person's country rules (Filings and rules shows them). Approved weeks are paid in the next payroll.</p>`;
};

V["time-off"] = () => {
  const reqs = st.leave.filter((l) => emp(l.empId)).sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0) || pd(b.from) - pd(a.from));
  const tab = ui.tab.leave || "requests"; let body = "";
  if (tab === "requests") body = reqs.length ? leaveList(reqs, true) : empty("No requests yet", "Requests appear here for approval.");
  if (tab === "balances") body = `<div class="scroll"><table class="stack"><thead><tr><th>Employee</th><th>Country</th><th class="num">Vacation</th><th class="num">Used</th><th class="num">Pending</th><th class="num">Left</th><th>Sick leave</th></tr></thead><tbody>${active().map((e) => { const b = balance(e); return `<tr><td><b>${esc(fullName(e))}</b></td><td>${esc(C[e.country].name)}</td><td class="num">${b.ent}</td><td class="num">${b.used}</td><td class="num">${b.pending}</td><td class="num"><b>${b.left}</b></td><td>${b.sickEnt ? b.sickUsed + " of " + b.sickEnt + " days" : "Through national insurance"}</td></tr>`; }).join("")}</tbody></table></div><p class="tiny muted">Entitlements follow each country's legal minimum by length of service, in working days for this calendar year.</p>`;
  if (tab === "upcoming") { const up = reqs.filter((l) => l.status === "approved" && pd(l.to) >= today()).sort((a, b) => pd(a.from) - pd(b.from)); body = up.length ? leaveList(up, false) : empty("No one is away soon", "Approved time off shows here."); }
  return head("Time off", "Requests, balances and who's away. Entitlements follow each country's labour law.", `<button class="btn primary" data-act="new-leave">${ic("plus")} New request</button>`)
  + `<section class="card"><div class="seg" role="tablist" style="margin-bottom:12px">${[["requests", "Requests"], ["balances", "Balances"], ["upcoming", "Who's away"]].map((t) => `<button role="tab" data-act="tab" data-id="leave|${t[0]}" aria-pressed="${tab === t[0]}">${t[1]}</button>`).join("")}</div>${body}</section>`;
};
function leaveList(items, actions) {
  return `<div class="list">${items.map((l) => { const e = emp(l.empId), n = weekdays(l.from, l.to);
    return `<div class="row spread"><div class="row nowrap grow">${av(fullName(e))}<span><b>${esc(fullName(e))}</b> · ${esc(l.type)} · ${n} day${n !== 1 ? "s" : ""}<br><span class="small muted">${dshort(pd(l.from))} – ${dshort(pd(l.to))}${l.note ? " · " + esc(l.note) : ""}</span></span></div>
    <div class="row">${l.status === "pending" && actions && st.role === "hr" ? `<button class="btn sm primary" data-act="leave-ok" data-id="${l.id}">Approve</button><button class="btn sm" data-act="leave-no" data-id="${l.id}">Decline</button>` : `<span class="tag ${l.status === "approved" ? "ok" : l.status === "declined" ? "bad" : "warn"}">${esc(l.status)}</span>`}</div></div>`; }).join("")}</div>`;
}

V.payroll = () => {
  const nd = nextRunDate(), dr = draftRun(), run = st.runs.find((r) => r.id === ui.runId) || dr || st.runs.slice().sort((a, b) => pd(b.payDate) - pd(a.payDate))[0], hist = st.runs.slice().sort((a, b) => pd(b.payDate) - pd(a.payDate));
  return head("Payroll", "Every deduction follows each country's current rules. Preview, approve, then mark as paid once the bank transfer goes out.", dr ? "" : `<button class="btn primary" data-act="start-run" ${active().length ? "" : "disabled"}>${ic("plus")} Start ${esc(periodLabel(iso(nd)))} run</button>`)
  + (run ? runCard(run) : `<section class="card">${empty("No payroll runs yet", active().length ? `Your next pay day is ${dday(nd)}. Start a run to preview everyone's pay — nothing is final until you approve it.` : "Add employees first.", active().length ? `<button class="btn primary" data-act="start-run">Preview ${esc(periodLabel(iso(nd)))} payroll</button>` : `<button class="btn primary" data-act="add-emp">Add employee</button>`)}</section>`)
  + (hist.length ? `<section class="card"><header><h2>Run history</h2></header><div class="scroll"><table class="stack"><thead><tr><th>Period</th><th>Pay date</th><th class="num">People</th><th class="num">Net pay (${homeCcy()})</th><th>Status</th><th></th></tr></thead><tbody>${hist.map((r) => { const t = totals(r.lines).find((x) => x.ccy === homeCcy()); return `<tr><td><b>${esc(periodLabel(r.payDate, r.frequency))}</b></td><td>${dshort(pd(r.payDate))}</td><td class="num">${r.lines.length}</td><td class="num">${t ? money(t.net, t.ccy, 0) : "—"}</td><td>${runTag(r)}</td><td><button class="btn sm" data-act="open-run" data-id="${r.id}">${r.id === (run && run.id) ? "Showing" : "Open"}</button></td></tr>`; }).join("")}</tbody></table></div></section>` : "");
};
V.compliance = () => {
  if (!st.visitedCompliance) { st.visitedCompliance = true; save(); }
  const fs = filings(2), c = C[ui.lib] || C.JM, calc = R.payslip({ country: ui.lib, salary: Number(ui.libPay || defaultPay(ui.lib)) }, "monthly", st.company);
  return head("Filings and rules", "Your statutory calendar and the rules " + esc(APP) + " uses for each country. Mark returns as filed to keep a clean record.")
  + `<section class="card"><header><h2>Filing calendar</h2><span class="sub">This month and the next two · ${inUse().map((k) => esc(C[k].name)).join(", ")}</span></header>${fs.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Due</th><th>Filing</th><th>Country</th><th>Covers</th><th>Status</th><th></th></tr></thead><tbody>${fs.map((f) => `<tr><td><b>${dday(f.due)}</b>${f.weekend ? '<br><span class="tiny muted">Weekend — check the agency\'s rule</span>' : ""}</td><td>${esc(f.name)}${f.confirm ? ' <span class="tag">Confirm date</span>' : ""}</td><td>${esc(C[f.country].name)}</td><td>${esc(f.covers)}</td><td>${fstatus(f)}</td><td>${f.filed ? `<button class="btn sm ghost" data-act="unfile" data-id="${esc(f.key)}">Undo</button>` : `<button class="btn sm" data-act="file" data-id="${esc(f.key)}">Mark filed</button>`}</td></tr>`).join("")}</tbody></table></div>` : empty("No filings", "Add employees to see deadlines.")}</section>
  <section class="card"><header><div><h2>Rules library</h2><span class="sub">Pick a country to see rates, leave and deadlines, and try a salary</span></div></header><div class="chips" role="group" aria-label="Country">${Object.entries(C).map(([k, x]) => `<button class="chip" data-act="lib" data-id="${k}" aria-pressed="${ui.lib === k}">${esc(x.name)}</button>`).join("")}</div>
    <div class="grid g2" style="margin-top:16px"><div><h3>${esc(c.name)} · ${c.currency}</h3><p>${esc(c.summary)}</p><p class="small muted">Collected by ${esc(c.authority)}. Rules as of ${esc(c.asOf)}.</p>
      <div class="list small"><div><b>Minimum wage</b><br>${money(c.minWage.amount, c.currency)} per ${c.minWage.per} (since ${esc(c.minWage.since)})</div><div><b>Vacation</b><br>${c.leave.vacation(0) === c.leave.vacation(12) ? c.leave.vacation(0) + " working days a year" : esc(c.leave.note)}</div><div><b>Sick leave</b><br>${c.leave.sick ? c.leave.sick + " paid days a year" : "Paid through national insurance"}</div><div><b>Maternity</b><br>${esc(c.leave.maternity)}</div><div><b>Deadlines</b><br>${c.filings.map((f) => esc(f.name) + (f.monthly ? " — " + f.day + "th of the next month" : " — " + new Date(2026, f.month - 1, f.day).toLocaleString("en-GB", { day: "numeric", month: "long" }))).join("<br>")}</div></div>
      ${c.estimate ? `<p class="note warn small">${ic("alert", 14)} ${esc(c.estimate)}</p>` : ""}</div>
      <div class="slip"><label class="f">Try a monthly salary (${c.currency})<input class="inp" type="number" min="0" step="100" inputmode="decimal" id="libpay" data-live="libPay" value="${esc(ui.libPay || defaultPay(ui.lib))}"></label><div id="libslip">${slipLines(calc)}</div></div></div>
    <h3 style="margin-top:16px">Sources</h3><ul class="small">${c.sources.map((s) => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join("")}</ul></section>
  <section class="card"><header><h2>Where ${esc(APP)} works</h2></header><div class="grid g3"><div><span class="tag ok">Live now</span><ul class="small">${Object.values(C).map((x) => `<li>${esc(x.name)}</li>`).join("")}</ul></div><div><span class="tag info">Next: more English-speaking countries</span><ul class="small">${R.ROADMAP.english.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div><span class="tag">Then: other languages</span><ul class="small">${R.ROADMAP.other.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div><p class="tiny muted">Rates were researched in November 2026 from the sources listed. Confirm with the tax authority or a payroll professional before paying real staff.</p></section>`;
};
const defaultPay = (k) => ({ JM: 150000, TT: 12000, BB: 5000, GY: 250000, BS: 3000, KY: 4500, LC: 4000 }[k] || 1000);
function slipLines(s, ytdT) {
  const ln = (a, b, how, cls = "") => `<div class="ln ${cls}"><span>${esc(a)}${how ? `<span class="how">${esc(how)}</span>` : ""}</span><span class="num">${b}</span></div>`;
  return `<div>${(s.earn || []).length ? `<h3>Earnings</h3>${s.earn.map((x) => ln(x.label, money(x.amount, s.currency), x.how)).join("")}` : ""}${ln("Gross pay", money(s.gross, s.currency), "", (s.earn || []).length ? "tot" : "")}<h3 style="margin-top:10px">Deductions</h3>${s.ee.length ? s.ee.map((x) => ln(x.label, "− " + money(x.amount, s.currency), x.how)).join("") : '<p class="small muted">None</p>'}${ln("Total deductions", "− " + money(s.eeTotal, s.currency), "", "tot")}
    <div class="ln" style="margin-top:8px"><span><b>Net pay</b></span><span class="net num">${money(s.takeHome != null ? s.takeHome : s.net, s.currency)}</span></div>${(s.reimb || []).length ? s.reimb.map((x) => ln("+ " + x.label, money(x.amount, s.currency), x.how)).join("") + ln("Paid to bank", money(s.net, s.currency), "", "tot") : ""}<h3 style="margin-top:10px">Employer contributions</h3>${s.er.length ? s.er.map((x) => ln(x.label, money(x.amount, s.currency), x.how)).join("") : '<p class="small muted">None</p>'}${ln("Total cost to employer", money(s.cost, s.currency), "", "tot")}
    ${ytdT ? `<p class="tiny muted">Year to date: gross ${money(ytdT.gross, s.currency)} · deductions ${money(ytdT.ee, s.currency)} · net ${money(ytdT.net, s.currency)}</p>` : ""}</div>`;
}

V.reports = () => {
  const runs = st.runs.slice().sort((a, b) => pd(b.payDate) - pd(a.payDate)), r = runs.find((x) => x.id === ui.rptRun) || runs[0];
  if (!r) return head("Reports", "Cost and remittance reports for each payroll run.") + `<section class="card">${empty("No payroll runs yet", "Run payroll once and your reports fill in.", `<button class="btn primary" data-act="start-run">Start a run</button>`)}</section>`;
  const ccys = [...new Set(r.lines.map((l) => l.slip.currency))], ccy = ccys.includes(ui.rptCcy) ? ui.rptCcy : ccys.includes(homeCcy()) ? homeCcy() : ccys[0], lines = r.lines.filter((l) => l.slip.currency === ccy);
  const byDept = {}; lines.forEach((l) => (byDept[l.dept] = (byDept[l.dept] || 0) + l.slip.cost)); const max = Math.max(...Object.values(byDept), 1);
  const ag = {}; lines.forEach((l) => { l.slip.ee.forEach((x) => { const k = x.label.replace(" (employer)", ""); ag[k] = ag[k] || { ee: 0, er: 0 }; ag[k].ee += x.amount; }); l.slip.er.forEach((x) => { const k = x.label.replace(" (employer)", ""); ag[k] = ag[k] || { ee: 0, er: 0 }; ag[k].er += x.amount; }); });
  const hc = {}; active().forEach((e) => (hc[e.country] = (hc[e.country] || 0) + 1)); const hmax = Math.max(...Object.values(hc), 1);
  return head("Reports", "What each run cost and what you owe each agency.", `<label class="sr" for="rr">Run</label><select id="rr" class="inp" data-bind="rptRun">${runs.map((x) => `<option value="${x.id}" ${x.id === r.id ? "selected" : ""}>${esc(periodLabel(x.payDate, x.frequency))}</option>`).join("")}</select>`)
  + `<div class="seg" role="group" aria-label="Currency">${ccys.map((c) => `<button data-act="rptccy" data-id="${c}" aria-pressed="${c === ccy}">${c}</button>`).join("")}</div>
  <div class="grid g2"><section class="card"><header><h2>Cost by team</h2><span class="sub">${ccy} · pay plus employer contributions</span></header>${Object.entries(byDept).sort((a, b) => b[1] - a[1]).map(([d, v]) => `<div class="bar"><span>${esc(d)}</span><span class="t"><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><span class="num small">${money(v, ccy, 0)}</span></div>`).join("")}</section>
    <section class="card"><header><h2>Headcount by country</h2><span class="sub">Active today</span></header>${Object.entries(hc).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="bar"><span>${esc(C[k].name)}</span><span class="t"><i class="c" style="width:${(v / hmax * 100).toFixed(1)}%"></i></span><span class="num small">${v}</span></div>`).join("")}</section></div>
  <section class="card"><header><div><h2>What to remit</h2><span class="sub">${esc(periodLabel(r.payDate, r.frequency))} · ${ccy} · employee and employer shares</span></div><button class="btn sm" data-act="copy-remit" data-id="${r.id}|${ccy}">${ic("copy", 16)} Copy CSV</button></header><div class="scroll"><table class="stack"><thead><tr><th>Item</th><th class="num">Employee</th><th class="num">Employer</th><th class="num">Total</th></tr></thead><tbody>${Object.entries(ag).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${money(v.ee, ccy)}</td><td class="num">${money(v.er, ccy)}</td><td class="num"><b>${money(v.ee + v.er, ccy)}</b></td></tr>`).join("")}</tbody></table></div></section>`;
};

V.console = () => { if (!ui.term.length) termIntro(); return head("Admin console", "Keyboard control for the HR and payroll team. Type <b>help</b> for every command; the up arrow recalls history.") + `<section class="term" aria-label="Admin console"><div class="out" id="termout" aria-live="polite">${termOut()}</div><div class="chips" style="margin-top:10px">${["help", "jobs", "pipeline j1", "hires", "timesheets", "payroll preview", "deadlines", "calc TT 15000"].map((c) => `<button data-act="term-run" data-id="${c}">${c}</button>`).join("")}</div><form data-form="term"><span aria-hidden="true">›</span><label class="sr" for="termin">Command</label><input id="termin" name="cmd" autocomplete="off" spellcheck="false" placeholder="Type a command, e.g. find kimone"></form></section>`; };

V.help = () => {
  const q = ui.helpQ.toLowerCase(), arts = HELP.filter((a) => (!a.r || a.r === st.role) && (!q || (a.t + " " + a.b).toLowerCase().includes(q)));
  return head("Help and tutorials", "Short guides for every part of " + esc(APP) + ". Replay the welcome or the tour at any time.")
  + `<div class="grid g3"><button class="card tile" data-act="tour"><h3>Take the tour</h3><p class="small muted">One minute, point by point.</p></button><button class="card tile" data-act="welcome"><h3>Replay the welcome</h3><p class="small muted">Your data stays as it is.</p></button><button class="card tile" data-act="pal"><h3>Search everything</h3><p class="small muted">Ctrl K (⌘ K on Mac) from anywhere.</p></button></div>
  <section class="card"><label class="sr" for="hq">Search help</label><input id="hq" class="inp" placeholder="Search help, e.g. timesheet, offer, NIS" value="${esc(ui.helpQ)}" data-bind="helpQ">${arts.length ? arts.map((a) => `<details class="faq"><summary>${esc(a.t)}</summary>${a.b}</details>`).join("") : empty("No articles match", "Try another word.")}</section>`;
};
const HELP = [
  { r: "employee", t: "Clock in, take breaks and clock out", b: "<p>Use <b>Clock in</b> on your Home page or in the header. Start and end breaks so they're not counted. When you clock out, the entry lands on this week's timesheet.</p>" },
  { r: "employee", t: "Submit your timesheet", b: "<ol><li>Open <b>Time clock</b>.</li><li>Check each day. Forgot to clock in? Use <b>Add missed time</b>.</li><li>Choose <b>Submit timesheet</b>. HR approves it before payroll, or returns it with a note.</li></ol>" },
  { r: "employee", t: "Request time off", b: "<p>Go to <b>Time off → Request time off</b>. Your balance follows your country's minimum, plus anything extra your company gives. You'll get a notification when HR decides.</p>" },
  { r: "employee", t: "Apply for an internal role", b: "<p>Open <b>Careers</b>, pick a role and choose <b>Apply internally</b>. You can also refer a friend. Track your applications at the top of the page.</p>" },
  { r: "employee", t: "Goals and your review", b: "<p>Add goals in <b>Goals and reviews</b> and update progress as you go. When a review cycle opens, start your self-assessment there; you can save a draft.</p>" },
  { t: "Use the community board", b: "<p><b>Community</b> is for company news, shout-outs, events and questions. React with a heart, reply in the thread, and filter by channel. Only HR can post announcements or pin posts.</p>" },
  { r: "hr", t: "Post a job and run the pipeline", b: "<ol><li><b>Recruiting → Post a job</b>. Choose whether it's internal only or also public.</li><li>In <b>Pipeline</b>, move candidates with the arrows or open a card to rate them, add notes and book interviews.</li><li>Choose <b>Hire</b> to send them straight to onboarding.</li></ol>" },
  { r: "hr", t: "Onboard a new hire", b: "<p>Every new hire gets a checklist split between HR, IT, their manager and themselves, including the tax and social security IDs their country needs. When it's done, choose <b>Add to People</b> to put them on payroll.</p>" },
  { r: "hr", t: "Approve timesheets", b: "<p><b>Timesheets</b> lists weeks waiting for approval, with overtime over 40 hours highlighted. Approve, or return with a note so the employee can fix it.</p>" },
  { r: "hr", t: "Run payroll", b: "<ol><li><b>Payroll → Start run</b> fills in everyone active.</li><li>Check payslips — deductions follow each person's country.</li><li>Approve, pay from your bank, then <b>Mark as paid</b>. Payslips appear in each employee's view.</li></ol>" },
  { r: "hr", t: "How deductions are worked out", b: "<p>Each country has its own engine. Jamaica takes NIS first, then Education Tax on pay after NIS and pension, then PAYE above the threshold. Trinidad and Tobago adds the weekly Health Surcharge. The Bahamas and Cayman have no income tax. <b>Filings and rules</b> shows every rate with sources.</p>" },
  { r: "hr", t: "Use the admin console", b: "<p>Try <code>jobs</code>, <code>pipeline j1</code>, <code>hires</code>, <code>timesheets</code>, <code>calc BB 6000</code> or <code>deadlines</code>. Every change is written to the audit log.</p>" },
  { t: "Keyboard shortcuts", b: "<ul><li><b>Ctrl K</b> or <b>⌘ K</b>: search and commands</li><li><b>Esc</b>: close a window or the tour</li></ul>" },
  { t: "Where is my data kept?", b: "<p>In this preview, data is saved in this browser only, and sign-in picks a sample account without a password. The deployed version uses a secure database with real sign-in (email link or your company's Google or Microsoft account) and permissions enforced on the server.</p>" }
];

V["company-settings"] = () => {
  const co = st.company, hasKY = active().some((e) => e.country === "KY");
  return head("Company settings", "Your company, pay schedule and who has access.")
  + `<form class="card" data-form="company"><header><h2>Company</h2></header><div class="grid g2"><label class="f">Company name<input name="name" required value="${esc(co.name)}"></label><label class="f">Your first name<input name="contact" value="${esc(co.contact)}"></label>
    <label class="f">Head office country<select name="country">${Object.entries(C).map(([k, c]) => `<option value="${k}" ${co.country === k ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label><label class="f">Industry<input name="industry" value="${esc(co.industry)}"></label>
    <label class="f">Pay frequency<select name="frequency">${["monthly", "fortnightly", "weekly"].map((x) => `<option ${co.frequency === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="f">Monthly pay day<input name="payDay" type="number" min="1" max="31" value="${esc(co.payDay)}"><span class="hint">If the month is shorter, the last day is used.</span></label>
    ${hasKY || co.healthPremium ? `<label class="f">Cayman health premium per employee (CI$ a month)<input name="healthPremium" type="number" min="0" step="1" value="${esc(co.healthPremium)}"><span class="hint">Employer pays at least half by law.</span></label>` : ""}</div><div class="row" style="margin-top:14px"><button class="btn primary">Save changes</button></div></form>
  <section class="card"><header><h2>Team access</h2><button class="btn sm" data-act="invite">${ic("plus", 16)} Invite</button></header>${st.invites.length ? `<div class="list">${st.invites.map((i, n) => `<div class="row spread"><span><b>${esc(i.name)}</b> · ${esc(i.email)}</span><span class="row"><span class="tag pri">${esc(i.role)}</span><button class="btn sm ghost" data-act="del-invite" data-id="${n}">Remove</button></span></div>`).join("")}</div><p class="tiny muted">In this demo, invitations are saved but not emailed.</p>` : empty("Just you for now", "Invite another HR admin or a manager.")}</section>
  <section class="card"><header><h2>Your data</h2></header><p class="small muted">Everything is stored in this browser only. Copy a backup any time.</p><div class="row"><button class="btn" data-act="copy-json">${ic("copy", 16)} Copy all data</button><button class="btn" data-act="reset-demo">Load sample company</button><button class="btn" data-act="reset-blank">Start fresh</button><button class="btn ghost" data-act="welcome">Replay welcome</button></div></section>`;
};

/* ---------- modals ---------- */
const wrap = (title, body, foot, wide) => `<div class="scrim" data-act="scrim"><div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="mt"><header><h2 id="mt">${title}</h2><button class="x" data-act="close" aria-label="Close">×</button></header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ""}</div></div>`;
function modal() {
  const m = ui.modal; if (!m) return "";
  const M = MODALS[m.type]; return M ? M(m) : "";
}
const opts = (list, sel) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? "selected" : ""}>${esc(l)}</option>`).join("");
const countryOpts = (sel) => opts(Object.entries(C).map(([k, c]) => [k, c.name]), sel);
const MODALS = {
  emp: (m) => wrap(m.id ? "Edit employee" : "Add employee", empForm(m.id ? emp(m.id) : null)),
  view: (m) => { const e = emp(m.id); if (!e) return ""; const c = C[e.country], b = balance(e), hr = st.role === "hr";
    return wrap(esc(fullName(e)), `<div class="row">${av(fullName(e), "lg")}<div><b>${esc(e.title)}</b><br><span class="muted">${esc(e.dept)} · ${esc(c.name)} · since ${e.start ? dshort(pd(e.start)) : "—"}</span><br><span class="small">${esc(e.email)}${e.manager ? " · reports to " + esc(fullName(emp(e.manager))) : ""}</span></div></div>
      ${hr ? `<div class="grid g2"><div class="note"><b>${esc(c.ids[0])}</b><br>${esc(e.taxId || "Missing")}</div>${c.ids[1] ? `<div class="note"><b>${esc(c.ids[1])}</b><br>${esc(e.nisId || "Missing")}</div>` : ""}</div><h3>Next payslip (estimate)</h3><div class="slip">${slipLines(estSlip(e), ytd(e.id))}</div><h3>Time off this year</h3><p>${b.left} of ${b.ent} vacation days left${b.pending ? ` · ${b.pending} pending` : ""}.</p>` : `<div class="row"><button class="btn primary" data-act="meet-with" data-id="${e.id}">${ic("video", 16)} Schedule a meeting</button><button class="btn" data-act="kudos-for" data-id="${e.id}">${ic("heart", 16)} Give kudos</button></div>`}`,
      hr ? `${e.status === "active" ? `<button class="btn ghost" data-act="offboard" data-id="${e.id}">Mark as left</button>` : `<button class="btn ghost" data-act="reactivate" data-id="${e.id}">Reactivate</button>`}<button class="btn" data-act="as-emp" data-id="${e.id}">See their view</button><button class="btn primary" data-act="edit-emp" data-id="${e.id}">Edit</button>` : "", hr); },
  slip: (m) => { const [rid, eid] = m.id.split("|"), r = st.runs.find((x) => x.id === rid), l = r && r.lines.find((x) => x.empId === eid); if (!l) return "";
    return wrap("Payslip", `<div class="row spread"><div><b>${esc(l.name)}</b><br><span class="muted small">${esc(l.title)} · ${esc(C[l.country].name)}</span></div><div class="num"><b>${esc(periodLabel(r.payDate, r.frequency))}</b><br><span class="muted small">Pay date ${dshort(pd(r.payDate))}</span></div></div><div class="slip">${slipLines(l.slip, r.status === "paid" ? ytd(eid) : null)}</div><p class="tiny muted">${esc(st.company.name)} · ${esc(C[l.country].name)} rules as of ${esc(C[l.country].asOf)}.</p>`, `<button class="btn" data-act="copy-slip" data-id="${m.id}">${ic("copy", 16)} Copy as text</button><button class="btn primary" data-act="close">Done</button>`); },
  leave: () => { const people = st.role === "employee" ? [emp(st.me)] : active();
    return wrap("Request time off", `<form data-form="leave" class="grid"><label class="f">Employee<select name="empId">${people.map((e) => `<option value="${e.id}">${esc(fullName(e))}</option>`).join("")}</select></label><label class="f">Type<select name="type"><option value="vacation">Vacation</option><option value="sick">Sick leave</option><option value="maternity">Maternity or paternity</option><option value="unpaid">Unpaid leave</option></select></label><div class="grid g2"><label class="f">First day<input type="date" name="from" required></label><label class="f">Last day<input type="date" name="to" required></label></div><label class="f">Note (optional)<textarea name="note" placeholder="Anything HR should know"></textarea></label><div class="row"><button class="btn primary">Send request</button></div></form>`); },
  invite: () => wrap("Invite someone", `<form data-form="invite" class="grid"><label class="f">Name<input name="name" required></label><label class="f">Work email<input name="email" type="email" required></label><label class="f">Access<select name="role"><option>HR admin</option><option>Manager</option></select></label><p class="note small">In this demo the invitation is saved but not emailed.</p><div class="row"><button class="btn primary">Save invitation</button></div></form>`),
  confirm: (m) => wrap(esc(m.title), `<p>${esc(m.text)}</p>`, `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="confirm-yes">${esc(m.yes)}</button>`),
  text: (m) => wrap(esc(m.title), `<p class="small muted">Copying isn't allowed here, so select the text below and copy it yourself.</p><textarea class="inp" style="min-height:260px;font-family:ui-monospace,monospace" readonly>${esc(m.text)}</textarea>`, `<button class="btn primary" data-act="close">Done</button>`),
  pal: () => `<div class="scrim" data-act="scrim"><div class="modal pal" role="dialog" aria-modal="true" aria-label="Search and commands"><label class="sr" for="palq">Search</label><input id="palq" placeholder="Search people, jobs, pages or actions…" value="${esc(ui.pal.q)}" autocomplete="off"><ul id="pallist" role="listbox">${palList()}</ul></div></div>`,
  job: (m) => { const j = (m.id && job(m.id)) || { title: "", dept: "", country: st.company.country, city: "", type: "Full-time", openings: 1, range: "", status: "open", internal: true, external: true, desc: "", manager: st.me };
    return wrap(m.id ? "Edit job" : "Post a job", `<form class="grid" data-form="job" data-id="${esc(m.id || "")}"><div class="grid g2"><label class="f">Job title<input name="title" required value="${esc(j.title)}"></label><label class="f">Team<input name="dept" required value="${esc(j.dept)}" list="depts"><datalist id="depts">${[...new Set(st.employees.map((e) => e.dept))].map((d) => `<option>${esc(d)}</option>`).join("")}</datalist></label></div>
      <div class="grid g2"><label class="f">Country<select name="country">${countryOpts(j.country)}</select></label><label class="f">City or site<input name="city" required value="${esc(j.city)}"></label></div>
      <div class="grid g3"><label class="f">Type<select name="type">${opts(["Full-time", "Part-time", "Contract", "Seasonal"].map((x) => [x, x]), j.type)}</select></label><label class="f">Openings<input name="openings" type="number" min="1" value="${esc(j.openings)}"></label><label class="f">Status<select name="status">${opts([["open", "Open"], ["draft", "Draft"], ["closed", "Closed"]], j.status)}</select></label></div>
      <div class="grid g2"><label class="f">Pay range<input name="range" value="${esc(j.range)}" placeholder="e.g. J$110,000–130,000 a month"></label><label class="f">Hiring manager<select name="manager">${opts(active().map((e) => [e.id, fullName(e)]), j.manager)}</select></label></div>
      <label class="f">Description<textarea name="desc" required>${esc(j.desc)}</textarea></label>
      <fieldset style="border:0;padding:0;margin:0" class="row"><legend class="sr">Who can see it</legend><label class="row small" style="font-weight:600"><input type="checkbox" name="internal" ${j.internal ? "checked" : ""} style="width:18px;height:18px"> Show to employees in Careers</label><label class="row small" style="font-weight:600"><input type="checkbox" name="external" ${j.external ? "checked" : ""} style="width:18px;height:18px"> Advertise publicly</label></fieldset>
      <div class="row"><button class="btn primary">${m.id ? "Save job" : "Post job"}</button></div></form>`); },
  cand: (m) => { const c = cand(m.id); if (!c) return ""; const j = job(c.jobId), si = STAGES.indexOf(c.stage);
    return wrap(esc(c.name), `<div class="row">${av(c.name, "lg")}<div><b>${esc(j ? j.title : "")}</b><br><span class="small muted">${esc(c.source)}${c.internalEmp ? " · current employee" : ""} · applied ${dshort(pd(c.applied))} · ${esc(c.email)}</span></div></div>
      <div><div class="small muted" style="margin-bottom:6px">Stage</div><div class="seg" role="group" aria-label="Stage">${[...STAGES, "Rejected"].map((s) => `<button data-act="set-stage" data-id="${c.id}|${s}" aria-pressed="${c.stage === s}">${s === "Rejected" ? "Not progressed" : s}</button>`).join("")}</div></div>
      <div><div class="small muted" style="margin-bottom:6px">Rating</div><div class="row">${[1, 2, 3, 4, 5].map((n) => `<button class="btn icon sm" data-act="rate" data-id="${c.id}|${n}" aria-label="${n} star${n > 1 ? "s" : ""}" aria-pressed="${c.rating >= n}" style="color:${c.rating >= n ? "#d99a1e" : "var(--muted)"}">★</button>`).join("")}</div></div>
      <form class="grid" data-form="cand-notes" data-id="${c.id}"><label class="f">Notes<textarea name="notes" placeholder="Interview notes, references, salary expectations">${esc(c.notes)}</textarea></label><div class="row"><button class="btn sm">Save notes</button></div></form>`,
      `<button class="btn" data-act="interview" data-id="${c.id}">${ic("video", 16)} Schedule interview</button>${si >= 0 && c.stage !== "Hired" ? `<button class="btn primary" data-act="hire" data-id="${c.id}">${ic("userplus", 16)} Hire and start onboarding</button>` : ""}`, true); },
  addcand: (m) => wrap("Add a candidate", `<form class="grid" data-form="addcand" data-id="${m.id}"><div class="grid g2"><label class="f">Full name<input name="name" required></label><label class="f">Email<input name="email" type="email"></label></div><label class="f">Source<select name="source">${["Careers site", "Referral", "LinkedIn", "Job fair", "Agency", "Internal"].map((x) => `<option>${x}</option>`).join("")}</select></label><div class="row"><button class="btn primary">Add to pipeline</button></div></form>`),
  apply: (m) => { const j = job(m.id), e = emp(st.me); return wrap("Apply: " + esc(j.title), `<p class="small">${esc(j.dept)} · ${esc(j.city)}, ${esc(C[j.country].name)} · ${esc(j.range)}</p><p>${esc(j.desc)}</p><form class="grid" data-form="apply" data-id="${j.id}"><label class="f">Why are you interested?<textarea name="why" required placeholder="What you'd bring and what you want to learn"></textarea></label><p class="note small">Your application goes to HR as an internal candidate, ${esc(fullName(e))}. Your manager is only told if you move to interview.</p><div class="row"><button class="btn primary">Send application</button></div></form>`); },
  refer: (m) => { const j = job(m.id); return wrap("Refer someone: " + esc(j.title), `<form class="grid" data-form="refer" data-id="${j.id}"><div class="grid g2"><label class="f">Their name<input name="name" required></label><label class="f">Their email<input name="email" type="email" required></label></div><label class="f">Why are they a good fit?<textarea name="why"></textarea></label><div class="row"><button class="btn primary">Send referral</button></div></form>`); },
  hire: (m) => { const c = m.candId ? cand(m.candId) : null, j = c ? job(c.jobId) : null;
    return wrap("Add a new hire", `<form class="grid" data-form="hire" data-id="${esc(m.candId || "")}"><div class="grid g2"><label class="f">Full name<input name="name" required value="${esc(c ? c.name : "")}"></label><label class="f">Job title<input name="title" required value="${esc(j ? j.title : "")}"></label></div>
      <div class="grid g2"><label class="f">Team<input name="dept" required value="${esc(j ? j.dept : "")}"></label><label class="f">Country<select name="country">${countryOpts(j ? j.country : st.company.country)}</select></label></div>
      <div class="grid g3"><label class="f">Start date<input type="date" name="start" required value="${iso(addDays(today(), 14))}"></label><label class="f">Monthly pay<input type="number" name="salary" min="0" step="0.01" required></label><label class="f">Manager<select name="manager">${opts(active().map((e) => [e.id, fullName(e)]), j ? j.manager : "")}</select></label></div>
      <p class="note small">We'll create a 10-step checklist across HR, IT, the manager and the new hire, including the tax and social security IDs their country needs.</p><div class="row"><button class="btn primary">Start onboarding</button></div></form>`); },
  onb: (m) => { const o = st.onboard.find((x) => x.id === m.id); if (!o) return ""; const p = onbPct(o), hrDone = o.tasks.filter((t) => t.owner === "HR").every((t) => t.done);
    return wrap(esc(o.name) + " · onboarding", `<div class="row spread"><span class="muted">${esc(o.title)} · ${esc(o.dept)} · ${esc(C[o.country].name)} · starts ${dlong(pd(o.start))}</span><b>${p}%</b></div>${meter(p)}
      ${["HR", "IT", "Manager", "New hire"].map((w) => `<div><h3 style="margin:8px 0 2px">${w}</h3>${o.tasks.filter((t) => t.owner === w).map((t) => `<label class="check ${t.done ? "done" : ""}"><input type="checkbox" data-task="${o.id}|${t.id}" ${t.done ? "checked" : ""}><span class="tt">${esc(t.t)}</span></label>`).join("")}</div>`).join("")}`,
      `${o.status === "active" ? `<span class="small muted grow">${hrDone ? "HR steps done — ready to add to People." : "Finish HR's steps to add them to People."}</span><button class="btn primary" data-act="onb-finish-hire" data-id="${o.id}" ${hrDone ? "" : "disabled"}>Add to People</button>` : '<span class="tag ok">Added to People</span>'}`, true); },
  meeting: (m) => { const pre = m.with ? [m.with] : [];
    return wrap(m.candId ? "Schedule interview" : "Schedule a meeting", `<form class="grid" data-form="meeting" data-id="${esc(m.candId || "")}"><label class="f">Title<input name="title" required value="${esc(m.title || "")}"></label><div class="grid g3"><label class="f">Date<input type="date" name="date" required value="${iso(addDays(today(), 1))}"></label><label class="f">Time<input type="time" name="time" required value="10:00"></label><label class="f">Length<select name="dur">${opts([["15", "15 min"], ["30", "30 min"], ["45", "45 min"], ["60", "1 hour"], ["90", "1.5 hours"]], m.candId ? "45" : "30")}</select></label></div>
      <label class="f">Where<input name="where" value="${m.candId ? "Video call" : ""}" placeholder="Room, office or video call"></label>
      <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;font-size:13.5px;margin-bottom:6px">Invite</legend><div class="chips" style="max-height:180px;overflow:auto">${active().filter((e) => e.id !== actorId()).map((e) => `<label class="chip"><input type="checkbox" name="who" value="${e.id}" ${pre.includes(e.id) ? "checked" : ""}> ${esc(fullName(e))}</label>`).join("")}</div></fieldset>
      <p class="tiny muted">In this demo, invitations appear in each person's Meetings page; no email is sent.</p><div class="row"><button class="btn primary">Schedule</button></div></form>`); },
  goal: () => wrap("Add a goal", `<form class="grid" data-form="goal"><label class="f">Goal<input name="title" required placeholder="Make it specific and measurable"></label><label class="f">Due<input type="date" name="due" value="${iso(addDays(today(), 90))}"></label><div class="row"><button class="btn primary">Add goal</button></div></form>`),
  goalupd: (m) => { const g = st.goals.find((x) => x.id === m.id); return wrap("Update progress", `<form class="grid" data-form="goalupd" data-id="${g.id}"><p><b>${esc(g.title)}</b></p><label class="f">Progress: <output id="gpo">${g.progress}%</output><input type="range" name="progress" min="0" max="100" step="5" value="${g.progress}" data-out="gpo"></label><label class="f">What's changed?<textarea name="text" placeholder="A line for you and your manager"></textarea></label><div class="row"><button class="btn primary">Save update</button></div></form>`); },
  review: () => { const r = st.reviews[st.me] || {}; return wrap(esc(st.reviews.cycle) + ": self-assessment", `<form class="grid" data-form="review"><label class="f">What went well this year?<textarea name="q1">${esc(r.q1 || "")}</textarea></label><label class="f">What would you do differently?<textarea name="q2">${esc(r.q2 || "")}</textarea></label><label class="f">What do you want to work on next year?<textarea name="q3">${esc(r.q3 || "")}</textarea></label><div class="row"><button class="btn" name="mode" value="draft">Save draft</button><button class="btn primary" name="mode" value="submit">Submit to manager</button></div></form>`); },
  punch: (m) => { const ws = pd(m.id); return wrap("Add missed time", `<form class="grid" data-form="punch"><label class="f">Day<select name="date">${Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((d) => d <= today()).map((d) => `<option value="${iso(d)}">${dday(d)}</option>`).join("")}</select></label><div class="grid g3"><label class="f">In<input type="time" name="in" required value="08:00"></label><label class="f">Out<input type="time" name="out" required value="16:30"></label><label class="f">Break (min)<input type="number" name="breakMin" min="0" step="5" value="30"></label></div><label class="f">Reason<input name="note" placeholder="e.g. forgot to clock in"></label><div class="row"><button class="btn primary">Add entry</button></div></form>`); },
  tsview: (m) => { const [id, w] = m.id.split("|"), e = emp(id), ps = punchesIn(id, pd(w)); return wrap(esc(fullName(e)) + " · week of " + dday(pd(w)), `<div class="scroll"><table><thead><tr><th>Day</th><th>In</th><th>Out</th><th>Break</th><th class="num">Hours</th></tr></thead><tbody>${ps.map((p) => `<tr><td>${dday(pd(p.date))}</td><td>${esc(p.in)}${locTag(p)}</td><td>${esc(p.out)}</td><td>${p.breakMin || 0} min</td><td class="num">${hrs(pMin(p))}</td></tr>`).join("")}<tr><td><b>Total</b></td><td></td><td></td><td></td><td class="num"><b>${hrs(weekMin(id, pd(w)))}</b></td></tr></tbody></table></div>`, st.ts[m.id] === "submitted" ? `<button class="btn" data-act="ts-back" data-id="${m.id}">Return</button><button class="btn primary" data-act="ts-ok" data-id="${m.id}">Approve</button>` : ""); },
  kudos: (m) => wrap("Give kudos to " + esc(fullName(emp(m.id))), `<form class="grid" data-form="kudos" data-id="${m.id}"><label class="f">What did they do?<textarea name="body" required></textarea></label><div class="row"><button class="btn primary">Post kudos</button></div></form>`)
};

function empForm(e) {
  const x = e || { first: "", last: "", email: "", title: "", dept: "", country: st.company.country, payType: "salary", salary: "", rate: "", otEligible: false, access: "employee", bank: {}, start: iso(today()), taxId: "", nisId: "", pensionPct: 0, hoursPerWeek: 40, manager: "" };
  const hourly = x.payType === "hourly", bk = x.bank || {};
  const c = C[x.country], depts = [...new Set(st.employees.map((y) => y.dept))], mw = c.minWage;
  return `<form data-form="emp" class="grid" data-id="${e && e.id ? e.id : ""}">
    <div class="grid g2"><label class="f">First name<input name="first" required value="${esc(x.first)}"></label><label class="f">Last name<input name="last" required value="${esc(x.last)}"></label></div>
    <div class="grid g2"><label class="f">Job title<input name="title" required value="${esc(x.title)}"></label><label class="f">Team<input name="dept" list="depts2" required value="${esc(x.dept)}"><datalist id="depts2">${depts.map((d) => `<option>${esc(d)}</option>`).join("")}</datalist></label></div>
    <div class="grid g2"><label class="f">Country of employment<select name="country" data-recountry>${countryOpts(x.country)}</select><span class="hint">Sets currency, deductions and leave rules.</span></label><label class="f">Pay type<select name="payType" data-recountry><option value="salary" ${hourly ? "" : "selected"}>Salary (monthly)</option><option value="hourly" ${hourly ? "selected" : ""}>Hourly (paid from timesheets)</option></select></label></div>
    <div class="grid g2">${hourly ? `<label class="f">Hourly rate (${c.currency})<input name="rate" type="number" min="0" step="0.01" required value="${esc(x.rate)}" inputmode="decimal"><span class="hint">Minimum: ${money(R.minHourly(x.country), c.currency)} an hour</span></label>` : `<label class="f">Monthly pay (${c.currency})<input name="salary" type="number" min="0" step="0.01" required value="${esc(x.salary)}" inputmode="decimal"><span class="hint">Minimum wage: ${money(mw.amount, c.currency)} per ${mw.per}</span></label>`}
    <label class="check" style="align-self:end"><input type="checkbox" name="otEligible" ${x.otEligible || hourly ? "checked" : ""}><span>Eligible for overtime pay<br><span class="tiny muted">${esc(R.OT[x.country].note.split(".")[0])}.</span></span></label></div>
    <div class="grid g2"><label class="f">${esc(c.ids[0])}<input name="taxId" value="${esc(x.taxId)}"></label>${c.ids[1] ? `<label class="f">${esc(c.ids[1])}<input name="nisId" value="${esc(x.nisId)}"></label>` : `<label class="f">Hours per week<input name="hoursPerWeek" type="number" min="1" max="80" value="${esc(x.hoursPerWeek || 40)}"></label>`}</div>
    <div class="grid g2"><label class="f">Start date<input name="start" type="date" required value="${esc(x.start)}"></label><label class="f">Work email<input name="email" type="email" value="${esc(x.email)}"></label></div>
    <div class="grid g2"><label class="f">Manager<select name="manager"><option value="">None</option>${opts(active().filter((y) => !e || y.id !== e.id).map((y) => [y.id, fullName(y)]), x.manager)}</select></label>${x.country === "JM" ? `<label class="f">Approved pension (%)<input name="pensionPct" type="number" min="0" max="20" step="0.5" value="${esc(x.pensionPct || 0)}"><span class="hint">Reduces Education Tax and PAYE in Jamaica.</span></label>` : ""}</div>
    <fieldset class="grid g3" style="border:0;padding:0;margin:0"><legend style="font-weight:600;font-size:13.5px;margin-bottom:6px">Bank details for pay</legend><label class="f">Bank<input name="bankName" value="${esc(bk.name || "")}"></label><label class="f">Branch or transit<input name="bankBranch" value="${esc(bk.branch || "")}"></label><label class="f">Account number<input name="bankAcct" value="${esc(bk.acct || "")}" autocomplete="off"></label></fieldset>
    ${st.role === "hr" ? `<label class="f" style="max-width:280px">Access<select name="access"><option value="employee" ${x.access !== "hr" ? "selected" : ""}>Employee (managers get team tools automatically)</option><option value="hr" ${x.access === "hr" ? "selected" : ""}>HR admin</option></select></label>` : ""}
    <div class="row"><button class="btn primary">${e && e.id ? "Save changes" : "Add employee"}</button><button type="button" class="btn ghost" data-act="close">Cancel</button></div></form>`;
}

/* palette */
function palItems() {
  const q = ui.pal.q.toLowerCase(), hr = st.role === "hr";
  const pages = flat().map((n) => ({ l: n[1], k: "Page", a: "go", id: n[0] }));
  const acts = hr ? [{ l: "Post a job", k: "Action", a: "new-job" }, { l: "Add new hire", k: "Action", a: "new-hire" }, { l: "Add employee", k: "Action", a: "add-emp" }, { l: "Start payroll run", k: "Action", a: "start-run" }, { l: "Take the tour", k: "Action", a: "tour" }] : [{ l: st.clock[st.me] ? "Clock out" : "Clock in", k: "Action", a: st.clock[st.me] ? "clock-out" : "clock-in" }, { l: "Request time off", k: "Action", a: "new-leave" }, { l: "Schedule a meeting", k: "Action", a: "new-meeting" }, { l: "Take the tour", k: "Action", a: "tour" }];
  const people = active().map((e) => ({ l: fullName(e), k: e.title + " · " + C[e.country].name, a: "view-emp", id: e.id }));
  const jobs = st.jobs.filter((j) => hr || (j.status === "open" && j.internal)).map((j) => ({ l: j.title, k: "Job · " + C[j.country].name, a: hr ? "pipeline" : "apply", id: j.id }));
  const cands = hr ? st.cands.map((c) => ({ l: c.name, k: "Candidate · " + c.stage, a: "cand", id: c.id })) : [];
  return [...acts, ...pages, ...people, ...jobs, ...cands].filter((x) => !q || (x.l + " " + x.k).toLowerCase().includes(q)).slice(0, 14);
}
function palList() { const it = palItems(); if (ui.pal.sel >= it.length) ui.pal.sel = 0; return it.length ? it.map((x, i) => `<li><button role="option" aria-selected="${i === ui.pal.sel}" data-act="pal-go" data-n="${i}"><span>${esc(x.l)}</span><span class="small muted">${esc(x.k)}</span></button></li>`).join("") : '<li class="empty">No matches</li>'; }

/* ---------- first-run onboarding ---------- */
function onboarding() {
  const co0 = st.company, d = ui.draft || (ui.draft = { name: co0.name, contact: co0.contact, country: co0.country || "JM", industry: co0.industry, size: co0.size || "1–10", frequency: co0.frequency || "monthly", payDay: co0.payDay || 25, people: [], invites: [] });
  const s = ui.onb, total = 5;
  const art = `<div class="art"><div class="row">${LOGO}<b style="font-size:19px;color:#fff">${esc(APP)}</b></div><div style="position:relative"><h1>The HR platform built for Caribbean companies.</h1><div class="pts" style="margin-top:20px">${["Payroll, overtime and statutory filings for 7 countries, in local currency", "Recruiting, onboarding, scheduling and timesheets in one place", "A home for every employee: pay, time off, benefits, learning and company news"].map((t) => `<div>${ic("check", 18)}<span>${t}</span></div>`).join("")}</div></div>
    <svg class="sea" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120 Q150 80 300 120 T600 120 V260 H0Z" fill="#0a5a4d"/><path d="M0 160 Q150 125 300 160 T600 160 V260 H0Z" fill="#0b6b57"/><path d="M0 205 Q150 175 300 205 T600 205 V260 H0Z" fill="#2b7d6a"/></svg></div>`;
  const dots = `<div class="steps" aria-label="Step ${s} of ${total}">${Array.from({ length: total }, (_, i) => `<i class="${i < s ? "on" : ""}"></i>`).join("")}</div>`;
  let pane = "";
  if (s === 0 && ui.replay) pane = `<h1>Welcome back</h1><p class="muted" style="font-size:17px">Walk through setup again, or go back. Your data stays as it is.</p><div class="choice"><button data-act="onb-start"><b>Walk through setup</b><span>Company, pay schedule and access.</span></button><button data-act="onb-back-app"><b>Back to ${esc(APP)}</b><span>Nothing changes.</span></button></div>`;
  else if (s === 0) pane = `<h1>Welcome to ${esc(APP)}</h1><p class="muted" style="font-size:17px">HR, payroll, recruiting and a company home for your people — with each Caribbean country's rules built in.</p>
    <div class="choice"><button data-act="onb-start"><b>Set up my company</b><span>About 3 minutes. Change anything later.</span></button><button data-act="onb-demo" data-id="employee"><b>Explore as an employee</b><span>Clock in, request time off, see pay, apply for roles.</span></button><button data-act="onb-demo" data-id="manager"><b>Explore as a manager</b><span>Approvals, team schedule and reviews.</span></button><button data-act="onb-demo" data-id="hr"><b>Explore as HR</b><span>Payroll, recruiting, onboarding and approvals.</span></button></div>`;
  if (s === 1) pane = `${dots}<h2>Tell us about your company</h2><form data-form="onb1" class="grid"><div class="grid g2"><label class="f">Company name<input name="name" required value="${esc(d.name)}" placeholder="e.g. Harbour View Bakery"></label><label class="f">Your first name<input name="contact" value="${esc(d.contact)}"></label></div>
    <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;font-size:13.5px;margin-bottom:6px">Head office</legend><div class="chips">${Object.entries(C).map(([k, c]) => `<button type="button" class="chip" data-act="onb-country" data-id="${k}" aria-pressed="${d.country === k}">${esc(c.name)}</button>`).join("")}</div><p class="tiny muted">You can still employ people in the other countries.</p></fieldset>
    <div class="grid g2"><label class="f">Industry<input name="industry" value="${esc(d.industry)}"></label><label class="f">Team size<select name="size">${["1–10", "11–50", "51–200", "200+"].map((x) => `<option ${d.size === x ? "selected" : ""}>${x}</option>`).join("")}</select></label></div><div class="row"><button type="button" class="btn ghost" data-act="onb-back">Back</button><button class="btn primary">Continue ${ic("arrow", 16)}</button></div></form>`;
  if (s === 2) { const c = C[d.country], sample = R.payslip({ country: d.country, salary: defaultPay(d.country) }, d.frequency, {});
    pane = `${dots}<h2>How do you pay your team?</h2><form data-form="onb2" class="grid"><div class="seg" role="group" aria-label="Pay frequency">${["monthly", "fortnightly", "weekly"].map((x) => `<button type="button" data-act="onb-freq" data-id="${x}" aria-pressed="${d.frequency === x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join("")}</div>
    ${d.frequency === "monthly" ? `<label class="f" style="max-width:220px">Pay day each month<input name="payDay" type="number" min="1" max="31" value="${esc(d.payDay)}"></label>` : `<p class="small muted">${d.frequency === "weekly" ? "Weekly" : "Fortnightly"} runs fall on Fridays.</p>`}
    <div class="note pri"><b>We handle ${esc(c.name)} for you</b><p class="small">${esc(c.summary)} Paid in ${c.currency}. Returns go to ${esc(c.authority)}.</p><p class="small">On ${money(defaultPay(d.country), c.currency, 0)} a month, an employee takes home about <b>${money(sample.net * ({ monthly: 1, fortnightly: 26 / 12, weekly: 52 / 12 }[d.frequency]), c.currency, 0)}</b> a month.</p></div>
    <div class="row"><button type="button" class="btn ghost" data-act="onb-back">Back</button><button class="btn primary">Continue ${ic("arrow", 16)}</button></div></form>`; }
  if (s === 3) pane = `${dots}<h2>Add your team</h2><p class="muted">Start with a few people — add the rest from People.</p><form data-form="onb3" class="grid"><div class="grid g2"><label class="f">First name<input name="first" required></label><label class="f">Last name<input name="last" required></label></div><div class="grid g2"><label class="f">Job title<input name="title" required></label><label class="f">Monthly pay (${C[d.country].currency})<input name="salary" type="number" min="0" step="0.01" required></label></div><div class="row"><button class="btn">${ic("plus", 16)} Add to team</button></div></form>
    ${d.people.length ? `<div class="list">${d.people.map((p) => `<div class="row spread"><span><b>${esc(p.first)} ${esc(p.last)}</b> · ${esc(p.title)}</span><span class="num">${money(p.salary, C[d.country].currency, 0)}</span></div>`).join("")}</div>` : ""}<div class="row"><button class="btn ghost" data-act="onb-back">Back</button><button class="btn primary" data-act="onb-next">${d.people.length ? "Continue" : "Skip for now"} ${ic("arrow", 16)}</button></div>`;
  if (s === 4) pane = `${dots}<h2>Who else should have access?</h2><p class="muted">Optional. HR admins run payroll and recruiting; managers approve time off.</p><form data-form="onb4" class="grid"><div class="grid g2"><label class="f">Name<input name="name" required></label><label class="f">Work email<input name="email" type="email" required></label></div><div class="row"><select name="role" class="inp" style="max-width:180px" aria-label="Access"><option>HR admin</option><option>Manager</option></select><button class="btn">${ic("plus", 16)} Add</button></div></form>
    ${d.invites.length ? `<div class="list">${d.invites.map((p) => `<div class="row spread"><span><b>${esc(p.name)}</b> · ${esc(p.email)}</span><span class="tag pri">${esc(p.role)}</span></div>`).join("")}</div>` : ""}<p class="tiny muted">Invitations aren't emailed in this demo.</p><div class="row"><button class="btn ghost" data-act="onb-back">Back</button><button class="btn primary" data-act="onb-finish">Finish setup ${ic("arrow", 16)}</button></div>`;
  if (s === 5) pane = `${dots}<h1>You're all set${d.contact ? ", " + esc(d.contact) : ""}</h1><p class="muted" style="font-size:17px">${esc(d.name || "Your company")} is ready. Your dashboard has a short checklist to get going.</p><div class="choice"><button data-act="onb-done" data-id="tour"><b>Show me around</b><span>A 1-minute tour.</span></button><button data-act="onb-done" data-id=""><b>Go to my dashboard</b><span>Take the tour later from Help.</span></button></div>`;
  return `<div class="onb" role="dialog" aria-modal="true" aria-label="Welcome to ${esc(APP)}">${art}<div class="pane">${pane}</div></div>`;
}

/* ---------- tour ---------- */
const TOURS = {
  hr: [["nav", "Your HR menu", "Talent, pay and time, compliance and company tools, grouped the way HR teams work."], ["search", "Search anything", "People, candidates, jobs and actions. Press Ctrl K (⌘ K on Mac)."], ["bell", "Notifications", "Approvals, offers, deadlines and payroll steps that need you."], ["ws", "Two workspaces", "HR admin runs the company. My work is your own time, pay and goals."], ["kpis", "Your day at a glance", "Headcount, hiring, approvals, payroll and filings. Click any number to dig in."], ["funnel", "Hiring funnel", "Candidates at every stage across open roles."], ["nav-recruiting", "Recruiting", "Post roles and move candidates through the pipeline."], ["nav-onboarding", "Onboarding", "Hires get a shared checklist before day one."], ["nav-payroll", "Payroll", "Country-specific deductions, approvals and payslips."], ["nav-console", "Admin console", "Type commands to work fast."]],
  employee: [["clock", "Your time clock", "Clock in, take breaks and clock out. Hours land on your weekly timesheet."], ["checklist", "Getting started", "A few steps to settle in."], ["bell", "Notifications", "Timesheets to submit, review deadlines and decisions on your requests."], ["nav-community", "Community", "Company news, shout-outs and events."], ["nav-careers", "Careers", "Open roles across the group. Apply internally in a minute."], ["nav-goals", "Goals and reviews", "Track progress and complete your self-assessment."], ["nav-help", "Help", "Short guides any time."]]
};
const visible = (sel) => [...document.querySelectorAll(sel)].find((el) => el.getClientRects().length && el.offsetParent !== null);
function renderTour() {
  if (ui.tour < 0) { tourEl.innerHTML = ""; return; }
  const T = TOURS[st.role]; let i = ui.tour; while (i < T.length && !visible(`[data-tour="${T[i][0]}"]`)) i++;
  if (i >= T.length) { endTour(); return; } ui.tour = i;
  const el = visible(`[data-tour="${T[i][0]}"]`); el.scrollIntoView({ block: "nearest" });
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, tw = Math.min(330, W - 32);
  let top = r.bottom + 12, left = Math.min(Math.max(16, r.left), W - tw - 16);
  if (top + 190 > H) top = Math.max(16, r.top - 200);
  if (r.height > H * 0.5 && r.right + tw + 24 < W) { top = Math.min(r.top + 60, H - 230); left = r.right + 16; }
  tourEl.innerHTML = `<div class="tour-hole" style="top:${r.top - 5}px;left:${r.left - 5}px;width:${r.width + 10}px;height:${r.height + 10}px"></div><div class="tour-tip" role="dialog" aria-modal="true" aria-labelledby="tt" style="top:${top}px;left:${left}px"><p class="tiny muted">Step ${i + 1} of ${T.length}</p><h3 id="tt">${esc(T[i][1])}</h3><p class="small">${esc(T[i][2])}</p><div class="row spread"><button class="btn ghost sm" data-act="tour-end">Skip</button><span class="row">${i > 0 ? `<button class="btn sm" data-act="tour-prev">Back</button>` : ""}<button class="btn primary sm" data-act="tour-next" id="tournext">${i === T.length - 1 ? "Finish" : "Next"}</button></span></div></div>`;
  const n = document.getElementById("tournext"); if (n) n.focus();
}
function startTour() { ui.modal = null; ui.notifs = false; ui.drawer = false; ui.monthOff = 0; st.dismissedChecklist = false; location.hash = flat()[0][0]; render(); ui.tour = 0; setTimeout(renderTour, 80); }
function endTour() { ui.tour = -1; st.toured = true; save(); tourEl.innerHTML = ""; toast("Tour finished — find it again in Help."); render(); }

/* ---------- console ---------- */
function tl(text, cls = "") { ui.term.push({ text, cls }); if (ui.term.length > 400) ui.term.splice(0, ui.term.length - 400); }
function termIntro() { tl(APP + " admin console", "h"); tl("Signed in as " + roleName() + " · " + (st.company.name || "your company"), "m"); tl("Type help for commands.", "m"); }
const termOut = () => ui.term.map((l) => `<div class="${l.cls}">${esc(l.text)}</div>`).join("");
const pad = (s, n) => String(s).padEnd(n).slice(0, n);
function findEmp(q) { q = (q || "").toLowerCase(); return st.employees.find((e) => e.id === q) || st.employees.find((e) => fullName(e).toLowerCase().includes(q)); }
function runCmd(line) {
  const raw = line.trim(); if (!raw) return; tl("› " + raw, "c"); ui.hist.unshift(raw); ui.hi = -1; st.consoleUsed = true;
  const [c0, ...a] = raw.split(/\s+/), c = c0.toLowerCase(), arg = a.join(" ");
  const help = [["help", "List commands"], ["people [CC]", "Active people, optionally by country"], ["find <name>", "One person's details"], ["jobs", "Open and draft roles"], ["pipeline <job id>", "Candidates by stage, e.g. pipeline j1"], ["hires", "Onboarding progress"], ["timesheets", "Weeks waiting for approval"], ["payroll preview", "Next run by currency"], ["calc <CC> <monthly pay>", "Deductions, e.g. calc JM 150000"], ["rates <CC>", "A country's rules and sources"], ["countries", "Supported countries"], ["deadlines", "Upcoming filings"], ["leave pending", "Requests waiting"], ["approve <id> / decline <id>", "Decide a time-off request"], ["audit", "Latest audit log"], ["export people", "CSV of your team"], ["goto <page>", "Open a page"], ["clear", "Clear the screen"]];
  try {
    if (c === "help") help.forEach(([k, v]) => tl(pad(k, 28) + v));
    else if (c === "clear") ui.term = [];
    else if (c === "countries") Object.entries(C).forEach(([k, x]) => tl(pad(k, 4) + pad(x.name, 22) + x.currency + "  (as of " + x.asOf + ")"));
    else if (c === "people") { const list = active().filter((e) => !arg || e.country === arg.toUpperCase()); list.forEach((e) => tl(pad(e.id, 5) + pad(fullName(e), 22) + pad(e.country, 4) + pad(e.dept, 13) + payLabel(e))); tl(list.length + " people", "m"); }
    else if (c === "find") { const e = findEmp(arg); if (!e) tl('No one matches "' + arg + '".', "e"); else { const s = estSlip(e), b = balance(e); tl(fullName(e) + " — " + e.title + ", " + e.dept, "h"); tl("Country " + C[e.country].name + " · since " + e.start + " · " + e.status); tl("Pay: gross " + money(s.gross, s.currency) + " · net " + money(s.net, s.currency)); tl("Vacation: " + b.left + " of " + b.ent + " days left"); } }
    else if (c === "jobs") { st.jobs.forEach((j) => tl(pad(j.id, 5) + pad(j.title, 22) + pad(j.country, 4) + pad(j.status, 8) + st.cands.filter((x) => x.jobId === j.id && x.stage !== "Rejected").length + " candidates")); }
    else if (c === "pipeline") { const j = job(arg) || st.jobs.find((x) => x.title.toLowerCase().includes(arg.toLowerCase())); if (!j) tl("Usage: pipeline <job id>. Try jobs.", "e"); else { tl(j.title + " · " + C[j.country].name, "h"); STAGES.forEach((s) => { const l = st.cands.filter((x) => x.jobId === j.id && x.stage === s); tl(pad(s, 11) + (l.map((x) => x.name).join(", ") || "—")); }); } }
    else if (c === "hires") { st.onboard.forEach((o) => tl(pad(o.name, 20) + pad(o.title, 20) + pad(o.start, 12) + onbPct(o) + "% · " + o.status)); if (!st.onboard.length) tl("No one onboarding.", "m"); }
    else if (c === "timesheets") { const l = Object.entries(st.ts).filter(([, s]) => s === "submitted"); l.forEach(([k]) => { const [id, w] = k.split("|"); tl(pad(fullName(emp(id)), 22) + pad("week of " + w, 20) + hrs(weekMin(id, pd(w)))); }); tl(l.length ? l.length + " waiting" : "Nothing waiting.", "m"); }
    else if (c === "payroll") { const nd = nextRunDate(); tl(periodLabel(iso(nd)) + " estimate (pay date " + dshort(nd) + ")", "h"); preview().forEach((t) => tl(pad(t.ccy, 5) + pad(t.n + " people", 11) + "gross " + money(t.gross, t.ccy) + " · net " + money(t.net, t.ccy))); }
    else if (c === "calc") { const cc = (a[0] || "").toUpperCase(), amt = Number((a[1] || "").replace(/,/g, "")); if (!C[cc] || !(amt > 0)) tl("Usage: calc <CC> <monthly pay>, e.g. calc BB 6000", "e"); else { const s = R.payslip({ country: cc, salary: amt }, "monthly", st.company); tl(C[cc].name + " — monthly gross " + money(s.gross, s.currency), "h"); s.ee.forEach((x) => tl("  − " + pad(x.label, 34) + money(x.amount, s.currency))); tl("  = Net pay " + money(s.net, s.currency), "c"); s.er.forEach((x) => tl("  + " + pad(x.label, 34) + money(x.amount, s.currency), "m")); } }
    else if (c === "rates") { const x = C[(arg || "").toUpperCase()]; if (!x) tl("Usage: rates <CC>.", "e"); else { tl(x.name + " (" + x.currency + ") — as of " + x.asOf, "h"); tl(x.summary); x.sources.forEach((s2) => tl("Source: " + s2[0] + " " + s2[1], "m")); } }
    else if (c === "deadlines") { const fs = filings(2).filter((f) => f.left >= -7); fs.forEach((f) => tl(pad(dshort(f.due), 13) + pad(f.country, 4) + pad(f.filed ? "filed" : f.left < 0 ? "OVERDUE" : "in " + f.left + "d", 10) + f.name)); if (!fs.length) tl("Nothing coming up.", "m"); }
    else if (c === "leave") { const p = st.leave.filter((l) => l.status === "pending"); p.forEach((l) => tl(pad(l.id, 5) + pad(fullName(emp(l.empId)), 22) + pad(l.type, 10) + l.from + " → " + l.to)); tl(p.length ? "Use approve <id> or decline <id>." : "No pending requests.", "m"); }
    else if (c === "approve" || c === "decline") { const l = st.leave.find((x) => x.id === arg); if (!l) tl("No request " + arg + ".", "e"); else if (l.status !== "pending") tl("Already " + l.status + ".", "e"); else { l.status = c === "approve" ? "approved" : "declined"; l.decidedAt = iso(today()); log((c === "approve" ? "Approved " : "Declined ") + l.type + " for " + fullName(emp(l.empId)) + " (console)"); tl("Done: " + l.status + ".", "c"); } }
    else if (c === "audit") st.audit.slice(0, 12).forEach((x) => tl(pad(dshort(new Date(x.t)), 13) + pad(x.who, 28) + x.what));
    else if (c === "export") { const csv = peopleCsv(); csv.split("\n").forEach((x) => tl(x)); copy(csv, "People CSV"); }
    else if (c === "goto") { const pg = flat().find((n) => n[0].startsWith((arg || "").toLowerCase()) || n[1].toLowerCase().startsWith((arg || "").toLowerCase())); if (pg) { go(pg[0]); return; } tl("No page called " + arg + ".", "e"); }
    else tl('Unknown command "' + c0 + '". Type help.', "e");
  } catch (err) { tl("Something went wrong: " + err.message, "e"); }
  save(); const out = document.getElementById("termout"); if (out) { out.innerHTML = termOut(); out.scrollTop = out.scrollHeight; }
}
const csvCell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const peopleCsv = () => ["Name,Title,Team,Country,Currency,Monthly pay,Start", ...active().map((e) => [fullName(e), e.title, e.dept, C[e.country].name, C[e.country].currency, e.salary, e.start].map(csvCell).join(","))].join("\n");

/* ---------- copy / toast ---------- */
function copy(text, label) { const fb = () => { ui.modal = { type: "text", title: label, text }; render(); }; try { navigator.clipboard.writeText(text).then(() => toast(label + " copied"), fb); } catch (e) { fb(); } }
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; toastsEl.appendChild(t); setTimeout(() => t.remove(), 3200); }
function slipText(r, l) { const s = l.slip, L = [`${st.company.name} — payslip`, `${l.name} · ${l.title}`, `${periodLabel(r.payDate, r.frequency)} · pay date ${dshort(pd(r.payDate))}`, "", `Gross pay: ${money(s.gross, s.currency)}`, "Deductions:"]; s.ee.forEach((x) => L.push(`  ${x.label}: ${money(x.amount, s.currency)}`)); L.push(`Net pay: ${money(s.net, s.currency)}`, "", "Employer contributions:"); s.er.forEach((x) => L.push(`  ${x.label}: ${money(x.amount, s.currency)}`)); return L.join("\n"); }

/* ---------- actions ---------- */
function confirmBox(title, text, yes, fn) { ui.modal = { type: "confirm", title, text, yes }; ui.confirm = fn; render(); }
const open = (type, extra) => { ui.modal = Object.assign({ type }, extra || {}); ui.notifs = false; render(); };
const A = {
  go: (id) => { ui.modal = null; go(id); },
  pal: () => { ui.pal = { q: "", sel: 0 }; open("pal"); },
  "pal-go": (id, el) => { const it = palItems()[Number(el.dataset.n)]; ui.modal = null; if (it) A[it.a](it.id); else render(); },
  close: () => { ui.modal = null; render(); },
  scrim: (id, el, ev) => { if (ev.target === el) A.close(); },
  drawer: () => { ui.drawer = !ui.drawer; render(); },
  "drawer-close": (id, el, ev) => { if (ev.target === el) { ui.drawer = false; render(); } },
  notifs: () => { ui.notifs = !ui.notifs; render(); },
  "confirm-yes": () => { const fn = ui.confirm; ui.modal = null; ui.confirm = null; if (fn) fn(); render(); },
  "add-emp": () => { if (st.role !== "hr") return; open("emp"); },
  "edit-emp": (id) => open("emp", { id }),
  "view-emp": (id) => open("view", { id }),
  "as-emp": (id) => { if (st.role !== "hr" || st.proxy) return; log("Started viewing as " + fullName(emp(id))); st.proxy = st.me; st.me = id; st.role = "employee"; ui.modal = null; save(); location.hash = "home"; render(); toast("Viewing as " + fullName(emp(id))); },
  offboard: (id) => confirmBox("Mark as left?", fullName(emp(id)) + " will be left out of future payroll runs. Their history stays.", "Mark as left", () => { const e = emp(id); e.status = "inactive"; e.end = iso(today()); log("Marked " + fullName(e) + " as left"); save(); }),
  reactivate: (id) => { const e = emp(id); e.status = "active"; log("Reactivated " + fullName(e)); save(); ui.modal = null; render(); },
  fstatus: (id) => { ui.f.status = id; render(); },
  month: (id) => { ui.monthOff = Number(id); render(); },
  tab: (id) => { const [k, v] = id.split("|"); ui.tab[k] = v; render(); },
  lib: (id) => { ui.lib = id; ui.libPay = ""; render(); },
  rptccy: (id) => { ui.rptCcy = id; render(); },
  chan: (id) => { ui.chan = id; render(); },
  "career-c": (id) => { ui.careerC = id; render(); },
  "ts-view": (id) => { ui.tsView = id; render(); },
  "ts-week": (id) => { ui.tsWeek = id; render(); },
  "start-run": () => { if (!active().length) { A["add-emp"](); return; } let r = draftRun(); if (!r) { r = makeRun(iso(nextRunDate())); st.runs.push(r); log("Started " + periodLabel(r.payDate) + " payroll"); save(); toast("Draft created — nothing is final until you approve it"); } ui.runId = r.id; go("payroll"); },
  "open-run": (id) => { ui.runId = id; go("payroll"); },
  "recalc-run": (id) => { const r = st.runs.find((x) => x.id === id), n = makeRun(r.payDate); r.lines = n.lines; r.frequency = n.frequency; log("Recalculated " + periodLabel(r.payDate) + " payroll"); save(); render(); toast("Recalculated with the latest details"); },
  "approve-run": (id) => { const r = st.runs.find((x) => x.id === id); r.status = "approved"; log("Approved " + periodLabel(r.payDate, r.frequency) + " payroll"); save(); render(); toast("Approved. Pay your team, then mark it as paid."); },
  "unapprove-run": (id) => { const r = st.runs.find((x) => x.id === id); r.status = "draft"; log("Moved " + periodLabel(r.payDate, r.frequency) + " payroll back to draft"); save(); render(); },
  "pay-run": (id) => confirmBox("Mark as paid?", "Only do this once the bank transfers have gone out. Payslips become visible to employees.", "Mark as paid", () => { const r = st.runs.find((x) => x.id === id); r.status = "paid"; r.paidAt = iso(today()); log("Marked " + periodLabel(r.payDate, r.frequency) + " payroll as paid"); save(); toast("Paid. Payslips are now visible to employees."); }),
  "del-run": (id) => confirmBox("Delete this draft?", "You can start it again at any time.", "Delete draft", () => { st.runs = st.runs.filter((x) => x.id !== id); ui.runId = null; log("Deleted a draft payroll run"); save(); }),
  slip: (id) => open("slip", { id }),
  "copy-slip": (id) => { const [rid, eid] = id.split("|"), r = st.runs.find((x) => x.id === rid), l = r && r.lines.find((x) => x.empId === eid); if (l) copy(slipText(r, l), "Payslip"); },
  "copy-bank": (id) => { const r = st.runs.find((x) => x.id === id); copy(["Employee,Country,Currency,Net pay", ...r.lines.map((l) => [l.name, C[l.country].name, l.slip.currency, l.slip.net.toFixed(2)].map(csvCell).join(","))].join("\n"), "Net pay list"); },
  "copy-remit": (id) => { const [rid, ccy] = id.split("|"), r = st.runs.find((x) => x.id === rid), ag = {}; r.lines.filter((l) => l.slip.currency === ccy).forEach((l) => [...l.slip.ee, ...l.slip.er].forEach((x) => (ag[x.label] = (ag[x.label] || 0) + x.amount))); copy(["Item,Currency,Amount", ...Object.entries(ag).map(([k, v]) => [k, ccy, v.toFixed(2)].map(csvCell).join(","))].join("\n"), "Remittance CSV"); },
  "copy-json": () => copy(JSON.stringify(st, null, 2), "All data"),
  "new-leave": () => open("leave"),
  "leave-ok": (id) => { const l = st.leave.find((x) => x.id === id); l.status = "approved"; l.decidedAt = iso(today()); log("Approved " + l.type + " for " + fullName(emp(l.empId))); save(); render(); toast("Approved"); },
  "leave-no": (id) => { const l = st.leave.find((x) => x.id === id); l.status = "declined"; l.decidedAt = iso(today()); log("Declined " + l.type + " for " + fullName(emp(l.empId))); save(); render(); toast("Declined"); },
  file: (id) => { st.filed[id] = iso(today()); log("Marked " + id.split("|")[1] + " (" + id.split("|")[0] + ") as filed"); save(); render(); toast("Marked as filed"); },
  unfile: (id) => { delete st.filed[id]; save(); render(); },
  invite: () => { if (st.role === "hr") open("invite"); },
  "del-invite": (id) => { st.invites.splice(Number(id), 1); save(); render(); },
  "dismiss-check": () => { st.dismissedChecklist = true; save(); render(); },
  /* time clock */
  "clock-in": () => { const id = st.me; if (!id) return; if (st.role !== "employee") { st.role = "employee"; } st.clock[id] = { start: new Date().toISOString(), breakStart: null, breakMin: 0 }; log("Clocked in"); save(); render(); toast("Clocked in at " + hm(new Date())); },
  "clock-break": () => { const c = st.clock[st.me]; if (!c) return; if (c.breakStart) { c.breakMin += (Date.now() - Date.parse(c.breakStart)) / 60000; c.breakStart = null; toast("Welcome back"); } else { c.breakStart = new Date().toISOString(); toast("Break started"); } save(); render(); },
  "clock-out": () => { const id = st.me, c = st.clock[id]; if (!c) return; if (c.breakStart) c.breakMin += (Date.now() - Date.parse(c.breakStart)) / 60000; const s = new Date(c.start), now = new Date(); st.punches.push({ id: uid("p"), empId: id, date: iso(s), in: hm(s), out: hm(now), breakMin: Math.round(c.breakMin) }); delete st.clock[id]; log("Clocked out"); save(); render(); toast("Clocked out · " + dur((now - s) / 60000 - c.breakMin) + " today"); },
  "punch-add": (id) => open("punch", { id }),
  "punch-del": (id) => { st.punches = st.punches.filter((p) => p.id !== id); save(); render(); },
  "ts-submit": (id) => { const k = st.me + "|" + id; st.ts[k] = "submitted"; log("Submitted timesheet for week of " + id); save(); render(); toast("Timesheet sent to HR"); },
  "ts-ok": (id) => { st.ts[id] = "approved"; log("Approved timesheet: " + fullName(emp(id.split("|")[0])) + ", week of " + id.split("|")[1]); ui.modal = null; save(); render(); toast("Timesheet approved"); },
  "ts-back": (id) => { st.ts[id] = "returned"; log("Returned timesheet: " + fullName(emp(id.split("|")[0])) + ", week of " + id.split("|")[1]); ui.modal = null; save(); render(); toast("Returned to the employee"); },
  "ts-open": (id) => open("tsview", { id }),
  /* recruiting */
  "new-job": () => open("job"), "edit-job": (id) => open("job", { id }),
  pipeline: (id) => { ui.jobId = id; ui.tab.rec = "pipeline"; ui.modal = null; go("recruiting"); },
  "add-cand": (id) => open("addcand", { id }),
  cand: (id) => open("cand", { id }),
  "mv-cand": (id) => { const [cid, d] = id.split("|"), c = cand(cid), i = STAGES.indexOf(c.stage), n = STAGES[i + Number(d)]; if (!n) return; if (n === "Hired") { A.hire(cid); return; } c.stage = n; log("Moved " + c.name + " to " + n); save(); render(); },
  "set-stage": (id) => { const [cid, s] = id.split("|"), c = cand(cid); if (s === "Hired" && c.stage !== "Hired") { A.hire(cid); return; } c.stage = s; log("Moved " + c.name + " to " + s); save(); render(); },
  rate: (id) => { const [cid, n] = id.split("|"), c = cand(cid); c.rating = Number(n); save(); render(); },
  hire: (id) => open("hire", { candId: id }),
  interview: (id) => { const c = cand(id), j = job(c.jobId); open("meeting", { candId: id, title: "Interview: " + c.name + " (" + (j ? j.title : "") + ")", with: j ? j.manager : "" }); },
  apply: (id) => open("apply", { id }), refer: (id) => open("refer", { id }),
  /* onboarding */
  "new-hire": () => open("hire", {}),
  "onb-open": (id) => { if (st.role !== "hr") return; open("onb", { id }); },
  "onb-finish-hire": (id) => { const o = st.onboard.find((x) => x.id === id), parts = o.name.split(" "); const e = { id: uid("e"), first: parts[0], last: parts.slice(1).join(" ") || "", title: o.title, dept: o.dept, country: o.country, salary: o.salary, start: o.start, taxId: "", nisId: "", email: "", pensionPct: 0, hoursPerWeek: 40, status: "active", manager: o.manager || "" }; st.employees.push(e); o.status = "done"; o.empId = e.id; log("Added " + o.name + " to People from onboarding"); ui.modal = null; save(); render(); toast(o.name + " added to People. Add their IDs before payroll."); },
  /* employee */
  "new-meeting": () => open("meeting", {}), "meet-with": (id) => open("meeting", { with: id }),
  "new-goal": () => { if (st.role !== "employee") { st.role = "employee"; location.hash = "goals"; } open("goal"); },
  "goal-upd": (id) => open("goalupd", { id }), review: () => open("review"),
  "kudos-for": (id) => open("kudos", { id }),
  like: (id) => { const p = st.posts.find((x) => x.id === id), me = actorId(), i = p.likes.indexOf(me); i >= 0 ? p.likes.splice(i, 1) : p.likes.push(me); save(); render(); },
  pin: (id) => { const p = st.posts.find((x) => x.id === id); p.pinned = !p.pinned; save(); render(); },
  "del-post": (id) => confirmBox("Remove this post?", "It will be removed for everyone.", "Remove", () => { st.posts = st.posts.filter((x) => x.id !== id); log("Removed a community post"); save(); }),
  /* tour and first run */
  tour: () => startTour(),
  "tour-next": () => { ui.tour++; if (ui.tour >= TOURS[st.role].length) endTour(); else renderTour(); },
  "tour-prev": () => { ui.tour = Math.max(0, ui.tour - 1); renderTour(); },
  "tour-end": () => endTour(),
  welcome: () => { ui.onb = 0; ui.draft = null; ui.modal = null; ui.replay = true; st.onboarded = false; render(); },
  "reset-demo": () => confirmBox("Load the sample company?", "This replaces everything in this browser with the Sea Grape Hospitality sample. You'll sign in again.", "Load sample", () => { st = seedDemo(); st.onboarded = true; ui.term = []; save(); location.hash = ""; }),
  "reset-blank": () => confirmBox("Start fresh?", "This clears all data in this browser and opens setup.", "Clear and start", () => { st = blank(); ui.onb = 0; ui.draft = null; ui.term = []; save(); }),
  "term-run": (id) => { runCmd(id); const i = document.getElementById("termin"); if (i) i.focus(); },
  "onb-start": () => { ui.onb = 1; render(); },
  "onb-back-app": () => { st.onboarded = true; ui.replay = false; save(); render(); },
  "onb-demo": (id) => { st = seedDemo(); signIn(id === "hr" ? "e1" : id === "manager" ? "e3" : "e5", true); setTimeout(() => { ui.tour = 0; renderTour(); }, 120); },
  "onb-back": () => { ui.onb = Math.max(0, ui.onb - 1); render(); },
  "onb-next": () => { ui.onb++; render(); },
  "onb-country": (id) => { const f = document.querySelector('[data-form="onb1"]'); if (f) { const v = (n) => (f.elements.namedItem(n) || {}).value || ""; Object.assign(ui.draft, { name: v("name"), contact: v("contact"), industry: v("industry"), size: v("size") }); } ui.draft.country = id; render(); },
  "onb-freq": (id) => { ui.draft.frequency = id; render(); },
  "onb-finish": () => {
    const d = ui.draft, keep = ui.replay && st.employees.length ? st : blank();
    Object.assign(keep.company, { name: d.name || keep.company.name, contact: d.contact || keep.company.contact, country: d.country, industry: d.industry, size: d.size, frequency: d.frequency, payDay: Number(d.payDay) || 25 });
    if (!keep.employees.length) keep.employees.push({ id: uid("e"), first: d.contact || "You", last: "(HR admin)", title: "HR administrator", dept: "People", country: d.country, salary: 0, start: iso(today()), taxId: "", nisId: "", email: "", pensionPct: 0, hoursPerWeek: 40, status: "active", manager: "" });
    d.people.forEach((p) => keep.employees.push(Object.assign({ id: uid("e"), email: "", dept: "General", country: d.country, start: iso(today()), taxId: "", nisId: "", pensionPct: 0, hoursPerWeek: 40, status: "active", manager: "" }, p)));
    keep.invites.push(...d.invites); keep.employees.forEach((e) => { e.payType = e.payType || "salary"; e.access = e.access || "employee"; e.payHistory = e.payHistory || []; }); keep.employees[0].access = "hr"; keep.me = keep.me || keep.employees[0].id; keep.role = "hr";
    st = keep; log("Finished company setup"); save(); ui.onb = 5; st.onboarded = false; render();
  },
  "onb-done": (id) => { st.onboarded = true; ui.replay = false; save(); location.hash = flat()[0][0]; render(); if (id === "tour") startTour(); }
};

function handleForm(name, form, ev) {
  const fd = new FormData(form), v = (k) => String(fd.get(k) ?? "").trim(), id = form.dataset.id;
  const done = (msg) => { ui.modal = null; save(); render(); if (msg) toast(msg); };
  switch (name) {
    case "term": runCmd(v("cmd")); form.reset(); return;
    case "emp": { const data = { first: v("first"), last: v("last"), title: v("title"), dept: v("dept"), country: v("country"), payType: v("payType") || "salary", start: v("start"), taxId: v("taxId"), nisId: v("nisId"), email: v("email"), manager: v("manager"), otEligible: fd.has("otEligible"), bank: { name: v("bankName"), branch: v("bankBranch"), acct: v("bankAcct") } };
      if (data.payType === "hourly") { data.rate = Number(v("rate")) || 0; data.salary = Math.round(data.rate * stdWeek(data.country) * 52 / 12); } else data.salary = Number(v("salary")) || 0;
      if (st.role === "hr" && fd.has("access")) data.access = v("access");
      if (fd.has("pensionPct")) data.pensionPct = Number(v("pensionPct")) || 0; if (fd.has("hoursPerWeek")) data.hoursPerWeek = Number(v("hoursPerWeek")) || 40;
      let e; if (id) { e = emp(id); if (e.salary !== data.salary || e.rate !== data.rate) (e.payHistory = e.payHistory || []).push({ date: iso(today()), from: payLabel(e), to: data.payType === "hourly" ? money(data.rate, C[data.country].currency) + " an hour" : money(data.salary, C[data.country].currency, 0) + " a month", reason: "Edited by " + roleName() }); Object.assign(e, data); log("Updated " + data.first + " " + data.last); } else { e = Object.assign({ id: uid("e"), status: "active", pensionPct: 0, hoursPerWeek: 40, access: "employee", payHistory: [] }, data); st.employees.push(e); log("Added " + data.first + " " + data.last); notify([e.id], "Welcome to " + (st.company.name || "the team"), "Your " + APP + " account is ready. Check your details in My profile.", "my-profile"); }
      done(id ? "Saved" : data.first + " added"); if (R.belowMinimum(e)) setTimeout(() => toast("Heads up: that's below " + C[e.country].name + "'s minimum wage"), 400); return; }
    case "leave": if (pd(v("to")) < pd(v("from"))) { toast("The last day can't be before the first day"); return; }
      st.leave.push({ id: "l" + uid(""), empId: v("empId"), type: v("type"), from: v("from"), to: v("to"), status: "pending", note: v("note") }); log("Requested " + v("type") + " for " + fullName(emp(v("empId")))); { const m = (emp(v("empId")) || {}).manager; notify(m ? [m] : hrIds(), fullName(emp(v("empId"))) + " requested " + v("type"), dshort(pd(v("from"))) + " – " + dshort(pd(v("to"))), m ? "approvals" : "time-off"); } done("Request sent for approval"); return;
    case "invite": st.invites.push({ name: v("name"), email: v("email"), role: v("role") }); log("Invited " + v("name") + " as " + v("role")); done("Invitation saved"); return;
    case "company": Object.assign(st.company, { name: v("name"), contact: v("contact"), country: v("country"), industry: v("industry"), frequency: v("frequency"), payDay: Number(v("payDay")) || 25 }); if (fd.has("healthPremium")) st.company.healthPremium = Number(v("healthPremium")) || 0; log("Updated company settings"); done("Company settings saved"); return;
    case "job": { const data = { title: v("title"), dept: v("dept"), country: v("country"), city: v("city"), type: v("type"), openings: Number(v("openings")) || 1, status: v("status"), range: v("range"), manager: v("manager"), desc: v("desc"), internal: fd.has("internal"), external: fd.has("external") };
      if (id) { const j = job(id); if (j.status !== "open" && data.status === "open" && !j.posted) data.posted = iso(today()); Object.assign(j, data); log("Updated job: " + data.title); done("Job saved"); }
      else { st.jobs.unshift(Object.assign({ id: uid("j"), posted: data.status === "open" ? iso(today()) : "" }, data)); log("Posted job: " + data.title); done(data.status === "open" ? "Job posted" + (data.internal ? " — employees can see it in Careers" : "") : "Saved as draft"); } return; }
    case "cand-notes": cand(id).notes = v("notes"); save(); toast("Notes saved"); return;
    case "addcand": st.cands.push({ id: uid("c"), jobId: id, name: v("name"), email: v("email"), source: v("source"), stage: "Applied", rating: 0, applied: iso(today()), notes: "" }); log("Added candidate " + v("name")); done("Added to Applied"); return;
    case "apply": { const e = emp(st.me); st.cands.push({ id: uid("c"), jobId: id, name: fullName(e), email: e.email, source: "Internal", stage: "Applied", rating: 0, applied: iso(today()), notes: v("why"), internalEmp: e.id }); log(fullName(e) + " applied internally for " + job(id).title); notify(hrIds(), fullName(e) + " applied internally", job(id).title, "recruiting"); done("Application sent to HR"); return; }
    case "refer": { const e = emp(st.me); st.cands.push({ id: uid("c"), jobId: id, name: v("name"), email: v("email"), source: "Referral", stage: "Applied", rating: 0, applied: iso(today()), notes: "Referred by " + fullName(e) + ". " + v("why"), referredBy: e.id }); log(fullName(e) + " referred " + v("name") + " for " + job(id).title); notify(hrIds(), fullName(e) + " referred " + v("name"), job(id).title, "recruiting"); done("Thanks! Your referral is with HR"); return; }
    case "hire": { const c = id ? cand(id) : null; if (c) { c.stage = "Hired"; c.hiredAt = iso(today()); log("Hired " + c.name); if (c.email) emailOut(c.email, c.name, "Your offer from " + (st.company.name || APP), v("title") + ", starting " + dshort(pd(v("start"))) + ". We'll send your contract to sign."); }
      const o = { id: uid("o"), name: v("name"), title: v("title"), dept: v("dept"), country: v("country"), start: v("start"), salary: Number(v("salary")) || 0, manager: v("manager"), candId: id || "", status: "active", tasks: taskList(v("country")) };
      st.onboard.push(o); log("Started onboarding for " + o.name); ui.modal = { type: "onb", id: o.id }; save(); if (route() !== "onboarding") { ui.keepModal = true; location.hash = "onboarding"; } render(); toast("Onboarding checklist created"); return; }
    case "meeting": { const who = [actorId(), ...fd.getAll("who").map(String)]; st.meetings.push({ id: uid("m"), title: v("title"), date: v("date"), time: v("time"), dur: Number(v("dur")) || 30, who: [...new Set(who)], where: v("where"), by: actorId(), candId: id || "" }); if (id) { const c = cand(id); if (c && STAGES.indexOf(c.stage) < 2) c.stage = "Interview"; } log("Scheduled: " + v("title")); notify(who.filter((x) => x !== actorId()), "Meeting invite: " + v("title"), dday(pd(v("date"))) + " at " + v("time") + (v("where") ? " · " + v("where") : ""), "meetings"); if (id) { const c = cand(id); if (c && c.email) emailOut(c.email, c.name, "Interview invitation: " + (job(c.jobId) || {}).title, dday(pd(v("date"))) + " at " + v("time") + " · " + (v("where") || "")); } done("Meeting scheduled"); return; }
    case "goal": st.goals.push({ id: uid("g"), empId: st.me, title: v("title"), progress: 0, due: v("due"), updates: [] }); done("Goal added"); return;
    case "goalupd": { const g = st.goals.find((x) => x.id === id); g.progress = Number(v("progress")) || 0; if (v("text")) g.updates.push({ date: iso(today()), text: v("text") }); done("Progress updated"); return; }
    case "review": { const mode = ev && ev.submitter ? ev.submitter.value : "draft", r = revOf(st.me); r.self = { status: mode === "submit" ? "submitted" : "draft", q1: v("q1"), q2: v("q2"), q3: v("q3"), at: iso(today()) }; if (mode === "submit") { log(fullName(emp(st.me)) + " submitted a self-assessment"); const m = emp(st.me).manager; if (m) notify([m], fullName(emp(st.me)) + " submitted a self-assessment", "Write your manager review in Team reviews.", "team-reviews"); } done(mode === "submit" ? "Submitted to your manager" : "Draft saved"); return; }
    case "punch": { if (toMin(v("out")) <= toMin(v("in"))) { toast("Out time must be after in time"); return; } st.punches.push({ id: uid("p"), empId: st.me, date: v("date"), in: v("in"), out: v("out"), breakMin: Number(v("breakMin")) || 0, note: v("note") }); done("Entry added"); return; }
    case "post": st.posts.push({ id: uid("p"), chan: v("chan"), by: actorId(), title: v("title"), about: v("about") || "", body: v("body"), at: new Date().toISOString(), pinned: fd.has("pinned"), likes: [], comments: [] }); log("Posted in " + v("chan")); if (v("chan") === "Announcements" && st.role === "hr") notify(active().map((e) => e.id).filter((x) => x !== st.me), "Announcement: " + (v("title") || v("body").slice(0, 50)), v("body").slice(0, 120), "community"); form.reset(); save(); render(); toast("Posted"); return;
    case "kudos": st.posts.push({ id: uid("p"), chan: "Kudos", by: actorId(), about: id, body: v("body"), at: new Date().toISOString(), likes: [], comments: [] }); done("Kudos posted in Community"); return;
    case "comment": st.posts.find((x) => x.id === id).comments.push({ by: actorId(), text: v("text"), at: new Date().toISOString() }); save(); render(); return;
    case "profile-req": log(fullName(emp(st.me)) + " asked HR to update their profile: " + v("text")); notify(hrIds(), fullName(emp(st.me)) + " asked for a profile change", v("text").slice(0, 120), "people"); form.reset(); save(); toast("Sent to the People team"); return;
    case "onb1": Object.assign(ui.draft, { name: v("name"), contact: v("contact"), industry: v("industry"), size: v("size") }); ui.onb = 2; render(); return;
    case "onb2": if (v("payDay")) ui.draft.payDay = Number(v("payDay")); ui.onb = 3; render(); return;
    case "onb3": ui.draft.people.push({ first: v("first"), last: v("last"), title: v("title"), salary: Number(v("salary")) || 0 }); render(); { const f = document.querySelector('[data-form="onb3"] input'); if (f) f.focus(); } return;
    case "onb4": ui.draft.invites.push({ name: v("name"), email: v("email"), role: v("role") }); render(); return;
    default: if (FORMS[name]) FORMS[name]({ form, fd, v, id, done, ev });
  }
}

/* ---------- render ---------- */
function notifPanel() {
  const al = st.role === "hr" ? hrAlerts() : empAlerts();
  return `<div class="notifs" role="dialog" aria-label="Notifications"><div class="row spread" style="margin-bottom:8px"><h2>Notifications</h2><button class="x" data-act="notifs" aria-label="Close">×</button></div>${inboxHtml()}<h3 style="margin:12px 0 6px">To do</h3>${alertList(al)}</div>`;
}
function render() {
  const a = document.activeElement, fid = a && a.id, sel = a && typeof a.selectionStart === "number" ? [a.selectionStart, a.selectionEnd] : null;
  const pub = (location.hash || "").slice(1) === "jobs";
  if (pub && st.onboarded) { root.innerHTML = publicJobs(); overlay.innerHTML = modal(); }
  else if (!st.onboarded) { root.innerHTML = ""; overlay.innerHTML = onboarding() + modal(); }
  else if (!st.me || !emp(st.me)) { st.me = null; root.innerHTML = signInPage(); overlay.innerHTML = modal(); }
  else { root.innerHTML = shell(); overlay.innerHTML = (ui.drawer ? `<div class="drawer" data-act="drawer-close">${navHtml()}</div>` : "") + (ui.notifs ? notifPanel() : "") + (ui.userMenu ? userMenu() : "") + modal(); }
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* not text */ } } }
  if (ui.modal && !(fid && document.getElementById(fid))) { const f = overlay.querySelector(".modal input:not([type=hidden]):not([type=checkbox]), .modal select, .modal textarea, .modal button"); if (f) f.focus(); }
  if (route() === "console") { const out = document.getElementById("termout"); if (out) out.scrollTop = out.scrollHeight; }
  document.querySelectorAll(".stack").forEach((t) => { const hs = [...t.querySelectorAll("thead th")].map((th) => th.textContent); t.querySelectorAll("tbody tr").forEach((tr) => [...tr.children].forEach((td, i) => (td.dataset.l = hs[i] || ""))); });
  if (ui.tour >= 0) requestAnimationFrame(renderTour);
}

/* ---------- events ---------- */
document.addEventListener("click", (ev) => { if (ui.notifs && !ev.target.closest(".notifs") && !ev.target.closest('[data-act="notifs"]')) { ui.notifs = false; const nf = document.querySelector(".notifs"); if (nf) nf.remove(); } if (ui.userMenu && !ev.target.closest(".usermenu") && !ev.target.closest('[data-act="usermenu"]')) { ui.userMenu = false; const um = document.querySelector(".usermenu"); if (um) um.remove(); } const el = ev.target.closest("[data-act]"); if (!el || !A[el.dataset.act]) return; if (el.tagName === "A") ev.preventDefault(); if (!canDo(el.dataset.act, el.dataset.id)) { toast("You don't have access to that."); return; } A[el.dataset.act](el.dataset.id, el, ev); });
document.addEventListener("keydown", (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k" && st && st.onboarded && st.me) { ev.preventDefault(); A.pal(); return; }
  if (ev.key === "Escape") { if (ui.tour >= 0) endTour(); else if (ui.modal) A.close(); else if (ui.notifs || ui.drawer) { ui.notifs = false; ui.drawer = false; render(); } return; }
  const t = ev.target;
  if (t.closest && (t.closest("tr.clickable") || t.closest(".cand")) && (ev.key === "Enter" || ev.key === " ") && t === t.closest("[data-act]")) { ev.preventDefault(); const el = t.closest("[data-act]"); A[el.dataset.act](el.dataset.id, el, ev); return; }
  if (t.id === "termin" && (ev.key === "ArrowUp" || ev.key === "ArrowDown")) { ev.preventDefault(); ui.hi = Math.max(-1, Math.min(ui.hist.length - 1, ui.hi + (ev.key === "ArrowUp" ? 1 : -1))); t.value = ui.hi >= 0 ? ui.hist[ui.hi] : ""; return; }
  if (t.id === "palq") { const n = palItems().length; if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); ui.pal.sel = (ui.pal.sel + (ev.key === "ArrowDown" ? 1 : -1) + n) % Math.max(n, 1); document.getElementById("pallist").innerHTML = palList(); } else if (ev.key === "Enter") { ev.preventDefault(); const it = palItems()[ui.pal.sel]; ui.modal = null; if (it) A[it.a](it.id); else render(); } }
});
document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id === "palq") { ui.pal.q = t.value; ui.pal.sel = 0; document.getElementById("pallist").innerHTML = palList(); return; }
  if (t.dataset && t.dataset.out) { const o = document.getElementById(t.dataset.out); if (o) o.textContent = t.value + "%"; return; }
  if (t.dataset && t.dataset.live === "libPay") { ui.libPay = t.value; const box = document.getElementById("libslip"); if (box) box.innerHTML = slipLines(R.payslip({ country: ui.lib, salary: Number(t.value) || 0 }, "monthly", st.company)); return; }
  const k = t.dataset && t.dataset.bind; if (!k) return;
  if (k === "q" || k === "country" || k === "dept") ui.f[k] = t.value;
  else if (k === "me") { st.me = t.value; save(); }
  else if (k === "role") { st.role = t.value; save(); location.hash = flat()[0][0]; toast(t.value === "hr" ? "HR view" : "Employee view"); }
  else if (k === "rptRun") { ui.rptRun = t.value; ui.rptCcy = ""; }
  else ui[k] = t.value;
  render();
});
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset && t.dataset.task) { const [oid, tid] = t.dataset.task.split("|"), o = st.onboard.find((x) => x.id === oid), k = o.tasks.find((x) => x.id === tid); k.done = t.checked; save(); render(); const el = document.querySelector(`[data-task="${oid}|${tid}"]`); if (el) el.focus(); return; }
  if (t.hasAttribute && t.hasAttribute("data-recountry")) { const form = t.form, data = Object.fromEntries(new FormData(form).entries()), id = form.dataset.id; const draft = Object.assign({}, id ? emp(id) : {}, data, { id: id || "" }); overlay.querySelector(".modal .body").innerHTML = empForm(draft); const f2 = overlay.querySelector('[data-form="emp"]'), cc = f2 && f2.elements.namedItem("country"); if (cc) cc.focus(); }
});
document.addEventListener("submit", (ev) => { const f = ev.target.closest("[data-form]"); if (!f) return; ev.preventDefault(); handleForm(f.dataset.form, f, ev); });
addEventListener("hashchange", () => { if (ui.keepModal) ui.keepModal = false; else ui.modal = null; ui.drawer = false; ui.userMenu = false; ui.notifs = false; render(); scrollTo(0, 0); });
addEventListener("resize", () => { if (ui.tour >= 0) renderTour(); });
setInterval(() => { if (!st || !st.onboarded || !st.me) return; document.querySelectorAll("[data-timer]").forEach((el) => (el.textContent = dur(elapsed(el.dataset.timer)))); }, 15000);

/* boot lives in boot.js, after every feature file has loaded */
