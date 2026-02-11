/**
 * NoteToTask - GitHub Issues Exporter
 * Generates Markdown formatted for GitHub Issues.
 */
import { TodoTask } from "../types";

/**
 * Generates a GitHub-Issues-compatible Markdown string.
 *
 * @param tasks - Array of TodoTask objects to export
 * @returns Markdown string
 */
export function generateGithubIssuesMd(tasks: TodoTask[]): string {
  const sections = tasks.map((task, i) => {
    const parts: string[] = [];
    parts.push(`## ${i + 1}. ${task.label}`);
    parts.push("");
    if (task.tag) {
      parts.push(`- **Tag:** \`${task.tag}\``);
    }
    if (task.priority) {
      parts.push(`- **Priority:** ${task.priority}`);
    }
    if (task.assignee) {
      parts.push(`- **Assignee:** @${task.assignee}`);
    }
    parts.push(`- **File:** \`${task.filePath}:${task.lineNumber}\``);
    parts.push(`- **Original:** \`${task.fullMatch}\``);
    parts.push("");
    return parts.join("\n");
  });

  return `# TODO Export — GitHub Issues\n\n${sections.join("---\n\n")}`;
}
