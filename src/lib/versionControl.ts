import { FileChange, Commit } from '../components/VersionControlPanel';

/**
 * Detect changes between two file states
 */
export function detectFileChanges(
  oldFiles: Record<string, string>,
  newFiles: Record<string, string>
): FileChange[] {
  const changes: FileChange[] = [];
  const allPaths = new Set([
    ...Object.keys(oldFiles),
    ...Object.keys(newFiles),
  ]);

  for (const path of allPaths) {
    const oldContent = oldFiles[path];
    const newContent = newFiles[path];

    if (!oldContent && newContent) {
      // File added
      const lines = newContent.split('\n').length;
      changes.push({
        path,
        status: 'added',
        additions: lines,
        deletions: 0,
        newContent,
      });
    } else if (oldContent && !newContent) {
      // File deleted
      const lines = oldContent.split('\n').length;
      changes.push({
        path,
        status: 'deleted',
        additions: 0,
        deletions: lines,
        oldContent,
      });
    } else if (oldContent !== newContent) {
      // File modified
      const diff = calculateDiff(oldContent, newContent);
      changes.push({
        path,
        status: 'modified',
        additions: diff.additions,
        deletions: diff.deletions,
        oldContent,
        newContent,
      });
    }
  }

  return changes;
}

/**
 * Calculate simple line-based diff
 */
function calculateDiff(
  oldContent: string,
  newContent: string
): { additions: number; deletions: number } {
  const oldLines = oldContent.split('\n');
  const newLines = newContent.split('\n');

  // Simple line-based diff (not LCS, but good enough for our purposes)
  const oldSet = new Set(oldLines);
  const newSet = new Set(newLines);

  let additions = 0;
  let deletions = 0;

  for (const line of newLines) {
    if (!oldSet.has(line)) additions++;
  }

  for (const line of oldLines) {
    if (!newSet.has(line)) deletions++;
  }

  return { additions, deletions };
}

/**
 * Get the file state at a specific commit
 */
export function getFilesAtCommit(
  commits: Commit[],
  commitId: string,
  initialFiles: Record<string, string>
): Record<string, string> | null {
  const commitIndex = commits.findIndex(c => c.id === commitId);
  if (commitIndex === -1) return null;

  // Apply commits in reverse order (oldest to newest) up to the target commit
  let files = { ...initialFiles };
  const commitsToApply = commits.slice(commitIndex).reverse();

  for (const commit of commitsToApply) {
    files = applyCommitChanges(files, commit.changes);
  }

  return files;
}

/**
 * Apply commit changes to a file state
 */
function applyCommitChanges(
  files: Record<string, string>,
  changes: FileChange[]
): Record<string, string> {
  const newFiles = { ...files };

  for (const change of changes) {
    switch (change.status) {
      case 'added':
      case 'modified':
        if (change.newContent) {
          newFiles[change.path] = change.newContent;
        }
        break;
      case 'deleted':
        delete newFiles[change.path];
        break;
    }
  }

  return newFiles;
}

/**
 * Generate a summary of changes for display
 */
export function summarizeChanges(changes: FileChange[]): string {
  const added = changes.filter(c => c.status === 'added').length;
  const modified = changes.filter(c => c.status === 'modified').length;
  const deleted = changes.filter(c => c.status === 'deleted').length;

  const parts: string[] = [];
  if (added > 0) parts.push(`${added} added`);
  if (modified > 0) parts.push(`${modified} modified`);
  if (deleted > 0) parts.push(`${deleted} deleted`);

  return parts.join(', ') || 'No changes';
}

/**
 * Calculate total additions and deletions
 */
export function calculateTotalChanges(changes: FileChange[]): {
  additions: number;
  deletions: number;
} {
  return changes.reduce(
    (acc, change) => ({
      additions: acc.additions + change.additions,
      deletions: acc.deletions + change.deletions,
    }),
    { additions: 0, deletions: 0 }
  );
}
