"use strict";

// The Python CLI uses the same demonstration inputs and scoring rules.
const ranking = (() => {
  const topics = { travel: [1, 0, 0], gaming: [0, 1, 0], cooking: [0, 0, 1] };
  const clips = [
    { id: "final-round", topic: "gaming", title: "A close game in the final round", text: .90, cover: .85, vector: [.03, 1, 0] },
    { id: "coast", topic: "travel", title: "A weekend on the coast", text: .83, cover: .81, vector: [1, .05, .05] },
    { id: "kyoto", topic: "travel", title: "Two days in Kyoto", text: .79, cover: .86, vector: [.88, .02, .22] },
    { id: "rice", topic: "cooking", title: "Three ways to cook rice", text: .65, cover: .74, vector: [.05, .02, 1] },
    { id: "co-op", topic: "gaming", title: "A new co-op game to try", text: .72, cover: .65, vector: [.02, .97, .04] },
    { id: "dumplings", topic: "cooking", title: "Making dumplings at home", text: .64, cover: .61, vector: [.06, .02, .96] },
  ];

  function dot(a, b) {
    return a.reduce((sum, value, i) => sum + value * b[i], 0);
  }

  function unit(vector) {
    const length = Math.sqrt(dot(vector, vector));
    return vector.map((value) => value / length);
  }

  function scale(values) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    return values.map((value) => (value - min) / (max - min + 1e-8));
  }

  function compare(more, less, k = 3) {
    if (!Object.hasOwn(topics, more) || !Object.hasOwn(topics, less) || more === less) {
      throw new RangeError("Choose two different topics.");
    }
    if (!Number.isInteger(k) || k < 1 || k > clips.length) {
      throw new RangeError("Invalid recommendation count.");
    }
    const candidates = clips.map((clip, i) => ({
      clip, i, score: .6 * clip.text + .4 * clip.cover,
    })).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, 200);
    const direction = unit(topics[more].map((value, i) => value - topics[less][i]));
    const vectors = candidates.map(({ clip }) => unit(clip.vector));
    const relevance = scale(candidates.map(({ score }) => score));
    const preference = scale(vectors.map((vector) => dot(vector, direction)));
    const chosen = [];

    while (chosen.length < k) {
      let best = -1;
      let bestScore = -Infinity;
      for (let j = 0; j < candidates.length; j++) {
        if (chosen.includes(j)) continue;
        const similarity = chosen.length
          ? Math.max(...chosen.map((i) => dot(vectors[j], vectors[i])))
          : 0;
        const score = .70 * relevance[j] + .30 * preference[j] - .05 * similarity;
        if (score > bestScore) {
          best = j;
          bestScore = score;
        }
      }
      chosen.push(best);
    }

    const entry = ({ clip: { id, topic, title } }) => ({ id, topic, title });
    return {
      before: candidates.slice(0, k).map(entry),
      after: chosen.map((i) => entry(candidates[i])),
    };
  }

  return { compare, topics: Object.keys(topics) };
})();

if (typeof module !== "undefined") module.exports = ranking;
