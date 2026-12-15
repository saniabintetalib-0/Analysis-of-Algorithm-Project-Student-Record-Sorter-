/**
 * algorithms.js
 * Merge Sort and Quick Sort for student records, instrumented to count
 * comparisons, data moves/swaps, recursive calls and recursion depth.
 *
 * Works in the browser (window.SortAlgorithms) and in Node (require()).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SortAlgorithms = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Comparator                                                          */
  /* ------------------------------------------------------------------ */

  /**
   * Builds a comparator for a record field.
   * Returns <0 if a should come before b, >0 if after, 0 if equal keys.
   * Strings are compared case-insensitively.
   */
  function makeComparator(key, order) {
    const dir = order === "desc" ? -1 : 1;
    return function (a, b) {
      let x = a[key];
      let y = b[key];
      if (typeof x === "string") {
        x = x.toLowerCase();
        y = String(y).toLowerCase();
      }
      if (x < y) return -dir;
      if (x > y) return dir;
      return 0;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Merge Sort (top-down, stable, one shared auxiliary buffer)          */
  /* ------------------------------------------------------------------ */

  function mergeSort(input, cmp, opts) {
    opts = opts || {};
    const a = input.slice(); // work on a copy; the caller's data is untouched
    const n = a.length;
    const temp = new Array(n); // single auxiliary buffer: O(n) extra space
    const stats = { comparisons: 0, moves: 0, calls: 0, maxDepth: 0 };
    const trace = opts.trace ? [] : null;

    function sort(lo, hi, depth) {
      stats.calls++;
      if (depth > stats.maxDepth) stats.maxDepth = depth;
      if (lo >= hi) return; // 0 or 1 element: already sorted
      const mid = (lo + hi) >> 1;
      sort(lo, mid, depth + 1); // sort left half
      sort(mid + 1, hi, depth + 1); // sort right half
      merge(lo, mid, hi); // combine
      if (trace) trace.push({ lo: lo, mid: mid, hi: hi, after: a.slice() });
    }

    function merge(lo, mid, hi) {
      let i = lo;
      let j = mid + 1;
      let k = lo;
      while (i <= mid && j <= hi) {
        stats.comparisons++;
        // "<= 0" takes from the LEFT run on ties -> keeps equal keys in order (stable)
        if (cmp(a[i], a[j]) <= 0) temp[k++] = a[i++];
        else temp[k++] = a[j++];
        stats.moves++;
      }
      while (i <= mid) { temp[k++] = a[i++]; stats.moves++; }
      while (j <= hi) { temp[k++] = a[j++]; stats.moves++; }
      for (k = lo; k <= hi; k++) { a[k] = temp[k]; stats.moves++; }
    }

    if (n > 0) sort(0, n - 1, 1);
    stats.auxSpace = n; // buffer slots
    return { sorted: a, stats: stats, trace: trace };
  }

  /* ------------------------------------------------------------------ */
  /* Quick Sort (Hoare partition, in place)                              */
  /*   pivot: "median3" (default) or "first" (naive, for comparison)     */
  /*   Recurses on the smaller part and loops on the larger part, so the */
  /*   stack depth is O(log n) even when the running time degrades.      */
  /* ------------------------------------------------------------------ */

  function quickSort(input, cmp, opts) {
    opts = opts || {};
    const pivotRule = opts.pivot || "median3";
    const a = input.slice();
    const n = a.length;
    const stats = { comparisons: 0, swaps: 0, calls: 0, maxDepth: 0, partitions: 0 };
    const trace = opts.trace ? [] : null;

    function less(x, y) { stats.comparisons++; return cmp(x, y) < 0; }
    function swap(i, j) {
      const t = a[i]; a[i] = a[j]; a[j] = t;
      stats.swaps++;
    }

    /** Returns the pivot VALUE for a[lo..hi]. */
    function choosePivot(lo, hi) {
      if (pivotRule === "median3" && hi - lo >= 2) {
        const mid = (lo + hi) >> 1;
        // Order a[lo] <= a[mid] <= a[hi]; the median ends up in a[mid]
        if (less(a[mid], a[lo])) swap(mid, lo);
        if (less(a[hi], a[lo])) swap(hi, lo);
        if (less(a[hi], a[mid])) swap(hi, mid);
        return a[mid];
      }
      if (pivotRule === "median3") return a[(lo + hi) >> 1];
      return a[lo]; // "first"
    }

    /** Hoare partition: returns j such that a[lo..j] <= pivot <= a[j+1..hi]. */
    function partition(lo, hi) {
      stats.partitions++;
      const pivot = choosePivot(lo, hi);
      let i = lo - 1;
      let j = hi + 1;
      while (true) {
        do { i++; } while (less(a[i], pivot));
        do { j--; } while (less(pivot, a[j]));
        if (i >= j) {
          if (trace) trace.push({ lo: lo, hi: hi, pivot: pivot, split: j, after: a.slice() });
          return j;
        }
        swap(i, j);
      }
    }

    function sort(lo, hi, depth) {
      stats.calls++;
      if (depth > stats.maxDepth) stats.maxDepth = depth;
      while (lo < hi) {
        const p = partition(lo, hi);
        // recurse into the smaller side, iterate over the larger side
        if (p - lo < hi - p) { sort(lo, p, depth + 1); lo = p + 1; }
        else { sort(p + 1, hi, depth + 1); hi = p; }
      }
    }

    if (n > 0) sort(0, n - 1, 1);
    stats.moves = stats.swaps * 3; // one swap = 3 assignments
    stats.auxSpace = stats.maxDepth; // stack frames
    return { sorted: a, stats: stats, trace: trace };
  }

  /* ------------------------------------------------------------------ */
  /* Verification helpers                                                */
  /* ------------------------------------------------------------------ */

  function isSorted(arr, cmp) {
    for (let i = 1; i < arr.length; i++) if (cmp(arr[i - 1], arr[i]) > 0) return false;
    return true;
  }

  /** Same multiset of records? (compares by the unique _idx tag) */
  function isPermutation(original, sorted) {
    if (original.length !== sorted.length) return false;
    const seen = new Uint8Array(original.length);
    for (const r of sorted) {
      if (r._idx == null || r._idx < 0 || r._idx >= original.length || seen[r._idx]) return false;
      seen[r._idx] = 1;
    }
    return true;
  }

  /** Stable = records with equal keys keep their original relative order (_idx). */
  function isStable(sorted, cmp) {
    for (let i = 1; i < sorted.length; i++) {
      if (cmp(sorted[i - 1], sorted[i]) === 0 && sorted[i - 1]._idx > sorted[i]._idx) return false;
    }
    return true;
  }

  return {
    makeComparator: makeComparator,
    mergeSort: mergeSort,
    quickSort: quickSort,
    isSorted: isSorted,
    isPermutation: isPermutation,
    isStable: isStable,
  };
});
