// Flatten a JSON array of nested objects into dotted-column CSV.
//
// JSON.parse does the decoding in C. The walk assigns each column an
// index on first sight (kept in a null-prototype object, so keys like
// __proto__ and constructor are ordinary names) and stores each row's
// cells in a plain array at those indices, CSV-escaped as found. Once
// every row is read, the header is sorted with JavaScript's default
// string order and rows are emitted through the index permutation.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const NEEDS_QUOTES = /[",\n\r]/;

function escape(s) {
  if (!NEEDS_QUOTES.test(s)) return s;
  return '"' + (s.includes('"') ? s.replaceAll('"', '""') : s) + '"';
}

const colIndex = Object.create(null);
const colNames = [];
const rows = [];

function walk(obj, prefix, row) {
  for (const key in obj) {
    const value = obj[key];
    const name = prefix + key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      walk(value, name + ".", row);
    } else {
      let idx = colIndex[name];
      if (idx === undefined) {
        idx = colNames.length;
        colIndex[name] = idx;
        colNames.push(name);
      }
      row[idx] =
        value === null
          ? ""
          : typeof value === "string"
            ? escape(value)
            : typeof value === "object"
              ? escape(JSON.stringify(value))
              : String(value);
    }
  }
}

function solve(text) {
  const data = JSON.parse(text);
  for (let i = 0; i < data.length; i++) {
    const row = [];
    walk(data[i], "", row);
    rows.push(row);
  }
  const header = colNames.slice().sort();
  const order = header.map((name) => colIndex[name]);
  const lines = new Array(rows.length + 1);
  lines[0] = header.map(escape).join(",");
  const cells = new Array(header.length);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    for (let j = 0; j < order.length; j++) {
      const cell = row[order[j]];
      cells[j] = cell === undefined ? "" : cell;
    }
    lines[i + 1] = cells.join(",");
  }
  return lines.join("\n") + "\n";
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
let names = [];
try {
  names = readdirSync(inputDir);
} catch {}
if (names.length > 0) {
  const name = names[0];
  const stem = name.endsWith(".in") ? name.slice(0, -3) : name;
  writeFileSync(outputDir + "/" + stem + ".out", solve(readFileSync(inputDir + "/" + name, "utf8")));
} else {
  process.stdout.write(solve(readFileSync(0, "utf8")));
}
