# User-Controlled Short-Video Recommendations

[**Open the live demo**](https://vivianouyang57.github.io/short-video-recommender/) · [How it works](#how-it-works) · [Results](#what-i-found) · [Test evidence](docs/testing.md) · [Run locally](#run-locally)

I built a short-video recommender that lets people say what they want to see more of and what they want to see less of. The idea came from working in short-video and livestream operations: past interactions tell you what someone did, not necessarily what they want next.

[![Live demo: selecting more travel and less gaming moves a travel clip into the top spot](docs/screenshots/interactive-demo.jpg)](https://vivianouyang57.github.io/short-video-recommender/)

*The browser demo uses six synthetic clips to show how the same candidates move before and after a request. The offline experiments below use MicroLens-1M.*

**20,000 sampled users · 60,015 videos · 6 ranking approaches · 1,000 separate users for the final check**

## How it works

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

Open [`docs/index.html`](docs/index.html) from a local copy in your browser. Pick two different topics to see which clips move, leave or enter the top three. No install, GPU or dataset download is needed.

The same example is available on the command line:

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
