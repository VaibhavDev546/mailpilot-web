const written = new Map<string, string>();
export const cacheDirectory = '';
export const readAsStringAsync = async (uri: string) => (await fetch(uri)).text();
export const writeAsStringAsync = async (path: string, data: string) => { written.set(path, data); };
export const isAvailableAsync = async () => true;
export async function shareAsync(path: string, opts?: { mimeType?: string; dialogTitle?: string }) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([written.get(path) ?? ''], { type: opts?.mimeType }));
  a.download = path;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
