// Local drafts only (e.g. an unfinished campaign).
const k = (key: string) => `mailpilot.draft.${key}`;
export async function saveDraft(key: string, value: unknown) { localStorage.setItem(k(key), JSON.stringify(value)); }
export async function loadDraft<T>(key: string): Promise<T | null> {
  const v = localStorage.getItem(k(key));
  return v ? (JSON.parse(v) as T) : null;
}
export async function clearDraft(key: string) { localStorage.removeItem(k(key)); }
