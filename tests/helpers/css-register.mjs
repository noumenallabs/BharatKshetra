import { createRequire, registerHooks } from "node:module";

const cssModuleProxy = new Proxy(
  {},
  {
    get(_target, prop) {
      if (
        prop === "__esModule" ||
        prop === "then" ||
        typeof prop !== "string"
      ) {
        return undefined;
      }
      return prop;
    },
  },
);

// Handle CJS require() calls (used by tsx for transpiled .tsx files)
const require = createRequire(import.meta.url);
if (require.extensions) {
  require.extensions[".css"] = (mod, filename) => {
    mod.exports = filename.endsWith(".module.css")
      ? { __esModule: true, default: cssModuleProxy }
      : {};
  };
}

// Handle native ESM import() calls
if (typeof registerHooks === "function") {
  registerHooks({
    load(url, context, nextLoad) {
      if (url.endsWith(".module.css")) {
        return {
          format: "module",
          shortCircuit: true,
          source:
            'export default new Proxy({}, { get: (_, prop) => (prop === "__esModule" || prop === "then" || typeof prop !== "string" ? undefined : prop) });',
        };
      }
      if (url.endsWith(".css")) {
        return {
          format: "module",
          shortCircuit: true,
          source: "export {};",
        };
      }
      return nextLoad(url, context);
    },
  });
}
