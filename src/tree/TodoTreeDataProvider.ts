/**
 * NoteToTask - TreeDataProvider
 * Provides data for the TODO list TreeView in the VS Code sidebar.
 * Supports multiple view modes: by file, by tag, hybrid (tag→file), or by assignee.
 */
import * as vscode from "vscode";
import * as path from "path";
import {
  TodoTask,
  TreeNode,
  FileNode,
  TagNode,
  AssigneeNode,
  ViewMode,
  PriorityLevel,
} from "../types";
import { scanWorkspace } from "../scanner";
import { TodoTreeItem } from "./TodoTreeItem";
import { FileTreeItem } from "./FileTreeItem";
import { TagTreeItem } from "./TagTreeItem";
import { AssigneeTreeItem } from "./AssigneeTreeItem";
import { getCustomTags, getDefaultViewMode } from "../config";
import { FilterState } from "../filter/filterState";

/**
 * TreeDataProvider implementation for displaying TODO tasks.
 * Organizes tasks in a tree structure based on the current view mode.
 */
export class TodoTreeDataProvider implements vscode.TreeDataProvider<TreeNode> {
  /**
   * Event emitter for notifying the TreeView of data changes.
   */
  private _onDidChangeTreeData: vscode.EventEmitter<
    TreeNode | undefined | null | void
  > = new vscode.EventEmitter<TreeNode | undefined | null | void>();

  /**
   * Event that signals the TreeView to refresh its content.
   */
  readonly onDidChangeTreeData: vscode.Event<
    TreeNode | undefined | null | void
  > = this._onDidChangeTreeData.event;

  /**
   * Current list of TODO tasks from the workspace.
   */
  private tasks: TodoTask[] = [];

  /**
   * File nodes grouped from tasks (for file and hybrid modes).
   */
  private fileNodes: FileNode[] = [];

  /**
   * Tag nodes grouped from tasks (for tag and hybrid modes).
   */
  private tagNodes: TagNode[] = [];

  /**
   * Assignee nodes grouped from tasks (for assignee view mode).
   */
  private assigneeNodes: AssigneeNode[] = [];

  /**
   * Current view mode.
   */
  private currentViewMode: ViewMode;

  /**
   * Flag to prevent concurrent scans.
   */
  private isScanning: boolean = false;

  /**
   * Filter state for narrowing the displayed tasks.
   */
  private _filterState: FilterState = new FilterState();

  /**
   * Creates a new TodoTreeDataProvider instance.
   * Reads the default view mode from user configuration.
   */
  constructor() {
    this.currentViewMode = getDefaultViewMode();
    this.refresh();
  }

  /**
   * Gets the current view mode.
   */
  getViewMode(): ViewMode {
    return this.currentViewMode;
  }

  /**
   * Sets the view mode and refreshes the tree.
   */
  setViewMode(mode: ViewMode): void {
    this.currentViewMode = mode;
    this._onDidChangeTreeData.fire();
  }

  /**
   * Returns the filter state instance for external consumers.
   */
  getFilterState(): FilterState {
    return this._filterState;
  }

  /**
   * Applies current filters and re-groups without rescanning.
   */
  applyFilters(): void {
    const filtered = this._filterState.apply(this.tasks);
    this.fileNodes = this.groupTasksByFile(filtered);
    this.tagNodes = this.groupTasksByTag(filtered);
    this.assigneeNodes = this.groupTasksByAssignee(filtered);
    this._onDidChangeTreeData.fire();
  }

  /**
   * Groups tasks by file and creates FileNode objects.
   */
  private groupTasksByFile(tasks: TodoTask[]): FileNode[] {
    const fileMap = new Map<string, TodoTask[]>();

    for (const task of tasks) {
      const existing = fileMap.get(task.filePath) || [];
      existing.push(task);
      fileMap.set(task.filePath, existing);
    }

    const fileNodes: FileNode[] = [];
    for (const [filePath, fileTasks] of fileMap) {
      fileNodes.push({
        type: "file",
        filePath,
        fileName: path.basename(filePath),
        tasks: fileTasks,
      });
    }

    fileNodes.sort((a, b) => a.fileName.localeCompare(b.fileName));
    return fileNodes;
  }

  /**
   * Groups tasks by tag and creates TagNode objects.
   * Uses dynamically configured tags for ordering.
   */
  private groupTasksByTag(tasks: TodoTask[]): TagNode[] {
    const tagMap = new Map<string, TodoTask[]>();

    // Group tasks by tag
    for (const task of tasks) {
      const tagKey = task.tag || "none";
      const existing = tagMap.get(tagKey) || [];
      existing.push(task);
      tagMap.set(tagKey, existing);
    }

    // Build ordering from configured tags
    const configuredTags = getCustomTags();
    const tagOrder: string[] = configuredTags.map((t) => t.name.toUpperCase());
    tagOrder.push("none"); // Uncategorized always goes last

    // Create TagNode objects in configured order
    const tagNodes: TagNode[] = [];

    for (const tagKey of tagOrder) {
      const tasksForTag = tagMap.get(tagKey);
      if (tasksForTag && tasksForTag.length > 0) {
        const tagValue = tagKey === "none" ? null : tagKey;
        const label = tagKey === "none" ? "Sin categoría" : `[${tagKey}]`;

        // For hybrid mode, also group by file within each tag
        const fileNodesForTag = this.groupTasksByFile(tasksForTag);

        tagNodes.push({
          type: "tag",
          tag: tagValue,
          label,
          tasks: tasksForTag,
          fileNodes: fileNodesForTag,
        });
      }
    }

    // Also add any tags that exist in tasks but not in config (edge case)
    for (const [tagKey, tasksForTag] of tagMap) {
      if (!tagOrder.includes(tagKey) && tasksForTag.length > 0) {
        const fileNodesForTag = this.groupTasksByFile(tasksForTag);
        tagNodes.push({
          type: "tag",
          tag: tagKey,
          label: `[${tagKey}]`,
          tasks: tasksForTag,
          fileNodes: fileNodesForTag,
        });
      }
    }

    return tagNodes;
  }

  /**
   * Groups tasks by assignee and creates AssigneeNode objects.
   */
  private groupTasksByAssignee(tasks: TodoTask[]): AssigneeNode[] {
    const assigneeMap = new Map<string, TodoTask[]>();

    for (const task of tasks) {
      const key = task.assignee || "__unassigned__";
      const existing = assigneeMap.get(key) || [];
      existing.push(task);
      assigneeMap.set(key, existing);
    }

    const assigneeNodes: AssigneeNode[] = [];

    // Named assignees first (sorted alphabetically)
    const sortedKeys = Array.from(assigneeMap.keys())
      .filter((k) => k !== "__unassigned__")
      .sort((a, b) => a.localeCompare(b));

    for (const key of sortedKeys) {
      const tasksForAssignee = assigneeMap.get(key)!;
      assigneeNodes.push({
        type: "assignee",
        assignee: key,
        label: `@${key}`,
        tasks: tasksForAssignee,
      });
    }

    // Unassigned goes last
    const unassigned = assigneeMap.get("__unassigned__");
    if (unassigned && unassigned.length > 0) {
      assigneeNodes.push({
        type: "assignee",
        assignee: null,
        label: "Sin asignar",
        tasks: unassigned,
      });
    }

    return assigneeNodes;
  }

  /**
   * Refreshes the task list by rescanning the workspace.
   */
  async refresh(): Promise<void> {
    if (this.isScanning) {
      return;
    }

    this.isScanning = true;

    try {
      this.tasks = await scanWorkspace();
      const filtered = this._filterState.apply(this.tasks);
      this.fileNodes = this.groupTasksByFile(filtered);
      this.tagNodes = this.groupTasksByTag(filtered);
      this.assigneeNodes = this.groupTasksByAssignee(filtered);
      this._onDidChangeTreeData.fire();
    } catch (error) {
      console.error("NoteToTask: Error refreshing tasks:", error);
    } finally {
      this.isScanning = false;
    }
  }

  /**
   * Returns the current list of tasks.
   */
  getTasks(): TodoTask[] {
    return this.tasks;
  }

  /**
   * Returns a TreeItem representation of the given node.
   */
  getTreeItem(element: TreeNode): vscode.TreeItem {
    switch (element.type) {
      case "file":
        return new FileTreeItem(element);
      case "tag":
        return new TagTreeItem(element);
      case "assignee":
        return new AssigneeTreeItem(element);
      case "task":
        return new TodoTreeItem(element);
    }
  }

  /**
   * Returns child elements for a given element based on view mode.
   */
  getChildren(element?: TreeNode): Thenable<TreeNode[]> {
    if (!element) {
      // Root level depends on view mode
      switch (this.currentViewMode) {
        case "file":
          return Promise.resolve(this.fileNodes);
        case "tag":
          return Promise.resolve(this.tagNodes);
        case "hybrid":
          return Promise.resolve(this.tagNodes);
        case "assignee":
          return Promise.resolve(this.assigneeNodes);
      }
    }

    // Children based on node type
    switch (element.type) {
      case "file":
        // File node: return tasks
        return Promise.resolve(element.tasks);
      case "tag":
        // Tag node: return tasks (tag mode) or files (hybrid mode)
        if (this.currentViewMode === "hybrid") {
          return Promise.resolve(element.fileNodes);
        }
        return Promise.resolve(element.tasks);
      case "assignee":
        // Assignee node: return tasks
        return Promise.resolve(element.tasks);
      case "task":
        // Task node: no children
        return Promise.resolve([]);
    }
  }

  /**
   * Returns the parent of an element.
   */
  getParent(element: TreeNode): vscode.ProviderResult<TreeNode> {
    if (element.type === "task") {
      // Find parent based on view mode
      switch (this.currentViewMode) {
        case "file":
          return this.fileNodes.find((f) => f.filePath === element.filePath);
        case "tag":
          return this.tagNodes.find((t) => t.tag === element.tag);
        case "hybrid": {
          // In hybrid, task's parent is a file
          // First find the tag, then find the file within it
          const tagNode = this.tagNodes.find((t) => t.tag === element.tag);
          return tagNode?.fileNodes.find(
            (f) => f.filePath === element.filePath,
          );
        }
        case "assignee":
          return this.assigneeNodes.find(
            (a) => a.assignee === element.assignee,
          );
      }
    }

    if (element.type === "file" && this.currentViewMode === "hybrid") {
      // In hybrid mode, file's parent is a tag
      // Find which tag contains this file
      for (const tagNode of this.tagNodes) {
        if (tagNode.fileNodes.some((f) => f.filePath === element.filePath)) {
          return tagNode;
        }
      }
    }

    return undefined;
  }

  /**
   * Disposes of resources used by this provider.
   */
  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}
