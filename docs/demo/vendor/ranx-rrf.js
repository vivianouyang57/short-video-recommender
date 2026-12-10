"use strict";

// Copyright (c) 2020 Elias Bassani
// SPDX-License-Identifier: MIT
// Browser port of ranx's _rrf_score and CombSUM accumulation.
// Source: https://github.com/AmenRa/ranx/blob/master/ranx/fusion/rrf.py
// Full licence: ./ranx-LICENSE.txt
function reciprocalRankFusion(lists, k = 60) {
  if (!Number.isFinite(k) || k < 0) throw new RangeError("RRF k must be non-negative.");
  const totals = new Map();
  for (const rankedIds of lists) {
    // Upstream Run inputs already have unique IDs. Enforce that property here.
    const uniqueIds = [...new Set(rankedIds)];
    uniqueIds.forEach((id, i) => {
      totals.set(id, (totals.get(id) ?? 0) + 1 / (k + i + 1));
    });
  }
  // Stable sort preserves first source order for exact ties.
  return [...totals].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

if (typeof module !== "undefined") module.exports = reciprocalRankFusion;
