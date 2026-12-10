"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { compare, topics } = require("./ranking.js");

const root = path.resolve(__dirname, "../..");
test("browser and Python rerank the same fixtures in the same order", () => {
  const code = [
    "from demo import compare, TOPICS, VIDEOS",
    "import json",
    "print(json.dumps({f'{a}/{b}/{k}': compare(a,b,k) for a in TOPICS for b in TOPICS",
    "  for k in range(1,len(VIDEOS)+1) if a != b}))",
  ].join("\n");
  const result = spawnSync("python3", ["-c", code], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const expected = JSON.parse(result.stdout);
  for (const [key, orders] of Object.entries(expected)) {
    const [more, less, limit] = key.split("/");
    const { before, after } = compare(more, less, Number(limit));
    assert.deepEqual([before.map((c) => c.title), after.map((c) => c.title)], orders, key);
    assert.equal(new Set(after.map((c) => c.id)).size, after.length);
  }
  assert.equal(Object.keys(expected).length, topics.length * (topics.length - 1) * 6);
});

test("invalid preference pairs and limits are rejected", () => {
  for (const input of [
    ["travel", "travel"], ["weather", "travel"], ["travel", "gaming", 0],
    ["travel", "gaming", 9], ["travel", "gaming", 1.5],
  ]) assert.throws(() => compare(...input), RangeError);
});

test("page handlers render rankings, validate requests and reset the form", () => {
  function element() {
    return {
      attributes: new Map(), children: [], handlers: {}, dataset: {},
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      setAttribute(name, value) { this.attributes.set(name, value); },
      removeAttribute(name) { this.attributes.delete(name); },
      addEventListener(event, handler) { this.handlers[event] = handler; },
      focus() { this.focused = true; },
    };
  }
  const ids = ["preferences", "more", "less", "error", "before", "after", "active-preference", "summary"];
  const nodes = Object.fromEntries(ids.map((id) => [id, element()]));
  const document = { querySelector: (id) => nodes[id.slice(1)], createElement: element };
  const html = fs.readFileSync(path.join(root, "docs/before-after.html"), "utf8");
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), id);
  const scripts = [...html.matchAll(/<script src="([^"]+)" defer>/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ["demo/ranking.js", "demo/demo.js"]);
  assert.ok(fs.existsSync(path.join(root, "docs/demo/styles.css")));
  nodes.more.value = "travel";
  nodes.less.value = "gaming";
  const context = vm.createContext({ document });
  for (const file of scripts) vm.runInContext(fs.readFileSync(path.join(root, "docs", file), "utf8"), context);
  const event = { preventDefault() {} };
  const order = (name) => Array.from(nodes[name].children, (li) => li.children[1].children[0].textContent);
  const expected = (more, less) => compare(more, less).after.map((clip) => clip.title);

  assert.deepEqual(order("after"), expected("travel", "gaming"));
  assert.match(nodes.summary.textContent, /More travel, less gaming/);
  nodes.more.value = "cooking";
  nodes.preferences.handlers.submit(event);
  assert.deepEqual(order("after"), expected("cooking", "gaming"));
  assert.match(nodes.summary.textContent, /new clip/);
  nodes.less.value = "cooking";
  nodes.preferences.handlers.submit(event);
  assert.equal(nodes.error.hidden, false);
  assert.equal(nodes.less.attributes.get("aria-invalid"), "true");
  assert.deepEqual(order("after"), expected("cooking", "gaming"));
  nodes.preferences.handlers.reset(event);
  assert.equal(nodes.error.hidden, true);
  assert.equal(nodes.less.attributes.has("aria-invalid"), false);
  assert.deepEqual(order("after"), expected("travel", "gaming"));
});
