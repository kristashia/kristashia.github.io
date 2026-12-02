/* Boot: runs after every feature file has loaded. */
if (window.__TW_TEST__) window.__TW = { V, A, MODALS, FORMS, seedDemo, blank, setSt: (x) => (st = x), getSt: () => st, onboarding, modal, ui, runCmd, render, handleForm, hrAlerts, empAlerts, signIn, canDo, payLine, makeRun, publicJobs, signInPage };
st = load() || blank();
(st.employees || []).forEach((e) => { if (e.nextPay && e.nextPay.from <= iso(today())) { e.salary = e.nextPay.salary; e.rate = e.nextPay.rate; delete e.nextPay; } });
if (!st.onboarded) ui.onb = 0;
render();
if (typeof TWC !== "undefined") TWC.boot();
