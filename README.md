# Short-Video Feed Lab

[**Try the live prototype**](https://vivianouyang57.github.io/short-video-recommender/) · [Product decisions](docs/product-case.md) · [Offline results](#what-i-found) · [Run locally](#run-locally)

What should a short-video feed do when someone asks for more of a topic they rarely watch? I built a prototype that compares reordering the existing feed with bringing in candidates from the requested topic. The question came from my work in short-video and livestream operations: users’ past activity doesn’t always tell you what they want right now.

Try **A shift in interest**, then **The topic is already in the pool**. Compare which clips can be considered, which are shown, and how much of the feed’s fit to past interests you give up. In the third scenario, there is barely any supply for the requested topic.

Under **Candidate merge settings**, switch to rank fusion to try a browser port of the MIT-licensed [ranx](https://github.com/AmenRa/ranx) implementation. It combines the history and request lists by position; the final reranker stays the same. [Source and licence](docs/product-case.md#open-source-component).

The browser scenarios use a simulated catalogue to make those differences visible. The MicroLens-1M study below evaluated the original rankers and reranking; it did not test the new candidate strategy.

**20,000 sampled users · 60,015 videos · 6 ranking approaches · 1,000 separate users for the final check**

## Offline experiment setup

1. **Rank candidates.** Build a profile from recent interactions and use title and cover similarity to rank the catalogue. The fixed title-and-cover model passes its top 200 to the reranker.
2. **Apply the request.** Give candidates a higher or lower score based on the requested topics, and reduce the chance of showing titles that closely resemble items already selected.

I compared six rankers, including a PyTorch GRU and a learned fusion gate. I used frozen Qwen3 embeddings for titles and requests, SigLIP 2 for covers and a separate MiniLM encoder to score topic alignment. See the [scoring rules and ablation](docs/experiments.md#preference-control).

## What I found

| Product question | What the comparison showed |
|---|---|
| Do covers earn their place in the ranker? | Title + cover led on validation, but on **1,000 previously unused users**, it and title-only both recovered **25 of 1,000** next interactions in the top 20. The difference in ranking quality was inconclusive. |
| Can a request change the feed? | Across **120 fixed request cases** on separate users, average title-topic alignment moved from **−0.0594 to −0.0448** after reranking. The shift was in the right direction, but the titles were still closer to the unwanted topics on average. |
| Does a diversity penalty help? | On **120 validation cases** with the same candidate pools, adding the diversity penalty to preference-only ranking brought the near-duplicate pair rate from **5.52% to 5.34%**. |

I'd start with title-only retrieval. Before tuning the reranker further, I'd check how often the first 200 results contain enough videos about the topics people actually request. Better ordering can't make up for missing candidates.

These are offline results. [MicroLens-1M](https://github.com/westlake-repl/MicroLens) uses comment interactions, not watch histories, and the topic requests were predefined. The analysis measures ranked lists, not engagement or user satisfaction. [Full comparisons and confidence intervals](docs/experiments.md#model-comparison).

## Run locally

Open [`docs/index.html`](docs/index.html) from a local copy in your browser to compare the three strategies. No install, GPU or dataset download is needed. See [test evidence](docs/testing.md) for the verification steps.

The [original before-and-after demo](docs/before-after.html) also runs on the command line:

```sh
python3 demo.py --more travel --less gaming
```

## Experiment notebooks

| Notebook | What to look at |
|---|---|
| [Model comparison](notebooks/01_model_comparison.ipynb) | Feature extraction, rankers, common evaluation and the gate diagnostics |
| [New-user evaluation](notebooks/02_new_user_evaluation.ipynb) | Frozen-model comparison and preference evaluation |
| [Preference ablation](notebooks/03_preference_ablation.ipynb) | Preference-only, diversity-only and combined reranking on the same candidates |

See the [Colab run order](docs/experiments.md#running-the-experiments) for the full workflow. The dataset, video covers and model caches are not included.

### Related work

[Google Discover's 2026 announcement](https://blog.google/products-and-platforms/products/search/personalize-search-discover-news/) described letting users type interests into their feed. [Amazon Science](https://www.amazon.science/publications/enabling-user-agency-in-scalable-content-recommendations-with-large-language-models) explored user-editable interest profiles. This project tests a narrower version of the idea: how much a single request can change a short-video list without rebuilding the user's profile.
