# Make and host a gift

[Back to December Wishes](../README.md) · [简体中文](../README.zh-CN.md)

## 1. Open Studio

Install [Node.js 24](https://nodejs.org/) and extract the [Studio ZIP](https://github.com/GuanyuHe819/december-wishes/releases/download/v0.1.0-rc.1/December-Wishes-v0.1.0-rc.1-Studio.zip):

- **Windows:** double-click `Open-Studio-Windows.cmd`.
- **macOS:** open Terminal in the extracted folder and run `node start-local.mjs`. The command is provided, but macOS was not independently tested.

Leave the terminal open and visit `http://127.0.0.1:4187/`. It only works on your own computer. In Studio, fill in the letter and wish, import your photos, and preview the result. Save a private draft if you want to keep editing.

## 2. Export the gift ZIP

Click **Publish → Download gift ZIP**. The first ZIP was Studio; this new ZIP is the recipient website. Save the separate key backup somewhere private. Do not upload a draft, a key backup, or the Studio ZIP.

## 3. Put the gift on HTTPS

Use a host you trust, since it controls the code visitors run:

- [Vercel Drop](https://vercel.com/docs/drop): drop the gift ZIP or extracted folder. Sign in first if you want to manage the deployment afterward.
- [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/): use the dashboard to upload the ZIP or its extracted site folder.
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site): extract the gift ZIP. Put its contents, including `index.html` and `.nojekyll`, at the root of the published branch or inside the selected `/docs` folder. Enable **Deploy from a branch** in **Settings → Pages**. Use a separate repo; GitHub may make its content and history publicly retrievable.

## 4. Share the full link

Paste the deployed HTTPS URL back into Studio. Generate the full link or QR locally, then check the full link in a fresh private browser window. The `#key=…` fragment is the decryption key. Anyone holding it with the URL can open the gift. Do not paste the link into a public post, an online QR service, or a link shortener. Taking a gift down does not erase copies someone already saved.

If the letter won't open, first check whether the full fragment survived copying; try opening it in Chrome or Safari. If high-resolution images fail to load, keep reading and retry them individually. WeChat and regional access vary and are not guaranteed.

[Public release](https://github.com/GuanyuHe819/december-wishes/releases/tag/v0.1.0-rc.1) · [中文部署教程](DEPLOY.md) · [中文隐私说明](PRIVACY.md)
