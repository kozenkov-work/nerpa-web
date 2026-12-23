export function formatHex(value, digits = 0) {
  return `0x${value.toString(16).toUpperCase().padStart(digits, "0")}`;
}
