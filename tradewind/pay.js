/* Pay and time: approved hours → payroll (overtime and holiday premiums by country), two-step payroll approval,
   shift scheduling, expenses, benefits, bank and accounting exports, and the location check at clock-in. */

/* ---------- hours → pay ---------- */
const holExtra = () => st.holidays || [];
function weekSplit(id, ws) {
  const e = emp(id), sp = R.splitWeek(e ? e.country : "JM", punchesIn(id, ws).map((p) => ({ date: p.date, min: pMin(p) })), holExtra());
  sp.premium = sp.lines.reduce((s, l) => s + l.hours, 0); return sp;
}
const otHours = (id, ws) => weekSplit(id, ws).premium;
const KIND = { weekly: "Overtime", daily: "Overtime", holiday: "Public holiday", sunday: "Sunday" };
function unpaidWeeks(e, run) {
  const end = pd(run.payDate);
  return Object.keys(st.ts).filter((k) => { const [id, w] = k.split("|"); return id === e.id && st.ts[k] === "approved" && (!st.tsPaid[k] || st.tsPaid[k] === run.id) && addDays(pd(w), 6) <= end; }).sort();
}
function payLine(e, run, opts) {
  e = withPay(e, pd(run.payDate));
  const ccy = C[e.country].currency, p = R.PERIODS[run.frequency] || 12, earn = [], weeks = [], post = [], erExtra = [], reimb = [], exps = [];
  const rate = e.payType === "hourly" ? e.rate || 0 : (e.salary || 0) * 12 / 52 / stdWeek(e.country);
  let gross = 0;
  if (e.payType === "hourly" && opts.assume) { const h = stdWeek(e.country) * 52 / p; gross = h * rate; earn.push({ label: fmt(h, 2) + " contract hours × " + money(rate, ccy), amount: gross, how: "Standard hours for the period" }); }
  else {
    if (e.payType !== "hourly") { gross = (e.salary || 0) * 12 / p; earn.push({ label: "Salary", amount: gross, how: money(e.salary, ccy, 0) + " a month" }); }
    if (e.payType === "hourly" || e.otEligible) {
      let reg = 0; const prem = {};
      unpaidWeeks(e, run).forEach((k) => { const sp = weekSplit(e.id, pd(k.split("|")[1])); weeks.push(k); reg += sp.reg; sp.lines.forEach((l) => { const key = l.kind + "|" + l.mult; prem[key] = (prem[key] || 0) + l.hours; }); });
      if (e.payType === "hourly" && reg) { gross += reg * rate; earn.push({ label: fmt(reg, 2) + " regular hours × " + money(rate, ccy), amount: reg * rate, how: weeks.length + " approved week" + (weeks.length > 1 ? "s" : "") }); }
      Object.entries(prem).forEach(([k, h]) => { const [kind, m] = k.split("|"), mult = Number(m), part = e.payType !== "hourly" && (kind === "holiday" || kind === "sunday"), f = part ? mult - 1 : mult, amt = h * rate * f; if (amt <= 0) return; gross += amt; earn.push({ label: KIND[kind] + " " + fmt(h, 2) + " h at " + mult + "×" + (part ? " (premium on top of salary)" : ""), amount: amt, how: money(rate * f, ccy) + " an hour" }); });
    }
  }
  if (gross > 0) benefitLines(e, pd(run.payDate), p).forEach((b) => { if (b.ee) post.push({ label: b.label, amount: b.ee, how: b.how }); if (b.er) erExtra.push({ label: b.label + " (employer)", amount: b.er, how: b.how }); });
  (st.expenses || []).filter((x) => x.empId === e.id && x.status === "approved" && !x.paidIn && x.ccy === ccy).forEach((x) => { reimb.push({ label: "Expense: " + x.category, amount: x.amount, how: x.desc }); exps.push(x.id); });
  const slip = R.payslip(e, run.frequency, st.company, { gross, earn, post, erExtra, reimb, date: pd(run.payDate) });
  return { empId: e.id, name: fullName(e), title: e.title, dept: e.dept, country: e.country, payType: e.payType || "salary", weeks, exps, slip };
}

/* ---------- payroll run card with two-step approval ---------- */
const runSteps = () => (st.company.twoStep ? ["draft", "submitted", "approved", "paid"] : ["draft", "approved", "paid"]);
const STEPNAME = { draft: "Draft", submitted: "Waiting for approval", approved: "Approved", paid: "Paid" };
const runTag = (r) => (r.status === "paid" ? '<span class="tag ok">Paid</span>' : r.status === "approved" ? '<span class="tag info">Approved</span>' : r.status === "submitted" ? '<span class="tag warn">Waiting for approval</span>' : '<span class="tag warn">Draft</span>');
function runCard(r) {
  const tot = totals(r.lines), steps = runSteps(), si = steps.indexOf(r.status), mine = r.preparedBy === st.me;
  const issues = r.lines.filter((l) => { const e = emp(l.empId); return e && (R.belowMinimum(e) || !e.taxId || !(e.bank && e.bank.acct)); });
  const hourly = r.lines.filter((l) => l.weeks && l.weeks.length), waiting = Object.entries(st.ts).filter(([k, s]) => s === "submitted" && r.lines.some((l) => l.empId === k.split("|")[0])).length;
  const others = hrIds().filter((id) => id !== r.preparedBy).map((id) => fullName(emp(id)));
  const btns = [];
  if (r.status === "draft") { btns.push(st.company.twoStep ? `<button class="btn primary" data-act="submit-run" data-id="${r.id}">${ic("check")} Submit for approval</button>` : `<button class="btn primary" data-act="approve-run" data-id="${r.id}">${ic("check")} Approve payroll</button>`, `<button class="btn" data-act="recalc-run" data-id="${r.id}">Recalculate</button>`, `<button class="btn ghost" data-act="del-run" data-id="${r.id}">Delete draft</button>`); }
  if (r.status === "submitted") { if (mine) btns.push(`<span class="small muted">Waiting for ${esc(others.join(" or ") || "a second HR admin")} to approve.</span>`, `<button class="btn" data-act="remind-approvers" data-id="${r.id}">Remind</button>`, `<button class="btn ghost" data-act="unapprove-run" data-id="${r.id}">Withdraw</button>`); else btns.push(`<button class="btn primary" data-act="approve-run" data-id="${r.id}">${ic("check")} Approve payroll</button>`, `<button class="btn" data-act="unapprove-run" data-id="${r.id}">Send back</button>`); }
  if (r.status === "approved") btns.push(`<button class="btn primary" data-act="pay-run" data-id="${r.id}">${ic("check")} Mark as paid</button>`, `<button class="btn" data-act="unapprove-run" data-id="${r.id}">Back to draft</button>`);
  btns.push(`<button class="btn" data-act="exp-bank" data-id="${r.id}">${ic("copy", 16)} Bank file</button>`, `<button class="btn" data-act="exp-journal" data-id="${r.id}">${ic("copy", 16)} Accounting journal</button>`);
  return `<section class="card"><header><div><h2>${esc(periodLabel(r.payDate, r.frequency))}</h2><span class="sub">Pay date ${dday(pd(r.payDate))} · ${r.lines.length} people · ${esc(r.frequency)}${r.preparedBy ? " · prepared by " + esc(fullName(emp(r.preparedBy))) : ""}${r.approvedBy ? " · approved by " + esc(fullName(emp(r.approvedBy))) : ""}</span></div><div class="pills">${steps.map((s, i) => `<span class="tag ${i < si ? "ok" : i === si ? (s === "paid" ? "ok" : "info") : ""}">${i + 1}. ${STEPNAME[s]}</span>`).join("")}</div></header>
    ${issues.length && r.status !== "paid" ? `<div class="note warn" style="margin-bottom:12px">${ic("alert", 16)} ${issues.length} ${issues.length > 1 ? "people need" : "person needs"} attention: ${issues.map((l) => esc(l.name)).join(", ")} (minimum wage, tax ID or bank details).</div>` : ""}
    ${r.status !== "paid" ? `<div class="note pri small" style="margin-bottom:12px">Hourly pay and overtime come from approved timesheets that haven't been paid yet: ${hourly.length ? hourly.map((l) => esc(l.name.split(" ")[0]) + " (" + l.weeks.length + " week" + (l.weeks.length > 1 ? "s" : "") + ")").join(", ") : "none yet"}.${waiting ? ` <b>${waiting} timesheet${waiting > 1 ? "s are" : " is"} still waiting for approval</b> — approve, then recalculate.` : ""} Approved expense claims are added as tax-free reimbursements.</div>` : ""}
    <div class="grid g3" style="margin-bottom:14px">${tot.map((t) => `<div class="note pri"><b>${t.ccy}</b> · ${t.n} people<br>Paid to bank <b>${money(t.net, t.ccy)}</b><br><span class="small">Gross ${money(t.gross, t.ccy)} · Employer ${money(t.er, t.ccy)}</span></div>`).join("")}</div>
    <div class="scroll"><table class="stack"><thead><tr><th>Employee</th><th>Country</th><th class="num">Gross</th><th class="num">Deductions</th><th class="num">Paid to bank</th><th class="num">Employer cost</th><th></th></tr></thead><tbody>${r.lines.map((l) => `<tr><td><b>${esc(l.name)}</b><br><span class="tiny muted">${esc(l.title)}${l.payType === "hourly" ? " · hourly" + (!(l.weeks || []).length && !l.slip.gross ? " · no approved hours yet" : "") : ""}${(l.slip.earn || []).some((x) => /Overtime|holiday|Sunday/.test(x.label)) ? " · includes premium hours" : ""}</span></td><td>${esc(C[l.country].name)}</td><td class="num">${money(l.slip.gross, l.slip.currency)}</td><td class="num">${money(l.slip.eeTotal, l.slip.currency)}</td><td class="num"><b>${money(l.slip.net, l.slip.currency)}</b></td><td class="num">${money(l.slip.cost, l.slip.currency)}</td><td><button class="btn sm" data-act="slip" data-id="${r.id}|${l.empId}">Payslip</button></td></tr>`).join("")}</tbody></table></div>
    <div class="row" style="margin-top:14px">${btns.join("")}</div></section>`;
}
const runById = (id) => st.runs.find((x) => x.id === id);
A["submit-run"] = (id) => { const r = runById(id); r.status = "submitted"; r.preparedBy = st.me; r.submittedAt = iso(today()); log("Submitted " + periodLabel(r.payDate, r.frequency) + " payroll for approval"); notify(hrIds().filter((x) => x !== st.me), "Payroll waiting for your approval", periodLabel(r.payDate, r.frequency) + " — prepared by " + fullName(emp(st.me)), "payroll"); save(); render(); toast("Sent for a second approval"); };
A["remind-approvers"] = (id) => { const r = runById(id); notify(hrIds().filter((x) => x !== r.preparedBy), "Reminder: payroll waiting for approval", periodLabel(r.payDate, r.frequency) + " pays on " + dshort(pd(r.payDate)), "payroll"); save(); toast("Reminder sent"); };
A["approve-run"] = (id) => {
  const r = runById(id);
  if (st.company.twoStep && r.preparedBy === st.me) { toast("You prepared this run, so a second HR admin has to approve it."); return; }
  r.status = "approved"; r.approvedBy = st.me; log("Approved " + periodLabel(r.payDate, r.frequency) + " payroll"); if (r.preparedBy && r.preparedBy !== st.me) notify([r.preparedBy], "Payroll approved", periodLabel(r.payDate, r.frequency) + " — send the bank file, then mark it as paid.", "payroll"); save(); render(); toast("Approved. Send the bank file, then mark it as paid.");
};
A["unapprove-run"] = (id) => { const r = runById(id); r.status = "draft"; r.approvedBy = null; log("Moved " + periodLabel(r.payDate, r.frequency) + " payroll back to draft"); save(); render(); };
A["pay-run"] = (id) => confirmBox("Mark as paid?", "Only do this once the bank transfers have gone out. Payslips become visible to employees and the hours and expenses in this run are marked as paid.", "Mark as paid", () => {
  const r = runById(id); r.status = "paid"; r.paidAt = iso(today());
  r.lines.forEach((l) => { (l.weeks || []).forEach((k) => (st.tsPaid[k] = r.id)); (l.exps || []).forEach((x) => { const ex = st.expenses.find((y) => y.id === x); if (ex) { ex.status = "paid"; ex.paidIn = r.id; } }); });
  log("Marked " + periodLabel(r.payDate, r.frequency) + " payroll as paid"); notify(r.lines.map((l) => l.empId), "Your payslip is ready", periodLabel(r.payDate, r.frequency) + " · paid " + dshort(pd(r.payDate)), "my-pay"); toast("Paid. Payslips are now visible to employees.");
});

/* ---------- exports: bank file, accounting journal, calendar ---------- */
MODALS.export = (m) => wrap(esc(m.title), `${m.note ? `<p class="small">${m.note}</p>` : ""}<label class="sr" for="exptext">${esc(m.filename)}</label><textarea id="exptext" class="inp code" readonly>${esc(m.text)}</textarea>`, `<button class="btn" data-act="exp-copy">${ic("copy", 16)} Copy</button><button class="btn primary" data-act="exp-download">Download ${esc(m.filename)}</button>`, true);
const exportModal = (title, filename, text, note) => { ui.modal = { type: "export", title, filename, text, note }; render(); };
A["exp-copy"] = () => { if (ui.modal) copy(ui.modal.text, ui.modal.title); };
A["exp-download"] = () => { const m = ui.modal; if (!m) return; try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([m.text], { type: /\.ics$/.test(m.filename) ? "text/calendar" : "text/csv" })); a.download = m.filename; document.body.appendChild(a); a.click(); a.remove(); toast("Downloading " + m.filename + ". If nothing happens here, use Copy."); } catch (e) { toast("Downloads are blocked in this preview — use Copy."); } };
A["exp-bank"] = (id) => {
  const r = runById(id), miss = [];
  const rows = r.lines.filter((l) => l.slip.net > 0).map((l) => { const e = emp(l.empId) || {}, b = e.bank || {}; if (!b.acct) miss.push(l.name); return [l.name, b.name || "", b.branch || "", b.acct || "MISSING", l.slip.currency, l.slip.net.toFixed(2), "Salary " + periodLabel(r.payDate, r.frequency)].map(csvCell).join(","); });
  exportModal("Bank payment file", "payroll-" + r.payDate + "-bank.csv", ["Payee,Bank,Branch or transit,Account number,Currency,Amount,Reference", ...rows].join("\n"), "One line per employee, using the net amount paid to their bank. Most Caribbean banks' bulk-payment portals take a CSV — match these columns to your bank's template and send each currency from the matching account." + (miss.length ? ` <b>Missing bank details: ${esc(miss.join(", "))}.</b>` : ""));
};
A["exp-journal"] = (id) => {
  const r = runById(id), out = ["Date,Account,Debit,Credit,Currency,Memo"], memo = "Payroll " + periodLabel(r.payDate, r.frequency);
  totals(r.lines).forEach((t) => {
    const lines = r.lines.filter((l) => l.slip.currency === t.ccy), liab = {};
    const reimb = lines.reduce((s, l) => s + (l.slip.reimbTotal || 0), 0);
    lines.forEach((l) => { l.slip.ee.forEach((x) => (liab[x.label] = (liab[x.label] || 0) + x.amount)); l.slip.er.forEach((x) => { const k = x.label.replace(" (employer)", ""); liab[k] = (liab[k] || 0) + x.amount; }); });
    const row = (acct, dr, cr) => out.push([r.payDate, acct, dr ? dr.toFixed(2) : "", cr ? cr.toFixed(2) : "", t.ccy, memo].map(csvCell).join(","));
    row("Salaries and wages", t.gross, 0); row("Employer payroll taxes and contributions", t.er, 0); if (reimb) row("Staff expense reimbursements", reimb, 0);
    row("Net pay payable", 0, t.net); Object.entries(liab).forEach(([k, v]) => row(k + " payable", 0, v));
  });
  exportModal("Accounting journal", "payroll-" + r.payDate + "-journal.csv", out.join("\n"), "A balanced journal for each currency. Import it as a manual journal in QuickBooks or Xero and map the account names to your chart of accounts.");
};
A.ics = (id) => {
  const m = st.meetings.find((x) => x.id === id); if (!m) return;
  const dt = (d, t, add) => { const x = pd(d); const [h, mi] = t.split(":").map(Number); x.setHours(h, mi + (add || 0)); return x.getFullYear() + String(x.getMonth() + 1).padStart(2, "0") + String(x.getDate()).padStart(2, "0") + "T" + String(x.getHours()).padStart(2, "0") + String(x.getMinutes()).padStart(2, "0") + "00"; };
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//" + APP + "//EN", "BEGIN:VEVENT", "UID:" + m.id + "@" + APP.toLowerCase().replace(/\s+/g, ""), "DTSTAMP:" + dt(iso(today()), "00:00"), "DTSTART:" + dt(m.date, m.time), "DTEND:" + dt(m.date, m.time, m.dur), "SUMMARY:" + m.title.replace(/[,;]/g, " "), "LOCATION:" + String(m.where || "").replace(/[,;]/g, " "), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  exportModal("Add to calendar", "meeting.ics", text, "Open this file with Google Calendar, Outlook or Apple Calendar. The deployed version syncs with your calendar directly.");
};

/* ---------- clock-in with location check ---------- */
const kmBetween = (a, b) => { const R0 = 6371, rad = (x) => x * Math.PI / 180, dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng), h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2; return 2 * R0 * Math.asin(Math.sqrt(h)); };
function shiftToday(id) { return (st.shifts || []).find((s) => s.empId === id && s.date === iso(today()) && s.published); }
function doClockIn(loc) {
  const id = st.me, now = new Date(), sh = shiftToday(id), late = sh && now.getHours() * 60 + now.getMinutes() > toMin(sh.start) + 5;
  st.clock[id] = { start: now.toISOString(), breakStart: null, breakMin: 0, loc: loc || null, late: !!late };
  log("Clocked in" + (loc && loc.text ? " (" + loc.text + ")" : "")); save(); render();
  toast("Clocked in at " + hm(now) + (loc && loc.ok === false ? " — you're off site, so your manager will see a flag" : loc && loc.ok == null && loc.text ? " — location not verified" : ""));
}
A["clock-in"] = () => {
  if (!st.me || st.proxy) return; if (st.role !== "employee") st.role = "employee";
  if (!st.company.requireLocation || !(st.sites || []).length) return doClockIn(null);
  if (typeof navigator === "undefined" || !navigator.geolocation) return doClockIn({ ok: null, text: "Location not available on this device" });
  let done = false; const fin = (loc) => { if (done) return; done = true; doClockIn(loc); };
  toast("Checking your location…"); setTimeout(() => fin({ ok: null, text: "Location check timed out" }), 9000);
  try { navigator.geolocation.getCurrentPosition((pos) => { const here = { lat: pos.coords.latitude, lng: pos.coords.longitude }; let best = null; st.sites.forEach((s) => { const d = kmBetween(here, s); if (!best || d < best.d) best = { s, d }; }); fin(best && best.d * 1000 <= best.s.radius ? { ok: true, text: "On site: " + best.s.name } : { ok: false, text: best ? fmt(best.d, 1) + " km from " + best.s.name : "Off site" }); }, () => fin({ ok: null, text: "Location permission was declined" }), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }); } catch (e) { fin({ ok: null, text: "Location not available here" }); }
};
A["clock-out"] = () => {
  const id = st.me, c = st.clock[id]; if (!c) return; if (c.breakStart) c.breakMin += (Date.now() - Date.parse(c.breakStart)) / 60000;
  const s = new Date(c.start), now = new Date();
  st.punches.push({ id: uid("p"), empId: id, date: iso(s), in: hm(s), out: hm(now), breakMin: Math.round(c.breakMin), loc: c.loc || null, late: !!c.late });
  delete st.clock[id]; log("Clocked out"); save(); render(); toast("Clocked out · " + dur((now - s) / 60000 - c.breakMin) + " today");
};
function locTag(p) { const t = []; if (p.loc) t.push(p.loc.ok ? `<span class="tag ok" title="${esc(p.loc.text)}">On site</span>` : p.loc.ok === false ? `<span class="tag warn" title="${esc(p.loc.text)}">Off site</span>` : `<span class="tag" title="${esc(p.loc.text)}">Not verified</span>`); if (p.late) t.push('<span class="tag warn">Late</span>'); if (p.note) t.push(`<span class="tag" title="${esc(p.note)}">Added by hand</span>`); return t.length ? ` <span class="pills" style="display:inline-flex">${t.join("")}</span>` : ""; }
function locFlags(id, ws) { const ps = punchesIn(id, ws), off = ps.filter((p) => p.loc && p.loc.ok === false).length, man = ps.filter((p) => p.note).length, late = ps.filter((p) => p.late).length; return (off ? " · " + off + " off site" : "") + (late ? " · " + late + " late" : "") + (man ? " · " + man + " added by hand" : ""); }
function nextShiftText(id) { const n = (st.shifts || []).filter((s) => s.empId === id && s.published && s.date >= iso(today())).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).find((s) => s.date > iso(today()) || toMin(s.end) > new Date().getHours() * 60 + new Date().getMinutes()); return n ? " · Next shift " + (n.date === iso(today()) ? "today" : dday(pd(n.date))) + " " + n.start + "–" + n.end : ""; }

/* ---------- schedule ---------- */
const AREAS = ["Front desk", "Reservations", "Guest experience", "Kitchen", "Housekeeping", "Maintenance", "Spa", "Events", "Office"];
const shiftMin = (s) => { let m = toMin(s.end) - toMin(s.start); if (m <= 0) m += 1440; return Math.max(0, m - (Number(s.breakMin) || 0)); };
function schedPeople() { if (st.role === "hr" && !st.proxy) { const d = ui.schedDept || "Operations"; return active().filter((e) => d === "all" || e.dept === d); } return reports(st.me); }
V.schedule = () => {
  const ws = ui.schedWeek ? pd(ui.schedWeek) : weekStart(today()), days = Array.from({ length: 7 }, (_, i) => addDays(ws, i)), people = schedPeople(), ids = new Set(people.map((e) => e.id));
  const wk = (st.shifts || []).filter((s) => s.date >= iso(ws) && s.date < iso(addDays(ws, 7))), mineWk = wk.filter((s) => (s.empId ? ids.has(s.empId) : true)), unpub = mineWk.filter((s) => !s.published).length;
  const cost = {}; mineWk.filter((s) => s.empId).forEach((s) => { const e = emp(s.empId), rt = e.payType === "hourly" ? e.rate : (e.salary || 0) * 12 / 52 / stdWeek(e.country), ccy = C[e.country].currency; cost[ccy] = (cost[ccy] || 0) + shiftMin(s) / 60 * rt; });
  const cell = (s) => `<button class="shift ${s.published ? "" : "draft"}" data-act="shift-edit" data-id="${s.id}"><b>${esc(s.start)}–${esc(s.end)}</b><span>${esc(s.area || "")}${s.published ? "" : " · draft"}</span></button>`;
  const depts = [...new Set(active().map((e) => e.dept))].sort();
  return head(st.role === "hr" ? "Schedule" : "Team schedule", "Plan shifts by week. Drafts are only visible to you until you publish; staff get a notification when you do.", `<button class="btn" data-act="copy-week" data-id="${iso(ws)}">Copy last week</button><button class="btn primary" data-act="publish-week" data-id="${iso(ws)}" ${unpub ? "" : "disabled"}>Publish week${unpub ? " (" + unpub + ")" : ""}</button>`)
  + `<div class="row spread"><div class="row"><button class="btn icon" data-act="sched-week" data-id="${iso(addDays(ws, -7))}" aria-label="Previous week">${ic("left")}</button><b>Week of ${dlong(ws)}</b><button class="btn icon" data-act="sched-week" data-id="${iso(addDays(ws, 7))}" aria-label="Next week">${ic("right")}</button>${iso(ws) !== iso(weekStart(today())) ? `<button class="btn sm ghost" data-act="sched-week" data-id="">This week</button>` : ""}</div>${st.role === "hr" ? `<label class="row small"><span class="muted">Team</span><select class="inp" data-bind="schedDept" style="max-width:200px"><option value="all" ${ui.schedDept === "all" ? "selected" : ""}>Everyone</option>${depts.map((d) => `<option ${((ui.schedDept || "Operations") === d) ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>` : ""}</div>
  <section class="card"><div class="scroll"><table class="sched"><thead><tr><th>Person</th>${days.map((d) => { const hol = people.length ? R.holidayName(people[0].country, iso(d), holExtra()) : ""; return `<th class="${iso(d) === iso(today()) ? "today" : ""}">${esc(dday(d))}${hol ? `<br><span class="tag warn">${esc(hol)}</span>` : ""}</th>`; }).join("")}<th class="num">Hours</th></tr></thead><tbody>
    ${people.map((e) => { const mine = wk.filter((s) => s.empId === e.id), mins = mine.reduce((t, s) => t + shiftMin(s), 0), over = mins / 60 > stdWeek(e.country); return `<tr><td><div class="row nowrap">${av(fullName(e))}<span><b>${esc(fullName(e))}</b><br><span class="tiny muted">${esc(e.title)} · ${esc(e.country)}</span></span></div></td>${days.map((d) => { const ss = mine.filter((s) => s.date === iso(d)), off = st.leave.find((l) => l.empId === e.id && l.status === "approved" && l.from <= iso(d) && l.to >= iso(d)); return `<td>${off ? `<span class="tag warn">${esc(off.type)}</span>` : ""}${ss.map(cell).join("")}<button class="addshift" data-act="shift-new" data-id="${e.id}|${iso(d)}" aria-label="Add shift for ${esc(fullName(e))} on ${esc(dday(d))}">+</button></td>`; }).join("")}<td class="num"><b>${dur(mins)}</b>${over ? `<br><span class="tag warn">Over ${stdWeek(e.country)} h</span>` : ""}</td></tr>`; }).join("")}
    <tr class="openrow"><td><b>Open shifts</b><br><span class="tiny muted">Anyone on the team can pick these up</span></td>${days.map((d) => `<td>${wk.filter((s) => !s.empId && s.date === iso(d)).map(cell).join("")}<button class="addshift" data-act="shift-new" data-id="|${iso(d)}" aria-label="Add open shift on ${esc(dday(d))}">+</button></td>`).join("")}<td></td></tr>
  </tbody></table></div>
  <p class="small muted" style="margin-top:10px">Estimated labour cost this week: ${Object.entries(cost).map(([k, v]) => "<b>" + money(v, k, 0) + "</b>").join(" · ") || "—"} (straight time; overtime and holiday premiums are added at payroll).</p></section>`;
};
V["my-schedule"] = () => {
  const me = emp(st.me), t = iso(today()), mine = (st.shifts || []).filter((s) => s.empId === st.me && s.published && s.date >= t).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const open = (st.shifts || []).filter((s) => !s.empId && s.published && s.date >= t && (!s.dept || s.dept === me.dept) && (!s.country || s.country === me.country));
  return head("My schedule", "Your published shifts. Pick up open shifts your team needs covered.")
  + `<section class="card"><header><h2>Upcoming shifts</h2><span class="sub">${mine.length} scheduled</span></header>${mine.length ? `<div class="list">${mine.slice(0, 14).map((s) => { const hol = R.holidayName(me.country, s.date, holExtra()); return `<div class="row spread"><span><b>${s.date === t ? "Today" : esc(dlong(pd(s.date)))}</b><br><span class="small muted">${esc(s.start)}–${esc(s.end)} · ${esc(s.area || "")}${s.breakMin ? " · " + s.breakMin + " min break" : ""}</span></span><span class="pills">${hol ? `<span class="tag warn">${esc(hol)} · ${R.OT[me.country].holiday}× pay</span>` : ""}<span class="tag">${dur(shiftMin(s))}</span></span></div>`; }).join("")}</div>` : empty("No shifts published yet", "Your manager publishes the schedule each week.")}</section>
  <section class="card"><header><h2>Open shifts</h2></header>${open.length ? `<div class="list">${open.map((s) => `<div class="row spread"><span><b>${esc(dlong(pd(s.date)))}</b><br><span class="small muted">${esc(s.start)}–${esc(s.end)} · ${esc(s.area || "")}</span></span><button class="btn sm primary" data-act="claim-shift" data-id="${s.id}">Pick up</button></div>`).join("")}</div>` : empty("No open shifts", "When your team needs cover, open shifts appear here.")}</section>`;
};
MODALS.shift = (m) => {
  const s = m.id ? st.shifts.find((x) => x.id === m.id) : { empId: m.empId || "", date: m.date, start: "09:00", end: "17:00", breakMin: 30, area: "", note: "" };
  const people = schedPeople();
  return wrap(m.id ? "Edit shift" : "Add shift", `<form class="grid" data-form="shift" data-id="${esc(m.id || "")}"><div class="grid g2"><label class="f">Who<select name="empId"><option value="">Open shift (anyone can pick it up)</option>${people.map((e) => `<option value="${e.id}" ${s.empId === e.id ? "selected" : ""}>${esc(fullName(e))}</option>`).join("")}</select></label><label class="f">Date<input type="date" name="date" required value="${esc(s.date)}"></label></div>
    <div class="grid g3"><label class="f">Start<input type="time" name="start" required value="${esc(s.start)}"></label><label class="f">End<input type="time" name="end" required value="${esc(s.end)}"></label><label class="f">Break (min)<input type="number" name="breakMin" min="0" step="5" value="${esc(s.breakMin || 0)}"></label></div>
    <div class="grid g2"><label class="f">Area<select name="area">${AREAS.map((a) => `<option ${s.area === a ? "selected" : ""}>${a}</option>`).join("")}</select></label><label class="f">Note<input name="note" value="${esc(s.note || "")}" placeholder="Optional"></label></div>
    <div class="row"><button class="btn primary">${m.id ? "Save shift" : "Add shift"}</button>${m.id ? `<button type="button" class="btn ghost" data-act="shift-del" data-id="${m.id}">Delete</button>` : ""}</div></form>`);
};
A["shift-new"] = (id) => { const [empId, date] = String(id).split("|"); open("shift", { empId, date }); };
A["shift-edit"] = (id) => open("shift", { id });
A["shift-del"] = (id) => { const s = st.shifts.find((x) => x.id === id); st.shifts = st.shifts.filter((x) => x.id !== id); if (s && s.published && s.empId) notify([s.empId], "A shift was removed", dday(pd(s.date)) + " " + s.start + "–" + s.end, "my-schedule"); ui.modal = null; save(); render(); toast("Shift removed"); };
A["sched-week"] = (id) => { ui.schedWeek = id; render(); };
A["publish-week"] = (id) => { const ws = pd(id), ids = new Set(schedPeople().map((e) => e.id)), list = st.shifts.filter((s) => !s.published && s.date >= iso(ws) && s.date < iso(addDays(ws, 7)) && (!s.empId || ids.has(s.empId))); list.forEach((s) => (s.published = true)); notify([...new Set(list.map((s) => s.empId))], "Your schedule is published", "Week of " + dday(ws), "my-schedule"); log("Published the schedule for week of " + id); save(); render(); toast(list.length + " shift" + (list.length === 1 ? "" : "s") + " published"); };
A["copy-week"] = (id) => { const ws = pd(id), prev = addDays(ws, -7), ids = new Set(schedPeople().map((e) => e.id)); let n = 0; st.shifts.filter((s) => s.date >= iso(prev) && s.date < iso(ws) && (!s.empId || ids.has(s.empId))).forEach((s) => { const date = iso(addDays(pd(s.date), 7)); if (st.shifts.some((x) => x.empId === s.empId && x.date === date && x.start === s.start)) return; st.shifts.push(Object.assign({}, s, { id: uid("s"), date, published: false })); n++; }); save(); render(); toast(n ? n + " shifts copied as drafts" : "Nothing new to copy"); };
A["claim-shift"] = (id) => { const s = st.shifts.find((x) => x.id === id); if (!s || s.empId) return; s.empId = st.me; const m = emp(st.me).manager; notify(m ? [m] : hrIds(), fullName(emp(st.me)) + " picked up an open shift", dday(pd(s.date)) + " " + s.start + "–" + s.end, "schedule"); log(fullName(emp(st.me)) + " picked up an open shift"); save(); render(); toast("Shift is yours"); };
FORMS.shift = ({ v, id, done }) => {
  if (toMin(v("end")) === toMin(v("start"))) { toast("Start and end can't be the same"); return; }
  const data = { empId: v("empId") || null, date: v("date"), start: v("start"), end: v("end"), breakMin: Number(v("breakMin")) || 0, area: v("area"), note: v("note") };
  if (data.empId && st.leave.some((l) => l.empId === data.empId && l.status === "approved" && l.from <= data.date && l.to >= data.date)) toast("Heads up: " + fullName(emp(data.empId)) + " is on approved time off that day");
  if (id) { const s = st.shifts.find((x) => x.id === id); const was = s.published; Object.assign(s, data); if (was && s.empId) notify([s.empId], "Your shift changed", dday(pd(s.date)) + " " + s.start + "–" + s.end, "my-schedule"); }
  else { const e = data.empId ? emp(data.empId) : emp(st.me); st.shifts.push(Object.assign({ id: uid("s"), published: false, dept: e ? e.dept : "", country: e ? e.country : "", by: st.me }, data)); }
  done(id ? "Shift saved" : "Shift added as a draft — publish the week when you're ready");
};

/* ---------- expenses ---------- */
const EXP_CATS = ["Travel", "Meals", "Mileage", "Supplies", "Training", "Phone and internet", "Other"];
const expTag = (x) => `<span class="tag ${x.status === "paid" ? "ok" : x.status === "approved" ? "info" : x.status === "declined" ? "bad" : "warn"}">${x.status === "approved" ? "Approved — paid next payroll" : esc(x.status[0].toUpperCase() + x.status.slice(1))}</span>`;
function expList(list, actions) {
  return `<div class="list">${list.map((x) => { const e = emp(x.empId); return `<div class="row spread"><div class="row nowrap grow">${av(fullName(e))}<span><b>${esc(fullName(e))}</b> · ${esc(x.category)} · <b>${money(x.amount, x.ccy)}</b><br><span class="small muted">${esc(x.desc)} · ${dshort(pd(x.date))}${x.receipt ? " · receipt: " + esc(x.receipt) : " · no receipt"}</span></span></div><div class="row">${actions && x.status === "submitted" ? `<button class="btn sm primary" data-act="exp-ok" data-id="${x.id}">Approve</button><button class="btn sm" data-act="exp-no" data-id="${x.id}">Decline</button>` : expTag(x)}</div></div>`; }).join("")}</div>`;
}
V["my-expenses"] = () => {
  const mine = (st.expenses || []).filter((x) => x.empId === st.me).sort((a, b) => b.date.localeCompare(a.date)), e = emp(st.me), ccy = C[e.country].currency;
  const sum = (f) => mine.filter(f).reduce((s, x) => s + x.amount, 0);
  return head("Expenses", "Claim back what you spent for work. Approved claims are paid with your next payroll, tax-free.", `<button class="btn primary" data-act="new-expense">${ic("plus")} New claim</button>`)
  + `<div class="grid g3">${kpi("Waiting for approval", money(sum((x) => x.status === "submitted"), ccy), mine.filter((x) => x.status === "submitted").length + " claims")}${kpi("Approved, paid next payroll", money(sum((x) => x.status === "approved"), ccy), "On " + dday(nextRunDate()))}${kpi("Paid this year", money(sum((x) => x.status === "paid"), ccy), "")}</div>`
  + `<section class="card"><header><h2>My claims</h2></header>${mine.length ? expList(mine, false) : empty("No claims yet", "Keep your receipts and claim within 30 days.")}</section>`;
};
V.expenses = () => {
  const f = ui.expView || "submitted", list = (st.expenses || []).filter((x) => f === "all" || x.status === f).sort((a, b) => b.date.localeCompare(a.date));
  const byCat = {}; (st.expenses || []).filter((x) => x.status !== "declined").forEach((x) => { const k = x.category + " (" + x.ccy + ")"; byCat[k] = (byCat[k] || 0) + x.amount; }); const mx = Math.max(...Object.values(byCat), 1);
  return head("Expenses", "Claims from everyone. Managers approve their team's; approved claims are added to the next payroll as tax-free reimbursements.")
  + `<div class="seg" role="group" aria-label="Show">${[["submitted", "Waiting"], ["approved", "Approved, not paid"], ["paid", "Paid"], ["all", "All"]].map(([k, l]) => `<button data-act="exp-view" data-id="${k}" aria-pressed="${f === k}">${l}</button>`).join("")}</div>
  <div class="grid g2"><section class="card">${list.length ? expList(list, true) : empty("Nothing here", "")}</section><section class="card"><header><h2>Spend by category</h2><span class="sub">Not declined</span></header>${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><span class="t"><i style="width:${v / mx * 100}%"></i></span><span class="num small">${fmt(v, 0)}</span></div>`).join("") || empty("No spend yet", "")}</section></div>`;
};
NAVCOUNT.expenses = () => (st.expenses || []).filter((x) => x.status === "submitted").length;
MODALS.expense = () => { const e = emp(st.me), c = C[e.country]; return wrap("New expense claim", `<form class="grid" data-form="expense"><div class="grid g3"><label class="f">Date<input type="date" name="date" required value="${iso(today())}" max="${iso(today())}"></label><label class="f">Category<select name="category">${EXP_CATS.map((x) => `<option>${x}</option>`).join("")}</select></label><label class="f">Amount (${c.currency})<input type="number" name="amount" min="0.01" step="0.01" required inputmode="decimal"></label></div><label class="f">What was it for?<input name="desc" required placeholder="e.g. Taxi to the airport for a VIP pickup"></label><label class="f">Receipt<input type="file" name="receipt" accept="image/*,.pdf"><span class="hint">In this preview only the file name is kept.</span></label><div class="row"><button class="btn primary">Submit claim</button></div></form>`); };
A["new-expense"] = () => open("expense");
A["exp-view"] = (id) => { ui.expView = id; render(); };
FORMS.expense = ({ v, fd, done }) => { const e = emp(st.me), f = fd.get("receipt"), x = { id: uid("x"), empId: e.id, date: v("date"), category: v("category"), amount: Number(v("amount")) || 0, ccy: C[e.country].currency, desc: v("desc"), receipt: f && f.name ? f.name : "", status: "submitted", at: iso(today()) }; if (!(x.amount > 0)) { toast("Enter an amount"); return; } st.expenses.unshift(x); log("Submitted an expense claim of " + money(x.amount, x.ccy)); notify(e.manager ? [e.manager] : hrIds(), fullName(e) + " submitted an expense claim", x.category + " · " + money(x.amount, x.ccy), e.manager ? "approvals" : "expenses"); done("Claim sent for approval"); };
A["exp-ok"] = (id) => { const x = st.expenses.find((y) => y.id === id); x.status = "approved"; x.decidedBy = st.me; log("Approved an expense claim for " + fullName(emp(x.empId))); notify([x.empId], "Expense claim approved", x.category + " · " + money(x.amount, x.ccy) + " — paid with your next payroll", "my-expenses"); save(); render(); toast("Approved — it will be paid with the next payroll"); };
A["exp-no"] = (id) => { const x = st.expenses.find((y) => y.id === id); x.status = "declined"; x.decidedBy = st.me; log("Declined an expense claim for " + fullName(emp(x.empId))); notify([x.empId], "Expense claim declined", x.category + " · " + money(x.amount, x.ccy) + ". Talk to your manager for details.", "my-expenses"); save(); render(); toast("Declined"); };

/* ---------- benefits ---------- */
const BTYPES = ["Health", "Pension", "Life"];
function currentElection(empId, type, date) { const d = iso(date || today()); return (st.enroll || []).filter((x) => x.empId === empId && x.type === type && x.from <= d).sort((a, b) => b.from.localeCompare(a.from))[0]; }
function benefitLines(e, date, p) {
  const out = [];
  BTYPES.forEach((type) => { const el = currentElection(e.id, type, date); if (!el || el.waived) return; const pl = st.plans.find((x) => x.id === el.planId); if (!pl) return;
    if (pl.pension) { if (pl.matchPct) out.push({ label: "Pension match", er: (e.salary || 0) * pl.matchPct / 100 * 12 / p, how: pl.matchPct + "% employer match" }); return; }
    if (pl.erPct) { out.push({ label: pl.name, er: (e.salary || 0) * pl.erPct / 100 * 12 / p, how: "Employer-paid, " + pl.erPct + "% of pay" }); return; }
    const t = pl.tiers[el.tier]; if (t) out.push({ label: pl.type + " plan — " + el.tier, ee: t.ee * 12 / p, er: t.er * 12 / p, how: pl.name }); });
  return out;
}
const plansFor = (e, type) => st.plans.filter((x) => x.type === type && (x.country === "all" || x.country === e.country));
const winOpen = () => st.benefitsWindow && st.benefitsWindow.closes >= iso(today()) && st.benefitsWindow.opens <= iso(today());
const enrolDone = (id) => (st.enroll || []).some((x) => x.empId === id && st.benefitsWindow && x.from === st.benefitsWindow.effective);
V["my-benefits"] = () => {
  const e = emp(st.me), c = C[e.country], w = st.benefitsWindow, row = (type, d) => { const el = currentElection(e.id, type, d); const pl = el && !el.waived && st.plans.find((x) => x.id === el.planId); const t = pl && pl.tiers ? pl.tiers[el.tier] : null; return `<tr><td><b>${type}</b></td><td>${el ? (el.waived ? '<span class="tag">Waived</span>' : esc(pl ? pl.name : "")) : '<span class="muted">Not enrolled</span>'}${el && el.tier ? `<br><span class="tiny muted">${esc(el.tier)}${el.dependants ? " · " + el.dependants + " dependant" + (el.dependants > 1 ? "s" : "") : ""}</span>` : ""}</td><td class="num">${t ? money(t.ee, c.currency) : pl && pl.pension ? (e.pensionPct || 0) + "% of pay" : "—"}</td><td class="num">${t ? money(t.er, c.currency) : pl && pl.pension ? pl.matchPct + "% match" : pl && pl.erPct ? "Paid by employer" : "—"}</td></tr>`; };
  return head("Benefits", "Your health cover, pension and life insurance. Your share is taken from pay each month.")
  + (w && winOpen() ? `<section class="card banner"><div class="row spread"><div><b>${esc(w.name)}</b> is open until ${dlong(pd(w.closes))}.<br><span class="small">${enrolDone(e.id) ? "You've made your choices. You can change them until the window closes." : "Choose your plans for next year. If you do nothing, your current choices roll over."}</span></div><button class="btn primary" data-act="enroll">${enrolDone(e.id) ? "Change my choices" : "Make my choices"}</button></div></section>` : "")
  + `<section class="card"><header><h2>Current coverage</h2></header><div class="scroll"><table class="stack"><thead><tr><th>Benefit</th><th>Plan</th><th class="num">You pay a month</th><th class="num">Company pays</th></tr></thead><tbody>${BTYPES.map((t) => row(t)).join("")}</tbody></table></div></section>`
  + (w && enrolDone(e.id) ? `<section class="card"><header><h2>From ${dlong(pd(w.effective))}</h2><span class="tag ok">Choices saved</span></header><div class="scroll"><table class="stack"><thead><tr><th>Benefit</th><th>Plan</th><th class="num">You pay a month</th><th class="num">Company pays</th></tr></thead><tbody>${BTYPES.map((t) => row(t, pd(w.effective))).join("")}</tbody></table></div></section>` : "")
  + `<section class="card"><header><h2>Statutory benefits in ${esc(c.name)}</h2></header><p class="small">Separate from company plans, you're covered through ${esc(c.authority)} contributions taken from your pay: sickness benefit, maternity (${esc(c.leave.maternity)}), employment injury and a pension when you retire.</p></section>`;
};
MODALS.enroll = () => {
  const e = emp(st.me), c = C[e.country], w = st.benefitsWindow, cur = (type) => currentElection(e.id, type, pd(w.effective)) || currentElection(e.id, type);
  const group = (type) => { const pls = plansFor(e, type), el = cur(type); if (!pls.length) return ""; return `<fieldset class="benefit"><legend>${type}</legend>${pls.map((pl) => `<label class="choicebox"><input type="radio" name="${type}" value="${pl.id}" ${el && !el.waived && el.planId === pl.id ? "checked" : ""}><span><b>${esc(pl.name)}</b><br><span class="small muted">${esc(pl.desc || "")}</span>${pl.tiers ? `<br><span class="small">${Object.entries(pl.tiers).map(([k, t]) => esc(k) + ": you " + money(t.ee, c.currency, 0) + "/mo").join(" · ")}</span>` : pl.pension ? `<br><span class="small">You choose your rate; company matches ${pl.matchPct}%</span>` : '<br><span class="small">Paid by the company</span>'}</span></label>`).join("")}${type !== "Life" ? `<label class="choicebox"><input type="radio" name="${type}" value="" ${el && el.waived ? "checked" : ""}><span><b>Waive</b><br><span class="small muted">${type === "Health" ? "You have cover elsewhere, for example through a spouse" : "Don't join for now"}</span></span></label>` : ""}</fieldset>`; };
  const el = cur("Health");
  return wrap(esc(w.name), `<form class="grid" data-form="enroll">${group("Health")}<div class="grid g2"><label class="f">Health cover level<select name="tier">${["Employee only", "Employee + 1", "Family"].map((t) => `<option ${el && el.tier === t ? "selected" : ""}>${t}</option>`).join("")}</select></label><label class="f">Dependants<input type="number" name="dependants" min="0" max="10" value="${esc(el && el.dependants || 0)}"></label></div>${group("Pension")}${plansFor(e, "Pension").length ? `<label class="f" style="max-width:240px">Your pension rate (%)<input type="number" name="pensionPct" min="0" max="20" step="0.5" value="${esc(e.pensionPct || 5)}"></label>` : ""}${group("Life")}<p class="note small">Choices start on ${dlong(pd(w.effective))}. Your share is taken from pay each month; in Jamaica an approved pension also lowers your Education Tax and PAYE.</p><div class="row"><button class="btn primary">Save my choices</button></div></form>`, "", true);
};
A.enroll = () => open("enroll");
FORMS.enroll = ({ v, fd, done }) => {
  const e = emp(st.me), w = st.benefitsWindow; st.enroll = st.enroll.filter((x) => !(x.empId === e.id && x.from === w.effective));
  BTYPES.forEach((type) => { if (!plansFor(e, type).length) return; const pid = fd.has(type) ? v(type) : type === "Life" ? (plansFor(e, "Life")[0] || {}).id : ""; st.enroll.push(pid ? { id: uid("b"), empId: e.id, type, planId: pid, tier: type === "Health" ? v("tier") : "", dependants: type === "Health" ? Number(v("dependants")) || 0 : 0, from: w.effective } : { id: uid("b"), empId: e.id, type, waived: true, from: w.effective }); });
  if (fd.has("pensionPct") && v("Pension")) e.pensionPct = Number(v("pensionPct")) || 0;
  log(fullName(e) + " made benefit choices for " + w.effective.slice(0, 4)); done("Choices saved — they start " + dshort(pd(w.effective)));
};
V.benefits = () => {
  const w = st.benefitsWindow, elig = active(), doneN = elig.filter((e) => enrolDone(e.id)).length;
  return head("Benefits", "Company plans, costs and enrolment. Employee shares are deducted in payroll and employer shares show on the cost reports.", `<button class="btn primary" data-act="new-plan">${ic("plus")} Add plan</button>`)
  + (w ? `<section class="card"><header><div><h2>${esc(w.name)}</h2><span class="sub">${winOpen() ? "Open until " + dlong(pd(w.closes)) : "Closed"} · choices start ${dshort(pd(w.effective))}</span></div><button class="btn sm" data-act="ben-remind" ${doneN < elig.length ? "" : "disabled"}>Remind ${elig.length - doneN} people</button></header>${meter(doneN / Math.max(1, elig.length) * 100)}<p class="small" style="margin-top:6px"><b>${doneN} of ${elig.length}</b> have made their choices. Anyone who doesn't rolls over to their current plan.</p></section>` : "")
  + `<section class="card"><header><h2>Plans</h2></header><div class="scroll"><table class="stack"><thead><tr><th>Plan</th><th>Country</th><th>Costs a month (employee / company)</th><th class="num">Enrolled</th></tr></thead><tbody>${st.plans.map((pl) => `<tr><td><b>${esc(pl.name)}</b><br><span class="tiny muted">${esc(pl.type)} · ${esc(pl.desc || "")}</span></td><td>${pl.country === "all" ? "All countries" : esc(C[pl.country].name)}</td><td class="small">${pl.tiers ? Object.entries(pl.tiers).map(([k, t]) => esc(k) + ": " + fmt(t.ee, 0) + " / " + fmt(t.er, 0)).join("<br>") : pl.pension ? "Employee's chosen rate / " + pl.matchPct + "% match" : pl.erPct ? "Company pays " + pl.erPct + "% of pay" : ""}</td><td class="num">${elig.filter((e) => { const x = currentElection(e.id, pl.type); return x && x.planId === pl.id; }).length}</td></tr>`).join("")}</tbody></table></div></section>`
  + `<section class="card"><header><h2>Who has what</h2></header><div class="scroll"><table class="stack"><thead><tr><th>Employee</th><th>Health now</th><th>Pension</th><th>${w ? esc(w.effective.slice(0, 4)) + " choices" : "Next year"}</th></tr></thead><tbody>${elig.map((e) => { const h = currentElection(e.id, "Health"), pp = currentElection(e.id, "Pension"), hp = h && !h.waived && st.plans.find((x) => x.id === h.planId); return `<tr><td><b>${esc(fullName(e))}</b><br><span class="tiny muted">${esc(C[e.country].name)}</span></td><td>${h ? (h.waived ? "Waived" : esc(hp ? hp.name : "") + " · " + esc(h.tier)) : '<span class="muted">None</span>'}</td><td>${pp && !pp.waived ? (e.pensionPct || 0) + "%" : "—"}</td><td>${enrolDone(e.id) ? '<span class="tag ok">Done</span>' : '<span class="tag warn">Not yet</span>'}</td></tr>`; }).join("")}</tbody></table></div></section>`;
};
MODALS.plan = () => wrap("Add a benefit plan", `<form class="grid" data-form="plan"><div class="grid g2"><label class="f">Plan name<input name="name" required placeholder="e.g. Group health — Standard"></label><label class="f">Type<select name="type"><option>Health</option><option>Life</option></select></label></div><div class="grid g2"><label class="f">Country<select name="country">${countryOpts(st.company.country)}</select></label><label class="f">Description<input name="desc" placeholder="What it covers"></label></div>
  <fieldset class="grid g3" style="border:0;padding:0;margin:0"><legend style="font-weight:600;font-size:13.5px;margin-bottom:6px">Monthly cost: employee / company</legend>${["Employee only", "Employee + 1", "Family"].map((t, i) => `<div class="grid g2"><label class="f">${t} — employee<input type="number" min="0" step="1" name="ee${i}" value="0"></label><label class="f">company<input type="number" min="0" step="1" name="er${i}" value="0"></label></div>`).join("")}</fieldset><div class="row"><button class="btn primary">Add plan</button></div></form>`, "", true);
A["new-plan"] = () => open("plan");
FORMS.plan = ({ v, done }) => { const tiers = {}; ["Employee only", "Employee + 1", "Family"].forEach((t, i) => (tiers[t] = { ee: Number(v("ee" + i)) || 0, er: Number(v("er" + i)) || 0 })); st.plans.push({ id: uid("pl"), type: v("type"), name: v("name"), country: v("country"), desc: v("desc"), tiers }); log("Added benefit plan " + v("name")); done("Plan added"); };
A["ben-remind"] = () => { const ids = active().filter((e) => !enrolDone(e.id)).map((e) => e.id); notify(ids, "Reminder: make your benefit choices", st.benefitsWindow.name + " closes " + dshort(pd(st.benefitsWindow.closes)), "my-benefits"); save(); toast("Reminder sent to " + ids.length + " people"); };

/* ---------- wrapped core pages ---------- */
{
  const myPay = V["my-pay"];
  V["my-pay"] = () => {
    const e = emp(st.me); if (!e || !(e.payType === "hourly" || e.otEligible)) return myPay();
    const run = draftRun() || { id: "_", payDate: iso(nextRunDate()), frequency: st.company.frequency }, l = payLine(e, run, {}), pend = Object.entries(st.ts).filter(([k, s]) => k.startsWith(e.id + "|") && (s === "submitted")).length;
    return myPay() + `<section class="card"><header><div><h2>Hours to be paid on ${dday(pd(run.payDate))}</h2><span class="sub">Approved timesheets not yet paid</span></div><span class="tag pri">Estimate</span></header>${l.weeks.length ? `<div class="slip">${(l.slip.earn || []).map((x) => `<div class="ln"><span>${esc(x.label)}<span class="how">${esc(x.how || "")}</span></span><span class="num">${money(x.amount, l.slip.currency)}</span></div>`).join("")}<div class="ln tot"><span>Estimated gross</span><span class="num">${money(l.slip.gross, l.slip.currency)}</span></div></div>` : empty("No approved hours yet", "Submit your timesheet; once approved it's paid in the next payroll.")}${pend ? `<p class="small muted" style="margin-top:8px">${pend} week${pend > 1 ? "s" : ""} waiting for approval.</p>` : ""}<p class="tiny muted" style="margin-top:6px">${esc(R.OT[e.country].note)}</p></section>`;
  };
  const comp = V.compliance;
  V.compliance = () => {
    const k = ui.lib || "JM", o = R.OT[k];
    return comp() + `<section class="card"><header><div><h2>Overtime and public holidays · ${esc(C[k].name)}</h2><span class="sub">Used to pay approved timesheets</span></div>${o.confirm ? '<span class="tag warn">Confirm holiday rate</span>' : ""}</header><p>${esc(o.note)}</p>
      <div class="grid g3 small"><div><span class="muted">Daily threshold</span><br><b>${o.daily ? o.daily + " hours" : "None"}</b>${o.tiers ? "<br>" + o.tiers.map(([n, m]) => (n === Infinity ? "then" : "next " + n + " h") + " at " + m + "×").join(", ") : ""}</div><div><span class="muted">Weekly threshold</span><br><b>${o.weekly ? o.weekly + " hours at " + o.weeklyRate + "×" : "None"}</b></div><div><span class="muted">Public holidays${o.sunday ? " / Sundays" : ""}</span><br><b>${o.holiday}×${o.sunday ? " / " + o.sunday + "×" : ""}</b></div></div>
      <h3 style="margin-top:14px">Fixed-date public holidays</h3><p class="small">${R.HOLIDAYS[k].map(([d, n]) => esc(n) + " (" + new Date(2026, Number(d.slice(0, 2)) - 1, Number(d.slice(3))).toLocaleString("en-GB", { day: "numeric", month: "short" }) + ")").join(" · ")}</p><p class="small muted">Movable holidays to add each year in Company settings: ${esc(R.MOVABLE[k])}. A holiday on a Sunday is observed on the Monday.</p>
      <ul class="small">${o.sources.map((s) => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join("")}</ul></section>`;
  };
  const cs = V["company-settings"];
  V["company-settings"] = () => cs() + `<form class="card" data-form="controls"><header><h2>Payroll and time controls</h2></header>
    <label class="check"><input type="checkbox" name="twoStep" ${st.company.twoStep ? "checked" : ""}><span><b>Require a second approver for payroll</b><br><span class="small muted">The person who prepares a run can't approve it.</span></span></label>
    <label class="check"><input type="checkbox" name="requireLocation" ${st.company.requireLocation ? "checked" : ""}><span><b>Check location when staff clock in</b><br><span class="small muted">Clock-ins away from your sites are flagged for the manager. People can still clock in if their phone can't share location.</span></span></label>
    <div class="row" style="margin-top:10px"><button class="btn primary">Save controls</button></div></form>
  <section class="card"><header><h2>Work sites</h2></header>${(st.sites || []).length ? `<div class="list">${st.sites.map((s, i) => `<div class="row spread"><span><b>${esc(s.name)}</b> <span class="small muted">${fmt(s.lat, 4)}, ${fmt(s.lng, 4)} · within ${s.radius} m</span></span><button class="btn sm ghost" data-act="site-del" data-id="${i}">Remove</button></div>`).join("")}</div>` : empty("No sites yet", "Add a site to check clock-in locations.")}
    <form class="grid g4" data-form="site" style="margin-top:10px"><label class="f">Name<input name="name" required></label><label class="f">Latitude<input name="lat" type="number" step="any" required></label><label class="f">Longitude<input name="lng" type="number" step="any" required></label><label class="f">Radius (m)<input name="radius" type="number" min="50" step="50" value="300"></label><div class="row"><button class="btn">Add site</button></div></form></section>
  <section class="card"><header><div><h2>Public holidays</h2><span class="sub">Fixed-date holidays are built in. Add movable ones (Easter, Eid, Diwali, Whit Monday, Heroes Day) each year.</span></div></header>${(st.holidays || []).length ? `<div class="list">${st.holidays.slice().sort((a, b) => a.date.localeCompare(b.date)).map((h) => `<div class="row spread"><span><b>${esc(h.name)}</b> <span class="small muted">${dshort(pd(h.date))} · ${h.country === "all" ? "All countries" : esc(C[h.country].name)}</span></span><button class="btn sm ghost" data-act="hol-del" data-id="${esc(h.id)}">Remove</button></div>`).join("")}</div>` : ""}
    <form class="grid g4" data-form="holiday" style="margin-top:10px"><label class="f">Date<input type="date" name="date" required></label><label class="f">Name<input name="name" required></label><label class="f">Country<select name="country"><option value="all">All countries</option>${countryOpts(st.company.country)}</select></label><div class="row"><button class="btn">Add holiday</button></div></form></section>`;
}
FORMS.controls = ({ fd, done }) => { st.company.twoStep = fd.has("twoStep"); st.company.requireLocation = fd.has("requireLocation"); log("Updated payroll and time controls"); done("Controls saved"); };
FORMS.site = ({ v, done }) => { st.sites.push({ name: v("name"), lat: Number(v("lat")), lng: Number(v("lng")), radius: Number(v("radius")) || 300 }); log("Added work site " + v("name")); done("Site added"); };
FORMS.holiday = ({ v, done }) => { st.holidays.push({ id: uid("h"), date: v("date"), name: v("name"), country: v("country") }); log("Added holiday " + v("name")); done("Holiday added"); };
A["site-del"] = (i) => { st.sites.splice(Number(i), 1); save(); render(); };
A["hol-del"] = (id) => { st.holidays = st.holidays.filter((h) => h.id !== id); save(); render(); };

/* ---------- alerts ---------- */
ALERTS.hr.push((a) => {
  st.runs.filter((r) => r.status === "submitted" && r.preparedBy !== st.me).forEach((r) => a.unshift({ lvl: "warn", t: periodLabel(r.payDate, r.frequency) + " payroll is waiting for your approval.", act: "open-run", id: r.id, btn: "Review" }));
  const ex = (st.expenses || []).filter((x) => x.status === "submitted").length; if (ex) a.push({ lvl: "info", t: ex + " expense claim" + (ex > 1 ? "s" : "") + " waiting.", act: "go", id: "expenses", btn: "Review" });
  if (st.benefitsWindow && winOpen() && daysBetween(today(), pd(st.benefitsWindow.closes)) <= 14) { const n = active().filter((e) => !enrolDone(e.id)).length; if (n) a.push({ lvl: "info", t: n + " people haven't made benefit choices; enrolment closes " + dday(pd(st.benefitsWindow.closes)) + ".", act: "go", id: "benefits", btn: "Open" }); }
  const nw = addDays(weekStart(today()), 7), un = (st.shifts || []).filter((s) => !s.published && s.date >= iso(nw) && s.date < iso(addDays(nw, 7))).length; if (un) a.push({ lvl: "info", t: un + " shifts next week aren't published yet.", act: "go", id: "schedule", btn: "Open" });
});
ALERTS.emp.push((a) => {
  if (st.benefitsWindow && winOpen() && !enrolDone(st.me)) a.unshift({ lvl: "pri", t: "Make your " + st.benefitsWindow.name + " choices by " + dday(pd(st.benefitsWindow.closes)) + ".", act: "go", id: "my-benefits", btn: "Choose" });
  const me = emp(st.me), op = (st.shifts || []).filter((s) => !s.empId && s.published && s.date >= iso(today()) && (!s.dept || s.dept === me.dept) && (!s.country || s.country === me.country)).length; if (op) a.push({ lvl: "info", t: op + " open shift" + (op > 1 ? "s" : "") + " your team needs covered.", act: "go", id: "my-schedule", btn: "View" });
});

/* ---------- sample data ---------- */
SEEDERS.push((s, D) => {
  Object.assign(s.company, { twoStep: true, requireLocation: true });
  s.sites = [{ name: "Kingston hotel", lat: 18.0055, lng: -76.7896, radius: 300 }, { name: "Port of Spain office", lat: 10.6549, lng: -61.5019, radius: 300 }, { name: "Bridgetown resort", lat: 13.0975, lng: -59.6167, radius: 400 }, { name: "Castries spa", lat: 14.0101, lng: -60.9875, radius: 300 }, { name: "Georgetown office", lat: 6.8013, lng: -58.1551, radius: 300 }];
  const banks = { JM: ["NCB", "Scotiabank Jamaica", "JN Bank"], TT: ["Republic Bank", "First Citizens"], BB: ["CIBC Caribbean", "Republic Bank Barbados"], LC: ["Bank of Saint Lucia"], GY: ["Republic Bank Guyana"] };
  s.employees.forEach((e, i) => { if (e.id === "e6") return; const b = banks[e.country] || ["Bank"]; e.bank = { name: b[i % b.length], branch: String(10000 + i * 137).slice(0, 5), acct: "DEMO" + String(400100 + i * 7919) }; });
  const T0 = today(), ws = weekStart(T0), prev = addDays(ws, -7), next = addDays(ws, 7);
  s.punches.push({ id: uid("p"), empId: "e5", date: iso(addDays(prev, 5)), in: "09:00", out: "15:00", breakMin: 0, loc: { ok: true, text: "On site: Kingston hotel" } });
  s.punches.filter((p) => p.empId === "e5" || p.empId === "e3").forEach((p) => (p.loc = p.loc || { ok: true, text: "On site: Kingston hotel" }));
  s.punches.filter((p) => p.empId === "e8").forEach((p, i) => (p.loc = i === 2 ? { ok: false, text: "3.8 km from Port of Spain office" } : { ok: true, text: "On site: Port of Spain office" }));
  s.punches.filter((p) => p.empId === "e4").forEach((p, i) => { p.loc = { ok: null, text: "Location permission was declined" }; if (i === 1) p.late = true; });
  const mk = (empId, day0, n, start, end, area, pub, wsx) => { for (let i = 0; i < n; i++) { const d = addDays(wsx, day0 + i), e = s.employees.find((x) => x.id === empId); s.shifts.push({ id: uid("s"), empId, date: iso(d), start, end, breakMin: 30, area, published: pub, dept: e.dept, country: e.country, by: "e3" }); } };
  [[ws, true], [next, false]].forEach(([w, pub]) => { mk("e5", 0, 5, "08:00", "16:30", "Guest experience", pub, w); mk("e3", 0, 5, "07:30", "16:00", "Front desk", pub, w); mk("e8", 1, 5, "09:00", "17:30", "Reservations", pub, w); mk("e6", 0, 5, "08:00", "16:30", "Maintenance", pub, w); mk("e4", 2, 5, "10:00", "18:30", "Kitchen", pub, w); });
  s.shifts.push({ id: uid("s"), empId: null, date: iso(addDays(ws, 5)), start: "15:00", end: "23:00", breakMin: 30, area: "Front desk", published: true, dept: "Operations", country: "JM", by: "e3" });
  s.expenses = [
    { id: "x1", empId: "e5", date: D(-4), category: "Travel", amount: 4500, ccy: "JMD", desc: "Taxi to the airport for the Morales family VIP pickup", receipt: "taxi-receipt.jpg", status: "approved", decidedBy: "e3", at: D(-4) },
    { id: "x2", empId: "e3", date: D(-2), category: "Meals", amount: 12800, ccy: "JMD", desc: "Lunch for the November new-hire orientation", receipt: "lunch.pdf", status: "submitted", at: D(-2) },
    { id: "x3", empId: "e8", date: D(-1), category: "Mileage", amount: 120, ccy: "TTD", desc: "Drive to Piarco for a group check-in", receipt: "", status: "submitted", at: D(-1) },
    { id: "x4", empId: "e7", date: D(-6), category: "Meals", amount: 680, ccy: "TTD", desc: "Client dinner with the Trinidad conference organisers", receipt: "dinner.jpg", status: "submitted", at: D(-6) },
    { id: "x5", empId: "e10", date: "2026-10-30", category: "Training", amount: 150, ccy: "BBD", desc: "Food safety course fee", receipt: "course.pdf", status: "paid", paidIn: "", at: "2026-10-30" }
  ];
  s.plans = [
    { id: "pl1", type: "Health", name: "Group health — Standard", country: "JM", desc: "Doctor visits, prescriptions and hospital stays", tiers: { "Employee only": { ee: 4200, er: 6300 }, "Employee + 1": { ee: 8400, er: 9800 }, Family: { ee: 12600, er: 12600 } } },
    { id: "pl2", type: "Health", name: "Group health — Plus", country: "JM", desc: "Lower co-pays, dental and vision, overseas emergency cover", tiers: { "Employee only": { ee: 7800, er: 6300 }, "Employee + 1": { ee: 14500, er: 9800 }, Family: { ee: 21000, er: 12600 } } },
    { id: "pl3", type: "Health", name: "Group health", country: "TT", desc: "Medical, hospital and prescriptions", tiers: { "Employee only": { ee: 210, er: 320 }, "Employee + 1": { ee: 390, er: 480 }, Family: { ee: 560, er: 640 } } },
    { id: "pl4", type: "Health", name: "Group health", country: "BB", desc: "Medical, hospital and prescriptions", tiers: { "Employee only": { ee: 95, er: 140 }, "Employee + 1": { ee: 175, er: 210 }, Family: { ee: 250, er: 280 } } },
    { id: "pl5", type: "Health", name: "Group health", country: "LC", desc: "Medical, hospital and prescriptions", tiers: { "Employee only": { ee: 90, er: 130 }, "Employee + 1": { ee: 165, er: 200 }, Family: { ee: 240, er: 260 } } },
    { id: "pl6", type: "Health", name: "Group health", country: "GY", desc: "Medical, hospital and prescriptions", tiers: { "Employee only": { ee: 6500, er: 9000 }, "Employee + 1": { ee: 12000, er: 14000 }, Family: { ee: 17500, er: 19000 } } },
    { id: "pl7", type: "Pension", name: "Approved pension plan", country: "JM", desc: "Employer matches up to 5%", pension: true, matchPct: 5 },
    { id: "pl8", type: "Life", name: "Group life — 2× annual pay", country: "all", desc: "Paid by the company", erPct: 0.4 }
  ];
  const hp = { e1: ["pl2", "Family"], e2: ["pl2", "Employee + 1"], e3: ["pl1", "Employee + 1"], e5: ["pl1", "Employee only"], e6: ["pl1", "Employee only"], e7: ["pl3", "Family"], e8: ["pl3", "Employee only"], e9: ["pl4", "Employee only"], e10: ["pl4", "Family"], e11: ["pl5", "Employee only"], e12: ["pl6", "Employee + 1"] };
  s.enroll = [];
  s.employees.forEach((e) => { const h = hp[e.id]; s.enroll.push(h ? { id: uid("b"), empId: e.id, type: "Health", planId: h[0], tier: h[1], from: "2026-01-01" } : { id: uid("b"), empId: e.id, type: "Health", waived: true, from: "2026-01-01" }); s.enroll.push({ id: uid("b"), empId: e.id, type: "Life", planId: "pl8", from: "2026-01-01" }); if (e.pensionPct) s.enroll.push({ id: uid("b"), empId: e.id, type: "Pension", planId: "pl7", from: "2026-01-01" }); });
  s.benefitsWindow = { name: "2027 open enrolment", opens: D(-6), closes: D(11), effective: "2027-01-01" };
  [["e1", "pl2", "Family"], ["e3", "pl2", "Employee + 1"], ["e7", "pl3", "Family"]].forEach(([e, p, t]) => { s.enroll.push({ id: uid("b"), empId: e, type: "Health", planId: p, tier: t, from: "2027-01-01" }); s.enroll.push({ id: uid("b"), empId: e, type: "Life", planId: "pl8", from: "2027-01-01" }); });
  s.enroll.push({ id: uid("b"), empId: "e1", type: "Pension", planId: "pl7", from: "2027-01-01" });
});
