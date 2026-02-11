/**
 * NoteToTask - VS Code Extension Entry Point
 * Clean orchestrator that wires together all modules.
 */
import * as vscode from "vscode";
import { TodoTreeDataProvider } from "./tree/TodoTreeDataProvider";
import { createDecorationManager } from "./decorations";
import { registerAllCommands } from "./commands";
import { StatusBarManager } from "./statusBar";
import { debounce } from "./utils";
import { SCAN_DEBOUNCE_DELAY } from "./types/constants";
import { TodoCodeLensProvider } from "./codelens/TodoCodeLensProvider";
import { ExportQueue } from "./export/exportQueue";
import { TodoTask } from "./types";
import { generateGithubIssuesMd } from "./export/githubExporter";
import { generateJiraCsv } from "./export/jiraExporter";
import { generateJson } from "./export/jsonExporter";
import { generateMarkdownChecklist } from "./export/markdownChecklistExporter";
import { generateTrelloCsv } from "./export/trelloCsvExporter";

// TODO This is a test TODO without a tag
// TODO [UX] This is a test UX task - improve user interface
// TODO [DEV] !high This is a test DEV task - refactor code
// TODO [BUG] !medium @pedro This is a test BUG task - fix null pointer
// TODO [PERF] !low @maria This is a test PERF task - optimize query
// FIXME This should validate input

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

  // Create the Status Bar manager
  const statusBar = new StatusBarManager();

  // Create the Export Queue
  const exportQueue = new ExportQueue();

  // Register the TreeView with VS Code
  const treeView = vscode.window.createTreeView("notetotask-list", {
    treeDataProvider: todoProvider,
    showCollapseAll: true,
  });

  // Create a debounced refresh function to avoid excessive scanning
  const debouncedRefresh = debounce(() => {
    todoProvider.refresh().then(() => {
      // Update status bar after refresh completes
      statusBar.update(todoProvider.getTasks());
    });
  }, SCAN_DEBOUNCE_DELAY);

  // Set up decorations and event handlers
  const decorationManager = createDecorationManager(debouncedRefresh);

  // Register all commands (including focusPanel for status bar click)
  const commands = registerAllCommands(todoProvider);

  // Register CodeLens provider for all supported languages
  const codeLensProvider = new TodoCodeLensProvider();
  const codeLensRegistration = vscode.languages.registerCodeLensProvider(
    { scheme: "file" },
    codeLensProvider,
  );

  // CodeLens command: Mark as Done (comments the TODO line)
  const markAsDoneCmd = vscode.commands.registerCommand(
    "notetotask.markAsDone",
    async (uri: vscode.Uri, lineIndex: number) => {
      const document = await vscode.workspace.openTextDocument(uri);
      const line = document.lineAt(lineIndex);
      const lineText = line.text;

      // Detect the comment prefix and prepend "DONE:" or replace "TODO" with "DONE"
      const edit = new vscode.WorkspaceEdit();
      const doneText = lineText
        .replace(/\bTODO\b/i, "DONE")
        .replace(/\bFIXME\b/i, "FIXED");
      edit.replace(uri, line.range, doneText);

      await vscode.workspace.applyEdit(edit);
      codeLensProvider.refresh();
      debouncedRefresh();
    },
  );

  // CodeLens command: Copy TODO text to clipboard
  const copyTodoCmd = vscode.commands.registerCommand(
    "notetotask.copyTodo",
    async (content: string) => {
      await vscode.env.clipboard.writeText(content);
      vscode.window.showInformationMessage(
        "NoteToTask: TODO copied to clipboard.",
      );
    },
  );

  // CodeLens command: Add to export queue
  const addToExportCmd = vscode.commands.registerCommand(
    "notetotask.addToExport",
    (taskData: Partial<TodoTask>) => {
      const task: TodoTask = {
        type: "task",
        label: taskData.label || "Empty TODO",
        tag: taskData.tag || null,
        filePath: taskData.filePath || "",
        lineNumber: taskData.lineNumber || 0,
        fullMatch: taskData.fullMatch || "",
        priority: (taskData.priority as TodoTask["priority"]) || null,
        assignee: taskData.assignee || null,
      };

      if (exportQueue.add(task)) {
        vscode.window.showInformationMessage(
          `NoteToTask: Added to export queue (${exportQueue.count} items).`,
        );
      } else {
        vscode.window.showInformationMessage(
          "NoteToTask: Already in export queue.",
        );
      }
    },
  );

  // Command: Export the queue (only items added via CodeLens)
  const exportQueueCmd = vscode.commands.registerCommand(
    "notetotask.exportQueue",
    async () => {
      const queuedTasks = exportQueue.getAll();

      if (queuedTasks.length === 0) {
        vscode.window.showWarningMessage(
          'NoteToTask: Export queue is empty. Use the "📦 Export" CodeLens to add TODOs.',
        );
        return;
      }

      const workspaceFolders = vscode.workspace.workspaceFolders;
      if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showErrorMessage("NoteToTask: No workspace folder open.");
        return;
      }

      const formats = [
        {
          label: "$(markdown) Markdown Checklist",
          description: "- [ ] Task description",
          id: "checklist",
        },
        {
          label: "$(github) GitHub Issues (Markdown)",
          description: "Formatted as GitHub Issues",
          id: "github",
        },
        {
          label: "$(table) Jira (CSV)",
          description: "CSV compatible with Jira import",
          id: "jira",
        },
        {
          label: "$(json) JSON",
          description: "For custom integrations",
          id: "json",
        },
        {
          label: "$(organization) Trello (CSV)",
          description: "Trello-compatible CSV",
          id: "trello",
        },
      ];

      const selected = await vscode.window.showQuickPick(formats, {
        placeHolder: `Exportar ${queuedTasks.length} TODO(s) de la cola`,
        title: "NoteToTask: Exportar Cola",
      });

      if (!selected) {
        return;
      }

      let content: string;
      let fileName: string;

      switch (selected.id) {
        case "checklist":
          content = generateMarkdownChecklist(queuedTasks);
          fileName = "todo_queue_checklist.md";
          break;
        case "github":
          content = generateGithubIssuesMd(queuedTasks);
          fileName = "todo_queue_github.md";
          break;
        case "jira":
          content = generateJiraCsv(queuedTasks);
          fileName = "todo_queue_jira.csv";
          break;
        case "json":
          content = generateJson(queuedTasks);
          fileName = "todo_queue.json";
          break;
        case "trello":
          content = generateTrelloCsv(queuedTasks);
          fileName = "todo_queue_trello.csv";
          break;
        default:
          return;
      }

      const workspaceRoot = workspaceFolders[0].uri;
      const fileUri = vscode.Uri.joinPath(workspaceRoot, fileName);

      try {
        const encoder = new TextEncoder();
        await vscode.workspace.fs.writeFile(fileUri, encoder.encode(content));

        // Clear queue after successful export
        exportQueue.clear();

        const openAction = "Open File";
        const result = await vscode.window.showInformationMessage(
          `NoteToTask: Exported ${queuedTasks.length} queued TODO(s) to ${fileName}. Queue cleared.`,
          openAction,
        );

        if (result === openAction) {
          const doc = await vscode.workspace.openTextDocument(fileUri);
          await vscode.window.showTextDocument(doc);
        }
      } catch (error) {
        console.error("NoteToTask: Error exporting queue:", error);
        vscode.window.showErrorMessage("NoteToTask: Failed to export queue.");
      }
    },
  );

  // Command: Clear the export queue
  const clearQueueCmd = vscode.commands.registerCommand(
    "notetotask.clearQueue",
    () => {
      const count = exportQueue.count;
      exportQueue.clear();
      vscode.window.showInformationMessage(
        `NoteToTask: Export queue cleared (${count} item${count !== 1 ? "s" : ""} removed).`,
      );
    },
  );

  // Listen for configuration changes to reload settings
  const configListener = vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration("notetotask")) {
      console.log("NoteToTask: Configuration changed, refreshing...");
      todoProvider.refresh().then(() => {
        statusBar.update(todoProvider.getTasks());
      });
      codeLensProvider.refresh();
    }
  });

  // Refresh CodeLens on text changes
  const codeLensTextChange = vscode.workspace.onDidChangeTextDocument(() => {
    codeLensProvider.refresh();
  });

  // Initial status bar update after first scan
  todoProvider.refresh().then(() => {
    statusBar.update(todoProvider.getTasks());
  });

  // Register all disposables
  context.subscriptions.push(
    treeView,
    todoProvider,
    decorationManager,
    statusBar,
    configListener,
    codeLensRegistration,
    codeLensTextChange,
    markAsDoneCmd,
    copyTodoCmd,
    addToExportCmd,
    exportQueueCmd,
    clearQueueCmd,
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
