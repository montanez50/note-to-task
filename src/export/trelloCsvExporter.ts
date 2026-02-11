/**
 * NoteToTask - Trello CSV Exporter
 * Generates Trello-compatible CSV files from TODO tasks.
 */
import { TodoTask } from "../types";

/**
 * Escapes a string value for use in a CSV field.
 * Wraps in quotes and escapes internal quotes.
 *
 * @param value - The string to escape
 * @returns The escaped CSV field string
 */
function escapeCSV(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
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
