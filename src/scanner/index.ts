/**
 * NoteToTask - TODO Scanner Module
 * Handles asynchronous scanning of workspace files for TODO comments.
 */
import * as vscode from "vscode";
import { TodoTask } from "../types";
import {
  TODO_REGEX_SINGLE,
  DEFAULT_EXCLUDES,
  INCLUDE_PATTERN,
} from "../types/constants";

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

  lines.forEach((line, index) => {
    const match = line.match(TODO_REGEX_SINGLE);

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

  try {
    const files = await vscode.workspace.findFiles(
      INCLUDE_PATTERN,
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
