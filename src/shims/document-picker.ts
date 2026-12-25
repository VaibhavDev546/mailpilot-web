export function getDocumentAsync(opts: { type?: string | string[]; copyToCacheDirectory?: boolean } = {}) {
  return new Promise<any>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    const type = ([] as string[]).concat(opts.type ?? []).join(',');
    if (type && type !== '*/*') input.accept = type;
    input.onchange = () => {
      const f = input.files?.[0];
      resolve(f ? { canceled: false, assets: [{ uri: URL.createObjectURL(f), name: f.name, mimeType: f.type || undefined, size: f.size }] } : { canceled: true });
    };
    input.oncancel = () => resolve({ canceled: true });
    input.click();
  });
}
