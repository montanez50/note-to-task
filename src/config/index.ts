/**
 * NoteToTask - Configuration Module
 * Centralized reader for user settings, merged with built-in defaults.
 */
import * as vscode from "vscode";
import { TagConfig, CommentStyle, ViewMode } from "../types";
import {
  DEFAULT_TAGS,
  DEFAULT_KEYWORDS,
  DEFAULT_COMMENT_STYLES,
  DEFAULT_EXCLUDES,
  DEFAULT_INCLUDE_PATTERN,
} from "../types/constants";

/**
 * Helper to read the NoteToTask configuration section.
 */
function getConfig(): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration("notetotask");
}

/**
 * Returns all available tags: built-in defaults merged with user-defined tags.
 * User tags are appended after the defaults. If a user tag has the same name
 * as a default, the user version overrides the default.
 */
export function getCustomTags(): TagConfig[] {
  const config = getConfig();
  const userTags = config.get<TagConfig[]>("customTags", []);

  // Start with defaults, then override/append with user tags
  const tagMap = new Map<string, TagConfig>();
  for (const tag of DEFAULT_TAGS) {
    tagMap.set(tag.name.toUpperCase(), tag);
  }
  for (const tag of userTags) {
    if (tag.name) {
      tagMap.set(tag.name.toUpperCase(), {
        name: tag.name.toUpperCase(),
        color: tag.color || "charts.foreground",
        icon: tag.icon || "circle-outline",
      });
    }
  }

  return Array.from(tagMap.values());
}

/**
 * Returns all keywords that trigger TODO detection.
 * Merges user-defined keywords with defaults.
 */
export function getKeywords(): string[] {
  const config = getConfig();
  const userKeywords = config.get<string[]>("keywords", []);

  // Merge defaults with user keywords (dedup, uppercase)
  const keywordSet = new Set<string>(
    DEFAULT_KEYWORDS.map((k) => k.toUpperCase()),
  );
  for (const kw of userKeywords) {
    if (kw) {
      keywordSet.add(kw.toUpperCase());
    }
  }

  return Array.from(keywordSet);
}

/**
 * Returns the exclude patterns for workspace scanning.
 * Combines default excludes, VS Code's files.exclude, and user-defined patterns.
 */
export function getExcludePatterns(): string[] {
  const config = getConfig();
  const userExcludes = config.get<string[]>("excludePatterns", []);

  // Also read VS Code's files.exclude setting
  const filesConfig = vscode.workspace.getConfiguration("files");
  const vsCodeExcludes = filesConfig.get<Record<string, boolean>>(
    "exclude",
    {},
  );
  const vsCodeExcludePatterns = Object.entries(vsCodeExcludes)
    .filter(([, enabled]) => enabled)
    .map(([pattern]) => pattern);

  return [...DEFAULT_EXCLUDES, ...vsCodeExcludePatterns, ...userExcludes];
}

/**
 * Returns the include glob pattern for workspace scanning.
 * Appends user-defined extensions to the default pattern.
 */
export function getIncludePattern(): string {
  const config = getConfig();
  const userExtensions = config.get<string[]>("includePatterns", []);

  if (userExtensions.length === 0) {
    return DEFAULT_INCLUDE_PATTERN;
  }

  // Append user extensions to the default pattern
  // Extract the existing extensions from the default, add new ones
  const baseExtensions =
    "ts,tsx,js,jsx,vue,svelte,py,rb,java,go,rs,c,cpp,h,hpp,cs,php,swift,kt,scala,dart,astro,html,xml,svg,css,scss,less,sql,lua,hs,yaml,yml,sh,bash";
  const allExtensions = [
    baseExtensions,
    ...userExtensions.map((ext) => ext.replace(/^\./, "")),
  ].join(",");

  return `**/*.{${allExtensions}}`;
}

/**
 * Returns all comment styles: built-in defaults merged with user-defined patterns.
 */
export function getCommentStyles(): CommentStyle[] {
  const config = getConfig();
  const userPatterns = config.get<string[]>("commentPatterns", []);

  const styles = [...DEFAULT_COMMENT_STYLES];

  // Add user-defined patterns as custom comment styles
  userPatterns.forEach((pattern, index) => {
    styles.push({
      id: `user-custom-${index}`,
      pattern,
      label: `Custom (${pattern})`,
    });
  });

  return styles;
}

/**
 * Returns the default view mode from user settings.
 */
export function getDefaultViewMode(): ViewMode {
  const config = getConfig();
  return config.get<ViewMode>("defaultViewMode", "file");
}
