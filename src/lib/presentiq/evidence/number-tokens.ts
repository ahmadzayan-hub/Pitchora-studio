/** Match format-equivalent written numbers. This does not check units or meaning. */
export function numberTokens(value: string): string[] {
  return value
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6f0))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",")
    .replace(/−/g, "-")
    .match(/[+-]?\d+(?:[.,]\d+)*/g) ?? [];
}
