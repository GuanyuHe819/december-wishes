import test from "node:test";
import assert from "node:assert/strict";
import { createPortableEnvelope, openPortableEnvelope } from "../src/portable-envelope.js";
const letter = new TextEncoder().encode("An original fixture. 冬の手紙 · 🎄");
const records = () => [
  { id: "letter", type: "application/json", bytes: letter },
  { id: "thumb-1", type: "image/webp", bytes: Uint8Array.of(1, 13, 15) },
  { id: "audio", type: "audio/mpeg", bytes: Uint8Array.of(99, 20) },
];

test("encode independent assets; manifest and files contain no key or fixture plaintext", async () => {
  const { manifest, files, keyFragment } = await createPortableEnvelope(records());
  assert.match(keyFragment, /^#key=[A-Za-z0-9_-]{43}$/);
  assert.ok(!JSON.stringify(manifest).includes(keyFragment.slice(5)));
  assert.equal(new Set(manifest.assets.map(x => x.iv)).size, 3);
  const reader = await openPortableEnvelope(JSON.parse(JSON.stringify(manifest)), keyFragment);
  for (const asset of records()) {
    const bytes = files.get(`media/${asset.id}.bin`);
    assert.equal(bytes.length, asset.bytes.length + 16);
    if (asset.id === "letter") assert.ok(!Buffer.from(bytes).includes(Buffer.from(asset.bytes)));
    assert.deepEqual(await reader.decrypt(asset.id, bytes), asset.bytes);
  }
});

test("different gift keys, record substitution and corrupted ciphertext fail authentication", async () => {
  const a = await createPortableEnvelope(records()), b = await createPortableEnvelope(records());
  assert.notEqual(a.keyFragment, b.keyFragment);
  const wrong = await openPortableEnvelope(a.manifest, b.keyFragment);
  const good = await openPortableEnvelope(a.manifest, a.keyFragment);
  const ciphertext = a.files.get("media/letter.bin");
  const corrupt = ciphertext.slice();
  corrupt[1] ^= 1;
  for (const [reader, bytes] of [
    [wrong, ciphertext], [good, corrupt], [good, b.files.get("media/letter.bin")], [good, a.files.get("media/thumb-1.bin")],
  ]) await assert.rejects(reader.decrypt("letter", bytes), { name: "OperationError" });
  assert.deepEqual(await good.decrypt("letter", ciphertext), letter);
});

test("gift ID, MIME type and record ID are authenticated", async () => {
  const a = await createPortableEnvelope(records()), b = await createPortableEnvelope(records());
  const clipboard = a.files.get("media/letter.bin");
  for (const mutate of [
    m => { m.giftId = b.manifest.giftId; },
    m => { m.assets[0].type = "application/octet-stream"; },
    m => { m.assets[0].id = "text"; m.assets[0].path = "media/text.bin"; },
  ]) {
    const copy = structuredClone(a.manifest);
    mutate(copy);
    const reader = await openPortableEnvelope(copy, a.keyFragment);
    await assert.rejects(reader.decrypt(copy.assets[0].id, clipboard), { name: "OperationError" });
  }
});

test("malformed key, unsafe paths and conflicting records fail closed", async () => {
  const a = await createPortableEnvelope(records());
  for (const fragment of ["", "#", a.keyFragment + "&x=1", a.keyFragment + "\n", "#key=" + "A".repeat(42) + "B"])
    await assert.rejects(openPortableEnvelope(a.manifest, fragment), TypeError);
  for (const mutate of [
    m => { m.version = 2; },
    m => { m.assets[0].path = "../letter.bin"; },
    m => { m.assets[0].path = "https://example.org/letter.bin"; },
    m => { m.assets[0].id += "\n"; },
    m => { m.assets[0].type += "\n"; },
    m => { m.assets[0].iv = m.assets[1].iv; },
    m => { m.assets[1] = m.assets[0]; },
  ]) {
    const copy = structuredClone(a.manifest);
    mutate(copy);
    await assert.rejects(openPortableEnvelope(copy, a.keyFragment), TypeError);
  }
  const reader = await openPortableEnvelope(a.manifest, a.keyFragment);
  await assert.rejects(reader.decrypt("unknown", Uint8Array.of(1)), TypeError);
  await assert.rejects(reader.decrypt("letter", Uint8Array.of(1)), TypeError);
  await assert.rejects(createPortableEnvelope([records()[0], records()[0]]), TypeError);
});
