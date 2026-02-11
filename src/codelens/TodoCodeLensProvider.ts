/**
 * NoteToTask - CodeLens Provider
 * Shows inline actions above each TODO comment in the editor:
 * "Mark as Done", "Copy to Clipboard", "Add to Export"
 */
import * as vscode from "vscode";
import { buildTodoRegex } from "../scanner/commentPatterns";

/**
 * Provides CodeLens items above each TODO comment in the active document.
 */
export class TodoCodeLensProvider implements vscode.CodeLensProvider {
  private _onDidChangeCodeLenses: vscode.EventEmitter<void> =
    new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses: vscode.Event<void> =
    this._onDidChangeCodeLenses.event;

  /**
   * Notifies VS Code that CodeLenses have changed.
   */
  refresh(): void {
    this._onDidChangeCodeLenses.fire();
  }

  /**
   * Provides CodeLens items for the given document.
   * For each TODO comment, generates 3 CodeLens actions.
   */
  provideCodeLenses(
    document: vscode.TextDocument,
    _token: vscode.CancellationToken,
  ): vscode.CodeLens[] {
    const codeLenses: vscode.CodeLens[] = [];
    const text = document.getText();
    const todoRegex = buildTodoRegex("gi");

    let match;
    while ((match = todoRegex.exec(text)) !== null) {
      const startPos = document.positionAt(match.index);
      const endPos = document.positionAt(match.index + match[0].length);
      const range = new vscode.Range(startPos, endPos);
      const lineNumber = startPos.line + 1; // 1-based

      // Extract content from group [4]
      const content = match[4]?.trim() || match[0].trim();

      // CodeLens 1: Mark as Done
      codeLenses.push(
        new vscode.CodeLens(range, {
          title: "✓ Mark as Done",
          command: "notetotask.markAsDone",
          arguments: [document.uri, startPos.line],
          tooltip: "Comment out this TODO",
        }),
      );

      // CodeLens 2: Copy to Clipboard
      codeLenses.push(
        new vscode.CodeLens(range, {
          title: "📋 Copy",
          command: "notetotask.copyTodo",
          arguments: [content],
          tooltip: "Copy TODO text to clipboard",
        }),
      );

      // CodeLens 3: Add to Export
      codeLenses.push(
        new vscode.CodeLens(range, {
          title: "📦 Export",
          command: "notetotask.addToExport",
          arguments: [
            {
              filePath: document.uri.fsPath,
              lineNumber,
              label: content,
              fullMatch: match[0].trim(),
              tag: match[1] || null,
              priority: match[2] || null,
              assignee: match[3] || null,
            },
          ],
          tooltip: "Add to export queue",
        }),
      );
    }

    return codeLenses;
  }
}
