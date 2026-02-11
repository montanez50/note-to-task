/**
 * NoteToTask - Markdown Checklist Exporter
 * Generates a Markdown checklist from TODO tasks.
 */
import { TodoTask } from "../types";

/**
 * Generates a Markdown checklist string from an array of tasks.
 * Format: - [ ] [TAG] !priority @assignee — Label (file:line)
 *
 * @param tasks - Array of TodoTask objects to export
 * @returns Markdown checklist string
 */
export function generateMarkdownChecklist(tasks: TodoTask[]): string {
  const lines = tasks.map((task) => {
    const parts: string[] = ["- [ ]"];

    if (task.tag) {
      parts.push(`[${task.tag}]`);
    }
    if (task.priority) {
      parts.push(`!${task.priority}`);
    }
    if (task.assignee) {
      parts.push(`@${task.assignee}`);
    }

    parts.push(task.label);
    parts.push(`*(${task.filePath}:${task.lineNumber})*`);

    return parts.join(" ");
  });

  return `# TODO Checklist\n\n${lines.join("\n")}`;
}
