// satellite.js 7 bundles optional multi-threaded WebAssembly builds that
// Turbopack cannot finish bundling (the production build hangs). Orbit Live
// only uses the plain JavaScript SGP4 functions, so next.config.ts points the
// WebAssembly entry points here instead.
export default function createWasmModule(): never {
  throw new Error("satellite.js WebAssembly runtimes are disabled in KŌTAI");
}
