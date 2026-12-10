"use strict";

const mergeRanks = typeof module === "undefined" ? reciprocalRankFusion : require("./vendor/ranx-rrf.js");

const feedStrategy = (() => {
  const poolSize = 6;
  const feedSize = 4;
  const reserved = 2;
  const library = {
    travel: ["A train ride through the Alps", "A weekend on the coast", "Two days in Kyoto", "A quiet night in Seoul"],
    gaming: ["A close game in the final round", "A new co-op game to try", "How I beat the final boss", "Three tricks for ranked matches"],
    cooking: ["Making dumplings at home", "Three ways to cook rice", "The five-minute noodle sauce", "Baking sourdough before work"],
    design: ["A typeface drawn by hand", "Reworking a coffee shop menu", "How a poster goes to print", "Picking a palette for a tiny room"],
  };
  const scenarios = {
    shift: {
      detail: "Recent activity leans toward gaming and cooking. The preset request is for travel instead.",
      more: "travel", less: "gaming",
      history: { travel: .42, gaming: .94, cooking: .79, design: .52 },
    },
    present: {
      detail: "The viewer already sees some cooking clips. The preset request reinforces an interest the feed knows about.",
      more: "cooking", less: "gaming",
      history: { travel: .39, gaming: .93, cooking: .85, design: .53 },
    },
    scarce: {
      detail: "This catalogue has only one design clip. Changing the ranking cannot create more supply.",
      more: "design", less: "gaming",
      history: { travel: .56, gaming: .94, cooking: .81, design: .35 },
      supply: { design: 1 },
    },
  };

  function simulate(scenario, more, less, merge = "reserved") {
    if (!Object.hasOwn(scenarios, scenario)) throw new RangeError("Unknown scenario.");
    if (merge !== "reserved" && merge !== "rrf") throw new RangeError("Unknown merge policy.");
    if (!Object.hasOwn(library, more) || !Object.hasOwn(library, less) || more === less) {
      throw new RangeError("Choose two different topics.");
    }
    const setup = scenarios[scenario];
    const byHistory = (a, b) => b.history - a.history || a.id.localeCompare(b.id, "en");
    const catalogue = Object.entries(library).flatMap(([topic, titles]) =>
      titles.slice(0, setup.supply?.[topic] ?? titles.length).map((title, i) => ({
        id: `${topic}-${i}`, title, topic, history: setup.history[topic] - .025 * i,
      })),
    ).sort(byHistory);
    const historyPool = catalogue.slice(0, poolSize);
    const preferredClips = catalogue.filter((clip) => clip.topic === more);
    const shortlist = preferredClips.slice(0, reserved);
    const shortlisted = new Set(shortlist.map(({ id }) => id));
    const reservedPool = [...shortlist, ...catalogue.filter(({ id }) => !shortlisted.has(id))].slice(0, poolSize);
    const byId = new Map(catalogue.map(clip => [clip.id, clip]));
    const toIds = (list) => list.slice(0, poolSize).map(({ id }) => id);
    const expandedPool = merge === "rrf"
      ? mergeRanks([toIds(historyPool), toIds(preferredClips)]).slice(0, poolSize).map(id => byId.get(id))
      : reservedPool;
    const direction = (clip) => clip.topic === more ? 1 : clip.topic === less ? 0 : .5;
    const score = (clip) => .65 * clip.history + .35 * direction(clip);
    const rerank = (pool) => [...pool].sort((a, b) => score(b) - score(a) || byHistory(a, b)).slice(0, feedSize);
    const fixedIds = new Set(historyPool.map(({ id }) => id));
    const report = (pool, feed) => ({
      pool, feed,
      available: pool.filter((clip) => clip.topic === more).length,
      preferred: feed.filter((clip) => clip.topic === more).length,
      muted: feed.filter((clip) => clip.topic === less).length,
      averageHistory: feed.reduce((sum, clip) => sum + clip.history, 0) / feed.length,
    });
    return {
      catalogSize: catalogue.length,
      catalogueMatches: preferredClips.length,
      history: report(historyPool, historyPool.slice(0, feedSize)),
      rerank: report(historyPool, rerank(historyPool)),
      retrieve: report(expandedPool, rerank(expandedPool)),
      added: expandedPool.filter(({ id }) => !fixedIds.has(id)).map(({ id }) => id),
    };
  }

  return { simulate, scenarios, poolSize, feedSize, reserved };
})();

if (typeof module !== "undefined") module.exports = feedStrategy;
