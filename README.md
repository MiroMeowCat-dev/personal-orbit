# MiroMeowCat · 个人星系

[打开网站](https://miromeowcat-dev.github.io/personal-orbit/)

这是 MiroMeowCat 的交互式个人网站。访客可以探索 Three.js 星系，进入星球档案阅读个人项目与学习记录。

## 本地预览

网站内容和前端源码都在 `dist/`，可直接通过静态 HTTP 服务器预览。

```sh
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

从浏览器打开 `http://127.0.0.1:8765/`。档案正文见 `dist/modules.js`，站点资料见 `dist/site-data.json`，星系场景与导航分别由 `dist/universe.js` 和 `dist/controller.js` 管理。

## 发布

GitHub Pages 使用 GitHub Actions 运行 `npm ci` 和 `npm run build`，将合并后的启动脚本和站点资源发布到 `_site/`。向 `main` 推送更新可触发发布，也可在 Actions 中手动运行 **Publish Personal Orbit**。如需在本地预览发布版本，请先执行这两条命令，再通过静态 HTTP 服务器打开 `_site/`。

## 素材来源

Three.js 的许可证见 [THREE-LICENSE.txt](dist/assets/THREE-LICENSE.txt)。地球素材的说明见 [model-sources.html](dist/assets/model-sources.html)。字体许可证位于 [dist/assets/fonts](dist/assets/fonts)。示例影像的来源在网站档案内标注。

全天球照片来自 [The Milky Way panorama](https://www.eso.org/public/images/eso0932a/)，署名 ESO/S. Brunier，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。明暗主题共用同一张全景，用不同的调色显示。站点先加载较小的 WebP，再换上高清版本。
