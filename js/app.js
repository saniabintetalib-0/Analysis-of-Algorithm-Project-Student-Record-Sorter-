/**
 * app.js — user interface logic.
 */
(function () {
  "use strict";
  const A = window.SortAlgorithms;
  const D = window.StudentData;
  const $ = function (s) { return document.querySelector(s); };

  const COLORS = { merge: "#257de0", quick: "#f47230", naive: "#00b894" };
  const LABELS = { id: "Roll no.", name: "Name", department: "Dept.", cgpa: "CGPA", marks: "Marks" };
  const MAX_ROWS = 200;

  let records = [];
  let lastRun = null;
  let lastBench = null;

  /* ---------------- helpers ---------------- */

  function message(text, kind) {
    const m = $("#msg");
    m.textContent = text;
    m.className = "msg " + (kind || "");
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }

  function renderTable(target, list, keyCol) {
    if (!list.length) { target.innerHTML = ""; return; }
    const cols = ["id", "name", "department", "cgpa", "marks"];
    let h = "<table><thead><tr><th class='num'>#</th>";
    cols.forEach(function (c) { h += "<th" + (c === "cgpa" || c === "marks" || c === "id" ? " class='num'" : "") + ">" + LABELS[c] + "</th>"; });
    h += "</tr></thead><tbody>";
    const n = Math.min(list.length, MAX_ROWS);
    for (let i = 0; i < n; i++) {
      const r = list[i];
      h += "<tr><td class='num'>" + (i + 1) + "</td>";
      cols.forEach(function (c) {
        let v = c === "cgpa" ? r.cgpa.toFixed(2) : r[c];
        const cls = [];
        if (c === "cgpa" || c === "marks" || c === "id") cls.push("num");
        if (c === keyCol) cls.push("key");
        h += "<td class='" + cls.join(" ") + "'>" + esc(v) + "</td>";
      });
      h += "</tr>";
    }
    if (list.length > MAX_ROWS) h += "<tr class='more'><td colspan='6'>… " + (list.length - MAX_ROWS).toLocaleString() + " more rows (download the CSV to see all)</td></tr>";
    target.innerHTML = h + "</tbody></table>";
  }

  function setRecords(list, note) {
    records = D.tag(list);
    $("#dataset-info").textContent = records.length
      ? records.length.toLocaleString() + " record" + (records.length === 1 ? "" : "s") + " loaded"
      : "No records loaded";
    renderTable($("#input-table"), records, null);
    $("#result-section").classList.add("hidden");
    $("#trace-section").classList.add("hidden");
    if (note) message(note, "ok");
  }

  function download(name, text) {
    const blob = new Blob([text], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /** Average running time: repeats until ~40 ms total (max 50 runs) for a stable reading. */
  function timeIt(fn) {
    fn(); // warm-up run (lets the JS engine optimise the code)
    let runs = 0;
    const start = performance.now();
    let now = start;
    while (runs < 50 && (now - start < 40 || runs < 3)) {
      fn();
      runs++;
      now = performance.now();
    }
    return { ms: (now - start) / runs, runs: runs };
  }

  const tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };

  /* ---------------- tabs ---------------- */

  document.querySelectorAll(".tab").forEach(function (t) {
    t.addEventListener("click", function () {
      document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("active", x === t); });
      document.querySelectorAll(".tab-panel").forEach(function (p) { p.classList.toggle("active", p.id === "tab-" + t.dataset.tab); });
      message("");
    });
  });

  /* ---------------- input handlers ---------------- */

  $("#gen-btn").addEventListener("click", function () {
    const n = parseInt($("#gen-n").value, 10);
    if (!(n >= 1 && n <= 200000)) return message("Enter a number of records between 1 and 200,000.", "err");
    const pattern = $("#gen-pattern").value;
    const list = D.generate(n, pattern, parseInt($("#gen-seed").value, 10) || 0, $("#gen-key").value);
    setRecords(list, "Generated " + n.toLocaleString() + " records (" + $("#gen-pattern").selectedOptions[0].text.toLowerCase() + ").");
  });

  $("#add-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const form = e.target;
    const f = {};
    ["id", "name", "department", "cgpa", "marks"].forEach(function (k) { f[k] = form.elements.namedItem(k); });
    const r = {
      id: Number(f.id.value),
      name: f.name.value.trim(),
      department: f.department.value,
      cgpa: Number(f.cgpa.value),
      marks: Number(f.marks.value),
    };
    if (f.cgpa.value === "" || f.marks.value === "" || f.id.value === "") return message("Fill in every field.", "err");
    const err = D.validate(r);
    if (err) return message(err + ".", "err");
    if (records.some(function (x) { return x.id === r.id; })) return message("Roll number " + r.id + " already exists.", "err");
    setRecords(records.concat([r]), "Added " + r.name + ".");
    form.reset();
    f.id.focus();
  });

  function loadCSV(text) {
    const res = D.parseCSV(text);
    if (!res.records.length) return message("Nothing loaded.\n" + res.errors.slice(0, 5).join("\n"), "err");
    setRecords(res.records);
    if (res.errors.length) message("Loaded " + res.records.length + " records; skipped " + res.errors.length + " invalid line(s):\n" + res.errors.slice(0, 5).join("\n"), "err");
    else message("Loaded " + res.records.length + " records from CSV.", "ok");
  }
  $("#csv-btn").addEventListener("click", function () { loadCSV($("#csv-text").value); });
  $("#csv-file").addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () { $("#csv-text").value = reader.result; loadCSV(reader.result); };
    reader.readAsText(file);
    e.target.value = "";
  });

  $("#sample-btn").addEventListener("click", function () { setRecords(D.sample(), "Loaded the 8-student sample."); });
  $("#clear-btn").addEventListener("click", function () { setRecords([], "Cleared."); });
  $("#download-input").addEventListener("click", function () {
    if (records.length) download("students_input.csv", D.toCSV(records));
  });

  /* ---------------- run ---------------- */

  $("#run-btn").addEventListener("click", async function () {
    if (!records.length) return message("Load some records first (step 1).", "err");
    const btn = this;
    btn.disabled = true; btn.textContent = "Sorting…";
    await tick();

    const key = $("#sort-key").value;
    const order = $("#sort-order").value;
    const algo = $("#sort-algo").value;
    const pivot = $("#pivot").value;
    const cmp = A.makeComparator(key, order);
    const small = records.length <= 16;
    const out = { key: key, order: order, n: records.length };

    try {
      if (algo !== "quick") {
        const r = A.mergeSort(records, cmp, { trace: small });
        r.time = timeIt(function () { A.mergeSort(records, cmp); });
        r.checks = check(r.sorted, cmp);
        out.merge = r;
      }
      if (algo !== "merge") {
        const r = A.quickSort(records, cmp, { pivot: pivot, trace: small });
        r.time = timeIt(function () { A.quickSort(records, cmp, { pivot: pivot }); });
        r.checks = check(r.sorted, cmp);
        r.pivot = pivot;
        out.quick = r;
      }
    } catch (e) {
      message("Error while sorting: " + e.message, "err");
    }
    btn.disabled = false; btn.textContent = "Sort records";
    lastRun = out;
    showResults(out);
  });

  function check(sorted, cmp) {
    return {
      sorted: A.isSorted(sorted, cmp),
      perm: A.isPermutation(records, sorted),
      stable: A.isStable(sorted, cmp),
    };
  }

  function metricCard(kind, r, n) {
    const isMerge = kind === "merge";
    const title = isMerge ? "Merge Sort" : "Quick Sort";
    const sub = isMerge ? "divide · merge" : (r.pivot === "first" ? "first-element pivot" : "median-of-three pivot");
    const ok = r.checks.sorted && r.checks.perm;
    return "<div class='metric-card " + kind + "'>" +
      "<h3><span>" + title + " <small style='font-weight:400;color:#5b6272'>· " + sub + "</small></span></h3>" +
      "<div class='big'>" + r.time.ms.toFixed(3) + " ms</div>" +
      "<dl>" +
      "<dt>Key comparisons</dt><dd>" + r.stats.comparisons.toLocaleString() + "</dd>" +
      (isMerge
        ? "<dt>Element moves (copy to/from buffer)</dt><dd>" + r.stats.moves.toLocaleString() + "</dd>"
        : "<dt>Swaps</dt><dd>" + r.stats.swaps.toLocaleString() + "</dd>") +
      "<dt>Recursive calls</dt><dd>" + r.stats.calls.toLocaleString() + "</dd>" +
      "<dt>Max recursion depth</dt><dd>" + r.stats.maxDepth + "</dd>" +
      "<dt>Extra memory</dt><dd>" + (isMerge ? n.toLocaleString() + " buffer slots" : r.stats.maxDepth + " stack frames") + "</dd>" +
      "<dt>Output correctly sorted</dt><dd class='" + (ok ? "pass" : "fail") + "'>" + (ok ? "✓ Yes" : "✗ No") + "</dd>" +
      "<dt>Equal keys kept in input order (stable)</dt><dd class='" + (r.checks.stable ? "pass" : "fail") + "'>" + (r.checks.stable ? "✓ Yes" : "✗ No") + "</dd>" +
      "<dt>Timed runs averaged</dt><dd>" + r.time.runs + "</dd>" +
      "</dl></div>";
  }

  function showResults(out) {
    $("#result-section").classList.remove("hidden");
    let html = "";
    if (out.merge) html += metricCard("merge", out.merge, out.n);
    if (out.quick) html += metricCard("quick", out.quick, out.n);
    $("#metrics").innerHTML = html;
    $("#metrics").style.gridTemplateColumns = out.merge && out.quick ? "" : "1fr";

    const keyName = LABELS[out.key];
    if (out.merge && out.quick) {
      const m = out.merge.time.ms, q = out.quick.time.ms;
      const faster = m < q ? "Merge Sort" : "Quick Sort";
      const ratio = Math.max(m, q) / Math.max(Math.min(m, q), 1e-6);
      $("#verdict").innerHTML = "Sorted <strong>" + out.n.toLocaleString() + "</strong> records by <strong>" + keyName + "</strong> (" + (out.order === "asc" ? "ascending" : "descending") + "). " +
        "<strong>" + faster + "</strong> was " + (ratio < 1.05 ? "about as fast (within 5%)" : ratio.toFixed(2) + "× faster") + " on this input.";
    } else {
      $("#verdict").innerHTML = "Sorted <strong>" + out.n.toLocaleString() + "</strong> records by <strong>" + keyName + "</strong>.";
    }

    const seg = $("#view-seg");
    seg.querySelector("[data-view=merge]").classList.toggle("hidden", !out.merge);
    seg.querySelector("[data-view=quick]").classList.toggle("hidden", !out.quick);
    setView(out.merge ? "merge" : "quick");

    if (out.n <= 16 && (out.merge || out.quick)) {
      $("#trace-section").classList.remove("hidden");
      renderTrace($("#trace-merge"), out.merge, out.key, "merge");
      renderTrace($("#trace-quick"), out.quick, out.key, "quick");
    } else {
      $("#trace-section").classList.add("hidden");
    }
    $("#result-section").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function setView(v) {
    document.querySelectorAll("#view-seg button").forEach(function (b) { b.classList.toggle("active", b.dataset.view === v); });
    if (lastRun && lastRun[v]) renderTable($("#sorted-table"), lastRun[v].sorted, lastRun.key);
    $("#view-seg").dataset.current = v;
  }
  document.querySelectorAll("#view-seg button").forEach(function (b) {
    b.addEventListener("click", function () { setView(b.dataset.view); });
  });
  $("#download-sorted").addEventListener("click", function () {
    const v = $("#view-seg").dataset.current;
    if (lastRun && lastRun[v]) download("students_sorted_" + v + "_by_" + lastRun.key + ".csv", D.toCSV(lastRun[v].sorted));
  });

  function cellVal(r, key) {
    if (key === "cgpa") return r.cgpa.toFixed(2);
    if (key === "name") return r.name.split(" ")[0];
    return r[key];
  }

  function renderTrace(target, r, key, kind) {
    if (!r) { target.innerHTML = "<p class='hint'>Not run.</p>"; return; }
    let h = "";
    const initial = records;
    h += row("Input", initial, -1, -1, null);
    r.trace.forEach(function (s, i) {
      const label = kind === "merge"
        ? "Merge [" + s.lo + ".." + s.mid + "] + [" + (s.mid + 1) + ".." + s.hi + "]"
        : "Partition [" + s.lo + ".." + s.hi + "], pivot " + cellVal(s.pivot, key) + ", split at " + s.split;
      h += row((i + 1) + ". " + label, s.after, s.lo, s.hi, kind === "quick" ? s.pivot : null);
    });
    h += row("Output", r.sorted, -1, -1, null);
    target.innerHTML = h;

    function row(label, arr, lo, hi, pivot) {
      let s = "<div class='t-row'><span class='t-label'>" + esc(label) + "</span>";
      arr.forEach(function (rec, i) {
        const cls = ["cell"];
        if (i >= lo && i <= hi) cls.push("on");
        if (pivot && rec === pivot) cls.push("pv");
        s += "<span class='" + cls.join(" ") + "' title='" + esc(rec.name) + "'>" + esc(cellVal(rec, key)) + "</span>";
      });
      return s + "</div>";
    }
  }

  /* ---------------- benchmark ---------------- */

  $("#bench-btn").addEventListener("click", async function () {
    const sizes = $("#bench-sizes").value.split(",").map(function (s) { return parseInt(s.trim(), 10); })
      .filter(function (n) { return n > 0 && n <= 200000; }).sort(function (a, b) { return a - b; });
    if (!sizes.length) return;
    const pattern = $("#bench-pattern").value;
    const naive = $("#bench-naive").checked;
    const btn = this;
    btn.disabled = true;
    const bkey = $("#bench-key").value;
    const cmp = A.makeComparator(bkey, "desc");
    const rows = [];
    for (const n of sizes) {
      $("#bench-progress").textContent = "Running n = " + n.toLocaleString() + "…";
      await tick();
      // data is laid out in the chosen pattern for the benchmark key (CGPA, descending)
      const data = D.generate(n, pattern === "sorted" ? "reverse" : pattern === "reverse" ? "sorted" : pattern, 7, bkey);
      if (pattern === "nearly") data.reverse();
      const row = { n: n };
      const runs = [["merge", function () { return A.mergeSort(data, cmp); }],
        ["quick", function () { return A.quickSort(data, cmp, { pivot: "median3" }); }]];
      if (naive) runs.push(["naive", function () { return A.quickSort(data, cmp, { pivot: "first" }); }]);
      for (const [name, fn] of runs) {
        const once = fn();
        row[name] = {
          ms: timeIt(fn).ms,
          cmp: once.stats.comparisons,
          depth: once.stats.maxDepth,
          ok: A.isSorted(once.sorted, cmp),
        };
        await tick();
      }
      rows.push(row);
    }
    btn.disabled = false;
    $("#bench-progress").textContent = "Done.";
    lastBench = { pattern: pattern, key: bkey, rows: rows };
    drawBench(lastBench, naive);
  });

  function drawBench(b, naive) {
    $("#charts").classList.remove("hidden");
    const mk = function (field) {
      const s = [
        { name: "Merge Sort", short: "Merge", color: COLORS.merge, points: b.rows.map(function (r) { return { x: r.n, y: r.merge[field] }; }) },
        { name: "Quick Sort (median-of-3)", short: "Quick", color: COLORS.quick, points: b.rows.map(function (r) { return { x: r.n, y: r.quick[field] }; }) },
      ];
      if (naive) s.push({ name: "Quick Sort (first pivot)", short: "Quick (naive)", color: COLORS.naive, points: b.rows.map(function (r) { return { x: r.n, y: r.naive[field] }; }) });
      return s;
    };
    MiniChart.lineChart($("#chart-time"), mk("ms"), { valueFmt: function (v) { return v.toFixed(2) + " ms"; } });
    MiniChart.lineChart($("#chart-cmp"), mk("cmp"), { valueFmt: function (v) { return v.toLocaleString(); } });

    let h = "<table><thead><tr><th class='num'>n</th><th class='num'>Merge ms</th><th class='num'>Quick ms</th>" + (naive ? "<th class='num'>Naive quick ms</th>" : "") +
      "<th class='num'>Merge comparisons</th><th class='num'>Quick comparisons</th>" + (naive ? "<th class='num'>Naive comparisons</th>" : "") + "<th>All sorted</th></tr></thead><tbody>";
    b.rows.forEach(function (r) {
      const ok = r.merge.ok && r.quick.ok && (!naive || r.naive.ok);
      h += "<tr><td class='num'>" + r.n.toLocaleString() + "</td><td class='num'>" + r.merge.ms.toFixed(2) + "</td><td class='num'>" + r.quick.ms.toFixed(2) + "</td>" +
        (naive ? "<td class='num'>" + r.naive.ms.toFixed(2) + "</td>" : "") +
        "<td class='num'>" + r.merge.cmp.toLocaleString() + "</td><td class='num'>" + r.quick.cmp.toLocaleString() + "</td>" +
        (naive ? "<td class='num'>" + r.naive.cmp.toLocaleString() + "</td>" : "") +
        "<td class='" + (ok ? "pass" : "fail") + "'>" + (ok ? "✓" : "✗") + "</td></tr>";
    });
    $("#bench-table").innerHTML = h + "</tbody></table>";
    $("#download-bench").classList.remove("hidden");
  }

  $("#download-bench").addEventListener("click", function () {
    if (!lastBench) return;
    const lines = ["pattern,key,n,algorithm,time_ms,comparisons,max_depth"];
    lastBench.rows.forEach(function (r) {
      ["merge", "quick", "naive"].forEach(function (k) {
        if (r[k]) lines.push([lastBench.pattern, lastBench.key, r.n, k, r[k].ms.toFixed(4), r[k].cmp, r[k].depth].join(","));
      });
    });
    download("benchmark_" + lastBench.pattern + ".csv", lines.join("\n"));
  });

  /* start with a dataset so the page is usable immediately */
  setRecords(D.generate(1000, "random", 42, "id"));
})();
