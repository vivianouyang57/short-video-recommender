"""Offline example of preference reranking with synthetic features."""

import argparse
from math import sqrt


TOPICS = {
    "travel": (1., 0., 0.),
    "gaming": (0., 1., 0.),
    "cooking": (0., 0., 1.),
}

# Title, title similarity, cover similarity, and a hand-set title vector.
VIDEOS = [
    ("A close game in the final round", .90, .85, (.03, 1., 0.)),
    ("A weekend on the coast", .83, .81, (1., .05, .05)),
    ("Two days in Kyoto", .79, .86, (.88, .02, .22)),
    ("Three ways to cook rice", .65, .74, (.05, .02, 1.)),
    ("A new co-op game to try", .72, .65, (.02, .97, .04)),
    ("Making dumplings at home", .64, .61, (.06, .02, .96)),
]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def unit(vector):
    length = sqrt(dot(vector, vector))
    if not length:
        raise ValueError("A zero vector has no direction.")
    return tuple(x / length for x in vector)


def scale(values):
    low, high = min(values), max(values)
    return [(v - low) / (high - low + 1e-8) for v in values]


def compare(more, less, k=3):
    """Return the base and controlled titles, using the same candidates."""
    if more == less:
        raise ValueError("Choose different topics for more and less.")
    if not 1 <= k <= len(VIDEOS):
        raise ValueError(f"k must be between 1 and {len(VIDEOS)}.")

    base = [.6 * title + .4 * cover for _, title, cover, _ in VIDEOS]
    candidates = sorted(range(len(VIDEOS)), key=lambda i: (-base[i], i))[:200]
    direction = unit(tuple(a - b for a, b in zip(TOPICS[more], TOPICS[less])))
    vectors = [unit(VIDEOS[i][3]) for i in candidates]
    relevance = scale([base[i] for i in candidates])
    preference = scale([dot(vector, direction) for vector in vectors])

    chosen = []
    for _ in range(k):
        def score(j):
            penalty = max((dot(vectors[j], vectors[i]) for i in chosen), default=0.)
            return .70 * relevance[j] + .30 * preference[j] - .05 * penalty

        best = max((j for j in range(len(candidates)) if j not in chosen), key=score)
        chosen.append(best)

    before = [VIDEOS[i][0] for i in candidates[:k]]
    after = [VIDEOS[candidates[j]][0] for j in chosen]
    return before, after


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--more", choices=TOPICS, default="travel")
    parser.add_argument("--less", choices=TOPICS, default="gaming")
    parser.add_argument("--k", type=int, default=3)
    args = parser.parse_args()
    try:
        before, after = compare(args.more, args.less, args.k)
    except ValueError as error:
        parser.error(str(error))
    print(f"More {args.more}; less {args.less} (synthetic example)")
    print("\nRank | Before | After")
    for rank, (left, right) in enumerate(zip(before, after), 1):
        print(f"{rank} | {left} | {right}")


if __name__ == "__main__":
    main()
