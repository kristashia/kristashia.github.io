/* Cloud mode: real accounts and one shared company database (Supabase).
   Loaded after the feature files and before boot.js. Without cloud-config.js values,
   or when someone chooses a sample company, the app works in the browser as before.

   Each item in the app state becomes one row in tw_records, tagged with its kind and the
   employee it belongs to. The database decides who can read and change each row (see
   supabase/schema.sql); this file only mirrors those rules to avoid sending changes the
   database would refuse. */
const TWC = (() => {
  const cfg = window.TW_CLOUD_CONFIG || {};
  const available = !!(cfg.url && cfg.anonKey);
  const SDK = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
  const SEP = "\u0001";
  const LOCAL = new Set(["v", "onboarded", "toured", "consoleUsed", "visitedCompliance", "visitedCareers", "dismissedChecklist", "role", "me", "proxy", "demo"]);
  const PREFS = ["toured", "consoleUsed", "visitedCompliance", "visitedCareers", "dismissedChecklist"];
  const PUBLIC_EMP = new Set(["id", "first", "last", "title", "dept", "country", "start", "email", "status", "manager", "access", "payType", "hoursPerWeek", "otEligible"]);
  const ARRAYS = { leave: ["leave", "empId"], punches: ["punch", "empId"], expenses: ["expense", "empId"], enroll: ["enroll", "empId"], goals: ["goal", "empId"], shifts: ["shift", "empId"], posts: ["post", "by"], meetings: ["meeting", "by"], jobs: ["job", null], cands: ["cand", null], onboard: ["onboard", null], plans: ["plan", null], courses: ["course", null], surveys: ["survey", null], inbox: ["inbox", "to"], outbox: ["outbox", null], invites: ["invite", null] };
  const first = (k) => String(k).split("|")[0];
  const MAPS = { ts: ["ts", first], learn: ["learn", first], clock: ["clock", (k) => k], tsPaid: ["tspaid", null], raises: ["raise", null], filed: ["filed", null] };
  const SINGLES = { company: "company", benefitsWindow: "benefitswindow", compCycle: "compcycle", bands: "band", sites: "site", holidays: "holiday" };
  const UNSHIFT = new Set(["audit", "inbox", "outbox", "expense", "doc", "doc_private", "survey", "job"]);
  const CLASS = {};
  [["all_hr", "company employee job plan course site holiday reviewcycle benefitswindow"], ["all_any", "post survey shift meeting doc"],
    ["own", "leave punch ts expense enroll goal review learn clock doc_private"], ["own_hrwrite", "employee_pay payslip"],
    ["own_private", "employee_bank"], ["drop", "inbox"], ["log", "audit outbox"]].forEach(([c, ks]) => ks.split(" ").forEach((k) => (CLASS[k] = c)));
  const cls = (kind) => CLASS[kind] || "hr";

  const T = { available, on: false, sb: null, cid: null, member: null, members: [], email: "", screen: null, err: "", busy: false, pending: false, timer: null, last: new Map(), loadedAt: 0, companies: [], creating: false };

  /* ---------- stable JSON, so the same data always compares equal ---------- */
  function stable(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
    if (Array.isArray(v)) return "[" + v.map((x) => (x === undefined ? "null" : stable(x))).join(",") + "]";
    return "{" + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}";
  }
  function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  const keyOf = (x) => (x && x.id != null ? x.id : x && x.email ? String(x.email).toLowerCase() : hash(stable(x)));

  /* ---------- app state -> records ---------- */
  function toRecords(s) {
    const out = new Map();
    const put = (kind, key, owner, data) => { if (data === undefined) return; key = String(key); out.set(kind + SEP + key, { kind, key, owner: owner == null || owner === "" ? null : String(owner), data }); };
    const list = (kind, items, ownerOf) => { const arr = items || []; (UNSHIFT.has(kind) ? arr.slice().reverse() : arr).forEach((x) => put(kind, keyOf(x), ownerOf ? ownerOf(x) : null, x)); };
    const handled = new Set(["employees", "runs", "reviews", "docs", "audit"]);
    for (const [k, kind] of Object.entries(SINGLES)) { handled.add(k); if (s[k] !== undefined) put(kind, "main", null, s[k]); }
    for (const e of s.employees || []) {
      const pub = {}, pay = {};
      for (const [k, v] of Object.entries(e)) { if (k === "bank") continue; (PUBLIC_EMP.has(k) ? pub : pay)[k] = v; }
      put("employee", e.id, e.id, pub); put("employee_pay", e.id, e.id, pay);
      if (e.bank) put("employee_bank", e.id, e.id, e.bank);
    }
    for (const r of s.runs || []) {
      put("run", r.id, null, r);
      if (r.status === "paid") for (const l of r.lines || []) put("payslip", r.id + "|" + l.empId, l.empId, { run: { id: r.id, payDate: r.payDate, frequency: r.frequency, status: r.status, paidAt: r.paidAt }, line: l });
    }
    const rv = s.reviews || {}, cycle = {};
    const isEmp = (id) => (s.employees || []).some((e) => e.id === id);
    for (const [k, v] of Object.entries(rv)) {
      if (k === "emp") for (const [id, x] of Object.entries(v || {})) put("review", id, id, x);
      else if (isEmp(k)) put("review", "self|" + k, k, v);
      else cycle[k] = v;
    }
    put("reviewcycle", "main", null, cycle);
    const docs = s.docs || [];
    list("doc", docs.filter((d) => !d.to || d.to === "all" || Array.isArray(d.to)), (d) => d.by);
    list("doc_private", docs.filter((d) => d.to && d.to !== "all" && !Array.isArray(d.to)), (d) => d.to);
    list("audit", s.audit, null);
    for (const [k, [kind, own]] of Object.entries(ARRAYS)) { handled.add(k); list(kind, s[k], own ? (x) => x[own] : null); }
    for (const [k, [kind, own]] of Object.entries(MAPS)) { handled.add(k); for (const [key, v] of Object.entries(s[k] || {})) put(kind, key, own ? own(key) : null, v); }
    for (const [k, v] of Object.entries(s)) if (!handled.has(k) && !LOCAL.has(k) && v !== undefined) put("misc", k, null, v);
    return out;
  }

  /* ---------- records -> app state ---------- */
  function fromRecords(rows, member) {
    const s = blank(), by = {};
    rows.slice().sort((a, b) => Number(a.seq || 0) - Number(b.seq || 0)).forEach((r) => (by[r.kind] = by[r.kind] || []).push(r));
    const get = (kind) => by[kind] || [];
    const items = (kind) => { const r = get(kind).map((x) => x.data); return UNSHIFT.has(kind) ? r.reverse() : r; };
    for (const [k, kind] of Object.entries(SINGLES)) { const r = get(kind)[0]; if (r) s[k] = k === "company" ? Object.assign(s.company, r.data) : r.data; }
    const pay = {}, bank = {};
    get("employee_pay").forEach((r) => (pay[r.key] = r.data)); get("employee_bank").forEach((r) => (bank[r.key] = r.data));
    s.employees = get("employee").map((r) => { const e = Object.assign({}, r.data, pay[r.key] || {}); if (bank[r.key]) e.bank = bank[r.key]; e.payHistory = e.payHistory || []; return e; });
    if (member.access === "hr") s.runs = items("run");
    else {
      const runs = new Map();
      get("payslip").forEach((r) => { const x = r.data || {}, id = x.run && x.run.id; if (!id) return; if (!runs.has(id)) runs.set(id, Object.assign({}, x.run, { lines: [] })); runs.get(id).lines.push(x.line); });
      s.runs = [...runs.values()].sort((a, b) => String(a.payDate).localeCompare(String(b.payDate)));
    }
    const cyc = get("reviewcycle")[0];
    s.reviews = Object.assign({ cycle: "", due: "", emp: {} }, cyc ? cyc.data : {});
    s.reviews.emp = s.reviews.emp || {};
    get("review").forEach((r) => { if (r.key.startsWith("self|")) s.reviews[r.key.slice(5)] = r.data; else s.reviews.emp[r.key] = r.data; });
    s.docs = items("doc").concat(items("doc_private")).sort((a, b) => String(b.created || "").localeCompare(String(a.created || "")));
    s.audit = items("audit");
    for (const [k, [kind]] of Object.entries(ARRAYS)) s[k] = items(kind);
    for (const [k, [kind]] of Object.entries(MAPS)) { s[k] = {}; get(kind).forEach((r) => (s[k][r.key] = r.data)); }
    get("misc").forEach((r) => { if (!LOCAL.has(r.key)) s[r.key] = r.data; });
    s.demo = false; s.onboarded = true; s.me = member.employee_id; s.role = member.access === "hr" ? "hr" : "employee"; s.proxy = null;
    const prefs = readPrefs(); PREFS.forEach((k) => { if (prefs[k] != null) s[k] = prefs[k]; });
    return s;
  }

  /* ---------- who may change what (mirrors the database rules) ---------- */
  function reportsOf(me) { return new Set((st.employees || []).filter((e) => e.manager === me).map((e) => e.id)); }
  function canWrite(r, isNew, me, hr, reports) {
    if (hr) return true;
    switch (cls(r.kind)) {
      case "all_any": return true;
      case "drop": return isNew || r.owner === me;
      case "log": return isNew;
      case "own": return r.owner === me || reports.has(r.owner);
      case "own_private": return r.owner === me;
      default: return false;
    }
  }
  function canDelete(p, me, hr, reports) {
    if (hr) return true;
    switch (cls(p.kind)) {
      case "all_any": case "drop": case "own_private": return p.owner === me;
      case "own": return p.owner === me || reports.has(p.owner);
      default: return false;
    }
  }

  /* ---------- talking to the database ---------- */
  const rowOf = (r) => ({ company_id: T.cid, kind: r.kind, key: r.key, owner: r.owner, data: r.data });
  async function must(q) { const res = await q; if (res && res.error) throw res.error; return res ? res.data : null; }
  async function fetchAll() {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const page = await must(T.sb.from("tw_records").select("kind,key,owner,data,seq").eq("company_id", T.cid).order("seq", { ascending: true }).range(from, from + 999));
      rows.push(...(page || []));
      if (!page || page.length < 1000) break;
    }
    return rows;
  }
  function remember(rows) { T.last = new Map(); rows.forEach((r) => T.last.set(r.kind + SEP + r.key, { kind: r.kind, key: r.key, owner: r.owner, j: stable(r.data) })); }

  async function flush() {
    if (!T.on) return;
    if (T.busy) { T.pending = true; return; }
    T.busy = true; T.pending = false;
    const me = T.member.employee_id, hr = T.member.access === "hr", reports = reportsOf(me);
    let blocked = 0;
    try {
      const recs = toRecords(st), ups = [], ins = [], dels = [];
      for (const [k, r] of recs) {
        const prev = T.last.get(k), j = stable(r.data);
        if (prev && prev.j === j && prev.owner === r.owner) continue;
        if (!canWrite(r, !prev, me, hr, reports)) { if (prev) blocked++; continue; }
        r.j = j;
        (!hr && !prev && (cls(r.kind) === "drop" || cls(r.kind) === "log") ? ins : ups).push(r);
      }
      for (const [k, p] of T.last) if (!recs.has(k)) { if (canDelete(p, me, hr, reports)) dels.push(p); else if (cls(p.kind) !== "log") blocked++; }
      for (let i = 0; i < ups.length; i += 400) await must(T.sb.from("tw_records").upsert(ups.slice(i, i + 400).map(rowOf), { onConflict: "company_id,kind,key" }));
      for (let i = 0; i < ins.length; i += 400) await must(T.sb.from("tw_records").insert(ins.slice(i, i + 400).map(rowOf)));
      const byKind = {}; dels.forEach((p) => (byKind[p.kind] = byKind[p.kind] || []).push(p.key));
      for (const [kind, keys] of Object.entries(byKind)) for (let i = 0; i < keys.length; i += 200) await must(T.sb.from("tw_records").delete().eq("company_id", T.cid).eq("kind", kind).in("key", keys.slice(i, i + 200)));
      ups.concat(ins).forEach((r) => T.last.set(r.kind + SEP + r.key, { kind: r.kind, key: r.key, owner: r.owner, j: r.j }));
      dels.forEach((p) => T.last.delete(p.kind + SEP + p.key));
      if (hr) { const sig = stable((st.employees || []).map((e) => [e.id, e.status, e.access])); if (sig !== T.memSig) { await syncMembers(); T.memSig = sig; } }
      writePrefs();
      if (blocked) { toast("Only HR can change some of that. Your other changes are saved."); await reload(); }
    } catch (e) {
      console.warn("Tradewind cloud save failed", e);
      toast("Some changes were not saved: " + (e.message || "the database refused them") + ". Showing the latest saved version.");
      await reload().catch(() => {});
    } finally {
      T.busy = false;
      if (T.pending) schedule();
    }
  }
  function schedule() { clearTimeout(T.timer); T.timer = setTimeout(flush, 400); }

  // Keep sign-in access in step with People: access level changes, and people who leave lose access.
  async function syncMembers() {
    T.members = (await must(T.sb.from("tw_members").select("user_id,email,employee_id,access").eq("company_id", T.cid))) || [];
    for (const m of T.members) {
      if (m.user_id === T.member.user_id) continue;
      const e = (st.employees || []).find((x) => x.id === m.employee_id);
      if (!e || e.status !== "active") await must(T.sb.from("tw_members").delete().eq("company_id", T.cid).eq("user_id", m.user_id));
      else if ((e.access === "hr" ? "hr" : "employee") !== m.access) await must(T.sb.from("tw_members").update({ access: e.access === "hr" ? "hr" : "employee" }).eq("company_id", T.cid).eq("user_id", m.user_id));
    }
  }

  async function open(cid) {
    T.cid = cid; T.screen = "loading"; render();
    const uid = (await T.sb.auth.getUser()).data.user.id;
    const mine = await must(T.sb.from("tw_members").select("user_id,email,employee_id,access").eq("company_id", cid).eq("user_id", uid));
    if (!mine || !mine.length) { T.screen = "none"; render(); return; }
    T.member = mine[0];
    const rows = await fetchAll();
    remember(rows);
    st = fromRecords(rows, T.member);
    T.on = true; T.loadedAt = Date.now(); T.screen = null; T.err = "";
    try { localStorage.setItem("tradewind.cloud.cid", cid); } catch (e) { /* ignore */ }
    if (!emp(st.me)) { T.on = false; T.screen = "none"; T.err = "Your account is not linked to anyone in People yet. Ask your HR team to check your work email."; render(); return; }
    location.hash = flat()[0][0]; render();
  }
  async function reload() {
    if (!T.on) return;
    const rows = await fetchAll();
    remember(rows);
    const keep = { hash: location.hash, role: st.role };
    st = fromRecords(rows, T.member);
    if (T.member.access === "hr" && keep.role) st.role = keep.role;
    T.loadedAt = Date.now(); render();
  }

  /* ---------- prefs that stay on this device ---------- */
  const prefKey = () => "tradewind.cloud.prefs." + (T.member ? T.member.user_id : "");
  function readPrefs() { try { return JSON.parse(localStorage.getItem(prefKey()) || "{}"); } catch (e) { return {}; } }
  function writePrefs() { try { const p = {}; PREFS.forEach((k) => (p[k] = st[k])); localStorage.setItem(prefKey(), JSON.stringify(p)); } catch (e) { /* ignore */ } }

  /* ---------- sign in ---------- */
  function loadSdk() {
    if (T.sb) return Promise.resolve(T.sb);
    if (window.supabase && window.supabase.createClient) { T.sb = window.supabase.createClient(cfg.url, cfg.anonKey); return Promise.resolve(T.sb); }
    return new Promise((res, rej) => {
      const s = document.createElement("script"); s.src = SDK; s.async = true;
      s.onload = () => { T.sb = window.supabase.createClient(cfg.url, cfg.anonKey); res(T.sb); };
      s.onerror = () => rej(new Error("Could not reach the sign-in service. Check your connection and try again."));
      document.head.appendChild(s);
    });
  }
  const hasStoredSession = () => { try { return Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)); } catch (e) { return false; } };

  async function afterSignIn() {
    T.screen = "loading"; render();
    await must(T.sb.rpc("tw_accept_invites"));
    const user = (await T.sb.auth.getUser()).data.user;
    T.email = user.email || T.email;
    const mine = (await must(T.sb.from("tw_members").select("company_id,employee_id,access").eq("user_id", user.id))) || [];
    const comps = (await must(T.sb.from("tw_companies").select("id,name"))) || [];
    T.companies = mine.map((m) => ({ id: m.company_id, name: (comps.find((c) => c.id === m.company_id) || {}).name || "Your company", access: m.access }));
    let saved = null; try { saved = localStorage.getItem("tradewind.cloud.cid"); } catch (e) { /* ignore */ }
    if (!T.companies.length) { if (T.creating) { A["cloud-create"](); return; } T.screen = "none"; render(); return; }
    const pick = T.companies.find((c) => c.id === saved) || (T.companies.length === 1 ? T.companies[0] : null);
    if (pick) await open(pick.id); else { T.screen = "pick"; render(); }
  }

  async function signOut() {
    clearTimeout(T.timer);
    if (T.on && !T.busy) await flush().catch(() => {});
    T.on = false; T.member = null; T.cid = null; T.last = new Map(); T.screen = null; T.creating = false;
    try { localStorage.removeItem("tradewind.cloud.cid"); } catch (e) { /* ignore */ }
    if (T.sb) await T.sb.auth.signOut().catch(() => {});
    st = load() || blank(); if (!st.onboarded) ui.onb = 0; location.hash = ""; render();
  }

  async function createCompany() {
    const meId = st.employees[0].id;
    st.employees[0].email = T.email; st.employees[0].access = "hr";
    const cid = await must(T.sb.rpc("tw_create_company", { p_name: st.company.name || "My company", p_employee_id: meId }));
    const uid = (await T.sb.auth.getUser()).data.user.id;
    T.cid = cid; T.member = { user_id: uid, email: T.email, employee_id: meId, access: "hr" }; T.last = new Map(); T.on = true; T.creating = false;
    st.me = meId; st.role = "hr"; st.demo = false;
    try { localStorage.setItem("tradewind.cloud.cid", cid); } catch (e) { /* ignore */ }
    await flush();
  }

  async function invite(form) {
    const fd = new FormData(form), v = (k) => String(fd.get(k) || "").trim();
    const email = v("email").toLowerCase(), role = v("role");
    const e = (st.employees || []).find((x) => (x.email || "").toLowerCase() === email && x.status === "active");
    if (!e) { toast("Add this person in People first, with this work email. Then give them access."); return; }
    const access = /hr/i.test(role) ? "hr" : "employee";
    if (e.access !== access) e.access = access;
    try {
      await must(T.sb.from("tw_invites").upsert({ company_id: T.cid, email, employee_id: e.id, access }, { onConflict: "company_id,email" }));
      st.invites.push({ name: v("name") || fullName(e), email, role });
      log("Gave " + fullName(e) + " access as " + role);
      ui.modal = null; save(); render();
      toast("Access saved. " + fullName(e) + " signs in at this page with " + email + ".");
    } catch (err) { toast("Could not save the invitation: " + (err.message || "try again")); }
  }

  /* ---------- screens ---------- */
  function view() {
    const head = `<div class="row nowrap" style="gap:10px">${LOGO}<b style="font-size:18px">${esc(APP)}</b></div>`;
    const err = T.err ? `<p class="small" role="alert" style="color:var(--coralInk)">${esc(T.err)}</p>` : "";
    const wrapS = (inner) => `<main class="signin"><section class="card signcard" aria-live="polite">${head}${inner}</section></main>`;
    if (T.screen === "loading") return wrapS(`<h1>Loading your company…</h1><p class="muted">This takes a few seconds.</p>`);
    if (T.screen === "email") return wrapS(`<h1>${T.creating ? "Create your company account" : "Sign in to your company"}</h1><p class="muted">We email you a 6-digit code. No password needed.</p>${err}
      <form class="grid" data-form="cloud-email"><label class="f">Work email<input name="email" type="email" autocomplete="email" required value="${esc(T.email)}" placeholder="name@company.com"></label><button class="btn primary lg">Email me a code</button></form>
      <div class="row spread small"><button class="btn ghost sm" data-act="cloud-cancel">Back</button></div>`);
    if (T.screen === "code") return wrapS(`<h1>Check your email</h1><p class="muted">Enter the 6-digit code we sent to <b>${esc(T.email)}</b>. It expires in one hour.</p>${err}
      <form class="grid" data-form="cloud-code"><label class="f">Code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required maxlength="10"></label><button class="btn primary lg">Sign in</button></form>
      <div class="row spread small"><button class="btn ghost sm" data-act="cloud-signin">Use a different email</button><button class="btn ghost sm" data-act="cloud-resend">Send a new code</button></div>`);
    if (T.screen === "none") return wrapS(`<h1>No company yet</h1><p class="muted">${esc(T.email)} is not part of a company on ${esc(APP)}. Ask your HR team to give you access with this email, or set up your company.</p>${err}
      <div class="grid"><button class="btn primary lg" data-act="cloud-create">Set up my company</button><button class="btn ghost" data-act="cloud-signout">Sign out</button></div>`);
    if (T.screen === "pick") return wrapS(`<h1>Choose a company</h1>${err}<div class="list accts">${T.companies.map((c) => `<button class="acct" data-act="cloud-open" data-id="${esc(c.id)}"><span class="grow"><b>${esc(c.name)}</b><br><span class="small muted">${c.access === "hr" ? "HR admin" : "Employee"}</span></span>${ic("arrow", 18)}</button>`).join("")}</div>
      <div class="row spread small"><button class="btn ghost sm" data-act="cloud-signout">Sign out</button></div>`);
    return "";
  }
  const fail = (e) => { T.err = (e && e.message) || "Something went wrong. Try again."; render(); };

  A["cloud-signin"] = (id) => { T.err = ""; if (id === "signin") T.creating = false; loadSdk().then(() => { T.screen = "email"; render(); }).catch(fail); };
  A["cloud-cancel"] = () => { T.screen = null; T.creating = false; T.err = ""; ui.onb = 0; render(); };
  A["cloud-resend"] = () => { T.err = ""; T.sb.auth.signInWithOtp({ email: T.email, options: { shouldCreateUser: true } }).then((r) => { if (r.error) fail(r.error); else toast("New code sent"); }); };
  A["cloud-open"] = (id) => open(id).catch(fail);
  A["cloud-signout"] = () => signOut();
  A["cloud-create"] = () => { T.creating = true; T.screen = null; T.err = ""; st = blank(); ui.replay = false; ui.onb = 1; render(); };
  FORMS["cloud-email"] = ({ v }) => {
    T.email = v("email").toLowerCase(); T.err = "";
    T.sb.auth.signInWithOtp({ email: T.email, options: { shouldCreateUser: true } })
      .then((r) => { if (r.error) return fail(r.error); T.screen = "code"; render(); }).catch(fail);
  };
  FORMS["cloud-code"] = ({ v }) => {
    T.err = "";
    T.sb.auth.verifyOtp({ email: T.email, token: v("code").replace(/\s/g, ""), type: "email" })
      .then((r) => { if (r.error) { T.err = "That code did not work. Check it, or send a new one."; render(); return; } return afterSignIn(); }).catch(fail);
  };

  /* ---------- hooks into the app ---------- */
  const _render = render;
  render = function () {
    if (T.screen) { root.innerHTML = view(); overlay.innerHTML = ""; const f = root.querySelector("input"); if (f && document.activeElement !== f) f.focus(); return; }
    return _render();
  };
  const _save = save;
  save = function () { if (T.on || T.creating) { if (T.on) schedule(); return; } return _save(); };
  const _onboarding = onboarding;
  onboarding = function () {
    const h = _onboarding();
    if (!available || ui.onb !== 0 || ui.replay) return h;
    return h.replace('<div class="choice">', '<div class="choice"><button data-act="cloud-signin" data-id="signin"><b>Sign in to your company</b><span>Use the work email your company has on file.</span></button>')
      .replace("<span>About 3 minutes. Change anything later.</span>", "<span>Create your company account. About 3 minutes.</span>");
  };
  const _start = A["onb-start"];
  A["onb-start"] = (id, el, ev) => {
    if (available && !ui.replay && !T.on) { T.creating = true; return A["cloud-signin"](); }
    return _start(id, el, ev);
  };
  const _finish = A["onb-finish"];
  A["onb-finish"] = (id, el, ev) => {
    _finish(id, el, ev);
    if (T.creating) createCompany().then(() => render()).catch((e) => { T.on = false; toast("Could not create the company: " + (e.message || "try again")); });
  };
  const _signOut = A["sign-out"];
  A["sign-out"] = (id, el, ev) => (T.on ? signOut() : _signOut(id, el, ev));
  const _canDo = canDo;
  canDo = function (act, id) { return String(act).startsWith("cloud-") || _canDo(act, id); };
  const _handleForm = handleForm;
  handleForm = function (name, form, ev) { if (T.on && name === "invite") return invite(form); return _handleForm(name, form, ev); };
  addEventListener("focus", () => { if (T.on && !T.busy && Date.now() - T.loadedAt > 30000) reload().catch(() => {}); });

  T.boot = function () {
    if (!available || !hasStoredSession()) return;
    T.screen = "loading"; render();
    loadSdk().then(() => T.sb.auth.getSession()).then((r) => {
      if (!r.data || !r.data.session) { T.screen = null; render(); return; }
      return afterSignIn();
    }).catch(() => { T.screen = null; render(); });
  };
  if (window.__TW_TEST__) window.__TWC = T;
  Object.assign(T, { toRecords, fromRecords, stable, flush, schedule, open, reload, afterSignIn, createCompany, signOut, invite, cls, setClient: (c) => (T.sb = c) });
  return T;
})();
