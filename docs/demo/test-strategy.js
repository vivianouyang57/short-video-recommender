"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { simulate, scenarios } = require("./strategy.js");
const rrf = require("./vendor/ranx-rrf.js");

function preset(name) {
  const { more, less } = scenarios[name];
  return simulate(name, more, less);
}

test("missing interest: a second candidate source can recover wanted clips", () => {
  const result = preset("shift");
  assert.deepEqual([result.history, result.rerank, result.retrieve].map(p => p.preferred), [0, 0, 2]);
  assert.deepEqual([result.rerank.available, result.retrieve.available], [0, 2]);
  assert.ok(result.retrieve.averageHistory < result.rerank.averageHistory);
});

test("a covered request has no candidate gain; scarce supply is not fabricated", () => {
  const covered = preset("present");
  assert.deepEqual(covered.rerank.feed, covered.retrieve.feed);
  assert.deepEqual(covered.added, []);
  const scarce = preset("scarce");
  assert.equal(scarce.catalogueMatches, 1);
  assert.equal(scarce.retrieve.available, 1);
  assert.equal(scarce.retrieve.preferred, 0);
  assert.ok(scarce.retrieve.muted > scarce.rerank.muted);
});

test("all valid pairs use the same fixed budget and report consistent counts", () => {
  const topics = ["travel", "gaming", "cooking", "design"];
  for (const name of Object.keys(scenarios)) for (const more of topics) for (const less of topics) {
    if (more === less) continue;
    for (const merge of ["reserved", "rrf"]) {
      const result = simulate(name, more, less, merge);
      assert.deepEqual(result.history.pool, result.rerank.pool);
      for (const report of [result.history, result.rerank, result.retrieve]) {
        assert.equal(new Set(report.pool.map(({ id }) => id)).size, 6);
        assert.equal(new Set(report.feed.map(({ id }) => id)).size, 4);
        assert.ok(report.feed.every(clip => report.pool.includes(clip)));
        assert.equal(report.preferred, report.feed.filter(clip => clip.topic === more).length);
        assert.equal(report.muted, report.feed.filter(clip => clip.topic === less).length);
        assert.ok(report.preferred <= report.available && report.available <= result.catalogueMatches);
      }
    }
  }
  assert.throws(() => simulate("shift", "gaming", "gaming"), RangeError);
  assert.throws(() => simulate("missing", "gaming", "travel"), RangeError);
});

test("the open-source RRF port favours overlapping IDs and changes only the candidate policy", () => {
  assert.deepEqual(rrf([["a", "b"], ["c", "b"]]), ["b", "a", "c"]);
  assert.deepEqual(rrf([["a", "a", "b"], []]), ["a", "b"]);
  assert.deepEqual(rrf([[], []]), []);
  assert.throws(() => rrf([[]], -1), RangeError);
  const base = preset("present");
  const fused = simulate("present", "cooking", "gaming", "rrf");
  assert.deepEqual(fused.rerank, base.rerank);
  assert.equal(fused.retrieve.preferred, 3);
  assert.equal(base.retrieve.preferred, 2);
  assert.ok(fused.retrieve.averageHistory < base.retrieve.averageHistory);
});

test("feed lab renders presets, preserves results on a bad request, and resets", () => {
  function element() {
    return {
      kids: [], handlers: {}, dataset: {}, attributes: new Map(),
      append(...children) { this.kids.push(...children); },
      replaceChildren(...children) { this.kids = children; },
      addEventListener(event, fn) { this.handlers[event] = fn; },
      setAttribute(name, value) { this.attributes.set(name, value); },
      removeAttribute(name) { this.attributes.delete(name); },
      focus() {},
    };
  }
  const ids = ["preferences", "scenario", "scenario-detail", "more", "less", "merge", "error", "comparison", "summary"];
  const nodes = Object.fromEntries(ids.map(id => [id, element()]));
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), id);
  const document = { querySelector: selector => nodes[selector.slice(1)], createElement: element };
  const context = vm.createContext({ document });
  nodes.scenario.value = "shift";
  nodes.merge.value = "reserved";
  const scripts = [...html.matchAll(/<script src="demo\/([^"?]+)(?:\?[^" ]+)?" defer>/g)].map(([, file]) => file);
  assert.deepEqual(scripts, ["vendor/ranx-rrf.js", "strategy.js", "lab.js"]);
  for (const file of scripts) vm.runInContext(fs.readFileSync(path.join(__dirname, file), "utf8"), context);
  assert.equal(nodes.summary.kids[0].textContent, "The shortlist missed the request");
  assert.equal(nodes.comparison.kids.length, 3);
  nodes.scenario.value = "present";
  nodes.scenario.handlers.change();
  assert.equal(nodes.summary.kids[0].textContent, "Reranking is enough here");
  nodes.merge.value = "rrf";
  nodes.merge.handlers.change();
  assert.match(nodes.comparison.kids[2].kids[1].textContent, /merged by rank/);
  const previous = nodes.comparison.kids;
  nodes.less.value = "cooking";
  const event = { preventDefault() {} };
  nodes.preferences.handlers.submit(event);
  assert.equal(nodes.error.hidden, false);
  assert.equal(nodes.comparison.kids, previous);
  nodes.preferences.handlers.reset(event);
  assert.equal(nodes.error.hidden, true);
  assert.equal(nodes.less.value, "gaming");
  assert.equal(nodes.merge.value, "reserved");
  nodes.scenario.value = "scarce";
  nodes.scenario.handlers.change();
  assert.equal(nodes.summary.kids[0].textContent, "Limited by supply");
});
