import unittest

from demo import VIDEOS, compare


class RerankingTest(unittest.TestCase):
    def test_travel_request_promotes_the_coast(self):
        before, after = compare("travel", "gaming")
        self.assertEqual(before[0], "A close game in the final round")
        self.assertEqual(after[0], "A weekend on the coast")

    def test_only_the_original_candidates_are_ranked(self):
        before, after = compare("cooking", "gaming", len(VIDEOS))
        self.assertEqual(len(set(after)), len(VIDEOS))
        self.assertCountEqual(before, after)

    def test_repeated_request_gives_same_order(self):
        self.assertEqual(compare("gaming", "travel"), compare("gaming", "travel"))

    def test_invalid_request(self):
        with self.assertRaises(ValueError):
            compare("travel", "travel")
        with self.assertRaises(ValueError):
            compare("travel", "gaming", 0)


if __name__ == "__main__":
    unittest.main()
