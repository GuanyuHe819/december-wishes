// Static, browser-local gift envelope. Keep logical IDs and MIME types nonpersonal.
const VERSION = 1, TAG_BYTES = 16, MAX_BYTES = 64 * 1024 * 1024, MAX_ASSETS = 64, MAX_TOTAL_BYTES = 128 * 1024 * 1024;
const encoder = new TextEncoder();
const ID = /^[a-z][a-z0-9_-]{0,39}(?![\s\S])/;
const TYPE = /^(?:application|image|audio)\/[a-z0-9][a-z0-9.+-]{0,63}(?![\s\S])/;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

function random(length) {
  return crypto.getRandomValues(new Uint8Array(length));
}
function encode(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decode(value, length) {
  if (typeof value !== "string" || value.length !== Math.ceil(length * 8 / 6) || !BASE64URL.test(value))
    throw new TypeError("Invalid envelope encoding");
  const bytes = Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  if (bytes.length !== length || encode(bytes) !== value) throw new TypeError("Noncanonical envelope encoding");
  return bytes;
}
function validateIdentity(id, type) {
  if (typeof id !== "string" || !ID.test(id) || typeof type !== "string" || !TYPE.test(type))
    throw new TypeError("Invalid asset identity");
}
function validBytes(bytes, max, min = 0) {
  if (!(bytes instanceof Uint8Array) || bytes.length < min || bytes.length > max)
    throw new TypeError("Invalid asset bytes");
}
const assetPath = id => `media/${id}.bin`;
const aad = (giftId, id, type) => encoder.encode(JSON.stringify(["december-wishes-portable", VERSION, giftId, id, type]));
const importKey = (bytes, operation) => crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, [operation]);

export async function createPortableEnvelope(assets) {
  if (!Array.isArray(assets) || assets.length < 1 || assets.length > MAX_ASSETS)
    throw new TypeError("Invalid number of assets");
  const seenIds = new Set();
  let totalBytes = 0;
  // Copy input before the first await, preventing mutation during asynchronous operations.
  const safe = assets.map(({ id, type, bytes }) => {
    validateIdentity(id, type);
    validBytes(bytes, MAX_BYTES);
    totalBytes += bytes.length;
    if (totalBytes > MAX_TOTAL_BYTES) throw new TypeError("Gift assets exceed the total size limit");
    if (seenIds.has(id)) throw new TypeError("Duplicate asset ID");
    seenIds.add(id);
    return { id, type, bytes: new Uint8Array(bytes) };
  });
  const rawKey = random(32);
  const giftId = encode(random(16));
  const keyFragment = `#key=${encode(rawKey)}`;
  const key = await importKey(rawKey, "encrypt");
  const manifest = { version: VERSION, giftId, assets: [] };
  const files = new Map();
  const usedIvs = new Set();
  for (const { id, type, bytes } of safe) {
    let iv, ivText;
    do { iv = random(12); ivText = encode(iv); } while (usedIvs.has(ivText));
    usedIvs.add(ivText);
    const path = assetPath(id);
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(giftId, id, type), tagLength: 128 }, key, bytes);
    manifest.assets.push({ id, type, iv: ivText, path });
    files.set(path, new Uint8Array(ciphertext));
  }
  return { manifest, files, keyFragment };
}

export async function openPortableEnvelope(manifest, keyFragment) {
  if (!manifest || manifest.version !== VERSION || !Array.isArray(manifest.assets) ||
      !manifest.assets.length || manifest.assets.length > MAX_ASSETS)
    throw new TypeError("Unsupported or invalid envelope");
  const giftId = manifest.giftId;
  decode(giftId, 16);
  if (typeof keyFragment !== "string" || !/^#key=[A-Za-z0-9_-]{43}(?![\s\S])/.test(keyFragment))
    throw new TypeError("Open the full gift link including its key fragment");
  const keyBytes = decode(keyFragment.slice(5), 32);
  const byId = new Map(), usedIvs = new Set();
  for (const { id, type, iv, path } of manifest.assets) {
    validateIdentity(id, type);
    const ivBytes = decode(iv, 12);
    if (path !== assetPath(id) || byId.has(id) || usedIvs.has(iv))
      throw new TypeError("Conflicting or unsafe asset record");
    usedIvs.add(iv);
    byId.set(id, { id, type, path, ivBytes });
  }
  const key = await importKey(keyBytes, "decrypt");
  const assets = Array.from(byId.values(), ({ id, type, path }) => ({ id, type, path }));
  return {
    assets,
    async decrypt(id, ciphertext) {
      const asset = byId.get(id);
      if (!asset) throw new TypeError("Unknown asset ID");
      validBytes(ciphertext, MAX_BYTES + TAG_BYTES, TAG_BYTES);
      return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: asset.ivBytes,
        additionalData: aad(giftId, id, asset.type), tagLength: 128 }, key, ciphertext));
    },
  };
}
