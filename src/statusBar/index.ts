/**
 * NoteToTask - Status Bar Manager
 * Displays a TODO count indicator in the VS Code status bar
 * with a breakdown by tag.
 */
import * as vscode from "vscode";
import { TodoTask } from "../types";

/**
 * Manages the status bar item that shows the TODO count.
 */
export class StatusBarManager implements vscode.Disposable {
  private statusBarItem: vscode.StatusBarItem;

  constructor() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Left,
      100,
    );
    this.statusBarItem.command = "notetotask.focusPanel";
    this.statusBarItem.name = "NoteToTask";
    this.statusBarItem.show();

    // Initial state
    this.update([]);
  }

  /**
   * Updates the status bar with the current task counts.
   *
   * @param tasks - Array of all current TodoTask items
   */
  update(tasks: TodoTask[]): void {
    const total = tasks.length;

    if (total === 0) {
      this.statusBarItem.text = "$(checklist) 0 TODOs";
      this.statusBarItem.tooltip = "NoteToTask: No TODOs found";
      return;
    }

    // Count by tag
    const tagCounts = new Map<string, number>();
    let untaggedCount = 0;

    for (const task of tasks) {
      if (task.tag) {
        const count = tagCounts.get(task.tag) || 0;
        tagCounts.set(task.tag, count + 1);
      } else {
        untaggedCount++;
      }
    }

    // Build the breakdown string: "4 DEV · 3 UX · 5 sin tag"
    const parts: string[] = [];
    for (const [tag, count] of tagCounts) {
      parts.push(`${count} ${tag}`);
    }
    if (untaggedCount > 0) {
      parts.push(`${untaggedCount} sin tag`);
    }

    const breakdown = parts.join(" · ");
    this.statusBarItem.text = `$(checklist) ${total} TODOs`;
    this.statusBarItem.tooltip = `NoteToTask: ${total} TODOs (${breakdown})`;
  }

  /**
   * Disposes of the status bar item.
   */
  dispose(): void {
    this.statusBarItem.dispose();
  }
}
