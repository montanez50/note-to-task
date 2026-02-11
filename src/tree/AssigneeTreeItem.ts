/**
 * NoteToTask - AssigneeTreeItem
 * VS Code TreeItem representation for an assignee group node.
 */
import * as vscode from "vscode";
import { AssigneeNode } from "../types";

/**
 * Represents an AssigneeNode as a VS Code TreeItem for display in the sidebar.
 */
export class AssigneeTreeItem extends vscode.TreeItem {
  constructor(public readonly node: AssigneeNode) {
    const count = node.tasks.length;
    super(node.label, vscode.TreeItemCollapsibleState.Expanded);

    this.description = `${count} TODO${count !== 1 ? "s" : ""}`;
    this.tooltip = `${node.label} — ${count} task${count !== 1 ? "s" : ""}`;
    this.contextValue = "assigneeNode";

    // Icon: person for assigned, question for unassigned
    this.iconPath = node.assignee
      ? new vscode.ThemeIcon("person", new vscode.ThemeColor("charts.blue"))
      : new vscode.ThemeIcon(
          "person-add",
          new vscode.ThemeColor("charts.foreground"),
        );
  }
}
