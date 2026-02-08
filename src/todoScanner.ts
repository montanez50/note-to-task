/**
 * NoteToTask - TODO Scanner Module
 * Handles asynchronous scanning of workspace files for TODO comments.
 */
import * as vscode from "vscode";
import { TodoTask } from "./types";

/**
 * Regex pattern to match TODO comments with optional category tags.
 * Captures:
 *   - Group 1: Optional tag (UX or DEV)
 *   - Group 2: The TODO content/description (optional)
 *
 * Examples matched:
 *   // TODO Simple task
 *   // TODO: Task with colon
 *   // TODO [UX] Design the button
 *   // TODO [DEV] Refactor this function
 *   // TODO
 */
const TODO_REGEX = /\/\/\s*TODO:?\s*(?:\[(UX|DEV)\])?\s*(.*)/gi;

/**
 * Default folders/patterns to exclude from scanning.
 * These are always excluded regardless of user settings.
 */
const DEFAULT_EXCLUDES = [
  "**/node_modules/**",
  "**/vendor/**",
  "**/dist/**",
  "**/build/**",
  "**/out/**",
  "**/.git/**",
  "**/.vscode/**",
  "**/.next/**",
  "**/.nuxt/**",
  "**/coverage/**",
  "**/__pycache__/**",
  "**/venv/**",
  "**/.env/**",
  "**/target/**",
  "**/bin/**",
  "**/obj/**",
  "**/public/**",
];

/**
 * Creates a debounced version of a function.
 * Delays invocation until after `delay` milliseconds have elapsed
 * since the last time the debounced function was invoked.
 *
 * @param func - The function to debounce
 * @param delay - The number of milliseconds to delay
 * @returns A debounced version of the function
 */
export function debounce<T extends (...args: unknown[]) => void>(
  func: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | undefined;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      func(...args);
    }, delay);
  };
}

/**
 * Builds the exclusion glob pattern by combining default excludes
 * with user-defined excludes from VS Code's files.exclude setting.
 *
 * @returns A GlobPattern string for exclusions
 */
function buildExcludePattern(): string {
  const config = vscode.workspace.getConfiguration("files");
  const userExcludes = config.get<Record<string, boolean>>("exclude", {});

  // Collect user excludes that are enabled (value is true)
  const userExcludePatterns = Object.entries(userExcludes)
    .filter(([, enabled]) => enabled)
    .map(([pattern]) => pattern);

  // Combine with default excludes
  const allExcludes = [...DEFAULT_EXCLUDES, ...userExcludePatterns];

  // VS Code's findFiles expects a single glob pattern for excludes
  // We use a comma-separated pattern wrapped in braces
  return `{${allExcludes.join(",")}}`;
}

/**
 * Scans a single text document for TODO comments.
 *
 * @param document - The VS Code TextDocument to scan
 * @returns Array of TodoTask objects found in the document
 */
export function scanDocument(document: vscode.TextDocument): TodoTask[] {
  const tasks: TodoTask[] = [];
  const text = document.getText();
  const lines = text.split("\n");

  // Create a fresh regex for each document to avoid global flag issues
  const todoPattern = /\/\/\s*TODO:?\s*(?:\[(UX|DEV)\])?\s*(.*)/i;

  lines.forEach((line, index) => {
    const match = line.match(todoPattern);

    if (match) {
      const [fullMatch, tag, content] = match;

      console.log(
        `NoteToTask: Found TODO at line ${index + 1}: "${fullMatch}"`,
      );

      tasks.push({
        type: "task",
        label: content?.trim() || "Empty TODO",
        tag: (tag as "UX" | "DEV") || null,
        filePath: document.uri.fsPath,
        lineNumber: index + 1, // 1-based line numbers
        fullMatch: fullMatch.trim(),
      });
    }
  });

  return tasks;
}

/**
 * Scans all workspace files for TODO comments.
 * Uses VS Code's findFiles API to respect exclusion patterns.
 * This is an async operation that won't block the UI.
 *
 * @returns Promise resolving to an array of all TodoTask objects in the workspace
 */
export async function scanWorkspace(): Promise<TodoTask[]> {
  const tasks: TodoTask[] = [];

  // Get all workspace folders
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders) {
    return tasks;
  }

  // Build exclusion pattern
  const excludePattern = buildExcludePattern();

  // Find all supported files (common source code extensions)
  const includePattern =
    "**/*.{ts,tsx,js,jsx,vue,svelte,py,rb,java,go,rs,c,cpp,h,hpp,cs,php,swift,kt,scala,dart,astro}";

  try {
    const files = await vscode.workspace.findFiles(
      includePattern,
      excludePattern,
    );

    console.log(`NoteToTask: Found ${files.length} files to scan.`);

    // Process files in parallel for better performance
    const scanPromises = files.map(async (fileUri) => {
      try {
        const document = await vscode.workspace.openTextDocument(fileUri);
        return scanDocument(document);
      } catch (error) {
        // Skip files that can't be opened (e.g., binary files)
        console.warn(`NoteToTask: Could not scan ${fileUri.fsPath}:`, error);
        return [];
      }
    });

    const results = await Promise.all(scanPromises);

    // Flatten results into single array
    results.forEach((fileTasks) => {
      tasks.push(...fileTasks);
    });
  } catch (error) {
    console.error("NoteToTask: Error scanning workspace:", error);
    vscode.window.showErrorMessage(
      "NoteToTask: Error scanning workspace for TODOs",
    );
  }

  console.log(`NoteToTask: Scan complete. Found ${tasks.length} TODOs.`);
  return tasks;
}

/**
 * Generates a Trello-compatible CSV string from an array of tasks.
 * CSV Format: Card Name, Card Description, Labels
 *
 * @param tasks - Array of TodoTask objects to export
 * @returns CSV string ready to be written to a file
 */
export function generateTrelloCsv(tasks: TodoTask[]): string {
  // CSV header
  const header = "Card Name,Card Description,Labels";

  // Escape quotes in CSV values and wrap in quotes
  const escapeCSV = (value: string): string => {
    const escaped = value.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  // Generate rows
  const rows = tasks.map((task) => {
    const cardName = escapeCSV(task.label);
    const description = escapeCSV(
      `File: ${task.filePath}\nLine: ${task.lineNumber}\n\nOriginal: ${task.fullMatch}`,
    );
    const labels = task.tag ? escapeCSV(task.tag) : '""';

    return `${cardName},${description},${labels}`;
  });

  return [header, ...rows].join("\n");
}
