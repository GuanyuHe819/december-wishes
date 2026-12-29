# December Wishes

把一封信、几张照片和一首歌，挂上同一棵圣诞树。

这是在你电脑上运行的圣诞礼物工作台。你挑选素材、写信、在粒子树里预览，然后导出一份可以自行托管的礼物。不需要制作账号，也不会把照片上传到作者的服务器。

**v0.1.0-rc.2 · 公开预发布候选版。** Windows Chrome 已测试。macOS、iOS 和微信真机尚未独立验证。

![公开版实际运行的粒子树，虚构示例](docs/media/rc2-tree-desktop.webp)

[工作台实拍](docs/media/rc2-studio.webp) · [从底栏展开的信件](docs/media/rc2-letter-mobile.webp)

[English](README.md)

## 启动 Studio

普通用户可从 [Releases](https://github.com/GuanyuHe819/december-wishes/releases) 下载 Studio ZIP，解压后按 START-HERE.md 启动；只需 Node.js 24，不用 npm 安装。以下是从源码启动的方式。

先装 Node.js 24。Windows 在项目文件夹打开 PowerShell；macOS 在 Terminal 进入项目文件夹。然后运行：

```sh
npm ci
npm run build
npm start
```

打开终端显示的本机地址（默认 `http://127.0.0.1:4187/`），保留终端窗口。Windows 如果 PowerShell 禁止 npm.ps1，使用 `npm.cmd` 执行相同命令，不要降低系统安全设置。不要把 Studio 端口开放到公网。

1. 在 Letter、Photos、Scene 编辑素材；最多 12 张照片。
2. 在预览中确认阅读与播放效果；先保存自己的草稿。草稿可能包含明文私人内容，不能用来部署。
3. 点击 Publish → Download gift ZIP。保管同屏的密钥备份，ZIP 里没有密钥。
4. 用自己的静态托管上传 ZIP。把拿到的 HTTPS 地址贴回 Studio 生成完整链接与二维码。用无痕窗口打开完整链接检查。

[制作](docs/CREATE.md) · [部署和分享](docs/DEPLOY.md) · [隐私与限制](docs/PRIVACY.md) · [English](docs/README.en.md)

## 开发

`npm run dev` 仅绑定到本机。修改收信器后重启 dev 以重建收信器。运行 `npm test` 跑离线单元测试。正式发布前另外检查导出和浏览器验收，不能用构建成功代替。

照片示例是自制矢量图，不使用真人素材。开发包不带旧赠礼的图片、信件、音频、域名或部署配置。默认不带背景曲，用户可导入有权分享的音频。RC2 恢复 Hands；只有点 Start camera 后才开启，实体验证范围见英文首页。


## 许可证

本项目自有源码使用 [MIT](LICENSE)。第三方依赖和素材分别适用各自的许可证，见 [Third-party notices](THIRD_PARTY_NOTICES.md)。不包含或授权再分发作者的私人礼物或用户上传的素材。
