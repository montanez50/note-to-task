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
    this.tooltip = `Line ${task.lineNumber}\n${task.fullMatch}`;

    // Description shows only the line number (file is shown in parent)
    this.description = `:${task.lineNumber}`;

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
