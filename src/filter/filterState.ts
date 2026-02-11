/**
 * NoteToTask - Filter State
 * Manages the active filtering/search state for the TODO tree.
 * Supports filtering by tag, text search, file path, and assignee.
 */
import { TodoTask } from "../types";

/**
 * Manages filter state and applies it to task arrays.
 */
export class FilterState {
  private _activeTag: string | null = null;
  private _searchQuery: string = "";
  private _filePath: string | null = null;
  private _assignee: string | null = null;

  /**
   * Returns true if any filter is active.
   */
  get isActive(): boolean {
    return (
      this._activeTag !== null ||
      this._searchQuery !== "" ||
      this._filePath !== null ||
      this._assignee !== null
    );
  }

  /**
   * Returns a human-readable summary of active filters.
   */
  get summary(): string {
    const parts: string[] = [];
    if (this._activeTag) {
      parts.push(`Tag: [${this._activeTag}]`);
    }
    if (this._searchQuery) {
      parts.push(`Search: "${this._searchQuery}"`);
    }
    if (this._filePath) {
      parts.push(`File: ${this._filePath}`);
    }
    if (this._assignee) {
      parts.push(`Assignee: @${this._assignee}`);
    }
    return parts.length > 0 ? parts.join(" · ") : "No filters";
  }

  // --- Setters ---

  setTag(tag: string | null): void {
    this._activeTag = tag;
  }

  setSearchQuery(query: string): void {
    this._searchQuery = query;
  }

  setFilePath(path: string | null): void {
    this._filePath = path;
  }

  setAssignee(assignee: string | null): void {
    this._assignee = assignee;
  }

  /**
   * Clears all active filters.
   */
  clearAll(): void {
    this._activeTag = null;
    this._searchQuery = "";
    this._filePath = null;
    this._assignee = null;
  }

  /**
   * Applies all active filters to the given task array.
   * Returns a new filtered array (does not mutate the original).
   *
   * @param tasks - Array of TodoTask objects to filter
   * @returns Filtered array of TodoTask objects
   */
  apply(tasks: TodoTask[]): TodoTask[] {
    let result = tasks;

    if (this._activeTag) {
      const tag = this._activeTag.toUpperCase();
      result = result.filter((t) => (t.tag || "").toUpperCase() === tag);
    }

    if (this._searchQuery) {
      const query = this._searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.label.toLowerCase().includes(query) ||
          t.fullMatch.toLowerCase().includes(query),
      );
    }

    if (this._filePath) {
      const filterPath = this._filePath;
      result = result.filter((t) => t.filePath.includes(filterPath));
    }

    if (this._assignee) {
      const assignee = this._assignee.toLowerCase();
      result = result.filter(
        (t) => (t.assignee || "").toLowerCase() === assignee,
      );
    }

    return result;
  }
}
