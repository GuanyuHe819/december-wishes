# Third-party notices (working audit)

This inventory records declared licenses in the currently locked dependencies, not final clearance for a distributable bundle.

| Component | Declared license or source | Distribution review |
| --- | --- | --- |
| Three.js | MIT | Include upstream license with viewer bundles. |
| Lucide | ISC (package); check included upstream notices | Retain the upstream notices with bundled icons. |
| Fontsource: Cormorant Garamond, Great Vibes, Public Sans | SIL OFL 1.1 | Include each exact font's license text when redistributed. |
| qrcode-generator | MIT | Used locally by Studio only; no third-party QR requests. |
| MediaBunny | MPL-2.0 | The build copies the upstream MPL notice and gives the exact locked npm tarball with src/. End-to-end playback is a separate check. |
| heic-to | LGPL-3.0 declaration | Excluded from the candidate lock and built assets; native browser decoding only. |
| MediaPipe Tasks Vision | Check exact locked package and artifacts | Excluded from the candidate lock and built assets; no worker, model or WASM shipped. |
| sharp, Vite, Playwright Core | Development dependencies | Verify lock and distribution boundary; no tooling bundled in a recipient ZIP. |

The example paper-mountain image and mark were created for this candidate, without using the original gift photos or music. See docs/ASSET-PROVENANCE.md for the exact procedural scenery checks. Built-in music is disabled in this candidate. The four original scenery SVGs and the owner's source are staged locally; verify authorship and release consent before public redistribution.
