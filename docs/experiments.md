# Experiment notes

## Data and split

With seed 42, I sampled 20,000 users and scored a catalogue of 60,015 videos. Within each user sequence, I held out the final interaction for the original test split and the preceding one for validation. The main comparison used 15,000 validation users after reserving 5,000 for weight selection. All six models used the same catalogue, history mask and deterministic tie rule. This is an ordered split within each user, not a single calendar cutoff.

The earlier interactions form the training set (142,781 interactions). The [model comparison notebook](../notebooks/01_model_comparison.ipynb) builds that split from the original data and trains the GRU and fusion gate. The training set and any derived user histories are not bundled with the repository.

The original test split was used during development. For the final check, I froze the settings and sampled 1,000 users outside the original sample, restricted to users whose recent history and target were in the existing catalogue. That measures generalisation to new users of the same platform and catalogue, not to unseen videos or a different platform.

## Model comparison

Title and cover profiles average the most recent interaction vectors with greater weight on newer items. The ranking encoders were [Qwen3-Embedding-0.6B](https://arxiv.org/abs/2506.05176) and [SigLIP 2](https://arxiv.org/abs/2502.14786), respectively. Both encoders were frozen. I trained the GRU and the small gating network in PyTorch.

| Model | Validation Recall@20 | Validation nDCG@20 | New-user Recall@20 | New-user nDCG@20 |
|---|---:|---:|---:|---:|
| Popularity | 0.000667 | 0.000267 | 0.000000 | 0.000000 |
| GRU | 0.000533 | 0.000183 | 0.001000 | 0.001000 |
| Qwen3 title | 0.033000 | 0.014133 | 0.025000 | 0.009941 |
| SigLIP 2 cover | 0.012867 | 0.005599 | 0.013000 | 0.004981 |
| Fixed fusion | 0.034667 | 0.014828 | 0.025000 | 0.009811 |
| Learned gate | 0.010133 | 0.003769 | 0.011000 | 0.004696 |

For fixed fusion minus title only, the validation nDCG@20 difference was +0.000695 (paired 95% bootstrap interval −0.000079 to +0.001555). On new users it was −0.000130 (−0.003249 to +0.002740). Neither interval supports a clear gain from covers. With one target per user, Recall@20 is the proportion of users whose next interaction appears in the top 20; nDCG also rewards putting it higher.

## Preference control

The ranker takes separate “more” and “less” phrases. It scores candidate titles against the difference between their Qwen3 vectors. The final ranking uses 70% scaled base relevance, 30% scaled preference score, and a 0.05 penalty for similarity to an item already selected. A separate [MiniLM encoder](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) scores preference alignment and diversity.

| Validation ablation (120 cases) | Next-interaction hits@20 | Preference alignment | Near-duplicate rate |
|---|---:|---:|---:|
| Base | 4 | −0.060603 | 5.80% |
| Preference only | 3 | −0.046314 | 5.52% |
| Diversity only | 4 | −0.060908 | 5.68% |
| Preference + diversity | 3 | −0.046395 | 5.34% |

Only 13 of the 120 historical targets made it into the 200 candidates on validation. That is a retrieval limit: no reranker can recover items it does not receive. These targets are historical interactions, not labels for the newly requested topics. I would check whether requested topics are available in the candidate pool before trying more reranking weights.

## Running the experiments

The command in the [README](../README.md) is the quick, offline demo. The notebooks contain the original experiment workflow with saved outputs cleared.

1. In Colab with a GPU, open [01_model_comparison.ipynb](../notebooks/01_model_comparison.ipynb). It uses Google Drive for data, embeddings and checkpoints. Review the data download cells and obtain MicroLens metadata and covers from the [dataset project](https://github.com/westlake-repl/MicroLens) under its usage conditions before running. The cover archives are several GB; a fresh run is not a quick start.
2. Keep the generated caches in the same project folder and open [02_new_user_evaluation.ipynb](../notebooks/02_new_user_evaluation.ipynb). It uses the frozen checkpoints and stored embeddings.
3. Run [03_preference_ablation.ipynb](../notebooks/03_preference_ablation.ipynb) with the same project folder and a GPU to reproduce the four validation settings.

The default project folder is `short_video_recommender` in Google Drive. Only open pickle and checkpoint files generated in your own run. The published numbers come from saved Colab runs; I did not rerun full training when packaging the project.
