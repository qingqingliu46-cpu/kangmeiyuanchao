# 山河记忆 · 抗美援朝战争档案展

双击 `index.html` 即可在浏览器离线查看正文、地图与图表。史料和视频链接需要联网。网站不需要安装依赖。

- `history-data.js` 保存章名、战役日期、章节正文、事件、档案图片说明、地图地点及史料链接。
- `app.js` 渲染时间线、地图、数据图表和 CSV。章节可用 URL 片段分享，例如 `#second`。
- `style.css` 保存版式、主题色和手机布局。
- `images/` 是沿用旧版项目资料包的四张图片。照片出处在页面的图注中。

日期差与包含首尾的天数在页面中分别注明。地图为历史位置及大致方向示意。CSV 使用带 BOM 的 UTF-8 编码，并附统计口径与来源。

## GitHub Pages 部署

将本目录中的所有文件（包含 images 子目录与 `.nojekyll`）上传到 GitHub 仓库根目录，打开 Settings → Pages，选择 Deploy from a branch，分支 main，目录 /(root)，保存并等待部署成功。

网页主要资源为本地文件；引用的史料与视频仍需要联网访问。请核对原始档案及图片的公开传播授权。原站： https://shanhe-war-archive.qingqingliu46.chatgpt.site
