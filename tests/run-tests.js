/**
 * run-tests.js — correctness tests for Merge Sort and Quick Sort.
 * Run:  node tests/run-tests.js
 */
"use strict";
const A = require("../js/algorithms.js");
const D = require("../js/data.js");

let passed = 0;
let failed = 0;
const report = [];

function keysOf(list, key) { return list.map(function (r) { return r[key]; }); }
function same(a, b) { return a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }

/** Reference answer: JavaScript's built-in (stable) sort. */
function reference(list, key, order) {
  return list.slice().sort(A.makeComparator(key, order));
}

function check(name, input, key, order, expectedKeys) {
  const cmp = A.makeComparator(key, order);
  const expected = expectedKeys || keysOf(reference(input, key, order), key);
  const results = {};
  [["Merge", function () { return A.mergeSort(input, cmp); }],
   ["Quick (median-3)", function () { return A.quickSort(input, cmp, { pivot: "median3" }); }],
   ["Quick (first)", function () { return A.quickSort(input, cmp, { pivot: "first" }); }]].forEach(function (pair) {
    const out = pair[1]();
    const ok = same(keysOf(out.sorted, key), expected) && A.isSorted(out.sorted, cmp) && A.isPermutation(input, out.sorted);
    results[pair[0]] = { ok: ok, stable: A.isStable(out.sorted, cmp), stats: out.stats };
    if (ok) passed++; else failed++;
  });
  report.push({ name: name, n: input.length, key: key, order: order, results: results });
  return results;
}

/* ---- Test 1: the 8-student sample, CGPA descending (hand-checked expected output) ---- */
const sample = D.sample();
check("T1 Sample of 8, CGPA desc", sample, "cgpa", "desc", [3.95, 3.80, 3.45, 3.45, 3.10, 3.10, 2.90, 2.55]);
check("T1b Sample of 8, Name asc", sample, "name", "asc",
  ["Ali Raza", "Ayesha Khan", "Bilal Ahmed", "Fatima Malik", "Hamza Sheikh", "Maryam Iqbal", "Usman Qureshi", "Zainab Hussain"]);
check("T1c Sample of 8, Roll no. asc", sample, "id", "asc",
  [230101, 230103, 230105, 230107, 230109, 230112, 230115, 230118]);

/* ---- Test 2: edge cases ---- */
check("T2a Empty list", [], "cgpa", "asc");
check("T2b Single record", D.generate(1, "random", 1), "cgpa", "asc");
check("T2c Two records, reversed", D.generate(2, "reverse", 1, "marks"), "marks", "asc");
const allEqual = D.tag(D.generate(50, "random", 3).map(function (r) { r.cgpa = 3.0; return r; }));
check("T2d 50 records, all same CGPA", allEqual, "cgpa", "desc");
check("T2e 1,000 already sorted (marks asc)", D.generate(1000, "sorted", 5, "marks"), "marks", "asc");
check("T2f 1,000 reverse sorted (marks asc)", D.generate(1000, "reverse", 5, "marks"), "marks", "asc");

/* ---- Test 3: many duplicates, stability ---- */
const dup = D.generate(2000, "fewUnique", 11);
check("T3 2,000 records, 6 departments (stability)", dup, "department", "asc");

/* ---- Test 4: 10,000 random records, every key, both orders ---- */
const big = D.generate(10000, "random", 2026);
["id", "name", "department", "cgpa", "marks"].forEach(function (k) {
  ["asc", "desc"].forEach(function (o) { check("T4 10,000 random by " + k + " " + o, big, k, o); });
});

/* ---- Test 5: randomized fuzz — 300 lists of random size 0..300 ---- */
let fuzzOk = 0;
for (let t = 0; t < 300; t++) {
  const n = Math.floor(Math.random() * 301);
  const pats = ["random", "sorted", "reverse", "nearly", "fewUnique"];
  const list = D.generate(n, pats[t % 5], t, "cgpa");
  const keys = ["cgpa", "marks", "name", "id"];
  const key = keys[t % 4];
  const order = t % 2 ? "asc" : "desc";
  const before = failed;
  check("fuzz", list, key, order);
  report.pop();
  if (failed === before) fuzzOk++;
}
report.push({ name: "T5 Fuzz: 300 random lists (n = 0..300)", fuzz: fuzzOk + "/300 lists sorted correctly by all three variants" });

/* ---- print ---- */
console.log("\nSTUDENT RECORD SORTER — CORRECTNESS TESTS\n");
report.forEach(function (r) {
  if (r.fuzz) { console.log(r.name + "\n   " + r.fuzz); return; }
  console.log(r.name + "  (n=" + r.n + ", key=" + r.key + ", " + r.order + ")");
  Object.keys(r.results).forEach(function (k) {
    const x = r.results[k];
    console.log("   " + (x.ok ? "PASS" : "FAIL") + "  " + k.padEnd(17) +
      " comparisons=" + String(x.stats.comparisons).padStart(9) +
      "  depth=" + String(x.stats.maxDepth).padStart(4) +
      "  stable=" + (x.stable ? "yes" : "no"));
  });
});
console.log("\nTotal: " + passed + " passed, " + failed + " failed\n");
process.exit(failed ? 1 : 0);
