// lib/orbit/designation.ts
/** Strips brackets and spaces so "(2026 VL8)" and "2026 VL8" match. */
export const normDes = (s: string) => s.replace(/[()]/g, "").replace(/\s+/g, " ").trim().toUpperCase();
