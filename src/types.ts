/**
 * NoteToTask - Type Definitions
 * Core interfaces for task management
 */
import * as vscode from "vscode";
import * as path from "path";

/**
 * Available view modes for the TODO tree.
 */
export type ViewMode = "file" | "tag" | "hybrid";

/**
 * Represents a TODO task extracted from source code comments.
 * Supports optional category tags [UX] and [DEV].
 */
export interface TodoTask {
  /** Discriminator for type narrowing */
  type: "task";
  /** The content of the TODO comment (after the prefix and tag) */
  label: string;
  /** Optional category tag: UX, DEV, or null for untagged TODOs */
  tag: "UX" | "DEV" | null;
  /** Absolute path to the file containing this TODO */
  filePath: string;
  /** 1-based line number where the TODO appears */
  lineNumber: number;
  /** The complete matched string from the regex */
  fullMatch: string;
}

/**
 * Represents a file node in the tree that contains TODO tasks.
 */
export interface FileNode {
  /** Discriminator for type narrowing */
  type: "file";
  /** Absolute path to the file */
  filePath: string;
  /** File name (basename) for display */
  fileName: string;
  /** List of TODO tasks in this file */
  tasks: TodoTask[];
}

/**
 * Represents a tag node in the tree that groups tasks by category.
 */
export interface TagNode {
  /** Discriminator for type narrowing */
  type: "tag";
  /** The tag value: UX, DEV, or null for untagged */
  tag: "UX" | "DEV" | null;
  /** Display label for the tag */
  label: string;
  /** List of TODO tasks with this tag (for tag view mode) */
  tasks: TodoTask[];
  /** List of file nodes with this tag (for hybrid view mode) */
  fileNodes: FileNode[];
}

/**
 * Union type for all tree node types.
 */
export type TreeNode = FileNode | TodoTask | TagNode;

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
    this.iconPath = this.getIconForTag(task.tag);

    // Command to navigate to the TODO location when clicked
    this.command = {
      command: "notetotask.goToTodo",
      title: "Go to TODO",
      arguments: [task],
    };
  }

  /**
   * Returns the appropriate icon for the given tag type.
   */
  private getIconForTag(tag: "UX" | "DEV" | null): vscode.ThemeIcon {
    switch (tag) {
      case "UX":
        return new vscode.ThemeIcon(
          "paintcan",
          new vscode.ThemeColor("charts.purple"),
        );
      case "DEV":
        return new vscode.ThemeIcon(
          "code",
          new vscode.ThemeColor("charts.blue"),
        );
      default:
        return new vscode.ThemeIcon(
          "circle-outline",
          new vscode.ThemeColor("charts.yellow"),
        );
    }
  }
}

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

/**
 * Represents a tag node as a VS Code TreeItem for display in the sidebar.
 * Tags are collapsible and contain tasks or files as children.
 */
export class TagTreeItem extends vscode.TreeItem {
  constructor(public readonly tagNode: TagNode) {
    super(tagNode.label, vscode.TreeItemCollapsibleState.Expanded);

    // Tooltip shows tag description
    this.tooltip = `${tagNode.label} - ${tagNode.tasks.length} TODO${tagNode.tasks.length !== 1 ? "s" : ""}`;

    // Description shows count
    this.description = `${tagNode.tasks.length}`;

    // Set icon based on tag
    this.iconPath = this.getIconForTag(tagNode.tag);

    // Context value for potential context menu commands
    this.contextValue = "tagNode";
  }

  /**
   * Returns the appropriate icon for the given tag type.
   */
  private getIconForTag(tag: "UX" | "DEV" | null): vscode.ThemeIcon {
    switch (tag) {
      case "UX":
        return new vscode.ThemeIcon(
          "paintcan",
          new vscode.ThemeColor("charts.purple"),
        );
      case "DEV":
        return new vscode.ThemeIcon(
          "code",
          new vscode.ThemeColor("charts.blue"),
        );
      default:
        return new vscode.ThemeIcon(
          "circle-outline",
          new vscode.ThemeColor("charts.yellow"),
        );
    }
  }
}
