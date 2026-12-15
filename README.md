# Student Record Sorter: Merge Sort vs Quick Sort

A web application that sorts student records (roll number, name, department, CGPA, marks) with **Merge Sort** and **Quick Sort**, verifies the output, and compares the two algorithms by running time, key comparisons, data moves, recursion depth and extra memory.

Design & Analysis of Algorithms semester project.

![Results screen](docs/screenshots/02_results_sample.png)

## Features

- **Four ways to enter data:** generate N random records (random, sorted, reverse, nearly sorted or many-duplicate order, with a seed), add records one at a time through a validated form, paste or upload a CSV file, or load the 8-student sample used in the report.
- **Sort by any field** (CGPA, marks, name, roll number, department), ascending or descending.
- **Side-by-side results:** time, comparisons, moves/swaps, recursive calls, recursion depth, extra memory, plus automatic checks that the output is sorted, is a permutation of the input, and whether the algorithm kept equal keys in input order (stability).
- **Step-by-step trace** of every merge and every partition for inputs of 16 records or fewer (used for the dry run).
- **Benchmark** that runs both algorithms on growing input sizes and plots time and comparisons, including a naive first-element-pivot Quick Sort to show the O(n²) worst case.
- Download the input, sorted output and benchmark results as CSV.
- No libraries, no build step, no server: plain HTML, CSS and JavaScript.

## How to run

### Option 1: open the file (simplest)
1. Download or clone the repository.
2. Double-click `index.html` (or drag it into Chrome, Edge or Firefox).

### Option 2: local web server
```bash
git clone https://github.com/<team-leader-username>/student-record-sorter.git
cd student-record-sorter
python3 -m http.server 8000      # or: npx serve .
```
Then open http://localhost:8000 in a browser.

### Option 3: GitHub Pages (live link for the report)
In the repository go to **Settings → Pages**, set Source to `main` / root, and save. The app will be live at `https://<team-leader-username>.github.io/student-record-sorter/`.

### Run the tests and the benchmark (needs Node.js 16+)
```bash
node tests/run-tests.js     # 960 correctness checks, prints PASS/FAIL per case
node tests/benchmark.js     # timing + operation counts, writes results/benchmark.csv
```
or `npm test` / `npm run bench`.

## Using the app

1. **Load student records**: pick a tab (Generate, Add a record, Paste/upload CSV, Sample) and load data. Invalid rows (CGPA outside 0–4, marks outside 0–100, duplicate roll numbers, bad names) are rejected with a message naming the line.
2. **Choose how to sort**: field, order, algorithm (both / Merge / Quick) and the Quick Sort pivot rule.
3. Press **Sort records**: compare the two result cards, browse or download the sorted table, and (for ≤16 records) read the step trace.
4. **Performance comparison**: choose an input order, sort key and sizes, then press **Run benchmark**.

CSV format (header row optional):
```
id,name,department,cgpa,marks
230105,Ayesha Khan,CS,3.45,78
230112,Ali Raza,SE,2.90,64
```

## Project structure

```
index.html            User interface
css/style.css         Styles (responsive; works on mobile)
js/algorithms.js      Merge Sort, Quick Sort, comparator, verification helpers
js/data.js            Record generator, CSV parsing and validation, sample data
js/chart.js           Small SVG line-chart component (no libraries)
js/app.js             UI logic: input, run, results, trace, benchmark
tests/run-tests.js    Correctness tests (Node)
tests/benchmark.js    Benchmark script (Node) -> results/benchmark.csv
results/              Saved test output and benchmark data
docs/screenshots/     Screenshots used in the report
```

## Algorithms at a glance

| | Merge Sort | Quick Sort (median-of-3, Hoare) |
|---|---|---|
| Best / average / worst time | Θ(n log n) / Θ(n log n) / Θ(n log n) | Θ(n log n) / Θ(n log n) / Θ(n²) |
| Extra space | Θ(n) buffer + Θ(log n) stack | Θ(log n) stack (recurses on smaller part) |
| Stable | Yes | No |
| In place | No | Yes |

## Team

| Name | Roll no. | Role |
|---|---|---|
| _Member 1 (Team leader)_ | | Repository, Quick Sort, benchmark |
| _Member 2_ | | Merge Sort, tests |
| _Member 3_ | | User interface |
| _Member 4_ | | Report, complexity analysis, slides |

Course instructor: added as collaborator (`saimayasmeen4`).
