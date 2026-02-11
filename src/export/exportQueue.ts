/**
 * NoteToTask - Export Queue
 * Maintains a temporary list of TODO tasks selected for export.
 * Used by the CodeLens "Add to Export" action.
 */
import { TodoTask } from "../types";

/**
 * Manages a temporary export queue of selected TODO tasks.
 */
export class ExportQueue {
  private queue: TodoTask[] = [];

  /**
   * Adds a task to the export queue (avoids duplicates).
   */
  add(task: TodoTask): boolean {
    const exists = this.queue.some(
      (t) => t.filePath === task.filePath && t.lineNumber === task.lineNumber,
    );
    if (!exists) {
      this.queue.push(task);
      return true;
    }
    return false;
  }

  /**
   * Removes a task from the export queue.
   */
  remove(task: TodoTask): void {
    this.queue = this.queue.filter(
      (t) =>
        !(t.filePath === task.filePath && t.lineNumber === task.lineNumber),
    );
  }

  /**
   * Clears the entire export queue.
   */
  clear(): void {
    this.queue = [];
  }

  /**
   * Returns all tasks in the queue.
   */
  getAll(): TodoTask[] {
    return [...this.queue];
  }

  /**
   * Returns the number of tasks in the queue.
   */
  get count(): number {
    return this.queue.length;
  }
}
