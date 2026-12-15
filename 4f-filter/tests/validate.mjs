// Checks the numerical core embedded in index.html (<script id="core">) against closed forms and independent calculations.
//   node tests/validate.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const m = html.match(/<script id="core">([\s\S]*?)<\/script>/);
if (!m) throw new Error("index.html has no <script id=\"core\">");
const names = ["model", "thetaD", "toMirror", "roundTrip", "qprop", "beamRadius", "slitT", "slitFwhmX", "pulseFwhm", "erf", "projW", "peakFluence", "pairAlong", "focusFor", "linspace", "trapz", "C_NM_FS"];
const core = new Function(m[1] + `\nreturn {${names.join(",")}};`)();

let fails = 0;
const check = (name, ok, info) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? "  " + info : ""}`); if (!ok) fails++; };
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);
const base = { lam0: 800, dlam: 12, lines: 1200, thi: 33, D: 5, f: 300, slit: 100, ds: 0, dm: 0, slitOn: true };

// 1. grating equation: Littrow incidence gives θd = θi
{
  const thi = Math.asin(800e-6 * 1200 / 2) * 180 / Math.PI, thd = core.thetaD(800, 1200, thi) * 180 / Math.PI;
  check("1 Littrow: θd = θi", Math.abs(thd - thi) < 1e-10, `θi ${thi.toFixed(6)}°, θd ${thd.toFixed(6)}°`);
}

// 2. aligned 4f round trip is −identity
{
  const M = core.roundTrip(300, 300, 300), err = Math.max(Math.abs(M[0] + 1), Math.abs(M[1]), Math.abs(M[2]), Math.abs(M[3] + 1));
  check("2 s = m = f: round trip = [−1 0; 0 −1]", err < 1e-12, `max error ${err.toExponential(1)}`);
}

// 3. round-trip matrix against the closed form with both distances off
{
  let worst = 0;
  for (const [f, a, d] of [[300, 10, 0], [300, 0, 5], [300, 7, -3], [100, -20, 12]]) {
    const M = core.roundTrip(f, f + a, f + d), ex = [-1 + 2 * d * a / f ** 2, -2 * a + 2 * d * a * a / f ** 2, 2 * d / f ** 2, -1 + 2 * d * a / f ** 2];
    for (let i = 0; i < 4; i++) worst = Math.max(worst, Math.abs(M[i] - ex[i]));
  }
  check("3 round trip = closed form (B = −2Δs + 2ΔmΔs²/f², C = 2Δm/f²)", worst < 1e-10, `max |diff| ${worst.toExponential(1)}`);
}

// 4. chief-ray position at the mirror does not depend on m when s = f
{
  const B = [250, 300, 350].map(mm => core.toMirror(300, 300, mm)[1]);
  check("4 s = f: chief-ray position f·Δθ for any m", B.every(v => Math.abs(v - 300) < 1e-9), B.map(v => v.toFixed(9)).join(", "));
}

// 5. GDD from the model against a numerical derivative of Treynor's group delay for a grating pair of slant separation 2Δs
{
  const ds = 10, r = core.model({ ...base, ds, slitOn: false });
  const thi = base.thi * Math.PI / 180, G = 2 * ds * Math.cos(r.thd), c = core.C_NM_FS * 1e-6; // mm/fs
  const tau = lam => { const t = core.thetaD(lam, base.lines, base.thi); return G * (1 + Math.cos(thi - t)) / (c * Math.cos(t)); };
  const h = 1e-4, w = lam => 2 * Math.PI * core.C_NM_FS / lam;
  const dtdw = (tau(800 + h) - tau(800 - h)) / (w(800 + h) - w(800 - h));
  check("5 GDD (Δs = +10 mm) = Treynor pair, b = 2Δs", rel(r.gdd, dtdw) < 1e-4, `model ${r.gdd.toFixed(1)} fs², Treynor ${dtdw.toFixed(1)} fs²`);
  const st = core.model({ ...base, ds: -10, slitOn: false }).gdd;
  check("5b grating inside f gives positive GDD (stretcher)", st > 0 && rel(st, -r.gdd) < 1e-9, `${st.toFixed(1)} fs²`);
  const g2 = core.model({ ...base, dm: 5, slitOn: false }).gdd;
  check("5c Δm alone gives zero GDD", Math.abs(g2) < 1e-9, `${g2} fs²`);
}

// 6. Gaussian focus: waist at f behind the lens when s = f, radius λf/(π w_g)
{
  const r = core.model(base), w0 = 800e-6 * 300 / (Math.PI * r.wg);
  check("6 waist at f, w₀ = λf/(π w_g)", Math.abs(r.zWaist - 300) < 1e-9 && rel(r.w0, w0) < 1e-6, `waist at ${r.zWaist.toFixed(6)} mm, w₀ ${(r.w0 * 1e3).toFixed(4)} µm vs ${(w0 * 1e3).toFixed(4)} µm`);
  const r2 = core.model({ ...base, dm: r.zR });
  check("6b spot grows by √2 one Rayleigh range past the focus", rel(r2.wM, Math.SQRT2 * r.w0) < 1e-4, `${(r2.wM / r.w0).toFixed(6)}`);
}

// 7. slit transmission: area = slit width; FWHM → a when the spot is tiny
{
  const a = 0.1, w = 0.02, x = core.linspace(-1, 1, 20001), area = core.trapz(x, x.map(v => core.slitT(v, a, w)));
  check("7 ∫T dx = a", rel(area, a) < 1e-5, `${area.toFixed(7)} mm`);
  const fw = core.slitFwhmX(a, 1e-5);
  check("7b FWHM → a for a point spot", rel(fw, a) < 1e-3, `${fw.toFixed(6)} mm`);
  const wide = core.slitFwhmX(1e-6, 0.05), g = 0.05 * Math.sqrt(2 * Math.LN2);
  check("7c FWHM → spot FWHM w√(2 ln 2) for a narrow slit", rel(wide, g) < 1e-3, `${wide.toFixed(6)} vs ${g.toFixed(6)} mm`);
}

// 8. passband: grid FWHM of T matches the linearised slit FWHM
{
  const r = core.model(base);
  let mx = 0; for (const v of r.tr) mx = Math.max(mx, v);
  let i = 0; while (r.tr[i] < mx / 2) i++; let j = r.tr.length - 1; while (r.tr[j] < mx / 2) j--;
  const grid = r.l[j] - r.l[i];
  check("8 passband from the exact Δθ(λ) grid = linear estimate", rel(grid, r.passNm) < 0.02, `${grid.toFixed(4)} vs ${r.passNm.toFixed(4)} nm`);
}

// 9. pulse: Gaussian spectrum gives time-bandwidth product 0.441
{
  const lam0 = 800, dl = 10, S = l => Math.exp(-4 * Math.LN2 * ((l - lam0) / dl) ** 2);
  const dnu = core.C_NM_FS * dl / lam0 ** 2, p = core.pulseFwhm(S, lam0, dnu, 0), tbp = p.tau * dnu;
  check("9 Gaussian TBP ≈ 0.441", Math.abs(tbp - 0.4413) < 0.005, `${tbp.toFixed(4)} (τ ${p.tau.toFixed(2)} fs)`);
  // chirped Gaussian: τ = τ0 √(1 + (4 ln2 GDD/τ0²)²); small error from the wavelength-Gaussian not being exactly Gaussian in ν
  const gdd = 5000, t0 = p.tau, ex = t0 * Math.sqrt(1 + (4 * Math.LN2 * gdd / t0 ** 2) ** 2), pc = core.pulseFwhm(S, lam0, dnu, gdd);
  check("9b chirped Gaussian duration", rel(pc.tau, ex) < 0.02, `${pc.tau.toFixed(1)} vs ${ex.toFixed(1)} fs`);
}

// 10. output convergence ≈ f²/(2Δm)
{
  const r = core.model({ ...base, dm: 2 }), ex = 300 ** 2 / 4;
  check("10 output rays meet at f²/(2Δm)", rel(r.zMeet, ex) < 1e-9 && r.zMeet > 0, `${r.zMeet.toFixed(3)} mm vs ${ex} mm`);
}

// 11. no slit: everything passes
{
  const r = core.model({ ...base, slitOn: false });
  check("11 no slit: energy 100 %, output FWHM = input", Math.abs(r.energy - 1) < 1e-3 && rel(r.outNm, 12) < 1e-3, `${(100 * r.energy).toFixed(3)} %, ${r.outNm.toFixed(4)} nm`);
}

// 12. cylindrical lens: vertical radius on the mirror stays D/2; spherical focuses to λf/(π D/2)
{
  const c = core.model({ ...base, lens: "cyl" }), sph = core.model({ ...base, lens: "sph" }), wv = 800e-6 * 300 / (Math.PI * 2.5);
  const zr = Math.PI * 2.5 ** 2 / 800e-6, wd = 2.5 * Math.sqrt(1 + (600 / zr) ** 2); // collimated beam diffracting over s + m
  check("12 cylindrical: vertical radius = D/2 with free-space diffraction", rel(c.wyM, wd) < 1e-9, `${c.wyM.toFixed(6)} vs ${wd.toFixed(6)} mm`);
  check("12b spherical: vertical radius = λf/(π D/2)", rel(sph.wyM, wv) < 1e-6, `${(sph.wyM * 1e3).toFixed(4)} µm`);
  check("12c no rotation: same passband for both lenses", rel(c.passNm, sph.passNm) < 1e-12, `${c.passNm.toFixed(5)} nm`);
}

// 13. projected width of a rotated elliptical Gaussian against a numerical marginal
{
  const wu = 0.03, wv = 2.5, phi = 0.5 * Math.PI / 180, c = Math.cos(phi), s = Math.sin(phi);
  // second moment along x of I ∝ exp(−2u²/wu² − 2v²/wv²), u = x c + y s, v = −x s + y c
  let m0 = 0, m2 = 0; const n = 1500, X = 0.2, Y = 8;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = -X + 2 * X * i / (n - 1), y = -Y + 2 * Y * j / (n - 1), u = x * c + y * s, v = -x * s + y * c, I = Math.exp(-2 * u * u / (wu * wu) - 2 * v * v / (wv * wv));
    m0 += I; m2 += I * x * x;
  }
  const wnum = 2 * Math.sqrt(m2 / m0), w = core.projW(wu, wv, phi);
  check("13 projected width w_eff = numerical 2σ", rel(w, wnum) < 2e-3, `${(w * 1e3).toFixed(3)} vs ${(wnum * 1e3).toFixed(3)} µm`);
}

// 14. peak fluence against numerical sum of spots over the spectrum
{
  const wu = 0.03, wv = 2.5, phi = 0.3 * Math.PI / 180, sigS = 0.4, E = 100; // µJ
  const c = Math.cos(phi), s = Math.sin(phi);
  // fluence at origin = ∫ g(x0) spot(0 − x0, 0) dx0, spot normalised to 1 µJ per (2π σu σv)
  let F = 0; const n = 40001, X = 3;
  for (let i = 0; i < n; i++) {
    const x0 = -X + 2 * X * i / (n - 1), g = Math.exp(-x0 * x0 / (2 * sigS * sigS)) / (Math.sqrt(2 * Math.PI) * sigS);
    const u = -x0 * c, v = x0 * s, spot = Math.exp(-2 * u * u / (wu * wu) - 2 * v * v / (wv * wv)) / (2 * Math.PI * (wu / 2) * (wv / 2));
    F += g * spot * (2 * X / (n - 1));
  }
  const Fnum = E * 1e-6 * F / 1e-2, Fc = core.peakFluence(E, wu, wv, phi, sigS);
  check("14 peak fluence = numerical sum over colours", rel(Fc, Fnum) < 1e-4, `${(Fc * 1e3).toFixed(4)} vs ${(Fnum * 1e3).toFixed(4)} mJ/cm²`);
}

// 15. vertical mirror tilt
{
  const sph = core.model({ ...base, lens: "sph", tilt: 2 }), cyl = core.model({ ...base, lens: "cyl", tilt: 2 });
  check("15 spherical: offset 2αf, parallel (cat's eye)", rel(sph.tiltOff, 2 * 2e-3 * 300) < 1e-12 && Math.abs(sph.tiltAng) < 1e-15, `${sph.tiltOff.toFixed(4)} mm, ${sph.tiltAng}`);
  check("15b cylindrical: offset 2α(s+m), angle 2α", rel(cyl.tiltOff, 2 * 2e-3 * 600) < 1e-12 && rel(cyl.tiltAng, 4e-3) < 1e-12, `${cyl.tiltOff.toFixed(4)} mm, ${(cyl.tiltAng * 1e3).toFixed(3)} mrad`);
}

// 16. Δm with a cylindrical lens: astigmatic output
{
  const c = core.model({ ...base, lens: "cyl", dm: 5 });
  check("16 cylindrical, Δm = 5 mm: horizontal focus f²/2Δm, vertical collimated", rel(c.zMeet, 9000) < 1e-9 && !Number.isFinite(c.zMeetY), `${c.zMeet.toFixed(1)} mm, ${c.zMeetY}`);
}

// 17. two nearby colours: separation constant after the lens (s = f), width w0 at the focus, overlap = numerical overlap integral
{
  const r = core.model(base), dl = 0.15, a = core.pairAlong(r, 800, dl, 300.001), b = core.pairAlong(r, 800, dl, 450), c = core.pairAlong(r, 800, dl, 600);
  const d = x => Math.abs(x.x2 - x.x1);
  check("17 s = f: separation the same after the lens", rel(d(a), d(c)) < 1e-9 && rel(d(b), d(c)) < 1e-9, `${(d(a) * 1e3).toFixed(4)}, ${(d(b) * 1e3).toFixed(4)}, ${(d(c) * 1e3).toFixed(4)} µm`);
  check("17b width at the focus = w0", rel(c.w, r.w0) < 1e-9, `${(c.w * 1e3).toFixed(4)} µm`);
  const x = core.linspace(-0.3, 0.3, 60001), I1 = x.map(v => Math.exp(-2 * (v - c.x1) ** 2 / c.w ** 2)), I2 = x.map(v => Math.exp(-2 * (v - c.x2) ** 2 / c.w ** 2));
  const num = core.trapz(x, I1.map((v, i) => v * I2[i])) / Math.sqrt(core.trapz(x, I1.map(v => v * v)) * core.trapz(x, I2.map(v => v * v)));
  check("17c overlap = numerical overlap integral", Math.abs(num - c.overlap) < 1e-6, `${c.overlap.toFixed(6)} vs ${num.toFixed(6)}`);
  const g = core.pairAlong(r, 800, dl, 0);
  check("17d at the grating the two colours coincide (overlap 1)", g.overlap === 1, `${g.overlap}`);
}

// 18. focus against beam size: matches the model at the input diameter, w0 ∝ 1/D, z_R ∝ 1/D²
{
  const r = core.model(base), F1 = core.focusFor(base, 5), F2 = core.focusFor(base, 10);
  check("18 focusFor(D) = model", rel(F1.w0, r.w0) < 1e-12 && rel(F1.zR, r.zR) < 1e-12 && rel(F1.spotNm, r.spot0Nm) < 1e-9, `${(F1.w0 * 1e3).toFixed(4)} µm, ${F1.zR.toFixed(4)} mm`);
  check("18b doubling the beam halves w0 and quarters z_R", Math.abs(F1.w0 / F2.w0 - 2) < 1e-6 && Math.abs(F1.zR / F2.zR - 4) < 1e-5, `${(F1.w0 / F2.w0).toFixed(6)}, ${(F1.zR / F2.zR).toFixed(6)}`);
}

console.log(fails ? `${fails} FAILED` : "all passed");
process.exit(fails ? 1 : 0);
