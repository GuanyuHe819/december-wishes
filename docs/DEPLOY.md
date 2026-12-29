# 部署与分享

本指南部署的是 Studio 导出的**单份礼物 ZIP**，不是工具源码、Studio、草稿或个人素材目录。上传前检查 ZIP 顶层有 `index.html`，没有套一层文件夹。不要上传完整分享链接或密钥。

## Vercel Drop：直接上传 ZIP

1. 登录自己的 [Vercel](https://vercel.com/drop) 账号，以便之后管理或下架。
2. 拖入 Studio 导出的 ZIP，选择自己的团队或个人空间。本操作会发布到互联网。
3. 部署完成后复制生成的 HTTPS 地址。详见 [Vercel Drop 官方说明](https://vercel.com/docs/drop)。

## Cloudflare Pages：直接上传 ZIP

1. 在自己的 Cloudflare 账号进入 **Workers & Pages**，创建 Pages 应用，选择拖放上传（Direct Upload）。
2. 给项目命名，拖入 ZIP 或解压后的站点目录，部署后复制 `pages.dev` 下的 HTTPS 地址。
3. 更新时上传新版本。Direct Upload 项目不能原地转换成 Git 集成；如使用 Wrangler 命令行，只支持目录，不支持 ZIP。详见 [Direct Upload 官方说明](https://developers.cloudflare.com/pages/get-started/direct-upload/)。

## GitHub Pages：适合已有 GitHub 账号

1. 解压本次导出的 ZIP。为礼物另建仓库，不要向 December Wishes 工具仓库提交礼物。
2. 把解压后的**内容**原样上传到发布目录，包含 `index.html` 和所有子目录，不是把 ZIP 传上去。发布目录可用分支根目录，也可用 `docs/`。要跳过默认 Jekyll 处理，可在该目录放一个空的 `.nojekyll` 文件。
3. 在仓库 **Settings → Pages → Build and deployment** 选择 **Deploy from a branch**，再选实际存放文件的分支与目录，保存并等部署完成。
4. 使用 Pages 显示的 HTTPS 地址。项目站点通常有 `/仓库名/` 前缀；不要删掉它。如果同一站点有多份礼物，保留每份礼物的子目录。详见 [GitHub Pages 官方说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 部署之后

将不带查询参数或片段的 HTTPS 地址填回本地 Studio 的分享步骤，使用本地生成的**完整**链接或二维码。只把它交给预期收件人。站点地址、包含解锁片段的分享链接、私人草稿是三种不同东西；不要混发。

发送前用无痕窗口打开完整链接，确认能解锁、显示信和预览照片，再试高清照片和音乐。单独打开不带片段的地址，应只看到未解锁界面；错误密钥或另一份礼物的密钥也不应解锁。更新站点后再验一遍。发布验收需另测根目录与多级子目录、弱网、关闭 Studio 后独立访问。

微信中遇到打不开、丢失 `#` 后半段或音频不播放时，复制完整链接到系统浏览器，并点击播放。本指南不保证中国大陆网络或微信内置浏览器可用；分享前让收件人用实际设备和网络试开。不要用短链服务或在线二维码生成器处理完整链接。
