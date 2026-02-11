/**
 * NoteToTask - Comment Pattern Builder
 * Dynamically builds regex patterns from configured comment styles,
 * keywords, and tags for multi-language TODO detection.
 */
import { getCustomTags, getKeywords, getCommentStyles } from "../config";

/**
 * Escapes a string for safe inclusion in a regex pattern.
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds a dynamic regex that matches TODO comments across
 * multiple comment styles with configurable keywords and tags.
 *
 * Generated pattern structure:
 *   (?:<comment_prefixes>)\s*(?:<keywords>):?\s*(?:\[(<tags>)\])?\s*(.*)
 *
 * @param flags - Regex flags (e.g. "gi" for global+case-insensitive)
 * @returns A RegExp that captures: [1] tag name, [2] TODO content
 */
export function buildTodoRegex(flags: string = "i"): RegExp {
  const commentStyles = getCommentStyles();
  const keywords = getKeywords();
  const tags = getCustomTags();

  // Build comment prefix alternation: (?:\/\/|#|\/\*\s?|<!--\s?|--)
  const commentPrefixes = commentStyles.map((s) => s.pattern).join("|");

  // Build keyword alternation: (?:TODO|FIXME)
  const keywordAlternation = keywords.map((k) => escapeRegex(k)).join("|");

  // Build tag alternation: (UX|DEV|BUG|FIXME|HACK|PERF|...)
  // Include all configured tag names AND keywords (since FIXME is both)
  const tagNames = new Set<string>();
  for (const tag of tags) {
    tagNames.add(escapeRegex(tag.name));
  }
  // Also add keywords as possible tags (e.g. FIXME can be used as [FIXME])
  for (const kw of keywords) {
    tagNames.add(escapeRegex(kw));
  }
  const tagAlternation = Array.from(tagNames).join("|");

  // Full pattern with optional priority and assignee:
  // (?:<prefixes>)\s*(?:<keywords>):?\s*(?:\[(<tags>)\])?\s*(?:!(high|medium|low))?\s*(?:@(\w+))?\s*(.*)
  //
  // Capture groups:
  //   [1] tag       — e.g. "DEV", "UX", "BUG" (optional)
  //   [2] priority  — e.g. "high", "medium", "low" (optional)
  //   [3] assignee  — e.g. "pedro", "maria" (optional)
  //   [4] content   — the TODO description text
  const source = `(?:${commentPrefixes})\\s*(?:${keywordAlternation}):?\\s*(?:\\[(${tagAlternation})\\])?\\s*(?:!(high|medium|low))?\\s*(?:@(\\w+))?\\s*(.*)`;

  return new RegExp(source, flags);
}

/**
 * Determines the implicit tag for a keyword match.
 * For example, if the keyword is "FIXME" and no explicit tag is provided,
 * the implicit tag is "FIXME".
 *
 * @param matchedKeyword - The keyword that was matched (from the full match)
 * @param explicitTag - The explicitly captured tag (from group 1), if any
 * @param keywords - List of configured keywords
 * @returns The resolved tag string or null
 */
export function resolveTag(
  fullMatch: string,
  explicitTag: string | undefined,
  keywords: string[],
): string | null {
  // If an explicit tag was captured (e.g. [BUG]), use it
  if (explicitTag) {
    return explicitTag.toUpperCase();
  }

  // Check if a non-TODO keyword was used (e.g. FIXME acts as implicit tag)
  for (const kw of keywords) {
    if (kw.toUpperCase() === "TODO") {
      continue;
    }
    // Check if this keyword appears in the match
    const kwRegex = new RegExp(`\\b${escapeRegex(kw)}\\b`, "i");
    if (kwRegex.test(fullMatch)) {
      return kw.toUpperCase();
    }
  }

  return null;
}
