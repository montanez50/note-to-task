/**
 * NoteToTask - TagTreeItem
 * VS Code TreeItem representation for a tag node.
 */
import * as vscode from "vscode";
import { TagNode } from "../types";
import { getIconForTag } from "./iconHelper";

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
    this.iconPath = getIconForTag(tagNode.tag);

    // Context value for potential context menu commands
    this.contextValue = "tagNode";
  }
}
