# BIG5 Demographic Priors

Source: OpenPsychometrics BIG5 dataset (2012)
URL: https://openpsychometrics.org/_rawdata/BIG5.zip
Total responses: 19,719

Scoring
- 50-item IPIP Big Five, Likert 1-5 (0 = missing, excluded).
- Reverse-coded negative items:
  - E: E2, E4, E6, E8, E10
  - N: N2, N4
  - A: A1, A3, A5, A7
  - C: C2, C4, C6, C8
  - O: O2, O4, O6
- Trait score = mean of 10 items after reversing.
- Normalized to 0-1 as (mean - 1) / 4.

Demographic filters
- Derived from country ISO code + age band in the dataset.
- Only segments with usable sample sizes are included in the app.
