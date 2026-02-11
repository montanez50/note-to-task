/**
 * NoteToTask - TODO Scanner Module
 * Handles asynchronous scanning of workspace files for TODO comments.
 * Supports multi-language comment styles and configurable tags/keywords.
 */
import * as vscode from "vscode";
import { TodoTask } from "../types";
import { DEFAULT_EXCLUDES } from "../types/constants";
import { getExcludePatterns, getIncludePattern, getKeywords } from "../config";
import { buildTodoRegex, resolveTag } from "./commentPatterns";

/**
 * Builds the exclusion glob pattern by combining all exclude sources.
 *
 * @returns A GlobPattern string for exclusions
 */
function buildExcludePattern(): string {
  const allExcludes = getExcludePatterns();

  // VS Code's findFiles expects a single glob pattern for excludes
  // We use a comma-separated pattern wrapped in braces
  return `{${allExcludes.join(",")}}`;
}

/**
 * Scans a single text document for TODO comments.
 * Uses dynamic regex built from current configuration.
 *
 * @param document - The VS Code TextDocument to scan
 * @returns Array of TodoTask objects found in the document
 */
export function scanDocument(document: vscode.TextDocument): TodoTask[] {
  const tasks: TodoTask[] = [];
  const text = document.getText();
  const lines = text.split("\n");
  const keywords = getKeywords();

  // Build a single-match regex (no global flag) for line-by-line scanning
  const todoRegex = buildTodoRegex("i");

  lines.forEach((line, index) => {
    const match = line.match(todoRegex);

    if (match) {
      const [fullMatch, explicitTag, priority, assignee, content] = match;
      const resolvedTag = resolveTag(fullMatch, explicitTag, keywords);

      tasks.push({
        type: "task",
        label: content?.trim() || "Empty TODO",
        tag: resolvedTag,
        filePath: document.uri.fsPath,
        lineNumber: index + 1, // 1-based line numbers
        fullMatch: fullMatch.trim(),
        priority: (priority as TodoTask["priority"]) || null,
        assignee: assignee || null,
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

  // Build patterns from configuration
  const excludePattern = buildExcludePattern();
  const includePattern = getIncludePattern();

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
