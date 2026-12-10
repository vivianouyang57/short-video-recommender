# Designing a feed that can respond to a change of mind

Past interactions give a feed a useful starting point. In short-video and livestream operations, I also saw why that starting point is incomplete: someone can change what they want faster than their history can change. The scope here is one request for more and less of a topic, applied to the next feed list. It does not replace the user's long-term profile.

## When to change the shortlist

The prototype holds the candidate budget at six and the feed at four clips. The baseline uses history for both steps. The first variant uses a weighted request score to reorder that same shortlist. The second reserves up to two candidate slots for the requested topic, fills the rest from history without duplicates, and uses exactly the same reranking rule. Holding that rule fixed isolates the candidate decision in these examples.

| Simulated case | What happened with the default request | Decision |
|---|---|---|
| A shift in interest | Travel was 0/6 in the original pool. The expanded pool includes two travel clips, both shown. Average history fit drops from 0.85 to 0.67 versus reranking alone. | Test a second candidate source when the history pool does not cover the request. |
| Topic already present | The original pool already includes two cooking clips. Both strategies show those two clips after reranking. | Start with reranking when the pool already has enough relevant candidates. |
| Limited supply | The only design clip enters the expanded pool, but does not make the feed at the fixed weight. The expanded feed shows three gaming clips versus two with reranking alone. | Do not reserve slots unconditionally. Check both available supply and what actually reaches the feed. |

The prototype gives history 65% of the reranking score and the current request 35%.

## What I would measure next

The [offline experiments](experiments.md) showed no clear gain from adding covers for new users. Since only 13 of 120 next interactions reached the candidate pool in one validation check, I would look at what lands in the shortlist before tuning the reranker again.

For the next test, I would give both strategies the same shortlist size and reranker, then have topic matches judged independently. The main measure would be how many of the first few clips match the request. I’d also track clips the viewer asked to see less of and report results separately for the three supply scenarios. In a live pilot, I’d look at quick skips and negative feedback after the request.
