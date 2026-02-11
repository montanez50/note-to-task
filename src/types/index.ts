/**
 * NoteToTask - Type Definitions
 * Core domain interfaces for task management.
 */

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
