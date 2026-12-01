/* Island Sync — Caribbean payroll and labour rules engine.
   Rates researched November 2026. Every country lists its sources and an as-of date.
   Amounts are per pay period; annual limits are divided by periods per year. */
(function (root) {
  const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const pos = (n) => (n > 0 ? n : 0);

  const COUNTRIES = {
    JM: {
      name: "Jamaica", currency: "JMD", symbol: "J$", asOf: "Apr 2026",
      authority: "Tax Administration Jamaica (TAJ)",
      ids: ["TRN", "NIS number"],
      summary: "PAYE plus four statutory contributions: NIS, NHT, Education Tax and HEART/NSTA.",
      params: {
        threshold: 1902360, band2: 6000000, nisCap: 5000000,
        nisEe: 0.03, nisEr: 0.03, nhtEe: 0.02, nhtEr: 0.03, edEe: 0.0225, edEr: 0.035, heartEr: 0.03
      },
      calc(gross, p, P, emp) {
        const pen = gross * (emp.pensionPct || 0) / 100;
        const nis = Math.min(gross, P.nisCap / p) * P.nisEe;
        const stat = pos(gross - nis - pen);
        const thr = P.threshold / p, b2 = P.band2 / p;
        const paye = 0.25 * pos(Math.min(stat, b2) - thr) + 0.30 * pos(stat - b2);
        return {
          ee: [
            ["PAYE income tax", paye, "25% of statutory income above the tax-free threshold; 30% above J$6M a year"],
            ["NIS", nis, "3% of gross, up to J$5M a year"],
            ["NHT", gross * P.nhtEe, "2% of gross"],
            ["Education Tax", stat * P.edEe, "2.25% of pay after NIS and approved pension"],
            ["Pension (approved scheme)", pen, "Employee's chosen rate"]
          ],
          er: [
            ["NIS (employer)", Math.min(gross, P.nisCap / p) * P.nisEr, "3% of gross, up to J$5M a year"],
            ["NHT (employer)", gross * P.nhtEr, "3% of gross"],
            ["Education Tax (employer)", stat * P.edEr, "3.5% of pay after NIS and pension"],
            ["HEART/NSTA Trust", gross * P.heartEr, "3% of gross, employer only"]
          ]
        };
      },
      leave: { vacation: (y) => (y >= 10 ? 15 : 10), sick: 10, maternity: "12 weeks (8 paid)", note: "Holidays with Pay Act: 2 weeks, 3 weeks after 10 years." },
      minWage: { amount: 17000, per: "week", since: "Jul 2026" },
      filings: [
        { name: "S01 monthly statutory return and payment", day: 14, monthly: true },
        { name: "S02 annual employer return", month: 3, day: 31 }
      ],
      sources: [
        ["PwC: Jamaica payroll taxes (reviewed Sep 2026)", "https://taxsummaries.pwc.com/jamaica/corporate/other-taxes"],
        ["JIS: income tax threshold J$1,902,360 from 1 Apr 2026", "https://jis.gov.jm/increase-in-income-tax-threshold-now-in-effect/"],
        ["PwC: Jamaica personal income tax", "https://taxsummaries.pwc.com/jamaica/individual/taxes-on-personal-income"],
        ["Remote: Jamaica leave and minimum wage", "https://remote.com/country-explorer/jamaica/types-of-leave"]
      ]
    },

    TT: {
      name: "Trinidad and Tobago", currency: "TTD", symbol: "TT$", asOf: "Jan 2026",
      authority: "Board of Inland Revenue (BIR) and NIBTT",
      ids: ["BIR number", "NIS number"],
      summary: "PAYE after a TT$90,000 allowance, National Insurance at 16.2% and a weekly Health Surcharge.",
      params: { allowance: 90000, band2: 1000000, nisRate: 0.162, nisCapMonthly: 13600, hsHigh: 8.25, hsLow: 4.80, hsMonthlyLimit: 470 },
      paramsFor(d) { return d && d >= new Date(2027, 0, 4) ? Object.assign({}, this.params, { nisRate: 0.192 }) : this.params; },
      calc(gross, p, P) {
        const insurable = Math.min(gross, P.nisCapMonthly * 12 / p);
        const nisEe = insurable * P.nisRate / 3, nisEr = insurable * P.nisRate * 2 / 3;
        const monthlyEq = gross * p / 12;
        const hs = (monthlyEq > P.hsMonthlyLimit ? P.hsHigh : P.hsLow) * 52 / p;
        const ch = pos(gross - P.allowance / p - 0.7 * nisEe);
        const paye = 0.25 * Math.min(ch, P.band2 / p) + 0.30 * pos(ch - P.band2 / p);
        return {
          ee: [
            ["PAYE income tax", paye, "25% after the TT$90,000 allowance and 70% of NIS paid; 30% above TT$1M"],
            ["National Insurance", nisEe, "One third of " + (P.nisRate * 100).toFixed(1) + "% of insurable pay, up to TT$13,600 a month"],
            ["Health Surcharge", hs, "TT$8.25 a week (TT$4.80 if monthly pay is TT$470 or less)"]
          ],
          er: [["National Insurance (employer)", nisEr, "Two thirds of " + (P.nisRate * 100).toFixed(1) + "% of insurable pay"]]
        };
      },
      estimate: "NIBTT uses earnings classes with fixed weekly amounts; this uses the percentage rate (16.2% now, 19.2% from 4 January 2027), which matches the class amounts closely.",
      leave: { vacation: () => 14, sick: 14, maternity: "14 weeks", note: "Vacation and sick leave mainly come from Minimum Wages Orders and contracts." },
      minWage: { amount: 20.5, per: "hour", since: "Jan 2024" },
      filings: [
        { name: "PAYE and Health Surcharge remittance (BIR)", day: 15, monthly: true },
        { name: "National Insurance contributions (NIBTT)", day: 15, monthly: true, confirm: true }
      ],
      sources: [
        ["PwC: T&T income tax (reviewed Jun 2026)", "https://taxsummaries.pwc.com/trinidad-and-tobago/individual/taxes-on-personal-income"],
        ["PwC: T&T National Insurance and Health Surcharge", "https://taxsummaries.pwc.com/trinidad-and-tobago/individual/other-taxes"],
        ["PwC: T&T personal allowance TT$90,000", "https://taxsummaries.pwc.com/trinidad-and-tobago/individual/deductions"],
        ["activpayroll: Health Surcharge rates and 15th deadline", "https://www.activpayroll.com/global-insights/trinidad-and-tobago"],
        ["Guardian TT: NIS 16.2% from 5 Jan 2026, 19.2% from Jan 2027", "https://guardian.co.tt/business/new-nis-rates-start-jan-5-6.2.2475691.acc42f8424"]
      ]
    },

    BB: {
      name: "Barbados", currency: "BBD", symbol: "Bds$", asOf: "Jan 2026",
      authority: "Barbados Revenue Authority (BRA) and NIS",
      ids: ["TIN", "NIS number"],
      summary: "PAYE at 11.5% and 27.5% after a Bds$25,000 allowance, NIS and the Resilience and Regeneration Fund.",
      params: { allowance: 25000, band2: 50000, nisEe: 0.11, nisEr: 0.1275, nisCapMonthly: 5360, rrf: 0.0025 },
      calc(gross, p, P) {
        const ins = Math.min(gross, P.nisCapMonthly * 12 / p);
        const taxable = pos(gross - P.allowance / p);
        const paye = 0.115 * Math.min(taxable, P.band2 / p) + 0.275 * pos(taxable - P.band2 / p);
        return {
          ee: [
            ["PAYE income tax", paye, "11.5% of the first Bds$50,000 taxable, 27.5% above, after the Bds$25,000 allowance"],
            ["National Insurance", ins * P.nisEe, "11% of insurable pay, up to Bds$5,360 a month"],
            ["Resilience and Regeneration Fund", gross * P.rrf, "0.25% of gross"]
          ],
          er: [
            ["National Insurance (employer)", ins * P.nisEr, "12.75% of insurable pay"],
            ["Resilience and Regeneration Fund (employer)", gross * P.rrf, "0.25% of gross"]
          ]
        };
      },
      leave: { vacation: (y) => (y >= 5 ? 20 : 15), sick: 0, maternity: "14 weeks (17 for multiple births); 3 weeks paternity", note: "Sick pay comes through NIS sickness benefit rather than a set number of employer days." },
      minWage: { amount: 10.71, per: "hour", since: "Jan 2026" },
      filings: [
        { name: "NIS contributions", day: 15, monthly: true },
        { name: "PAYE remittance (BRA)", day: 15, monthly: true, confirm: true }
      ],
      sources: [
        ["PwC: Barbados income tax 2026 (reviewed Oct 2026)", "https://taxsummaries.pwc.com/barbados/individual/taxes-on-personal-income"],
        ["PwC: Barbados NIS and resilience fund", "https://taxsummaries.pwc.com/barbados/individual/other-taxes"],
        ["PwC: Barbados personal allowance Bds$25,000", "https://taxsummaries.pwc.com/barbados/individual/sample-personal-income-tax-calculation"],
        ["Expat Focus: Barbados leave and maternity", "https://www.expatfocus.com/barbados/guide/barbados-employment-terms-and-conditions"]
      ]
    },

    GY: {
      name: "Guyana", currency: "GYD", symbol: "G$", asOf: "Jan 2026",
      authority: "Guyana Revenue Authority (GRA) and NIS",
      ids: ["TIN", "NIS number"],
      summary: "PAYE at 25% and 35% after an allowance of G$140,000 a month or one third of pay, plus NIS.",
      params: { allowance: 1680000, band2: 3360000, nisEe: 0.056, nisEr: 0.084, nisCapMonthly: 280000 },
      calc(gross, p, P) {
        const ins = Math.min(gross, P.nisCapMonthly * 12 / p);
        const nis = ins * P.nisEe;
        const allow = Math.max(P.allowance / p, gross / 3);
        const ch = pos(gross - allow - nis);
        const paye = 0.25 * Math.min(ch, P.band2 / p) + 0.35 * pos(ch - P.band2 / p);
        return {
          ee: [
            ["PAYE income tax", paye, "25% of chargeable pay up to G$280,000 a month, 35% above"],
            ["NIS", nis, "5.6% of pay, up to G$280,000 a month"]
          ],
          er: [["NIS (employer)", ins * P.nisEr, "8.4% of pay, up to G$280,000 a month"]]
        };
      },
      leave: { vacation: () => 12, sick: 0, maternity: "13 weeks through NIS", note: "Sickness benefit is paid by NIS at 70% from the fourth day." },
      minWage: { amount: 60147, per: "month", since: "Jul 2022" },
      filings: [
        { name: "PAYE Form 5 (GRA)", day: 14, monthly: true },
        { name: "NIS contributions", day: 15, monthly: true },
        { name: "PAYE Form 2 annual return", month: 2, day: 28 }
      ],
      sources: [
        ["GRA: 2026 personal allowance and deductions notice", "https://www.gra.gov.gy/?p=16434"],
        ["PwC: Guyana NIS (reviewed Jun 2026)", "https://taxsummaries.pwc.com/guyana/individual/other-taxes"],
        ["PwC Guyana: PAYE return deadlines", "https://www.pwc.com/gy/en/publications/gra-reiterates-employers-paye-obligations.html"],
        ["Niural: Guyana leave entitlements", "https://www.niural.com/blog/hiring-in-guyana-minimum-wage-and-employment-guide"]
      ]
    },

    BS: {
      name: "The Bahamas", currency: "BSD", symbol: "B$", asOf: "Jul 2026",
      authority: "National Insurance Board (NIB)",
      ids: ["NIB number"],
      summary: "No personal income tax. National Insurance at 4.65% (employee) and 6.65% (employer) up to the wage ceiling.",
      params: { nisEe: 0.0465, nisEr: 0.0665, ceilingWeekly: 830 },
      calc(gross, p, P) {
        const ins = Math.min(gross, P.ceilingWeekly * 52 / p);
        return {
          ee: [["National Insurance", ins * P.nisEe, "4.65% of pay up to the insurable wage ceiling"]],
          er: [["National Insurance (employer)", ins * P.nisEr, "6.65% of pay up to the ceiling"]]
        };
      },
      estimate: "The ceiling rose from B$810 a week on 1 July 2026. B$830 is worked out from NIB's figures (93 cents more a week at 4.65%); confirm with NIB.",
      leave: { vacation: (y) => (y >= 7 ? 15 : y >= 1 ? 10 : 5), sick: 0, maternity: "12 weeks", note: "1 week after 6 months, 2 weeks after a year, 3 weeks after 7 years." },
      minWage: { amount: 260, per: "week", since: "Jan 2023" },
      filings: [{ name: "NIB monthly contribution report and payment", day: 15, monthly: true }],
      sources: [
        ["NIB: contribution rates", "https://www.nib-bahamas.com/Contributions"],
        ["EWNews: NIB ceiling change from 1 Jul 2026", "https://ewnews.com/?p=203513"],
        ["Expat Focus: Bahamas leave and minimum wage", "https://www.expatfocus.com/?p=22935"]
      ]
    },

    KY: {
      name: "Cayman Islands", currency: "KYD", symbol: "CI$", asOf: "Jan 2026",
      authority: "Department of Labour and Pensions",
      ids: ["Pension plan member ID"],
      summary: "No income tax. Pension at 5% + 5% up to CI$87,000 a year, plus health insurance with the employer paying at least half.",
      params: { penEe: 0.05, penEr: 0.05, penCap: 87000 },
      calc(gross, p, P, emp, co) {
        const pen = Math.min(gross, P.penCap / p);
        const prem = (co && co.healthPremium ? co.healthPremium : 0) * 12 / p;
        return {
          ee: [
            ["Pension", pen * P.penEe, "5% of earnings up to CI$87,000 a year"],
            ["Health insurance share", prem * 0.5, "Up to half of the plan premium"]
          ],
          er: [
            ["Pension (employer)", pen * P.penEr, "At least 5% of earnings up to CI$87,000 a year"],
            ["Health insurance (employer)", prem * 0.5, "At least half of the plan premium"]
          ]
        };
      },
      leave: { vacation: (y) => (y >= 10 ? 20 : y >= 4 ? 15 : 10), sick: 10, maternity: "12 weeks", note: "Health premium is set per company in Settings." },
      minWage: { amount: 8.75, per: "hour", since: "Jan 2026" },
      filings: [{ name: "Pension contributions to plan administrator", day: 15, monthly: true, confirm: true }],
      sources: [
        ["Cayman Government: pensions FAQ", "https://gov.ky/web/dlp/frequently-asked-questions"],
        ["Niural: Cayman health insurance and pension", "https://www.niural.com/blog/hiring-in-the-cayman-islands-minimum-wage-and-employment-guide"],
        ["Cayman Resident: leave entitlements", "https://caymanresident.com/work/employee-entitlements"]
      ]
    },

    LC: {
      name: "Saint Lucia", currency: "XCD", symbol: "EC$", asOf: "Jan 2026",
      authority: "Inland Revenue Department and NIC",
      ids: ["TIN", "NIC number"],
      summary: "PAYE at 15%, 20% and 30% after an EC$25,000 allowance, plus NIC at 5% + 5% up to EC$5,000 a month.",
      params: { allowance: 25000, b1: 15000, b2: 30000, nicEe: 0.05, nicEr: 0.05, nicCapMonthly: 5000 },
      calc(gross, p, P) {
        const ins = Math.min(gross, P.nicCapMonthly * 12 / p);
        const t = pos(gross - P.allowance / p), b1 = P.b1 / p, b2 = P.b2 / p;
        const paye = 0.15 * Math.min(t, b1) + 0.20 * pos(Math.min(t, b2) - b1) + 0.30 * pos(t - b2);
        return {
          ee: [
            ["PAYE income tax", paye, "15% on the first EC$15,000 taxable, 20% to EC$30,000, 30% above"],
            ["NIC", ins * P.nicEe, "5% of pay, up to EC$250 a month"]
          ],
          er: [["NIC (employer)", ins * P.nicEr, "5% of pay, up to EC$250 a month"]]
        };
      },
      estimate: "Assumes only the personal allowance; other allowances (children, mortgage, medical) are claimed separately.",
      leave: { vacation: (y) => (y >= 5 ? 21 : 14), sick: 0, maternity: "13 weeks", note: "14 working days for the first 5 years, 21 after." },
      minWage: { amount: 6.52, per: "hour", since: "Oct 2024" },
      filings: [
        { name: "PAYE monthly remittance", day: 15, monthly: true, confirm: true },
        { name: "NIC monthly return", day: 15, monthly: true, confirm: true },
        { name: "Annual income tax returns due", month: 3, day: 31 }
      ],
      sources: [
        ["PwC: Saint Lucia income tax (reviewed Oct 2026)", "https://taxsummaries.pwc.com/saint-lucia/individual/taxes-on-personal-income"],
        ["PwC: Saint Lucia NIC", "https://taxsummaries.pwc.com/saint-lucia/individual/other-taxes"],
        ["PwC: Saint Lucia personal allowance", "https://taxsummaries.pwc.com/saint-lucia/individual/deductions"],
        ["Teamed: Saint Lucia leave and minimum wage", "https://www.teamed.global/country-hiring-guides/saint-lucia"]
      ]
    }
  };


  /* Overtime: daily threshold with tiers, weekly threshold, premium days. Researched November 2026. */
  const OT = {
    JM: { std: 40, daily: null, weekly: 40, weeklyRate: 1.5, sunday: null, holiday: 2,
      note: "Time and a half after 40 hours in a week. Double time on public holidays and rest days. Sundays are no longer automatically a premium day.",
      sources: [["Ministry of Finance: Flexible Work Arrangements FAQ", "https://mof.gov.jm/wp-content/uploads/Flexible-Work-Arrangements-FAQ-BOOKLET.pdf"], ["Jamaica Observer: overtime and premium rates from 1 July 2026", "https://www.jamaicaobserver.com/2026/06/23/pay-can-charles-jr-tells-employers-ahead-increase-minimum-wage-july-1/"]] },
    TT: { std: 40, daily: 8, tiers: [[4, 1.5], [4, 2], [Infinity, 3]], weekly: null, sunday: null, holiday: 2, confirm: true,
      note: "Beyond 8 hours on a working day: the first 4 hours at time and a half, the next 4 at double time, then triple time. The Minimum Wages Order covers workers earning up to 1.5 times the minimum wage; others follow their contract. Holiday rate: confirm against the Order.",
      sources: [["Minimum Wages Order 2014 (Legal Notice 402)", "https://www.news.gov.tt/archive/E-Gazette/Gazette%202014/Legal%20Notice/Legal%20Notice%20No.%20402%20of%202014.pdf"]] },
    BB: { std: 40, daily: 8, tiers: [[Infinity, 1.5]], weekly: 40, weeklyRate: 1.5, sunday: null, holiday: 2,
      note: "Time and a half after 8 hours a day or 40 a week; double time on public holidays and days off (Shops Act, widely used as the standard).",
      sources: [["Barbados Government Information Service: overtime and holiday pay", "https://gisbarbados.gov.bb/blog/labour-legislation-important-for-christmas-cheer/"], ["Shops Act 2015: working hours and wages", "https://www.barbadosparliament.com/uploads/bill_resolution/b662d3ce3e9b2385213a86ec96ee56e9.pdf"]] },
    GY: { std: 40, daily: 8, tiers: [[Infinity, 1.5]], weekly: null, sunday: 1.5, holiday: 1.5,
      note: "Time and a half over 8 hours a day and for all hours on Sundays and public holidays. Factories pay double time on Sundays and some holidays.",
      sources: [["Parliament of Guyana: Labour (Conditions of Employment) Amendment 2006", "https://parliament.gov.gy/new2/documents/bills/5321-bill_no.12_2006.pdf"]] },
    BS: { std: 40, daily: 8, tiers: [[Infinity, 1.5]], weekly: 40, weeklyRate: 1.5, sunday: null, holiday: 2,
      note: "Time and a half beyond 8 hours a day or 40 a week; double time on public holidays and days off.",
      sources: [["Bahamas Hotel Association: Employment Act 2001 provisions", "https://www.bhahotels.com/wp-content/uploads/2009/06/provisions-of-the-employment-act-2001.pdf"]] },
    KY: { std: 45, daily: 9, tiers: [[Infinity, 1.5]], weekly: 45, weeklyRate: 1.5, sunday: null, holiday: 1.5,
      note: "Time and a half beyond 9 hours a day or 45 a week, unless employer and employee agree otherwise in writing.",
      sources: [["Cayman Department of Labour and Pensions: minimum wage and overtime", "https://otp.gov.ky/web/dlp/minimum-wage"], ["Cayman Labour Act FAQ", "https://otp.gov.ky/web/dlp/frequently-asked-questions"]] },
    LC: { std: 40, daily: 8, tiers: [[3, 1.5], [Infinity, 2]], weekly: 40, weeklyRate: 1.5, sunday: 2, holiday: 2,
      note: "First 3 overtime hours in a day at time and a half, then double time; Sundays and public holidays at double time (Labour Act, section 32).",
      sources: [["Laws of Saint Lucia: Labour Act section 32", "https://www.attorneygeneralchambers.com/laws-of-saint-lucia/labour-act/section-32"]] }
  };

  /* Fixed-date public holidays. Movable ones (Easter, Carnival-period days, Eid, Diwali, Phagwah, Whit Monday,
     Heroes days on a Monday) are added per year in Company settings. A holiday on a Sunday is observed on Monday. */
  const HOLIDAYS = {
    JM: [["01-01", "New Year's Day"], ["05-23", "Labour Day"], ["08-01", "Emancipation Day"], ["08-06", "Independence Day"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]],
    TT: [["01-01", "New Year's Day"], ["03-30", "Spiritual Baptist Liberation Day"], ["05-30", "Indian Arrival Day"], ["06-19", "Labour Day"], ["08-01", "Emancipation Day"], ["08-31", "Independence Day"], ["09-24", "Republic Day"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]],
    BB: [["01-01", "New Year's Day"], ["01-21", "Errol Barrow Day"], ["04-28", "National Heroes Day"], ["05-01", "May Day"], ["08-01", "Emancipation Day"], ["11-30", "Independence Day"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]],
    GY: [["01-01", "New Year's Day"], ["02-23", "Republic Day"], ["05-01", "Labour Day"], ["05-05", "Arrival Day"], ["05-26", "Independence Day"], ["08-01", "Emancipation Day"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]],
    BS: [["01-01", "New Year's Day"], ["01-10", "Majority Rule Day"], ["07-10", "Independence Day"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]],
    KY: [["01-01", "New Year's Day"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]],
    LC: [["01-01", "New Year's Day"], ["01-02", "New Year's Holiday"], ["02-22", "Independence Day"], ["05-01", "Labour Day"], ["08-01", "Emancipation Day"], ["12-13", "National Day"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]]
  };
  const MOVABLE = { JM: "Ash Wednesday, Good Friday, Easter Monday, National Heroes Day", TT: "Good Friday, Easter Monday, Corpus Christi, Eid-ul-Fitr, Divali", BB: "Good Friday, Easter Monday, Whit Monday, Kadooment Day", GY: "Phagwah, Good Friday, Easter Monday, CARICOM Day, Eid-ul-Adha, Youman Nabi, Diwali", BS: "Good Friday, Easter Monday, Whit Monday, Randol Fawkes Labour Day, Emancipation Day, National Heroes Day", KY: "National Heroes Day, Ash Wednesday, Good Friday, Easter Monday, Emancipation Day, King's Birthday, Constitution Day, Remembrance Day", LC: "Good Friday, Easter Monday, Whit Monday, Corpus Christi, Thanksgiving Day" };

  const pad2 = (n) => String(n).padStart(2, "0");
  const isoD = (d) => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  /** Holiday name for a date in a country, or "". `extra` = [{date, name, country}] added by the company. */
  function holidayName(code, dateStr, extra) {
    const md = dateStr.slice(5), list = HOLIDAYS[code] || [];
    const own = (extra || []).find((h) => h.date === dateStr && (!h.country || h.country === "all" || h.country === code));
    if (own) return own.name;
    const hit = list.find((h) => h[0] === md); if (hit) return hit[1];
    const d = parseD(dateStr);
    if (d.getDay() === 1) { const sun = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1), h = list.find((x) => x[0] === isoD(sun).slice(5)); if (h) return h[1] + " (observed)"; }
    return "";
  }
  /** Split one week's worked minutes into straight time and premium buckets. days = [{date, min}]. */
  function splitWeek(code, days, extra) {
    const o = OT[code] || OT.JM, byDay = {}, add = {};
    days.forEach((d) => (byDay[d.date] = (byDay[d.date] || 0) + d.min));
    let reg = 0;
    const push = (h, mult, kind) => { if (h > 1e-9) add[kind + "|" + mult] = (add[kind + "|" + mult] || 0) + h; };
    Object.keys(byDay).sort().forEach((date) => {
      const h = byDay[date] / 60, hol = holidayName(code, date, extra);
      if (hol && o.holiday) { push(h, o.holiday, "holiday"); return; }
      if (o.sunday && parseD(date).getDay() === 0) { push(h, o.sunday, "sunday"); return; }
      let r = h;
      if (o.daily && h > o.daily) { let extraH = h - o.daily; r = o.daily; for (const [n, m] of o.tiers) { const t = Math.min(extraH, n); push(t, m, "daily"); extraH -= t; if (extraH <= 1e-9) break; } }
      reg += r;
    });
    if (o.weekly && reg > o.weekly) { push(reg - o.weekly, o.weeklyRate, "weekly"); reg = o.weekly; }
    return { reg, lines: Object.entries(add).map(([k, h]) => { const [kind, m] = k.split("|"); return { hours: h, mult: Number(m), kind }; }) };
  }
  const minHourly = (code) => { const c = COUNTRIES[code], m = c.minWage, std = (OT[code] || OT.JM).std; return m.per === "hour" ? m.amount : m.per === "week" ? m.amount / std : m.amount * 12 / 52 / std; };

  const ROADMAP = {
    english: ["Antigua and Barbuda", "Belize", "Dominica", "Grenada", "St Kitts and Nevis", "St Vincent and the Grenadines", "British Virgin Islands", "Turks and Caicos", "Anguilla", "Montserrat"],
    other: ["Dominican Republic (Spanish)", "Haiti (French and Kreyòl)", "Suriname (Dutch)", "Curaçao and Aruba (Dutch and Papiamento)", "Martinique and Guadeloupe (French)", "Puerto Rico (Spanish)"]
  };

  const PERIODS = { monthly: 12, fortnightly: 26, weekly: 52 };

  /** opts: gross (override), earn [{label, amount, how}], post [{label, amount, how}] post-tax deductions,
      erExtra [{label, amount, how}] non-statutory employer costs, reimb [{label, amount, how}] tax-free additions, date */
  function payslip(emp, frequency, co, opts) {
    opts = opts || {};
    const c = COUNTRIES[emp.country];
    const p = PERIODS[frequency] || 12;
    const gross = r2(opts.gross != null ? opts.gross : (emp.salary || 0) * 12 / p);
    const P = c.paramsFor ? c.paramsFor(opts.date || new Date()) : c.params;
    const out = c.calc(gross, p, P, emp, co || {});
    const clean = (rows) => rows.map(([label, amt, how]) => ({ label, amount: r2(amt), how })).filter((x) => x.amount > 0);
    const fix = (rows) => (rows || []).map((x) => ({ label: x.label, amount: r2(x.amount), how: x.how || "", post: true })).filter((x) => x.amount > 0);
    const ee = clean(out.ee).concat(fix(opts.post)), er = clean(out.er).concat(fix(opts.erExtra)), reimb = fix(opts.reimb);
    const eeTotal = r2(ee.reduce((s, x) => s + x.amount, 0));
    const erTotal = r2(er.reduce((s, x) => s + x.amount, 0));
    const reimbTotal = r2(reimb.reduce((s, x) => s + x.amount, 0));
    return { country: emp.country, currency: c.currency, gross, earn: (opts.earn || []).map((x) => Object.assign({}, x, { amount: r2(x.amount) })), ee, er, reimb, eeTotal, erTotal, reimbTotal, takeHome: r2(gross - eeTotal), net: r2(gross - eeTotal + reimbTotal), cost: r2(gross + erTotal) };
  }

  function hourlyFromMonthly(monthly) { return monthly * 12 / 52 / 40; }

  function belowMinimum(emp) {
    const c = COUNTRIES[emp.country]; if (!c || !c.minWage) return false;
    if (emp.payType === "hourly") return (emp.rate || 0) < minHourly(emp.country) - 1e-9;
    const m = c.minWage, s = emp.salary || 0;
    if (emp.hoursPerWeek && emp.hoursPerWeek < 40) return false;
    if (m.per === "hour") return hourlyFromMonthly(s) < m.amount;
    if (m.per === "week") return s * 12 / 52 < m.amount;
    return s < m.amount;
  }

  function filingsFor(code, from, months) {
    const c = COUNTRIES[code], list = [];
    const start = new Date(from.getFullYear(), from.getMonth(), 1);
    for (let i = 0; i < months; i++) {
      const y = start.getFullYear(), m = start.getMonth() + i;
      c.filings.forEach((f) => {
        if (f.monthly) {
          const d = new Date(y, m, f.day);
          const covers = new Date(y, m - 1, 1).toLocaleString("en", { month: "long", year: "numeric" });
          list.push({ country: code, name: f.name, due: d, covers, confirm: !!f.confirm });
        } else {
          const d = new Date(y, m, 1);
          if (d.getMonth() + 1 === f.month) list.push({ country: code, name: f.name, due: new Date(d.getFullYear(), f.month - 1, f.day), covers: "Prior year", confirm: !!f.confirm });
        }
      });
    }
    return list;
  }

  const api = { COUNTRIES, ROADMAP, PERIODS, OT, HOLIDAYS, MOVABLE, payslip, belowMinimum, filingsFor, hourlyFromMonthly, holidayName, splitWeek, minHourly, r2 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TradewindRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
