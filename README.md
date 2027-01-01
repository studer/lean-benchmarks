<div align="center">

<img src="docs/cover.svg" alt="Lean Benchmarks" width="100%">

**How quickly can local models on Apple silicon produce proofs that Lean accepts?**

[Leaderboard](https://studer.github.io/lean-benchmarks/) · [120 trials](docs/trials.csv) · [Statements](docs/tasks.json) · [Rebuild](#rebuild-and-publish) · [Licence and data](#licence-and-data)

</div>

Compare **eight configurations** on an Apple M5 Max with 64 GB of unified memory. Each ran the same three statements with five seeds per statement, for 120 Maki trials and 24.53 hours of solving time.

[Search all experiments](https://studer.github.io/lean-benchmarks/) or jump to the [main benchmark](https://studer.github.io/lean-benchmarks/?study=main), [three finalists on shared seeds](https://studer.github.io/lean-benchmarks/?study=matched) or [restricted graph tests](https://studer.github.io/lean-benchmarks/?problem=151). Select two to four setups and choose **Compare** to chart time, verification rate, throughput or Lean checks. The breakdown uses a common scale across problems, or across seeds when you filter to one problem. Choose **Table** for individual results. Open a model name for individual trials. The CSV button exports the current view.

Some experiments reuse trials. The shared-seed view combines the paired finalists with the four corresponding Muse seeds from five.csv. The Nano screen adds probe details to the existing #83 attempts. Compare within an experiment to keep time budgets and task coverage consistent.

## Results

118 of 120 attempts succeeded. Among the six configurations with 15 successes, Muse EfficientThink Q4 on Splash finished first by total time. KLDQ was only about 80 seconds behind across all 15 trials. The ordering could change with another set of seeds.

The repeated runs all have a one-hour ceiling. For each problem, each configuration gets five trials. A timeout costs the full hour. Rank by number verified, then total seconds. Compare median successful time separately to see typical latency without timeouts. The two runs with timeouts remain in the data.

## What to compare

- **Model and engine are paired.** Worker counts, effort and quantisation differ. This is a comparison of tuned setups. The data cannot isolate the effect of a single setting.
- The tasks use fixed, formalised statements associated with Erdős #1, #30 and #83. Check the exact statements before interpreting a success. These are known mathematical targets. No claim of resolving an open problem follows from passing them.
- The separate #151 experiment uses a restricted graph statement on 28 vertices. Only an independent set of size 8 counts. A size-7 proof is a useful intermediate result. Keep 300k aggregate token trials separate from 2h wall-clock retries. Each strategy and budget has one attempt.
- The Lean judge fixes the theorem statement, checks candidate tactics, rejects placeholders and checks declared axiom dependencies. The runner replays successful submissions. These CSVs contain recorded outcomes, not proof certificates. The public framework is a separate implementation snapshot and cannot guarantee identical model outputs.

## Files and units

In trials.csv, n is the problem, rep the repeat number, seed the base seed, cc the worker count and limit the generation limit per request. sec is solve time in seconds. tokens counts completed output, api sums request durations across workers, requests counts requests and checks counts Lean submissions. Aggregate wall tok/s divides total tokens by total sec. Summed request time can exceed elapsed time. The website rounds times to the nearest second and shows hours, minutes and seconds.

In strategies.csv, target is the SHA-256 of the exact UTF-8 statement. seven records the first size-7 milestone in seconds when present. output excludes unfinished streams. charged can include uncertain reservations for aborted calls. A cancelled call charged the entire 8,192-token reservation in the hybrid 300k run, although the engine reported 12 generated on that stream. All three size-7 successes in that round fell within the common completed-output cutoff of 291,808.

## Rebuild and publish

Run `python3 build.py` from the repository root to validate the inputs and regenerate the dashboard tables from the CSVs. Run `node test-results.js` to check grouping, filtering and comparison totals. Open [docs/index.html](docs/index.html) in a browser. The dashboard works offline with no API key. Commit changed CSVs together with their generated JavaScript. GitHub Pages serves `docs/` on `main`.

## Two-hour retries

All three parallel strategies reached size 7. Independent replay verified all three milestone proofs. Parallel relays reached seven in 18:04, the hybrid in 21:23 and standard parallel in 38:50. None reached eight. Only standard parallel needed more than 300,000 tokens to reach seven in this round. The previous shorter trials produced a different ordering. [Maths Lab framework](https://github.com/studer/maths-lab)

## Mistral 5 Nano screening

[See the separate results](docs/nano.csv) for NemoChonk Nano 95B A7B Preview. The two MLX and eleven GGUF checkpoints share one local tlwu DFlash2 draft on Splash 1.9.3. The MTP suffix identifies a checkpoint. We selected DFlash2 for decoding. Tests ran serially after downloads finished. Maki 0.8.3 used two concurrent workers, base seed 110000, high effort, 256K context and fresh tactic submissions on the same #83 target. A 900-second clock starts after the tool probe. Success requires independent Lean replay.

The tool test checks a function call and return value. The marker checks whether the template preserves a synthetic reasoning field across the tool call. History counts show how many follow-up requests included a reasoning field and how many included a tool result. They cannot establish how the model used the information. Wall throughput counts completed tokens across both workers per solving second. A single seed makes these results exploratory. Keep them separate from the five-seed leaderboard.

All 12 checkpoints that loaded passed the tool probe and independent proof replay. Splash reported that bleugreen oQ3h v2 requires a Qwen4Exp target. This is a load error. Only UD-Q4_K_XL and UD-Q8_K_XL streamed routed experts from SSD. Their initial expert slots covered 79% and 72% respectively. Splash estimated capacity for one simultaneous request alongside a full 256K context on these two. Short requests may still overlap.

The fastest solve took 2m50s with ISTA-DASLab GSQ-RCO IQ3_S. The next four times were within four seconds of each other. Additional seeds and harder tasks would help distinguish these setups.

### Follow-up on #30 and #1

[Compare all three targets](https://studer.github.io/lean-benchmarks/#nano-suite) · [Per-trial CSV](docs/nano-suite.csv)

The twelve checkpoints that loaded keep their original #83 measurements. Each receives a fresh hour on each of #30 and #1, regardless of the other outcome. The same engine, draft, effort, context, two workers and base seed apply. There is no 15-minute first-submission cutoff on these follow-ups. Each trial starts with a fresh context and cache. The solve clock excludes loading, tool probes and final independent replay. A timeout is charged 3,600 seconds. Aggregate wall tokens/s uses summed completed output divided by summed solve time. This is a single-seed comparison.

### Fresh seeds on Splash 1.9.3

[Paired trials](docs/matched.csv) compare the first-round winner, Unsloth Nano UD-IQ3_XXS, with Muse EfficientThink Q4_LynnStyle. The model column includes the base seed. Each ran all three statements with seeds 220000, 330000, 440000 and 550000. The order alternated by seed and task. Each model used its own compatible draft. Both verified 12/12. Aggregate solve times were 7,319 s for Nano and 6,444 s for EfficientThink. Nano spent 1,255 s longer on #30 at seed 330000 alone, so this comparison is sensitive to individual trials.

The separate Muse GGUF screen uses the original base seed of 110000 on all three statements, 900 seconds for #83 and 3,600 seconds each for #30 and #1. It covers nine Unsloth and four ISTA-DASLab GSQ-RCO checkpoints on the same Splash and Maki versions as the paired trials.

## Hybrid 2.1 repair comparison

[Paired results](docs/hybrid151-comparison.csv) · [Original CSV](docs/hybrid151.csv) · [Repair changes](https://github.com/studer/maths-lab/commit/60db7027fc787c66681e1713fa5597619d9f5ad1)

The restricted #151 statement, seed 110000, two workers, high effort, 256K context, model-specific drafts, Splash 1.9.3 and Maki 0.8.3 match across the Mistral UD-IQ3_XXS trials. Both started fresh. The operator stopped the repair run at 3,797.551 seconds. The comparison truncates the original run to that same elapsed time. Neither size seven nor eight was verified within either window. The stopped trial is excluded from two-hour rankings. The Muse trials are original baselines only. No operator hints were used. The judge checks size 6 and 7 separately if submitted. Only size 8 solves this target.

Checks count distinct main submissions recorded by the runner. The repair version preserves an editable draft when a new submission fails the input guard. Such rejected submissions can be logged separately, so counts are descriptive. Edit and full calls include repeats, invalid submissions and unsuccessful attempts. Reviews count recorded critic responses. Timings are in seconds. Output counts completed generations by the matched cutoff, including critic work. Automatic recoveries use the original deadline. A restarted run is indicative only. This is a single-seed comparison of the complete update.

## Licence and data

The [BSD 3-Clause licence](LICENSE) covers the original code and documentation. The benchmark data, including the CSVs, generated data tables and task statements, are outside this licence grant. Third-party material remains subject to its original terms.

---

[Théo Studer](https://studer.github.io/) · [All projects](https://studer.github.io/#projects)
