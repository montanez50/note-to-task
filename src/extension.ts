/**
 * NoteToTask - VS Code Extension Entry Point
 * Clean orchestrator that wires together all modules.
 */
import * as vscode from "vscode";
import { TodoTreeDataProvider } from "./tree/TodoTreeDataProvider";
import { createDecorationManager } from "./decorations";
import { registerAllCommands } from "./commands";
import { debounce } from "./utils";
import { SCAN_DEBOUNCE_DELAY } from "./types/constants";

// TODO This is a test TODO without a tag
// TODO [UX] This is a test UX task - improve user interface
// TODO [DEV] This is a test DEV task - refactor code

/**
 * Activates the NoteToTask extension.
 * Called by VS Code when the extension is first activated.
 *
 * @param context - Extension context for registering subscriptions
 */
export function activate(context: vscode.ExtensionContext): void {
  console.log("NoteToTask: Extension is now active!");

  // Create the TreeDataProvider for the TODO list
  const todoProvider = new TodoTreeDataProvider();

  // Register the TreeView with VS Code
  const treeView = vscode.window.createTreeView("notetotask-list", {
    treeDataProvider: todoProvider,
    showCollapseAll: true,
  });

  // Create a debounced refresh function to avoid excessive scanning
  const debouncedRefresh = debounce(() => {
    todoProvider.refresh();
  }, SCAN_DEBOUNCE_DELAY);

  // Set up decorations and event handlers
  const decorationManager = createDecorationManager(debouncedRefresh);

  // Register all commands
  const commands = registerAllCommands(todoProvider);

  // Register all disposables
  context.subscriptions.push(
    treeView,
    todoProvider,
    decorationManager,
    ...commands,
  );

  console.log("NoteToTask: All components registered successfully.");
}

/**
 * Deactivates the NoteToTask extension.
 * Called by VS Code when the extension is deactivated.
 */
export function deactivate(): void {
  console.log("NoteToTask: Extension deactivated.");
}
