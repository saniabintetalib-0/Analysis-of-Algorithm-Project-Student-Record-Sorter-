/**
 * chart.js — a small dependency-free SVG line chart with legend,
 * end-of-line labels and a hover crosshair + tooltip.
 */
(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }

  function fmt(v) {
    if (v >= 1e9) return (v / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
    if (v >= 1e6) return (v / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (v >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
    return String(Math.round(v * 100) / 100);
  }

  /**
   * series: [{ name, color, points: [{x, y}] }]
   * opts: { yLabel, valueFmt }
   */
  function lineChart(container, series, opts) {
    opts = opts || {};
    const valueFmt = opts.valueFmt || fmt;
    container.innerHTML = "";

    const legend = document.createElement("div");
    legend.className = "legend";
    series.forEach(function (s) {
      const span = document.createElement("span");
      span.innerHTML = '<i style="background:' + s.color + '"></i>' + s.name;
      legend.appendChild(span);
    });
    container.appendChild(legend);

    const W = 520, H = 300, m = { t: 14, r: 96, b: 36, l: 52 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img" }, container);

    const xs = Array.from(new Set([].concat.apply([], series.map(function (s) { return s.points.map(function (p) { return p.x; }); })))).sort(function (a, b) { return a - b; });
    const xMax = niceMax(xs[xs.length - 1]);
    const yMax = niceMax(Math.max.apply(null, [].concat.apply([], series.map(function (s) { return s.points.map(function (p) { return p.y; }); }))) * 1.05);
    const X = function (v) { return m.l + (v / xMax) * iw; };
    const Y = function (v) { return m.t + ih - (v / yMax) * ih; };

    // grid + y axis
    const g = el("g", { class: "grid" }, svg);
    const ax = el("g", { class: "axis" }, svg);
    for (let i = 0; i <= 4; i++) {
      const v = (yMax / 4) * i;
      el("line", { x1: m.l, x2: m.l + iw, y1: Y(v), y2: Y(v) }, g);
      const t = el("text", { x: m.l - 8, y: Y(v) + 4, "text-anchor": "end" }, ax);
      t.textContent = fmt(v);
    }
    // x axis
    for (let i = 0; i <= 5; i++) {
      const v = (xMax / 5) * i;
      const t = el("text", { x: X(v), y: H - m.b + 18, "text-anchor": "middle" }, ax);
      t.textContent = fmt(v);
    }
    const xl = el("text", { x: m.l + iw / 2, y: H - 4, "text-anchor": "middle" }, ax);
    xl.textContent = "Number of records (n)";
    el("line", { x1: m.l, x2: m.l + iw, y1: Y(0), y2: Y(0), stroke: "#9a9890" }, svg);

    // lines, markers, end labels
    const labelYs = [];
    series.forEach(function (s) {
      const d = s.points.map(function (p, i) { return (i ? "L" : "M") + X(p.x) + "," + Y(p.y); }).join("");
      el("path", { d: d, fill: "none", stroke: s.color, "stroke-width": 2, "stroke-linejoin": "round" }, svg);
      s.points.forEach(function (p) {
        el("circle", { cx: X(p.x), cy: Y(p.y), r: 4, fill: s.color, stroke: "#fff", "stroke-width": 2 }, svg);
      });
      const last = s.points[s.points.length - 1];
      if (last) {
        let ly = Y(last.y) + 4;
        // nudge labels apart so they never collide
        labelYs.forEach(function (o) { if (Math.abs(o - ly) < 13) ly = o + (ly >= o ? 13 : -13); });
        labelYs.push(ly);
        const t = el("text", { x: X(last.x) + 8, y: ly, class: "lbl" }, svg);
        t.textContent = s.short || s.name;
      }
    });

    // hover layer
    const cross = el("line", { y1: m.t, y2: m.t + ih, stroke: "#9a9890", "stroke-dasharray": "3 3", visibility: "hidden" }, svg);
    const hit = el("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent" }, svg);
    const tip = document.getElementById("tooltip");
    hit.addEventListener("mousemove", function (ev) {
      const r = svg.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * W;
      let best = xs[0];
      xs.forEach(function (x) { if (Math.abs(X(x) - px) < Math.abs(X(best) - px)) best = x; });
      cross.setAttribute("x1", X(best)); cross.setAttribute("x2", X(best));
      cross.setAttribute("visibility", "visible");
      let html = "<strong>n = " + best.toLocaleString() + "</strong>";
      series.forEach(function (s) {
        const p = s.points.find(function (q) { return q.x === best; });
        if (p) html += '<br><span style="color:' + s.color + '">●</span> ' + s.name + ": " + valueFmt(p.y);
      });
      tip.innerHTML = html;
      tip.hidden = false;
      tip.style.left = ev.clientX + 14 + "px";
      tip.style.top = ev.clientY + 14 + "px";
    });
    hit.addEventListener("mouseleave", function () { cross.setAttribute("visibility", "hidden"); tip.hidden = true; });
  }

  root.MiniChart = { lineChart: lineChart, fmt: fmt };
})(window);
