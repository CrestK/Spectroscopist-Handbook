// Checks the game core embedded in index.html (<script id="core">) against the commutator expansion of the response
// function, done here independently, and against Mukamel's R₁–R₄.
//   node tests/validate.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const m = html.match(/<script id="core">([\s\S]*?)<\/script>/);
if (!m) throw new Error("index.html has no <script id=\"core\">");
const names = ["TIMES", "opLabel", "stateLabel", "stateKey", "allStates", "writeTerm", "sidesFromTerm", "pathways", "coeff", "ksText", "ksKind", "pathName",
  "TERMS", "LEVELS", "makePuzzle", "checkAnswer", "answerFor"];
const K = new Function(m[1] + `\nreturn {${names.join(",")}};`)();

let fails = 0;
const check = (name, ok, info) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? "  " + info : ""}`); if (!ok) fails++; };
const key = sides => sides.map(s => s[0]).join("");
const flipSides = sides => sides.map(s => s === "ket" ? "bra" : "ket");

// the nested commutator [μ(τₙ₋₁), … [μ(τ₀), ρ]] expanded by hand: each term is (sign, operators left of ρ, operators right of ρ),
// written left to right; ⟨μ(τₙ) · term⟩ is then the written term [n, ...left, "rho", ...right]
function expand(n) {
  let terms = [{ sign: 1, left: [], right: [] }];
  for (let k = 0; k < n; k++) terms = terms.flatMap(t => [{ sign: t.sign, left: [k, ...t.left], right: t.right }, { sign: -t.sign, left: t.left, right: [...t.right, k] }]);
  return terms.map(t => ({ sign: t.sign, items: [n, ...t.left, "rho", ...t.right] }));
}

// 1. the commutator expansion: 2ⁿ terms; reading each back gives the sides, and its sign is (−1)^(bra interactions)
{
  const t3 = expand(3), t1 = expand(1);
  let ok = t3.length === 8 && t1.length === 2, bad = [];
  for (const t of [...t1, ...t3]) {
    const sides = K.sidesFromTerm(t.items), nb = sides ? sides.filter(s => s === "bra").length : -1;
    if (!sides || (nb % 2 ? -1 : 1) !== t.sign) { ok = false; bad.push(t.items.join(" ")); }
  }
  check("1 commutator expansion read back", ok, `${t1.length} terms at first order, ${t3.length} at third; every term's sides read back and its sign is (−1)^(bra interactions)${bad.length ? "; bad: " + bad.join("; ") : ""}`);
}

// 2. Mukamel's R₁–R₄ (ρ last), as printed in Mukamel (1995) and Hamm (2005): sides, signal direction, process and sign
{
  const R = {   // ⟨μ(t₁) μ(t₁+t₂) μ(t₁+t₂+t₃) μ(0) ρ⟩ and so on, times as indices 0 … 3
    R1: [1, 2, 3, 0, "rho"], R2: [0, 2, 3, 1, "rho"], R3: [0, 1, 3, 2, "rho"], R4: [3, 2, 1, 0, "rho"],
  };
  const want = { R1: ["kbb", "1,-1,1", "se"], R2: ["bkb", "-1,1,1", "se"], R3: ["bbk", "-1,1,1", "gsb"], R4: ["kkk", "1,-1,1", "gsb"] };
  const info = []; let ok = true;
  for (const [id, items] of Object.entries(R)) {
    const sides = K.sidesFromTerm(items), ps = K.pathways(sides, 2), p = ps[0];
    const good = ps.length === 1 && key(sides) === want[id][0] && p.ks === want[id][1] && p.process === want[id][2] && p.sign === 1 && K.pathName(p).startsWith(id.replace("R", "R").replace(/\d/, d => "₀₁₂₃₄"[d]));
    ok = ok && good;
    info.push(`${id} ${key(sides)} ${K.ksText(p.ks)} ${p.process} ${p.states.map(K.stateLabel).join("")}`);
    // the page writes the same term in Mukamel's form
    ok = ok && JSON.stringify(K.writeTerm(sides, "standard")) === JSON.stringify(items);
  }
  check("2 Mukamel's R₁–R₄", ok, info.join("; ") + "; all +, written back in the same form");
}

// 3. two levels: of the 8 commutator terms exactly R₁–R₄ have a diagram with the signal on the ket; the other 4 are their
//    mirror images (ket and bra swapped), the complex conjugates
{
  const t3 = expand(3).map(t => K.sidesFromTerm(t.items)), withD = t3.filter(s => K.pathways(s, 2).length), without = t3.filter(s => !K.pathways(s, 2).length);
  const a = withD.map(key).sort().join(","), b = without.map(s => key(flipSides(s))).sort().join(",");
  check("3 two levels: 4 diagrams and 4 mirror images", withD.length === 4 && a === "bbk,bkb,kbb,kkk" && a === b, `with a diagram: ${a}; the others flipped: ${b}`);
}

// 4. three levels: 8 diagrams. Rephasing and non-rephasing have 3 each (bleach, stimulated emission, excited-state absorption,
//    the last negative); the double-quantum signal k₁ + k₂ − k₃ has 2 of opposite sign
{
  const all = expand(3).flatMap(t => K.pathways(K.sidesFromTerm(t.items), 3));
  const by = ks => all.filter(p => p.ks === ks).map(p => `${p.process}${p.sign > 0 ? "+" : "−"}`).sort().join(" ");
  const r = by("-1,1,1"), nr = by("1,-1,1"), dq = by("1,1,-1");
  check("4 three levels: 8 diagrams", all.length === 8 && r === "esa− gsb+ se+" && nr === "esa− gsb+ se+" && dq === "dqc+ dqc−",
    `rephasing: ${r}; non-rephasing: ${nr}; double quantum: ${dq}`);
}

// 5. linear response: ⟨μ(t₁) μ(0) ρ⟩ has one diagram, ket, +k₁, |e⟩⟨g|; its partner ⟨μ(t₁) ρ μ(0)⟩ is the mirror image
{
  const a = K.pathways(K.sidesFromTerm([1, 0, "rho"]), 2), b = K.pathways(K.sidesFromTerm([1, "rho", 0]), 2);
  check("5 linear response", a.length === 1 && a[0].ks === "1" && K.stateLabel(a[0].states[0]) === "|e⟩⟨g|" && a[0].sign === 1 && b.length === 0 && K.ksText("1") === "k₁",
    `⟨μ(t₁) μ(0) ρ(−∞)⟩: ${K.stateLabel(a[0].states[0])} then ${K.stateLabel(a[0].states[1])}, k_s = ${K.ksText(a[0].ks)}; the bra term has no diagram of its own`);
}

// 6. writing and reading terms: both forms of all 8 side patterns read back; a term that is not time-ordered is refused
{
  let ok = true;
  for (let mm = 0; mm < 8; mm++) {
    const sides = [0, 1, 2].map(k => (mm >> k) & 1 ? "bra" : "ket");
    for (const f of ["direct", "standard"]) ok = ok && key(K.sidesFromTerm(K.writeTerm(sides, f)) || []) === key(sides);
  }
  const refused = [[3, 0, 1, "rho", 2], [3, 2, "rho", 1, 0], [3, 1, "rho", 2, 0]].map(t => K.sidesFromTerm(t));
  const mixed = K.sidesFromTerm([2, 3, 1, "rho", 0]);   // R₂ rotated part way round the trace is still R₂
  check("6 terms written and read back", ok && refused.every(x => x === null) && key(mixed) === "bkb", `16 terms round trip; 3 terms out of time order refused; ⟨μ(t₁+t₂) μ(t₁+t₂+t₃) μ(t₁) ρ μ(0)⟩ read as ${key(mixed)} (R₂); R₂ with ρ in the middle: ${K.writeTerm(["bra", "ket", "bra"], "direct").map(x => x === "rho" ? "ρ" : K.opLabel(3, x)).join(" ")}`);
}

// 7. the checker: every term's right answer passes; each single mistake fails and is flagged; both diagrams of the
//    ambiguous three-level ket-ket-ket term are accepted
{
  let ok = true; const info = [];
  for (const t of K.TERMS) for (const form of ["direct", "standard"]) {
    const pz = K.makePuzzle(t.id, form);
    for (const p of K.pathways(pz.sides, pz.nLev)) {
      const right = K.answerFor(p), r = K.checkAnswer(pz, right);
      if (!r.ok || r.msgs.length) { ok = false; info.push(`${t.id} ${form} right answer refused`); }
      const n = pz.order, muts = [
        ["side", a => { a.sides[0] = a.sides[0] === "ket" ? "bra" : "ket"; }, r => !r.items.side[0]],
        ["arrow", a => { a.arrows[0] = a.arrows[0] === "in" ? "out" : "in"; }, r => !r.items.arrow[0]],
        ["signal", a => { a.arrows[n] = "in"; }, r => !r.items.arrow[n]],
        ["state", a => { a.states[0] = [a.states[0][1], a.states[0][0]]; }, r => !r.items.state[0]],
        ["sign", a => { a.sign = -a.sign; }, r => !r.items.sign],
        ["ks", a => { a.ks = a.ks === "1,-1,1" || a.ks === "1" ? (n === 1 ? "-1" : "-1,1,1") : (n === 1 ? "1" : "1,-1,1"); }, r => !r.items.ks],
        ["empty", a => { a.states[1] = null; }, r => r.msgs.some(m => m.startsWith("Fill"))],
      ];
      if (n === 3) muts.push(["process", a => { a.process = a.process === "gsb" ? "se" : "gsb"; }, r => !r.items.process]);
      for (const [name, mut, flagged] of muts) {
        const a = JSON.parse(JSON.stringify(right)); mut(a);
        const r2 = K.checkAnswer(pz, a);
        if (r2.ok || !flagged(r2) || !r2.msgs.length) { ok = false; info.push(`${t.id} ${form} ${name} not caught`); }
      }
    }
  }
  const pz = K.makePuzzle("kkkf", "direct"), both = K.pathways(pz.sides, 3).map(p => K.checkAnswer(pz, K.answerFor(p)).ok);
  const blank = K.checkAnswer(K.makePuzzle("R2", "direct"), { sides: [null, null, null, null], arrows: [null, null, null, null], states: [null, null, null, null], sign: null, ks: null, process: null });
  check("7 checking answers", ok && both.length === 2 && both.every(Boolean) && !blank.ok && blank.msgs[0].startsWith("Place"),
    `${K.TERMS.length} terms × 2 forms: right answers pass, 7–8 kinds of single mistake are each caught with a message${info.length ? "; " + info.slice(0, 4).join("; ") : ""}; ket-ket-ket with |f⟩: both the bleach and the double-quantum diagram accepted; an empty answer asks to place the μ`);
}

// 8. a message names the right side for a misplaced operator, in both forms
{
  const pz = K.makePuzzle("R2", "direct"), a = K.answerFor(K.pathways(pz.sides, 2)[0]); a.sides[2] = "ket";
  const ps = K.makePuzzle("R2", "standard"), r1 = K.checkAnswer(pz, a), r2 = K.checkAnswer(ps, a);
  check("8 messages", r1.msgs[0] === "μ(t₁+t₂) stands right of ρ, so it acts on the bra." && r2.msgs[0].includes("in front of the signal operator"), `“${r1.msgs[0]}” / “${r2.msgs[0]}”`);
}

// 9. levels and states: every level's terms exist, the page's level menu matches, 4 states for two levels and 9 for three
{
  const opts = [...html.matchAll(/<option value="([a-z]+)">/g)].map(x => x[1]);
  const ok = opts.join() === Object.keys(K.LEVELS).join() && Object.values(K.LEVELS).every(L => L.terms.every(id => K.TERMS.some(t => t.id === id)))
    && K.allStates(2).length === 4 && K.allStates(3).length === 9;
  check("9 levels and states", ok, `levels ${opts.join(", ")}; ${K.allStates(2).map(K.stateLabel).join(" ")}`);
}

// 10. the page loads nothing from elsewhere
{
  const ext = [...html.matchAll(/<(script|link|img|iframe)\b[^>]*\s(src|href)="(https?:)?\/\/[^"]*"/g)].length + (html.match(/@import|fetch\(|XMLHttpRequest/g) || []).length;
  check("10 self-contained page", ext === 0, `${ext} external resources or network calls`);
}

console.log(fails ? `${fails} FAILED` : "all passed");
process.exit(fails ? 1 : 0);
