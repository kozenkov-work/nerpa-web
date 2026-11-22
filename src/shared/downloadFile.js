export function projectFilename(name, extension) {
  return `${name.replace(/[<>:"/\\|?*]/g, "_")}.${extension}`;
}

export function downloadFile(file, filename) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  link.click();
}
