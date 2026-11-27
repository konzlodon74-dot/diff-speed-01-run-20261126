# diff-speed-01-run-20261126 entry

A faster drop-in for makefun-diff 1.0.0: the same greedy Myers line diff
(deletion preferred on ties, no pruning, full snakes) computed on integer
line ids with typed arrays, emitting make.fun's patch format byte for byte.

[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/konzlodon74-dot/diff-speed-01-run-20261126/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/konzlodon74-dot/diff-speed-01-run-20261126/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

Competition: https://make.fun/bounty/diff-speed-01-run-20261126

- `solve.js` — dependency-free ES module exporting `run({ old, new })`.
- `main.ts` — harness driver: reads `cases.json`, writes `answers.json`.
