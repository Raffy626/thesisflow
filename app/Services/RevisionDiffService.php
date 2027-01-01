<?php

namespace App\Services;

class RevisionDiffService
{
    /**
     * Compute a line-by-line Longest Common Subsequence (LCS) diff between two chapter drafts.
     *
     * @return array{
     *     added_count: int,
     *     removed_count: int,
     *     unchanged_count: int,
     *     lines: list<array{type: string, old_line: ?int, new_line: ?int, text: string}>
     * }
     */
    public function diff(string $oldText, string $newText): array
    {
        $oldLines = $oldText === '' ? [] : (preg_split('/\R/', trim($oldText)) ?: []);
        $newLines = $newText === '' ? [] : (preg_split('/\R/', trim($newText)) ?: []);

        $m = count($oldLines);
        $n = count($newLines);

        // Build DP matrix for LCS
        $dp = array_fill(0, $m + 1, array_fill(0, $n + 1, 0));

        for ($i = $m - 1; $i >= 0; $i--) {
            for ($j = $n - 1; $j >= 0; $j--) {
                if (trim($oldLines[$i]) === trim($newLines[$j])) {
                    $dp[$i][$j] = 1 + $dp[$i + 1][$j + 1];
                } else {
                    $dp[$i][$j] = max($dp[$i + 1][$j], $dp[$i][$j + 1]);
                }
            }
        }

        $lines = [];
        $added = 0;
        $removed = 0;
        $unchanged = 0;

        $i = 0;
        $j = 0;

        while ($i < $m && $j < $n) {
            if (trim($oldLines[$i]) === trim($newLines[$j])) {
                $lines[] = [
                    'type' => 'unchanged',
                    'old_line' => $i + 1,
                    'new_line' => $j + 1,
                    'text' => $newLines[$j],
                ];
                $unchanged++;
                $i++;
                $j++;
            } elseif ($dp[$i + 1][$j] >= $dp[$i][$j + 1]) {
                $lines[] = [
                    'type' => 'removed',
                    'old_line' => $i + 1,
                    'new_line' => null,
                    'text' => $oldLines[$i],
                ];
                $removed++;
                $i++;
            } else {
                $lines[] = [
                    'type' => 'added',
                    'old_line' => null,
                    'new_line' => $j + 1,
                    'text' => $newLines[$j],
                ];
                $added++;
                $j++;
            }
        }

        while ($i < $m) {
            $lines[] = [
                'type' => 'removed',
                'old_line' => $i + 1,
                'new_line' => null,
                'text' => $oldLines[$i],
            ];
            $removed++;
            $i++;
        }

        while ($j < $n) {
            $lines[] = [
                'type' => 'added',
                'old_line' => null,
                'new_line' => $j + 1,
                'text' => $newLines[$j],
            ];
            $added++;
            $j++;
        }

        return [
            'added_count' => $added,
            'removed_count' => $removed,
            'unchanged_count' => $unchanged,
            'lines' => $lines,
        ];
    }
}
