# Folded 4f spectral filter

`index.html` is a single-page web app for a folded 4f spectral filter: grating → lens → flat mirror with a slit →
back through the lens → grating, used to cut a narrowband pulse (a Raman pump for FSRS, for example) out of a
femtosecond pulse. It shows what happens when the grating–lens distance *s* and the lens–mirror distance *m* are moved
off the focal length *f*: the beam path, the spots of each colour on the slit, the passband, the GDD, the spatial and
angular chirp, and whether the output is still collimated. The lens can be spherical or cylindrical. The model is
paraxial ray matrices with Gaussian beams in the dispersion plane, and Treynor's grating-pair dispersion.

**Live page:** https://handbook.koemel.net/4f-filter/index.html

**Inputs:** centre wavelength λ₀ (nm), input bandwidth (FWHM, nm), groove density (lines/mm), angle of incidence θᵢ
(deg, with a Littrow button), input beam diameter (1/e², mm), focal length *f* (mm), slit width (µm, or no slit),
Δ*s* = *s* − *f* and Δ*m* = *m* − *f* (mm), lens type (cylindrical or spherical), rotation φ of the focus line against
the slit (deg), vertical mirror tilt α (mrad), pulse energy (µJ, only for the fluence), and Δλ between two nearby
colours (nm). Seven examples (aligned; mirror 5 mm too far; grating 10 mm too far; no slit with the grating 10 mm close;
a 400 nm pump on 2400 lines/mm; a cylindrical lens rotated 0.5°; a spherical lens) and a button that sets *s* = *m* = *f*.
Everything recalculates as you type or drag.

**Output:**

- **Beam path, top view:** the 4f unfolded through the mirror, with the centre and 1/e² edge rays of λ₀, the centre rays
  of the band edges (stopped by the slit where they miss it), the focal planes and the output beam with each colour's
  grating angle taken off again. Parallel lines at the output mean collimated; offset colours mean spatial chirp.
- **Side view:** the vertical plane, collimated for a cylindrical lens, focused for a spherical one, with the return
  beam from the mirror tilt α.
- **At the mirror:** the profiles across the slit of λ₀ and six nearby colours, with the slit jaws and the λ₀ spot for
  a mirror at *f*; and their 1/e² footprints (horizontal and vertical scales differ, so a small φ shows as a slant).
- **Spectrum:** input, slit transmission and output, with zoom to the passband.
- **Numbers:** grating angle and dispersion; spot sizes and Rayleigh range; peak fluence on the mirror for both lens
  types; slit-limited, spot-limited and actual passband, output bandwidth and energy passed (nm and cm⁻¹);
  transform-limited and chirped duration, GDD, spatial and angular chirp; the output beam horizontally and vertically;
  the return-beam offset and angle from α; the delay change from Δ*m*.
- **How much each distance matters:** passband and spot-limited bandwidth against Δ*m*, with ±*z*<sub>R</sub> shaded; GDD
  against Δ*s*.
- **Two nearby colours:** a ray trace of two colours from the top, centre and bottom of the beam on the grating
  (colour angles stretched so the foci separate), with a paragraph on why the beam's width on the grating is what the
  lens focuses and a table for half, the same and double the beam diameter; intensity maps of the two colours along
  the whole path and near the focus; their cross-sections at the grating, the lens, halfway, the focus and the mirror;
  and their overlap along the path.
- The equations at the bottom of the page, and its limits.

## Model

- **Grating:** sin θᵢ + sin θ<sub>d</sub> = λ/*d* (first order), β = 1/(*d* cos θ<sub>d</sub>); the beam leaving it is
  *w*<sub>g</sub> = (*D*/2) cos θ<sub>d</sub>/cos θᵢ wide in the dispersion plane.
- **Ray matrices:** to the mirror *P*(*m*) *L*(*f*) *P*(*s*); round trip *P*(*s*) *L*(*f*) *P*(2*m*) *L*(*f*) *P*(*s*), which is
  [−1 0; 0 −1] for *s* = *m* = *f*. In general *B* = −2Δ*s* + 2Δ*m*Δ*s*²/*f*², *C* = 2Δ*m*/*f*², *A* = *D* = −1 + 2Δ*m*Δ*s*/*f*².
  Each colour lands on the mirror at *x* = (*s* + *m* − *sm*/*f*) Δθ, which is *f*Δθ for any *m* when *s* = *f*.
- **Spots:** Gaussian *q* propagated through the same matrices; *w*<sub>0</sub> ≈ λ*f*/(π*w*<sub>g</sub>),
  *z*<sub>R</sub> = π*w*<sub>0</sub>²/λ. A cylindrical lens has no power vertically (*P*(*s* + *m*)). A focus line rotated by φ
  is seen by the slit as *w*<sub>eff</sub> = √(*w*<sub>x</sub>² cos² φ + *w*<sub>y</sub>² sin² φ).
- **Slit:** the power of each colour's Gaussian spot that falls inside it.
- **Dispersion:** GDD = (ω₀/*c*) *M*<sub>12</sub> (dθ/dω)², which for Δ*m* = 0 is Treynor's grating pair with an effective
  separation 2Δ*s* (Martinez). The glass of the lens is not included.
- **Output:** spatial chirp *M*<sub>12</sub> β cos θᵢ/cos θ<sub>d</sub>; angular chirp (1 + *M*<sub>22</sub>) β cos θ<sub>d</sub>/cos θᵢ;
  rays meet at −*M*<sub>11</sub>/*M*<sub>21</sub> ≈ *f*²/(2Δ*m*); delay 2Δ*m*/*c*. The pulse is the FFT of √(*S*·*T*) with the GDD phase.
- **Fluence:** *E*/(2π√det Σ), with Σ the rotated spot's covariance plus the spread of the spectrum along *x*.

Not included: lens aberrations and chromatic focal shift, diffraction at the slit edges and coupling back into the
input mode, the shift of the colours that a rotated cylinder also causes, and conical diffraction from the mirror tilt
(of order (2α)²).

## Use

Open `index.html` in a browser. It needs no server, no build step and no network.

## Files

| path | what |
|---|---|
| `index.html` | the app: markup, the core (`<script id="core">`: grating equation, ray matrices, Gaussian *q* propagation, slit transmission, rotated-spot width and fluence, FFT and pulse duration, the model, the sweeps, two colours along the path, focus against beam size), the UI and the equations |
| `tests/validate.mjs` | checks the core inside `index.html` |

## Tests

```
node tests/validate.mjs     # under 1 s
```

- **Grating and matrices:** Littrow gives θ<sub>d</sub> = θᵢ to 10⁻¹⁰; *s* = *m* = *f* gives [−1 0; 0 −1] exactly; the round
  trip equals the closed form above to 6×10⁻¹⁴ for four (Δ*s*, Δ*m*) pairs; for *s* = *f* the colours land at *f*Δθ for
  *m* = 250, 300 and 350 mm.
- **GDD:** −31 556.3 fs² for Δ*s* = +10 mm (800 nm, 1200 lines/mm, θᵢ 33°), equal to a numerical derivative of
  Treynor's grating-pair group delay with slant separation 2Δ*s* to 10⁻⁴; +31 556.3 fs² for Δ*s* = −10 mm (a stretcher);
  0 for Δ*m* alone.
- **Gaussian focus:** the waist is at *f* behind the lens and *w*<sub>0</sub> = λ*f*/(π*w*<sub>g</sub>) = 28.173 µm to
  10⁻⁶; one *z*<sub>R</sub> past the focus the spot is √2 larger (1.414214). Doubling the beam halves *w*<sub>0</sub> and quarters
  *z*<sub>R</sub>.
- **Slit:** ∫*T* d*x* equals the slit width to 10⁻⁵; the FWHM tends to the slit width for a point spot and to
  *w*√(2 ln 2) for a narrow slit (to 10⁻³); the passband from the exact Δθ(λ) agrees with the linear estimate
  (0.2520 against 0.2527 nm).
- **Pulse:** a Gaussian spectrum gives a time-bandwidth product of 0.4412; with 5000 fs² its duration is 174.8 fs
  against 174.7 fs from the closed form.
- **Output and no slit:** Δ*m* = 2 mm gives a focus at *f*²/(2Δ*m*) = 22.5 m; with no slit 99.96 % of the energy passes and
  the output bandwidth equals the input.
- **Cylindrical lens:** the vertical radius on the mirror is *D*/2 with free-space diffraction (2.500747 mm), the spherical
  one λ*f*/(π*D*/2) = 30.558 µm; the projected width of a spot rotated 0.5° equals a 2-D numerical moment (37.093 µm);
  the peak fluence equals a numerical sum over colours to 10⁻⁴; a tilt α of 2 mrad gives 1.2 mm and no angle for a
  spherical lens (cat's eye) and 2.4 mm at 4 mrad for a cylindrical one; with Δ*m* = 5 mm the cylindrical output
  focuses at 9 m horizontally and stays collimated vertically.
- **Two colours:** for *s* = *f* their separation is the same everywhere after the lens (59.363 µm for 0.15 nm), the width at
  the focus is *w*<sub>0</sub>, the overlap equals a numerical overlap integral to 10⁻⁶, and at the grating it is 1.

Checked in headless Chromium at 1280 × 900 and 390 × 844, outside the tests: no console errors and no sideways
scrolling, every example and both lens types run, the spectrum zooms, and an impossible grating setting gives a message.
