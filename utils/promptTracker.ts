// Simple in-memory prompt tracker for session-scoped prompts
const shownPrompts = new Set<string>();

export function hasPromptShown(key: string) {
  return shownPrompts.has(key);
}

export function markPromptShown(key: string) {
  shownPrompts.add(key);
}

export function resetPrompts() {
  shownPrompts.clear();
}

export default {
  hasPromptShown,
  markPromptShown,
  resetPrompts,
};
