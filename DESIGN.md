# RuangTryout — Design Direction (antislop, 16 Dec 2026)

Direction: **ruang ujian di atas kertas**. A study room, not a SaaS landing page.
Every choice below exists for a reason (antislop R-31); techniques not listed
are not used as defaults.

## Palette (R-29: 2 core + 1 accent)
- Paper `#FAF7F0` — page background. Warm like exam paper, separates us from
  the blue-white SaaS default.
- Ink `#1C1B17` — text and dark sections. Near-black warm, not slate-navy.
- Accent deep blue `#1D4ED8` — kept from the existing identity (logo, links,
  primary actions). One accent only; amber survives solely as the functional
  "marked/ragu" exam state, red solely for destructive/finish actions.

## Typography (R-06)
- Headings: Georgia / "Times New Roman" serif — the typeface of printed exam
  papers and textbooks; instantly reads "belajar", not "startup".
- Body: system sans stack — fast on low-end phones, no webfont download.
- Labels are sentence case. Uppercase micro-labels with wide tracking were
  the loudest AI tell on the old site; removed as a system.

## Surface rules
- Flat: borders carry hierarchy, not shadows (R-12). No glass/blur (R-10),
  no gradients (R-01), no glow (R-13).
- Radius: 6px controls, 10px cards. Pills only where shape means something
  (avatar, progress track) (R-11).
- No decorative arrows on buttons (R-08), no capsule eyebrow badges (R-09),
  no emoji decoration (R-04). 🔒 stays: it marks locked Plus content.
- Motion: hover states and the exam timer only. No floating/pinging decor
  (R-19); reduced-motion respected.

## Accessibility floor (Hard Gate)
- Minimum text 11px; muted text at slate-500 equivalent or darker (R-25).
- Visible `:focus-visible` outline everywhere (R-32).
- Every page one `<h1>`, landmarks, `lang="id"` (R-39).
- Images carry width/height (R-40).

## Content honesty (already true, keep it)
- Real Firestore stats only, social proof hidden until 20 participants,
  no testimonials, no invented claims (R-17/R-18/R-36).
