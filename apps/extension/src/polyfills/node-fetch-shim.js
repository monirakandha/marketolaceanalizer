/**
 * Browser shim for node-fetch.
 * The browser has native fetch — no polyfill needed.
 * This replaces node-fetch in the Vite browser bundle so that
 * packages that depend on it (e.g. mongodb via mongoose via natural)
 * compile without pulling in Node.js built-ins.
 */
const nodeFetch = typeof fetch !== 'undefined' ? fetch.bind(globalThis) : undefined;

export default nodeFetch;

export const Headers = globalThis.Headers;
export const Request = globalThis.Request;
export const Response = globalThis.Response;
export const FormData = globalThis.FormData;
export const File = globalThis.File;
export const Blob = globalThis.Blob;
