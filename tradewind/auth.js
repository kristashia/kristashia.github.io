/* Sign-in, workspaces, permissions, notifications and the manager's "My team" pages. */

/* ---------- accounts ---------- */
const hrIds = () => active().filter((e) => e.access === "hr").map((e) => e.id);
const DEMO_ACCOUNTS = [["e5", "Employee", "Clock in, request time off, see pay and benefits, take courses, apply for roles."], ["e3", "Manager", "Everything an employee has, plus approvals, the team schedule and reviews."], ["e1", "HR admin", "Payroll, recruiting, onboarding, benefits, compensation and compliance."], ["e2", "HR admin · payroll approver", "Gives the second approval on payroll runs."]];
function signIn(id, quiet) {
  const e = emp(id); if (!e) return;
  st.me = id; st.proxy = null; st.role = e.access === "hr" ? "hr" : "employee"; st.onboarded = true;
  ui.modal = null; ui.userMenu = false; ui.notifs = false; ui.drawer = false;
  log("Signed in"); save(); location.hash = flat()[0][0]; render();
  if (!quiet) toast("Signed in as " + fullName(e));
}
function signInPage() {
  const accts = st.demo ? DEMO_ACCOUNTS.filter((a) => emp(a[0])) : active().slice().sort((a, b) => (a.access === "hr" ? -1 : 0) - (b.access === "hr" ? -1 : 0)).slice(0, 6).map((e) => [e.id, e.access === "hr" ? "HR admin" : isManager(e.id) ? "Manager" : "Employee", e.title]);
  return `<main class="signin"><section class="card signcard" aria-labelledby="sih">
    <div class="row nowrap" style="gap:10px">${LOGO}<b style="font-size:18px">${esc(APP)}</b></div>
    <h1 id="sih">Sign in to ${esc(st.company.name || "your company")}</h1>
    <form class="grid" data-form="signin"><label class="f">Work email<input name="email" type="email" autocomplete="username" required placeholder="name@company.com"></label><button class="btn primary lg">Continue</button></form>
    <div class="or"><span>or choose a ${st.demo ? "sample " : ""}account</span></div>
    <div class="list accts">${accts.map(([id, role, d]) => { const e = emp(id); return `<button class="acct" data-act="sign-in" data-id="${id}">${av(fullName(e))}<span class="grow"><b>${esc(fullName(e))}</b> <span class="tag ${role.startsWith("HR") ? "pri" : role === "Manager" ? "info" : ""}">${esc(role)}</span><br><span class="small muted">${esc(d)}</span></span>${ic("arrow", 18)}</button>`; }).join("")}</div>
    <p class="tiny muted">Preview build: accounts sign in without a password and data stays in this browser. The deployed version signs in with a secure email link or your company's Google or Microsoft account.</p>
    <div class="row spread small"><a href="#jobs">${ic("brief", 16)} See open jobs</a><button class="btn ghost sm" data-act="welcome">Set up a different company</button></div></section></main>`;
}
FORMS.signin = ({ v }) => { const e = st.employees.find((x) => x.status === "active" && x.email && x.email.toLowerCase() === v("email").toLowerCase()); if (e) signIn(e.id); else toast("No active account uses that email."); };
A["sign-in"] = (id) => signIn(id);
A["sign-out"] = () => { log("Signed out"); st.me = null; st.proxy = null; ui.userMenu = false; ui.notifs = false; ui.tour = -1; save(); location.hash = ""; render(); };
A.ws = (id) => { if (id === "hr" && !isHR(st.me)) return; st.role = id; ui.userMenu = false; save(); location.hash = flat()[0][0]; render(); toast(id === "hr" ? "HR admin" : "My work"); };
A.usermenu = () => { ui.userMenu = !ui.userMenu; ui.notifs = false; render(); };
A["proxy-end"] = () => { const me = st.proxy; if (!me) return; st.me = me; st.proxy = null; st.role = "hr"; log("Stopped viewing as another employee"); save(); location.hash = "people"; render(); };
A["my-profile"] = () => { ui.userMenu = false; if (st.role === "hr") st.role = "employee"; save(); go("my-profile"); };
function wsSwitch() {
  if (!isHR(st.me) || st.proxy) return "";
  return `<div class="ws" role="group" aria-label="Workspace" data-tour="ws"><button data-act="ws" data-id="employee" aria-pressed="${st.role === "employee"}">My work</button><button data-act="ws" data-id="hr" aria-pressed="${st.role === "hr"}">HR admin</button></div>`;
}
function userMenu() {
  const e = emp(st.me); if (!e) return "";
  const role = e.access === "hr" ? "HR admin" : isManager(e.id) ? "Manager" : "Employee";
  return `<div class="usermenu" role="dialog" aria-label="Account"><div class="row nowrap">${av(fullName(e), "lg")}<div><b>${esc(fullName(e))}</b><br><span class="small muted">${esc(e.title)}</span><br><span class="tag pri">${role}</span></div></div><div class="small muted" style="margin:8px 0">${esc(e.email || "")}</div>
    <div class="list"><button class="linkbtn" data-act="my-profile">${ic("user", 16)} My profile</button><button class="linkbtn" data-act="go" data-id="help">${ic("help", 16)} Help</button>${st.proxy ? `<button class="linkbtn" data-act="proxy-end">${ic("left", 16)} Return to my account</button>` : `<button class="linkbtn" data-act="sign-out">${ic("arrow", 16)} Sign out</button>`}</div></div>`;
}
const proxyBar = () => (st.proxy ? `<div class="proxybar" role="status">${ic("user", 16)} You're viewing ${esc(APP)} as <b>${esc(fullName(emp(st.me)))}</b>. Anything you do is recorded under your own name.<button class="btn sm" data-act="proxy-end">Return to my account</button></div>` : "");

/* ---------- permissions ---------- */
const HR_ONLY = new Set(["add-emp", "edit-emp", "offboard", "reactivate", "as-emp", "start-run", "open-run", "recalc-run", "submit-run", "approve-run", "unapprove-run", "pay-run", "del-run", "copy-bank", "copy-remit", "copy-json", "exp-bank", "exp-journal", "file", "unfile", "invite", "del-invite", "new-job", "edit-job", "pipeline", "add-cand", "cand", "mv-cand", "set-stage", "rate", "hire", "interview", "new-hire", "onb-open", "onb-finish-hire", "pin", "del-post", "reset-demo", "reset-blank", "term-run", "new-plan", "ben-remind", "new-doc", "doc-remind", "new-course", "assign-course", "new-survey", "close-survey", "apply-raises", "band-edit", "perf-remind", "hol-del", "site-del", "copy-careers", "ts-view"]);
const TEAM_TARGET = {
  "leave-ok": (id) => (st.leave.find((l) => l.id === id) || {}).empId, "leave-no": (id) => (st.leave.find((l) => l.id === id) || {}).empId,
  "ts-ok": (id) => String(id).split("|")[0], "ts-back": (id) => String(id).split("|")[0], "ts-open": (id) => String(id).split("|")[0],
  "exp-ok": (id) => (st.expenses.find((x) => x.id === id) || {}).empId, "exp-no": (id) => (st.expenses.find((x) => x.id === id) || {}).empId,
  "mgr-review": (id) => id, "shift-new": () => "*", "shift-edit": (id) => { const s = st.shifts.find((x) => x.id === id); return s ? s.empId || "*" : null; }, "publish-week": () => "*", "copy-week": () => "*", "sched-week": () => "*"
};
function canDo(act, id) {
  if (["sign-in", "sign-out", "welcome", "onb-start", "onb-back", "onb-next", "onb-country", "onb-freq", "onb-finish", "onb-done", "onb-demo", "onb-back-app", "close", "scrim", "pub-apply", "go"].includes(act)) return true;
  if (!st.me) return false;
  if (HR_ONLY.has(act)) return st.role === "hr" && !st.proxy;
  if (TEAM_TARGET[act]) { if (st.role === "hr" && !st.proxy) return true; const t = TEAM_TARGET[act](id); if (t === "*") return isManager(st.me); const e = emp(t); return !!e && e.manager === st.me; }
  return true;
}

/* ---------- notifications and email ---------- */
function notify(ids, title, body, link) {
  const at = new Date().toISOString();
  [...new Set((ids || []).filter(Boolean))].forEach((to) => {
    if (to === st.me && !st.proxy && st.inbox.length) { /* still record: people like a receipt */ }
    st.inbox.unshift({ id: uid("n"), to, title, body: body || "", link: link || "", at, read: false });
    const e = emp(to); if (e) st.outbox.unshift({ id: uid("m"), to: e.email || fullName(e), name: fullName(e), subject: title, body: body || "", at });
  });
  st.inbox = st.inbox.slice(0, 400); st.outbox = st.outbox.slice(0, 400);
}
function emailOut(to, name, subject, body) { st.outbox.unshift({ id: uid("m"), to, name, subject, body, at: new Date().toISOString(), external: true }); st.outbox = st.outbox.slice(0, 400); }
const myInbox = () => st.inbox.filter((n) => n.to === st.me);
const unread = () => (st && st.me ? myInbox().filter((n) => !n.read).length : 0);
function inboxHtml() {
  const list = myInbox().slice(0, 8);
  return `<div class="row spread"><h3 style="margin:0">Inbox</h3>${unread() ? `<button class="btn ghost sm" data-act="inbox-read">Mark all as read</button>` : ""}</div>${list.length ? `<div class="list inbox">${list.map((n) => `<button class="note-item ${n.read ? "" : "unread"}" data-act="inbox-open" data-id="${n.id}"><span class="grow"><b>${esc(n.title)}</b>${n.body ? `<br><span class="small muted">${esc(n.body)}</span>` : ""}</span><span class="tiny muted">${ago(n.at)}</span></button>`).join("")}</div>` : '<p class="small muted">No messages yet.</p>'}`;
}
A["inbox-read"] = () => { myInbox().forEach((n) => (n.read = true)); save(); render(); };
A["inbox-open"] = (id) => { const n = st.inbox.find((x) => x.id === id); if (!n) return; n.read = true; ui.notifs = false; save(); if (n.link && flat().some((f) => f[0] === n.link)) go(n.link); else if (n.link && st.role === "hr" && NAV.employee.flat(2).includes(n.link)) { st.role = "employee"; go(n.link); } else render(); };

V["email-log"] = () => head("Email log", "Every email " + esc(APP) + " would send: invitations, approvals, payslip notices, interview invites and offers. In this preview nothing leaves the browser; the deployed version sends them through an email service.")
  + `<section class="card">${st.outbox.length ? `<div class="scroll"><table class="stack"><thead><tr><th>To</th><th>Subject</th><th>Sent</th></tr></thead><tbody>${st.outbox.slice(0, 120).map((m) => `<tr><td><b>${esc(m.name || "")}</b><br><span class="tiny muted">${esc(m.to)}${m.external ? " · candidate" : ""}</span></td><td>${esc(m.subject)}${m.body ? `<br><span class="small muted">${esc(m.body)}</span>` : ""}</td><td class="tiny muted">${esc(dshort(new Date(m.at)))}</td></tr>`).join("")}</tbody></table></div>` : empty("No emails yet", "Approve something or post an announcement and it shows up here.")}</section>`;

/* notify on decisions made in the core app */
{
  const wrapA = (name, after) => { const f = A[name]; A[name] = (id, el, ev) => { f(id, el, ev); after(id); }; };
  wrapA("leave-ok", (id) => { const l = st.leave.find((x) => x.id === id); if (l) { notify([l.empId], "Time off approved", l.type + ", " + dshort(pd(l.from)) + " – " + dshort(pd(l.to)), "my-time-off"); save(); } });
  wrapA("leave-no", (id) => { const l = st.leave.find((x) => x.id === id); if (l) { notify([l.empId], "Time off declined", l.type + ", " + dshort(pd(l.from)) + " – " + dshort(pd(l.to)) + ". Talk to your manager for details.", "my-time-off"); save(); } });
  wrapA("ts-ok", (id) => { const [e, w] = String(id).split("|"); notify([e], "Timesheet approved", "Week of " + dday(pd(w)) + ". It will be paid in the next payroll.", "clock"); save(); });
  wrapA("ts-back", (id) => { const [e, w] = String(id).split("|"); notify([e], "Timesheet returned", "Week of " + dday(pd(w)) + ". Check your entries and submit it again.", "clock"); save(); });
  wrapA("ts-submit", (w) => { const m = (emp(st.me) || {}).manager; notify(m ? [m] : hrIds(), fullName(emp(st.me)) + " submitted a timesheet", "Week of " + dday(pd(w)), m ? "approvals" : "timesheets"); save(); });
}

/* ---------- My team (managers) ---------- */
function todayStatus(e) {
  const t = iso(today()), off = st.leave.find((l) => l.empId === e.id && l.status === "approved" && l.from <= t && l.to >= t);
  if (off) return `<span class="tag warn">On ${esc(off.type)}</span>`;
  if (st.clock[e.id]) return `<span class="tag ok">Clocked in ${hm(new Date(st.clock[e.id].start))}</span>`;
  const sh = (st.shifts || []).find((s) => s.empId === e.id && s.date === t && s.published);
  return sh ? `<span class="tag info">Shift ${esc(sh.start)}–${esc(sh.end)}</span>` : '<span class="tag">Off today</span>';
}
V.team = () => {
  const list = reports(st.me);
  return head("My team", `${list.length} direct report${list.length === 1 ? "" : "s"} across ${new Set(list.map((e) => e.country)).size} countr${new Set(list.map((e) => e.country)).size === 1 ? "y" : "ies"}.`, `<a class="btn" href="#approvals">${ic("check", 16)} Approvals${teamPending() ? ` <span class="tag warn">${teamPending()}</span>` : ""}</a><a class="btn primary" href="#schedule">${ic("cal", 16)} Team schedule</a>`)
  + (list.length ? `<div class="grid g2">${list.map((e) => { const b = balance(e), wk = weekMin(e.id, weekStart(today())), gs = st.goals.filter((g) => g.empId === e.id), gp = gs.length ? Math.round(gs.reduce((s, g) => s + g.progress, 0) / gs.length) : null, r = (st.reviews.emp || {})[e.id] || {};
      return `<section class="card"><header><div class="row nowrap">${av(fullName(e), "lg")}<div><h2>${esc(fullName(e))}</h2><span class="sub">${esc(e.title)} · ${esc(C[e.country].name)}</span></div></div>${todayStatus(e)}</header>
      <div class="grid g3 small"><div><span class="muted">This week</span><br><b>${dur(wk)}</b></div><div><span class="muted">Vacation left</span><br><b>${b.left} days</b></div><div><span class="muted">Goals</span><br><b>${gp == null ? "None set" : gp + "%"}</b></div></div>
      <div class="pills" style="margin:10px 0">${r.self && r.self.status === "submitted" ? '<span class="tag ok">Self-assessment in</span>' : '<span class="tag">Self-assessment due</span>'}${r.mgr && r.mgr.status === "submitted" ? '<span class="tag ok">Your review done</span>' : '<span class="tag warn">Your review to write</span>'}</div>
      <div class="row"><button class="btn sm" data-act="view-emp" data-id="${e.id}">Profile</button><button class="btn sm" data-act="meet-with" data-id="${e.id}">${ic("video", 14)} 1:1</button><button class="btn sm" data-act="kudos-for" data-id="${e.id}">${ic("heart", 14)} Kudos</button><button class="btn sm" data-act="mgr-review" data-id="${e.id}">Review</button></div></section>`; }).join("")}</div>` : `<section class="card">${empty("No direct reports", "People who report to you appear here.")}</section>`);
};
function teamPending() {
  const mine = new Set(reports(st.me).map((e) => e.id));
  return st.leave.filter((l) => l.status === "pending" && mine.has(l.empId)).length + Object.entries(st.ts).filter(([k, s]) => s === "submitted" && mine.has(k.split("|")[0])).length + (st.expenses || []).filter((x) => x.status === "submitted" && mine.has(x.empId)).length;
}
NAVCOUNT.approvals = () => teamPending();
V.approvals = () => {
  const mine = new Set(reports(st.me).map((e) => e.id));
  const lv = st.leave.filter((l) => l.status === "pending" && mine.has(l.empId)), ts = Object.entries(st.ts).filter(([k, s]) => s === "submitted" && mine.has(k.split("|")[0])).map(([k]) => k), ex = (st.expenses || []).filter((x) => x.status === "submitted" && mine.has(x.empId));
  return head("Approvals", "Time off, timesheets and expense claims from your team. HR sees everything you approve.")
  + `<section class="card"><header><h2>Time off</h2><span class="tag ${lv.length ? "warn" : "ok"}">${lv.length || "None"}</span></header>${lv.length ? leaveList(lv, true) : empty("Nothing waiting", "")}</section>`
  + `<section class="card"><header><h2>Timesheets</h2><span class="tag ${ts.length ? "warn" : "ok"}">${ts.length || "None"}</span></header>${ts.length ? `<div class="list">${ts.map((k) => { const [id, w] = k.split("|"), e = emp(id), sp = weekSplit(id, pd(w)); return `<div class="row spread"><div class="row nowrap">${av(fullName(e))}<span><b>${esc(fullName(e))}</b> · week of ${dday(pd(w))}<br><span class="small muted">${hrs(weekMin(id, pd(w)))}${sp.premium ? " · " + fmt(sp.premium, 1) + " h at premium rates" : ""}${locFlags(id, pd(w))}</span></span></div><div class="row"><button class="btn sm" data-act="ts-open" data-id="${k}">View</button><button class="btn sm primary" data-act="ts-ok" data-id="${k}">Approve</button><button class="btn sm ghost" data-act="ts-back" data-id="${k}">Return</button></div></div>`; }).join("")}</div>` : empty("Nothing waiting", "")}</section>`
  + `<section class="card"><header><h2>Expense claims</h2><span class="tag ${ex.length ? "warn" : "ok"}">${ex.length || "None"}</span></header>${ex.length ? expList(ex, true) : empty("Nothing waiting", "")}</section>`;
};
/* managers approve leave from the Approvals page: show buttons for them too */
{
  const ll = leaveList;
  leaveList = function (items, actions) { if (!actions || st.role === "hr") return ll(items, actions); const saved = st.role; st.role = "hr"; try { return ll(items, actions); } finally { st.role = saved; } };
}

/* ---------- my profile: pay history, bank, access ---------- */
V["my-profile"] = () => {
  const e = emp(st.me); if (!e) return head("My profile", "");
  const c = C[e.country], m = emp(e.manager), row = (k, v) => `<div class="row spread"><span class="muted">${k}</span><b>${esc(v || "Not on file")}</b></div>`, bk = e.bank || {};
  return head("My profile", "Check your details — they appear on your payslips and filings.")
  + `<div class="grid g2"><section class="card"><div class="row" style="margin-bottom:12px">${av(fullName(e), "lg")}<div><h2>${esc(fullName(e))}</h2><span class="muted">${esc(e.title)} · ${esc(e.dept)}</span></div></div><div class="list">${row("Country of employment", c.name)}${row("Work email", e.email)}${row("Manager", m ? fullName(m) : "")}${row("Start date", e.start ? dshort(pd(e.start)) : "")}${row("Pay", payLabel(e))}${row("Overtime", e.otEligible || e.payType === "hourly" ? "Eligible" : "Not eligible (salaried)")}${row(c.ids[0], e.taxId)}${c.ids[1] ? row(c.ids[1], e.nisId) : ""}${row("Bank account", bk.acct ? (bk.name || "Bank") + " ····" + String(bk.acct).slice(-4) : "")}</div></section>
  <section class="card"><header><h2>Pay history</h2></header>${(e.payHistory || []).length ? `<div class="list">${e.payHistory.slice().reverse().map((h) => `<div><b>${esc(h.to)}</b> <span class="small muted">from ${esc(h.from)}</span><br><span class="tiny muted">${dshort(pd(h.date))} · ${esc(h.reason || "")}</span></div>`).join("")}</div>` : empty("No changes yet", "Raises and pay changes are listed here.")}
    <h3 style="margin-top:16px">Something wrong?</h3><form class="grid" data-form="profile-req"><label class="f">Tell the People team what needs changing<textarea name="text" required></textarea></label><div class="row"><button class="btn primary">Send to HR</button></div></form></section></div>`;
};
