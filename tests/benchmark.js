/**
 * benchmark.js — measures running time and operation counts.
 * Run:  node tests/benchmark.js            (writes results/benchmark.csv)
 */
"use strict";
const fs = require("fs");
const path = require("path");
const A = require("../js/algorithms.js");
const D = require("../js/data.js");

const SIZES = [1000, 5000, 10000, 20000, 50000, 100000];
const NAIVE_MAX = 20000; // first-element pivot is O(n^2) on sorted data; cap its size
const PATTERNS = ["random", "sorted", "reverse", "fewUnique"];
const cmp = A.makeComparator("cgpa", "asc");

function timeIt(fn) {
  fn();
  let runs = 0;
  const t0 = process.hrtime.bigint();
  let ms = 0;
  while (runs < 30 && (ms < 200 || runs < 3)) {
    fn(); runs++;
    ms = Number(process.hrtime.bigint() - t0) / 1e6;
  }
  return ms / runs;
}

const rows = ["pattern,n,algorithm,time_ms,comparisons,moves_or_swaps,max_depth"];
console.log("pattern     n        algorithm        time(ms)   comparisons   depth");
for (const p of PATTERNS) {
  for (const n of SIZES) {
    const data = D.generate(n, p, 7, "cgpa");
    const algos = [
      ["merge", function () { return A.mergeSort(data, cmp); }],
      ["quick_median3", function () { return A.quickSort(data, cmp, { pivot: "median3" }); }],
    ];
    if (n <= NAIVE_MAX) algos.push(["quick_first", function () { return A.quickSort(data, cmp, { pivot: "first" }); }]);
    for (const [name, fn] of algos) {
      const out = fn();
      if (!A.isSorted(out.sorted, cmp)) throw new Error(name + " failed on " + p + " n=" + n);
      const ms = timeIt(fn);
      const mv = name === "merge" ? out.stats.moves : out.stats.swaps;
      rows.push([p, n, name, ms.toFixed(3), out.stats.comparisons, mv, out.stats.maxDepth].join(","));
      console.log(p.padEnd(11) + String(n).padStart(7) + "  " + name.padEnd(15) + ms.toFixed(2).padStart(10) +
        String(out.stats.comparisons).padStart(14) + String(out.stats.maxDepth).padStart(8));
    }
  }
}
/* Worst case for the naive pivot: already-sorted UNIQUE keys (roll numbers) */
console.log("\nWorst case: already sorted by roll number (unique keys)");
const cmpId = A.makeComparator("id", "asc");
for (const n of [1000, 2000, 5000, 10000, 20000]) {
  const data = D.generate(n, "sorted", 7, "id");
  for (const [name, fn] of [
    ["merge", function () { return A.mergeSort(data, cmpId); }],
    ["quick_median3", function () { return A.quickSort(data, cmpId, { pivot: "median3" }); }],
    ["quick_first", function () { return A.quickSort(data, cmpId, { pivot: "first" }); }]]) {
    const out = fn();
    if (!A.isSorted(out.sorted, cmpId)) throw new Error("worst-case failure");
    const ms = timeIt(fn);
    const mv = name === "merge" ? out.stats.moves : out.stats.swaps;
    rows.push(["sortedUniqueId", n, name, ms.toFixed(3), out.stats.comparisons, mv, out.stats.maxDepth].join(","));
    console.log("sortedId   " + String(n).padStart(7) + "  " + name.padEnd(15) + ms.toFixed(2).padStart(10) +
      String(out.stats.comparisons).padStart(14) + String(out.stats.maxDepth).padStart(8));
  }
}

const outDir = path.join(__dirname, "..", "results");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "benchmark.csv"), rows.join("\n") + "\n");
console.log("\nSaved results/benchmark.csv");
