export function getFileNameWithoutExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '');
}

export function generateOutputName(prefix: string, extension: string = '.pdf'): string {
  return `${prefix}${extension}`;
}
