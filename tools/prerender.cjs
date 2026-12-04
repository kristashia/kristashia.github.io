// Writes a plain HTML copy of the home page content into index.html, so search engines,
// link previews and visitors without JavaScript see the projects. site.js replaces it on load.
// Run after editing data.js:  node tools/prerender.cjs
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const w = {};
new Function("window", fs.readFileSync(path.join(root, "data.js"), "utf8"))(w);
const D = w.PF, P = D.person;
D.cases = D.cases.filter((c) => !c.hidden);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const blocks = {
  intro: esc(P.intro),
  idx: [...D.cases.map((c) => [c.id, c.n]), ["design", "Graphic design"]]
    .map(([id, n]) => `<li><a href="#${id}">${esc(n)}</a></li>`).join(""),
  chapters: `<section aria-label="Projects"><h2>Projects</h2><ul>` + D.cases.map((c) => {
    const live = c.live ? ` <a href="${esc(c.live[1])}">${esc(c.live[0])}</a>` : "";
    return `<li><h3><a href="#${c.id}">${esc(c.n)}</a></h3><p>${esc(c.one)}</p>${live ? `<p>${live.trim()}</p>` : ""}</li>`;
  }).join("") + `<li><h3><a href="#design">Graphic design</a></h3></li></ul></section>`,
  ld: `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "Person", name: P.name, jobTitle: P.role,
    url: "https://kristashia.com/", email: "mailto:" + P.email, sameAs: [P.linkedin, P.github],
  })}</script>`,
};

const file = path.join(root, "index.html");
let html = fs.readFileSync(file, "utf8");
for (const [k, v] of Object.entries(blocks)) {
  const re = new RegExp(`<!--s:${k}-->[\\s\\S]*?<!--/s:${k}-->`);
  if (!re.test(html)) throw new Error(`index.html is missing the <!--s:${k}--> marker`);
  html = html.replace(re, `<!--s:${k}-->${v}<!--/s:${k}-->`);
}
fs.writeFileSync(file, html);
console.log("index.html updated from data.js");
