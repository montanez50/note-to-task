/**
 * NoteToTask - Type Definitions
 * Core domain interfaces for task management.
 */

/**
 * Available view modes for the TODO tree.
 */
export type ViewMode = "file" | "tag" | "hybrid" | "assignee";

/**
 * Priority levels for TODO tasks.
 * Parsed from `!high`, `!medium`, `!low` in comments.
 */
export type PriorityLevel = "high" | "medium" | "low" | null;

/**
 * Configuration for a custom tag.
 * Defines how a tag is displayed (icon, color) in the tree and decorations.
 */
export interface TagConfig {
  /** Tag identifier, e.g. "BUG", "UX", "DEV" */
  name: string;
  /** VS Code ThemeColor id, e.g. "charts.red" */
  color: string;
  /** Codicon name, e.g. "bug", "paintcan" */
  icon: string;
}

/**
 * Defines a comment style used to detect TODOs in source code.
 */
export interface CommentStyle {
  /** Unique identifier, e.g. "line-double-slash" */
  id: string;
  /** Regex source string for the comment prefix, e.g. "\\/\\/" */
  pattern: string;
  /** Human-readable label, e.g. "// (JS, TS, etc.)" */
  label: string;
}

/**
 * Represents a TODO task extracted from source code comments.
 * Supports optional category tags like [UX], [DEV], [BUG], etc.
 */
export interface TodoTask {
  /** Discriminator for type narrowing */
  type: "task";
  /** The content of the TODO comment (after the prefix and tag) */
  label: string;
  /** Optional category tag (e.g. "UX", "DEV", "BUG") or null for untagged */
  tag: string | null;
  /** Absolute path to the file containing this TODO */
  filePath: string;
  /** 1-based line number where the TODO appears */
  lineNumber: number;
  /** The complete matched string from the regex */
  fullMatch: string;
  /** Priority level parsed from !high, !medium, !low (null if not specified) */
  priority: PriorityLevel;
  /** Assignee parsed from @name (null if not specified) */
  assignee: string | null;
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
  /** The tag value (e.g. "UX", "DEV", "BUG") or null for untagged */
  tag: string | null;
  /** Display label for the tag */
  label: string;
  /** List of TODO tasks with this tag (for tag view mode) */
  tasks: TodoTask[];
  /** List of file nodes with this tag (for hybrid view mode) */
  fileNodes: FileNode[];
}

/**
 * Represents an assignee node in the tree that groups tasks by person.
 */
export interface AssigneeNode {
  /** Discriminator for type narrowing */
  type: "assignee";
  /** The assignee name or null for unassigned */
  assignee: string | null;
  /** Display label for the assignee */
  label: string;
  /** List of TODO tasks assigned to this person */
  tasks: TodoTask[];
}

/**
 * Union type for all tree node types.
 */
export type TreeNode = FileNode | TodoTask | TagNode | AssigneeNode;
