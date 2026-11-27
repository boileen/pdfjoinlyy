export const PDF_MAGIC_BYTES = '%PDF-';

export function isValidPDF(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const array = new Uint8Array(reader.result as ArrayBuffer);
      const header = String.fromCharCode(...array.slice(0, 5));
      resolve(header === PDF_MAGIC_BYTES);
    };
    reader.readAsArrayBuffer(file.slice(0, 5));
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}
