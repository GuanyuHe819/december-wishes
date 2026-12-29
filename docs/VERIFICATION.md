# Local candidate checks

December 28, 2026, Windows / Node 24.20 / npm 11.19, Chrome headless. From the isolated project, no writes to the original or its deployment.

- Build: recipient and Studio builds succeeded. Large initial scene/HEIC chunk warnings recorded, not claimed as performance passes.
- Crypto module: four Node test groups passed: separate assets, wrong keys/cross-gift substitution and damaged data, associated data mismatch, malformed formats/paths.
- Actual user flow: Studio fields and a public synthetic photo → ZIP download → extraction → independent loopback HTTP at root and a nested subpath. Letter was legible at 390×844. QR and full URL produced locally; no eager media request, no plaintext marker or key in the fixture ZIP. Same-document wrong-key test found stale content before fixing, passed after clearing/reopening reader state. No real-user data.
- A separate browser fixture exercised HTTP 503 retry, WebGL-off letter fallback, and optional 3D using software rendering. This is separate from testing the exact exported ZIP on real devices. macOS, iOS/WeChat, overseas hosting, a Release package, HEIC import, and full input/performance matrix are not yet certified.

## Second Windows acceptance pass

- `npm run build` and `npm test`: passed. `node scripts/verify-release.mjs` drives the real Studio; it closes the Studio server before starting a separate static server and opens the extracted ZIP at a nested address. The two bundles contained one and twelve images. 12-photo case had a long Chinese letter and an uploaded generated silent WAV; browser obtained audio metadata. Media stayed unloaded until requested. Corrupt high-resolution ciphertext did not erase readable content and a fresh retry succeeded; same-document wrong key cleared the old letter. The exact ZIP sizes were 1,277,531 and 1,548,236 bytes with these artificial small photos. These are not performance estimates for full-resolution photographs.
- Build inventory confirms the hand-tracking JS/WASM/model and fallback HEIC decoder are no longer in the recipient or Studio output. Native browser HEIC capability may vary; Windows Chrome did not receive a HEIC acceptance claim. Video code is retained with the bundled upstream MPL and corresponding source reference; codec/container export playback remains a separate end-to-end check.


The exact exported one-photo ZIP also opened its optional 3D cover in Chrome software WebGL. Forcing WebGL2 unavailable returned to the readable letter. The camera control was hidden. This is not a physical GPU, phone or WeChat test.

The exact ZIP also ran the Make video → Save video loop in Chrome with software WebGL. The independently saved MP4 was 7,168,262 bytes, 864 × 1152, eight seconds; playback advanced in Chromium. The candidate's keepsake soundtrack is intentionally silent.

## RC2 recipient parity

A normal nested share link opens the original 3D invitation. The original dock Letter opens the wax-sealed letter; there is no separate floating button. Off-WebGL remains readable. Hands only fetched the bundled local model after clicking Start camera, the detector initialized with a simulated camera, stopping Hands ended its stream, and denied access preserved the native Letter interaction. No physical camera or gesture accuracy claim. Custom music and full-size media were verified in the scene via existing controls.

RC2 compressed-package verification: the 92-entry Studio ZIP extracted with Windows tar and served from plain Node; WASM and model headers are served with their expected MIME types. Actual browser-produced one- and twelve-photo GIF-free gift ZIPs extracted and passed at about 13.1 and 13.4 MB with the test fixtures, respectively; camera assets are not fetched by the recipient until opted in.
