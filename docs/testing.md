# Demo verification

These checks verify the demo implementation. For offline model performance, see the [experiment notes](experiments.md).

| Check | What it verifies |
|---|---|
| [Python unit tests](../test_demo.py) | Reranking and validation in the command-line demo |
| [Browser demo tests](demo/test-ranking.js) | Python and JavaScript produce the same order for 36 input combinations; invalid requests are rejected and reset restores the default view |
| [Original before-and-after demo](https://vivianouyang57.github.io/short-video-recommender/before-after.html) | Selecting **More travel / Less gaming** moves *A weekend on the coast* from second to first. |
| [Feed Lab tests](demo/test-strategy.js) | Checks fixed pool size, no duplicates, default scenarios, metric counts, invalid requests and scenario/reset interactions. |

From the repository root, run:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -q
PYTHONDONTWRITEBYTECODE=1 node --test docs/demo/test-*.js
```
