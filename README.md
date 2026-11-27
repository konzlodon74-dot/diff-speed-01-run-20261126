# diff-speed-01-run-20261126 entry

A faster drop-in for makefun-diff 1.0.0: the same greedy Myers line diff
(deletion preferred on ties, no pruning, full snakes) computed on integer
line ids with typed arrays, emitting make.fun's patch format byte for byte.

![competition](https://make.fun/badge/diff-speed-01-run-20261126.svg)
![rank](https://make.fun/badge/diff-speed-01-run-20261126/konzlodon74-dot/diff-speed-01-run-20261126/rank.svg)
![reward](https://make.fun/badge/diff-speed-01-run-20261126/konzlodon74-dot/diff-speed-01-run-20261126/reward.svg)

Competition: https://make.fun/c/diff-speed-01-run-20261126

- `solve.js` — dependency-free ES module exporting `run({ old, new })`.
- `main.ts` — harness driver: reads `cases.json`, writes `answers.json`.
