# Designing a feed that can respond to a change of mind

Past interactions give a feed a useful starting point. In short-video and livestream operations, I also saw why that starting point is incomplete: someone can change what they want faster than their history can change. The scope here is one request for more and less of a topic, applied to the next feed list. It does not replace the user's long-term profile.

## When to change the shortlist

The prototype holds the candidate budget at six and the feed at four clips. The baseline uses history for both steps. The first variant uses a weighted request score to reorder that same shortlist. The second reserves up to two candidate slots for the requested topic, fills the rest from history without duplicates, and uses exactly the same reranking rule. Holding that rule fixed isolates the candidate decision in these examples.

| Simulated case | What happened with the default request | Decision |
|---|---|---|
| A shift in interest | Travel was 0/6 in the original pool. The expanded pool includes two travel clips, both shown. Average history fit drops from 0.85 to 0.67 versus reranking alone. | Test a second candidate source when the history pool does not cover the request. |
| Topic already present | The original pool already includes two cooking clips. Both strategies show those two clips after reranking. | Start with reranking when the pool already has enough relevant candidates. |
| Limited supply | The only design clip enters the expanded pool, but does not make the feed at the fixed weight. The expanded feed shows three gaming clips versus two with reranking alone. | Do not reserve slots unconditionally. Check both available supply and what actually reaches the feed. |

The scores and topic labels in this page are constructed. They show behaviour under controlled inputs, not estimates of viewer behaviour. The 65/35 score and two reserved slots are prototype settings, not optimised production parameters.

## Open-source component

The merge control also runs a browser port of [ranx Reciprocal Rank Fusion](https://github.com/AmenRa/ranx/blob/master/ranx/fusion/rrf.py) and its [CombSUM step](https://github.com/AmenRa/ranx/blob/master/ranx/fusion/comb_sum.py), with the upstream [MIT notice](demo/vendor/ranx-LICENSE.txt). The port uses arrays instead of Python `Run` objects. It takes up to six IDs from each candidate source, sums `1/(60 + position)` for appearances in each list, and keeps the top six distinct IDs. The final reranking rule is unchanged.

In the preset where cooking is already in the pool, the two-slot policy shows two cooking clips and the fusion policy shows three, while past-interest fit drops from 0.88 to 0.85. In the low-supply preset, neither policy produces a design result in the top four. Those are reproducible scenario outcomes, not claims about real users or a reason to select fusion everywhere.

## What I would measure next

The [offline experiments](experiments.md) compared title, cover and behaviour signals and found no clear new-user gain from adding covers. A separate validation diagnostic also found that only 13 of 120 next historical interactions reached the candidate pool. That is a reason to inspect availability early, not evidence that a new candidate source improves satisfaction.

For the next evaluation, I would compare history retrieval plus reranking against request-aware retrieval plus the same reranker. I would collect separately judged topic matches, keep the candidate budget fixed, and report results separately for requests already represented in the pool, missing from the pool and limited by content supply. The primary measure is requested-topic clips in the top positions; unwanted-topic exposure is a guardrail alongside historical ranking relevance. For a live pilot, I would also check quick skips and negative feedback after the request before making any claim about engagement or retention.
