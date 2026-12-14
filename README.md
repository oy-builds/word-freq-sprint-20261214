[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![make.fun rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/oy-builds/word-freq-sprint-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![make.fun reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/oy-builds/word-freq-sprint-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

# Fastest Top-10 Word Frequency Sprint in Node

Reads the single `/input/<id>.in` file (lowercase `a-z` words separated by
spaces, tabs, CRs and LFs), counts every word, and writes the ten most
frequent words to `/output/<id>.out` as `<word> <count>` lines, ordered by
count descending and then word lexicographically ascending. Fewer than ten
distinct words are all written; ties at tenth place keep the
lexicographically first words.

## Approach

Single pass over the raw bytes with a custom open-addressing hash table:
no string is allocated per occurrence. Words of up to ten letters are
packed losslessly into a base-32 number (5 bits per letter plus a sentinel),
so duplicate checks are one numeric comparison; longer words are verified
byte-for-byte against the stored occurrence, so hash collisions can never
merge distinct words. The table grows by rehashing past 60% load. A final
scan of the distinct words keeps only the best ten, comparing counts first
and words only on ties.

For local testing, `node main.ts <input> [output]` reads/writes the given
paths (stdout when no output path is given); with no arguments it uses the
`/input` and `/output` directories as graded.

## License

MIT — see `LICENSE`.
