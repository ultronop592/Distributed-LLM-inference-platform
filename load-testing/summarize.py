import csv
import glob
import os
import sys


def main():
    results_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "results")
    paths = sorted(glob.glob(os.path.join(results_dir, "*_stats.csv")))
    if not paths:
        print("Error: no *_stats.csv files found in load-testing/results/", file=sys.stderr)
        sys.exit(1)

    print("| Label | Requests | Failures | Req/s | TTFC p50 | TTFC p95 | Total p50 | Total p95 |")
    print("|---|---|---|---|---|---|---|---|")

    for path in paths:
        label = os.path.basename(path).removesuffix("_stats.csv")
        with open(path, newline="") as handle:
            rows = {row.get("Name"): row for row in csv.DictReader(handle)}
        ttfc = rows.get("time_to_first_chunk")
        total = rows.get("total_stream_time")
        if not ttfc or not total:
            continue
        print(
            f"| {label} | {total.get('Request Count', '')} | {total.get('Failure Count', '')} "
            f"| {total.get('Requests/s', '')} | {ttfc.get('50%', '')} | {ttfc.get('95%', '')} "
            f"| {total.get('50%', '')} | {total.get('95%', '')} |"
        )


if __name__ == "__main__":
    main()
