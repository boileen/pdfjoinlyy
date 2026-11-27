const urlCache = new Map<string, string>();

export function getCachedUrl(key: string): string | undefined {
  return urlCache.get(key);
}

export function setCachedUrl(key: string, url: string) {
  urlCache.set(key, url);
}

export function revokeCachedUrl(key: string) {
  const url = urlCache.get(key);
  if (url) {
    URL.revokeObjectURL(url);
    urlCache.delete(key);
  }
}

export function revokeAllCachedUrls() {
  urlCache.forEach((url) => URL.revokeObjectURL(url));
  urlCache.clear();
}
