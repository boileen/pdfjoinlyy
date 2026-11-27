let blobUrls: string[] = [];

export function downloadBlob(data: ArrayBuffer | Uint8Array, fileName: string) {
  const blobPart: BlobPart = data instanceof Uint8Array
    ? new Uint8Array(data).buffer
    : data;
  const blob = new Blob([blobPart]);
  const url = URL.createObjectURL(blob);
  blobUrls.push(url);

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // Give the browser time to start the download, then release the object URL.
  setTimeout(() => revokeBlobUrl(url), 60_000);
}

export function revokeAllBlobUrls() {
  blobUrls.forEach((url) => URL.revokeObjectURL(url));
  blobUrls = [];
}

export function revokeBlobUrl(url: string) {
  if (!blobUrls.includes(url)) return;
  URL.revokeObjectURL(url);
  blobUrls = blobUrls.filter((u) => u !== url);
}
