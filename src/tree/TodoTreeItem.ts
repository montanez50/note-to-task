/**
 * NoteToTask - TodoTreeItem
 * VS Code TreeItem representation for a TODO task.
 */
import * as vscode from "vscode";
import { TodoTask } from "../types";
import { getIconForTag } from "./iconHelper";

/**
 * Represents a TodoTask as a VS Code TreeItem for display in the sidebar.
 */
export class TodoTreeItem extends vscode.TreeItem {
  constructor(
    public readonly task: TodoTask,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState = vscode
      .TreeItemCollapsibleState.None,
  ) {
    // Display the tag prefix if present
    const displayLabel = task.tag
      ? `[${task.tag}] : ${task.label}`
      : task.label;
    super(displayLabel, collapsibleState);

    // Tooltip shows full context
    const tooltipParts = [`Line ${task.lineNumber}`, task.fullMatch];
    if (task.priority) {
      tooltipParts.push(`Priority: ${task.priority}`);
    }
    if (task.assignee) {
      tooltipParts.push(`Assignee: @${task.assignee}`);
    }
    this.tooltip = tooltipParts.join("\n");

    // Description shows line number, priority indicator, and assignee
    const descParts: string[] = [];
    if (task.priority) {
      const priorityIcons: Record<string, string> = {
        high: "🔴",
        medium: "🟡",
        low: "🟢",
      };
      descParts.push(priorityIcons[task.priority] || "");
    }
    if (task.assignee) {
      descParts.push(`@${task.assignee}`);
    }
    descParts.push(`:${task.lineNumber}`);
    this.description = descParts.join(" ");

    // Set icon based on tag
    this.iconPath = getIconForTag(task.tag);

    // Command to navigate to the TODO location when clicked
    this.command = {
      command: "notetotask.goToTodo",
      title: "Go to TODO",
      arguments: [task],
    };
  }
}
