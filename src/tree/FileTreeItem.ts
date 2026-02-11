/**
 * NoteToTask - FileTreeItem
 * VS Code TreeItem representation for a file node.
 */
import * as vscode from "vscode";
import { FileNode } from "../types";

/**
 * Represents a file node as a VS Code TreeItem for display in the sidebar.
 * Files are collapsible and contain TODO tasks as children.
 */
export class FileTreeItem extends vscode.TreeItem {
  constructor(public readonly fileNode: FileNode) {
    super(fileNode.fileName, vscode.TreeItemCollapsibleState.Expanded);

    // Tooltip shows full file path
    this.tooltip = fileNode.filePath;

    // Description shows the number of TODOs in this file
    const taskCount = fileNode.tasks.length;
    this.description = `${taskCount} TODO${taskCount !== 1 ? "s" : ""}`;

    // File icon
    this.iconPath = new vscode.ThemeIcon("file-code");

    // Context value for potential context menu commands
    this.contextValue = "fileNode";
  }
}
