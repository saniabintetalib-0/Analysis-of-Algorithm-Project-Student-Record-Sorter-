/**
 * data.js
 * Student record generation, CSV parsing/validation and preset datasets.
 * Works in the browser (window.StudentData) and in Node (require()).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.StudentData = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const FIRST = ["Ayesha", "Ali", "Fatima", "Hamza", "Zainab", "Usman", "Maryam", "Bilal",
    "Hira", "Ahmed", "Sana", "Hassan", "Iqra", "Omar", "Noor", "Saad", "Amna", "Zaid",
    "Mahnoor", "Talha", "Laiba", "Fahad", "Areeba", "Danish", "Eman", "Rayan", "Khadija",
    "Shayan", "Mehak", "Taimoor", "Anaya", "Haris"];
  const LAST = ["Khan", "Ahmed", "Malik", "Siddiqui", "Raza", "Qureshi", "Sheikh", "Butt",
    "Hussain", "Javed", "Iqbal", "Chaudhry", "Mirza", "Abbasi", "Shah", "Farooq", "Aslam",
    "Baig", "Rehman", "Zafar"];
  const DEPTS = ["CS", "SE", "AI", "DS", "EE", "BBA"];

  /** Small seeded PRNG (mulberry32) so test inputs are reproducible. */
  function rng(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }

  /**
   * Generates n student records.
   * pattern: "random" | "sorted" | "reverse" | "nearly" | "fewUnique"
   * For sorted/reverse/nearly the pattern applies to the chosen key.
   */
  function generate(n, pattern, seed, key) {
    const rand = rng(seed == null ? 42 : seed);
    key = key || "id";
    const list = [];
    for (let i = 0; i < n; i++) {
      const few = pattern === "fewUnique";
      list.push({
        id: 230001 + i,
        name: pick(rand, FIRST) + " " + pick(rand, LAST),
        department: pick(rand, DEPTS),
        cgpa: few ? [2.5, 3.0, 3.5, 4.0][Math.floor(rand() * 4)] : Math.round((2 + rand() * 2) * 100) / 100,
        marks: few ? [60, 70, 80, 90][Math.floor(rand() * 4)] : Math.floor(40 + rand() * 61),
      });
    }
    // Shuffle IDs so ID order is not trivially sorted for "random"
    if (pattern === "random" || pattern === "fewUnique") {
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const t = list[i].id; list[i].id = list[j].id; list[j].id = t;
      }
    }
    if (pattern === "sorted" || pattern === "reverse" || pattern === "nearly") {
      const dir = pattern === "reverse" ? -1 : 1;
      list.sort(function (a, b) {
        const x = a[key], y = b[key];
        return (x < y ? -1 : x > y ? 1 : 0) * dir;
      });
      if (pattern === "nearly") {
        const swaps = Math.max(1, Math.floor(n * 0.05)); // 5% random swaps
        for (let s = 0; s < swaps; s++) {
          const i = Math.floor(rand() * n), j = Math.floor(rand() * n);
          const t = list[i]; list[i] = list[j]; list[j] = t;
        }
      }
    }
    return tag(list);
  }

  /** Adds the original position (_idx), used to verify permutation & stability. */
  function tag(list) {
    for (let i = 0; i < list.length; i++) list[i]._idx = i;
    return list;
  }

  /** Validates one record. Returns an error string or null. */
  function validate(r) {
    if (!Number.isInteger(r.id) || r.id <= 0) return "ID must be a positive whole number";
    if (!r.name || !/^[A-Za-z][A-Za-z .'-]{0,59}$/.test(r.name)) return "Name must be letters (max 60 chars)";
    if (!r.department) return "Department is required";
    if (!(r.cgpa >= 0 && r.cgpa <= 4)) return "CGPA must be between 0.00 and 4.00";
    if (!Number.isInteger(r.marks) || r.marks < 0 || r.marks > 100) return "Marks must be a whole number 0-100";
    return null;
  }

  /**
   * Parses CSV text with header: id,name,department,cgpa,marks
   * Returns { records, errors[] }.
   */
  function parseCSV(text) {
    const lines = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    const errors = [];
    const records = [];
    if (!lines.length) return { records: records, errors: ["No data found"] };
    let start = 0;
    const head = lines[0].toLowerCase().split(",").map(function (s) { return s.trim(); });
    let cols = ["id", "name", "department", "cgpa", "marks"];
    if (head.indexOf("id") !== -1 && head.indexOf("name") !== -1) {
      cols = head; start = 1;
      const missing = ["id", "name", "department", "cgpa", "marks"].filter(function (c) { return head.indexOf(c) === -1; });
      if (missing.length) return { records: [], errors: ["Header missing column(s): " + missing.join(", ")] };
    }
    const ids = new Set();
    for (let i = start; i < lines.length; i++) {
      const parts = lines[i].split(",").map(function (s) { return s.trim(); });
      const row = {};
      cols.forEach(function (c, k) { row[c] = parts[k]; });
      const r = {
        id: Number(row.id),
        name: row.name || "",
        department: (row.department || "").toUpperCase(),
        cgpa: Number(row.cgpa),
        marks: Number(row.marks),
      };
      const err = validate(r) || (ids.has(r.id) ? "Duplicate ID " + r.id : null);
      if (err) { errors.push("Line " + (i + 1) + ": " + err); continue; }
      ids.add(r.id);
      records.push(r);
    }
    return { records: tag(records), errors: errors };
  }

  function toCSV(list) {
    const rows = ["id,name,department,cgpa,marks"];
    list.forEach(function (r) { rows.push([r.id, r.name, r.department, r.cgpa.toFixed(2), r.marks].join(",")); });
    return rows.join("\n");
  }

  /** The 8-record dataset used for the dry run in the report. */
  const SAMPLE = tag([
    { id: 230105, name: "Ayesha Khan", department: "CS", cgpa: 3.45, marks: 78 },
    { id: 230112, name: "Ali Raza", department: "SE", cgpa: 2.90, marks: 64 },
    { id: 230101, name: "Fatima Malik", department: "AI", cgpa: 3.80, marks: 91 },
    { id: 230118, name: "Hamza Sheikh", department: "CS", cgpa: 3.10, marks: 70 },
    { id: 230109, name: "Zainab Hussain", department: "DS", cgpa: 3.45, marks: 82 },
    { id: 230103, name: "Usman Qureshi", department: "EE", cgpa: 2.55, marks: 58 },
    { id: 230115, name: "Maryam Iqbal", department: "SE", cgpa: 3.95, marks: 95 },
    { id: 230107, name: "Bilal Ahmed", department: "AI", cgpa: 3.10, marks: 73 },
  ]);

  function sample() { return tag(SAMPLE.map(function (r) { return Object.assign({}, r); })); }

  return { generate: generate, parseCSV: parseCSV, toCSV: toCSV, validate: validate, sample: sample, tag: tag, DEPTS: DEPTS };
});
