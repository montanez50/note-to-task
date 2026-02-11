/**
 * NoteToTask - JSON Exporter
 * Serializes TODO tasks as formatted JSON for custom integrations.
 */
import { TodoTask } from "../types";

/**
 * Generates a formatted JSON string from an array of tasks.
 *
 * @param tasks - Array of TodoTask objects to export
 * @returns JSON string
 */
export function generateJson(tasks: TodoTask[]): string {
  const exportData = tasks.map((task) => ({
    label: task.label,
    tag: task.tag,
    priority: task.priority,
    assignee: task.assignee,
    file: task.filePath,
    line: task.lineNumber,
    original: task.fullMatch,
  }));

  return JSON.stringify(exportData, null, 2);
}
