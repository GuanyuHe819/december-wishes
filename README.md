# December Wishes

**Hang a letter, your photos, and an optional song on a Christmas tree made of light.**

Make a gift in a local Studio. The person who opens it can turn the glowing tree, discover your photo ornaments, and unfold a letter. No December Wishes account or photo-storage service is needed.

[**Download Studio ZIP**](https://github.com/GuanyuHe819/december-wishes/releases/download/v0.1.0-rc.2/December-Wishes-v0.1.0-rc.2-Studio.zip) · [Release notes & checksum](https://github.com/GuanyuHe819/december-wishes/releases/tag/v0.1.0-rc.2) · [简体中文](README.zh-CN.md)

![An opened December Wishes gift: a glowing gold particle tree with photo ornaments and a quiet glass control bar](docs/media/tree-open-desktop-v2.webp)

*An actual exported gift, opened in Chrome. All example photos and text are fictional.*

## Make your first gift

1. **Start Studio.** Install [Node.js 24](https://nodejs.org/). Download and extract the **Studio ZIP**, not GitHub’s “Source code” archive. On Windows, double-click `Open-Studio-Windows.cmd`. On macOS, open Terminal in the extracted folder and run `node start-local.mjs`. Open `http://127.0.0.1:4187/` for your own Studio. No npm install is needed for the ZIP.
2. **Make it personal.** Write a letter, choose up to 12 photos, and optionally add music you have permission to share. Preview the tree and keep a private editable draft.
3. **Publish → Download gift ZIP.** The second ZIP contains the encrypted gift, not the Studio or its decryption key. Back up the key separately.
4. **Host and share.** Deploy the **gift ZIP** with a trusted static host. Paste its public HTTPS address back into Studio to make the full link or QR code. Open the complete link in a private window before sending it. Your recipient needs a browser, not Node.js or Studio.

[English setup & hosting guide](docs/README.en.md) · [中文制作教程](docs/CREATE.md) · [中文部署教程](docs/DEPLOY.md) · [中文隐私说明](docs/PRIVACY.md)

## What it looks like

| Studio | Recipient on a phone-sized screen |
| :-- | :-- |
| ![Local Studio editing and previewing a fictional gift](docs/media/studio.webp) | ![Cropped view of the opened particle tree at a 390-pixel browser width](docs/media/tree-open-mobile-v2.webp) |
| Crop photos, write the letter, and preview the scene before exporting. | Spin the tree and discover the ornaments, or open the [lightweight letter view](docs/media/letter.webp). |

The normal share link opens the original 3D invitation. If 3D is unavailable or takes too long, it falls back to the lightweight letter and photo previews. The gift also includes a keepsake card and browser-dependent video export.

### From the original design studies

<details>
<summary>See the aurora scene and crown study</summary>

![Original design study: a swallow-topped particle tree over an aurora lake](docs/media/design-aurora.webp)

<img src="docs/media/design-crown.webp" alt="Original mobile design study: gold crown and glass controls on the lit particle tree" width="280">

*Original example captures, not a feature checklist for the public RC. The earlier builds shown here are not compatibility evidence for the current release.*

</details>


## Release scope

**v0.1.0-rc.2** is a public pre-release. Windows Chrome was tested for the extracted Studio, standalone gift ZIPs at nested paths, wrong-key rejection, the no-WebGL fallback, and an eight-second MP4 export with playback. macOS, iOS, and WeChat have not been independently verified. Hands is opt-in and processes frames locally. Initialization, denial and cleanup were checked with a simulated camera in Windows Chrome. Gesture recognition on physical devices was not certified. No bundled HEIC decoder. If your browser cannot decode a HEIC photo, convert it to JPEG, PNG, or WebP first.

## Develop from source

```sh
npm ci
npm run build
npm start
```

Run `npm test` for unit tests. [Verification notes](docs/VERIFICATION.md) · [Asset provenance](docs/ASSET-PROVENANCE.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Original project source is [MIT licensed](LICENSE). Third-party components carry their own terms. This project grants no rights to photos, music, or other material added by users.
