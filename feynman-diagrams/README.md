# Double-sided Feynman diagrams

`index.html` is a single-page practice game for double-sided Feynman diagrams in nonlinear spectroscopy. It shows a term of
the linear or third-order response function; you build its diagram by dragging each μ onto the ket or the bra, turning
the arrows, and dragging the density-matrix states into the gaps. Then you answer the sign, the signal direction and the
process. The page checks the diagram against the rules (notation after Hamm's lecture notes, "Mukamel for Dummies") and
says what is wrong and why.

**Live page:** https://handbook.koemel.net/feynman-diagrams/index.html

**Inputs:**

- **Level:**
  1. linear response, ⟨μ(t₁) μ(0) ρ(−∞)⟩;
  2. third order in a two-level system (Mukamel's R₁–R₄);
  3. third order in a three-level system, adding excited-state absorption and the double-quantum terms;
  4. the third-order terms written in Mukamel's form, with ρ last, so the cyclic trace has to be undone;
  5. everything mixed.

  Each level deals its terms in random order, each once, before repeating.
- **Diagram:** drag a μ from the term onto the ket or bra side (or tap it, then tap a side); it lands at its own time. Tap a placed arrow to turn it round, or drag it off the diagram to remove it. Drag a state onto a dashed box (or tap it, then tap a box); tap a filled box to empty it. With a keyboard, Enter selects a μ or a state, the left and right arrow keys put a selected μ on the ket or the bra, and Enter places a selected state on a box.
- **Questions:** the sign (+ or −), the signal direction (*k*<sub>s</sub> = −*k*₁ + *k*₂ + *k*₃, *k*₁ − *k*₂ + *k*₃ or *k*₁ + *k*₂ − *k*₃; +*k*₁ or −*k*₁ at first order), and the process (ground-state bleach, stimulated emission, excited-state absorption, double-quantum coherence).
- **Buttons:**
  - Check.
  - Clear.
  - Show the answer (not scored).
  - Next term.

**Output:**

- The diagram: a time axis, the ket and bra lines, an arrow for each interaction and a dashed arrow for the signal, and the density matrix between them. Wrong arrows and states get a red outline after a check.
- **Feedback after a check:** up to five reasons, for example "μ(t₁+t₂) stands right of ρ, so it acts on the bra" or "Before μ(t₁) the bra is ⟨g|; this pathway raises it to e, so the arrow points toward the bra line".
- **When right:** the name of the pathway (for example "R₂: rephasing stimulated emission"), the sign, *k*<sub>s</sub> and the states, and ±*k* labels on the arrows. If the same term has another diagram in that system, it is named too.
- **Score:** solved, solved at the first check, and the streak, kept in the browser.
- **Rules:**
  - the rules for drawing the diagrams;
  - the third-order response function as nested commutators;
  - a table of all eight diagrams, each with its term in Mukamel's form and with ρ in the middle, the sides, the signal and the sign;
  - the references.

## Model

- A term of order *n* has interactions at 0, *t*₁, *t*₁+*t*₂ and the signal at the end, and is read with the trace rotated so the signal operator comes first: ⟨μ(signal) ⋯ ρ(−∞) ⋯⟩. Operators left of ρ act on the ket, those right of it on the bra, the one nearest ρ first.
- **A diagram (Liouville pathway)** starts in |g⟩⟨g|. Every interaction raises ("toward the line") or lowers ("away from the line") one side by one level; μ connects g–e and e–f only. The signal lowers the ket and must leave a population.
- **Sign:** (−1)<sup>*n*</sup> for *n* interactions on the bra.
- **Signal direction:** an arrow pointing right carries +*k* and one pointing left −*k*; on the ket "toward the line" points right, on the bra it points left.
- **Process:**
  - ground-state bleach: |g⟩⟨g| during *t*₂;
  - stimulated emission: |e⟩⟨e| during *t*₂;
  - excited-state absorption: |e⟩⟨e| during *t*₂, then f;
  - double-quantum coherence: |f⟩⟨g| during *t*₂.
- **Checking:** the page enumerates every valid pathway for the term and compares the answer with the one it matches best. Any valid diagram is accepted; in a three-level system the all-ket term has two, a bleach and a double-quantum one.

References:
- P. Hamm, *Principles of Nonlinear Optical Spectroscopy: A Practical Approach, or: Mukamel for Dummies* (lecture notes, 2005).
- S. Mukamel, *Principles of Nonlinear Optical Spectroscopy* (Oxford, 1995).

Only time-ordered, non-overlapping pulses and the rotating-wave approximation are covered.

## Use

Open `index.html` in a browser. It needs no server, no build step and no network. To publish it, serve the repository
root from any static host, for example GitHub Pages with "Deploy from a branch" set to the repository root.

## Files

| path | what |
|---|---|
| `index.html` | the game: markup, the core (`<script id="core">`: writing and reading terms, the pathways and their sign, signal direction and process, the terms and levels, checking an answer with its messages), the UI with drag and drop, and the rules |
| `tests/validate.mjs` | checks the core inside `index.html` |

## Tests

```
node tests/validate.mjs     # under 1 s
```

- **Commutator expansion:** expanded here independently, it gives 2 terms at first order and 8 at third. Every term's sides read back from the written term, with the sign (−1)<sup>bra interactions</sup>.
- **Mukamel's R₁–R₄,** as printed with ρ last:

  | term | sides | signal | process |
  |---|---|---|---|
  | R₁ | ket, bra, bra | *k*₁ − *k*₂ + *k*₃ | stimulated emission |
  | R₂ | bra, ket, bra | −*k*₁ + *k*₂ + *k*₃ | stimulated emission |
  | R₃ | bra, bra, ket | −*k*₁ + *k*₂ + *k*₃ | ground-state bleach |
  | R₄ | ket, ket, ket | *k*₁ − *k*₂ + *k*₃ | ground-state bleach |

  All four are +, and the page writes each back in the same form.
- **Two levels:** exactly those four of the 8 terms have a diagram with the signal on the ket. The other four are their mirror images, ket and bra swapped.
- **Three levels:** 8 diagrams.
  - rephasing and non-rephasing each have bleach +, stimulated emission + and excited-state absorption −;
  - *k*₁ + *k*₂ − *k*₃ has two double-quantum diagrams of opposite sign.
- **Linear response:** ⟨μ(t₁) μ(0) ρ(−∞)⟩ gives |e⟩⟨g| then |g⟩⟨g| with *k*<sub>s</sub> = *k*₁; its bra partner has no diagram of its own.
- **Writing and reading terms:**
  - all 8 side patterns round trip in both forms;
  - three terms out of time order are refused;
  - R₂ rotated part way round the trace still reads as R₂.
- **Checking answers:** for all 12 terms in both forms, the right answer passes with no message. A wrong side, a wrong arrow, a wrong signal arrow, a wrong state, a missing state, a wrong sign, a wrong *k*<sub>s</sub> and (at third order) a wrong process are each caught and explained. Both diagrams of the three-level all-ket term are accepted, and an empty answer asks for the μ first.
- **Messages:** a misplaced μ is explained in both forms ("stands right of ρ" and "stands in front of the signal operator").
- **Page:** the level menu matches the levels in the core, there are 4 states for two levels and 9 for three, and the page loads nothing from elsewhere.

Checked in headless Chromium, outside the tests:
- at 1280 × 900, terms from every level were solved by dragging with the mouse, and a wrong answer gave its messages;
- on a phone (iPhone 13), a term was solved by taps alone;
- no console errors, and no sideways scrolling at 390 px.
