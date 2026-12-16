// Design settings in the URL hash, so a design can be shared as a link.
// Only values that differ from the defaults are written; unknown keys and
// values of the wrong type are ignored on read.

import { DEFAULT_PARAMS } from './config';

const HEX = /^#[0-9a-f]{6}$/i;

function parseValue(key, raw) {
  const fallback = DEFAULT_PARAMS[key];
  if (typeof fallback === 'number') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }
  if (typeof fallback === 'boolean') {
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return undefined;
  }
  if (HEX.test(fallback)) return HEX.test(raw) ? raw.toUpperCase() : undefined;
  return raw;
}

export function decodeParams(hash) {
  const search = new URLSearchParams(hash.replace(/^#/, ''));
  const params = {};
  for (const [key, raw] of search) {
    if (!(key in DEFAULT_PARAMS)) continue;
    const value = parseValue(key, raw);
    if (value !== undefined) params[key] = value;
  }
  return params;
}

export function encodeParams(params) {
  const search = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_PARAMS)) {
    const value = params[key];
    if (value === undefined || value === DEFAULT_PARAMS[key]) continue;
    search.set(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value));
  }
  const encoded = search.toString();
  return encoded ? `#${encoded}` : '';
}
