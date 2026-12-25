// Browser storage is readable by any script on this origin; prefer httpOnly cookies in production.
export async function getItemAsync(k: string) { return localStorage.getItem(k); }
export async function setItemAsync(k: string, v: string) { localStorage.setItem(k, v); }
export async function deleteItemAsync(k: string) { localStorage.removeItem(k); }
