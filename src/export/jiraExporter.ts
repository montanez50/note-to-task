/**
 * NoteToTask - Jira CSV Exporter
 * Generates Jira-compatible CSV files from TODO tasks.
 */
import { TodoTask } from "../types";

/**
 * Escapes a string value for use in a CSV field.
 */
function escapeCSV(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Maps NoteToTask priority levels to Jira priority names.
 */
function mapPriority(priority: string | null): string {
  switch (priority) {
    case "high":
      return "High";
    case "medium":
      return "Medium";
    case "low":
      return "Low";
    default:
      return "Medium";
  }
}

/**
 * Generates a Jira-compatible CSV string from an array of tasks.
 * CSV Format: Summary, Issue Type, Priority, Labels, Assignee, Description
 *
 * @param tasks - Array of TodoTask objects to export
 * @returns CSV string
 */
export function generateJiraCsv(tasks: TodoTask[]): string {
  const header = "Summary,Issue Type,Priority,Labels,Assignee,Description";

  const rows = tasks.map((task) => {
    const summary = escapeCSV(task.label);
    const issueType = escapeCSV("Task");
    const priority = escapeCSV(mapPriority(task.priority));
    const labels = task.tag ? escapeCSV(task.tag) : '""';
    const assignee = task.assignee ? escapeCSV(task.assignee) : '""';
    const description = escapeCSV(
      `File: ${task.filePath}\nLine: ${task.lineNumber}\n\nOriginal: ${task.fullMatch}`,
    );

    return `${summary},${issueType},${priority},${labels},${assignee},${description}`;
  });

  return [header, ...rows].join("\n");
}
