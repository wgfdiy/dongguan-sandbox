# 东莞 · 旗山莞水新中轴

从万江金鳌洲塔沿莞水眺望黄旗山，或从国贸中心上空看四幕灯光秀。选区覆盖 52.416 平方公里，包含 12 处独立地标和 53,902 栋普通建筑。

[下载 v1.0.0](https://github.com/wgfdiy/dongguan-sandbox/releases/tag/v1.0.0) · [编译与复测](BUILD.md) · [抓帧接口](资料/抓帧接口说明.md) · [素材与授权](THIRD_PARTY_NOTICES.md)

![金鳌洲塔、莞水和城市天际线](preview/river.jpg)

## 离线观看

从 Releases 获取成品，推荐使用开启图形加速的桌面浏览器。

| 文件 | 用途 |
| --- | --- |
| `dongguan-sandbox.html` | 下载后双击即可离线运行，无需启动服务器 |
| `dongguan-sandbox.blend` | 编辑场景、材质与动画，制作环境为 Blender 5.3.1 |
| `dongguan-sandbox-full.zip` | 完整交付包，含上述两件成品、两段 1080p 影片、资料、源工程、截图和断网验收报告。解压后双击 `开始浏览.html` |
| `SHA256SUMS.txt` | 用于核对以上三个下载文件 |

在沙盘中拖动旋转，滚轮缩放。按 **1–4** 切换机位，**N** 切换昼夜，**/** 搜索地标，**空格** 暂停或继续。

![智造流金 · 四幕灯光秀第三幕](preview/night.jpg)

## 从源码重建

安装 Node.js 后在仓库根目录运行以下命令，离线生成 `dist/dongguan-sandbox.html`。

```sh
node scripts/offline.cjs --config build-manifest.json
```

该命令使用已编译的运行时。修改 JavaScript 源文件后，按照 [构建说明](BUILD.md) 安装锁定的依赖并运行 `npm run build`。修改 Blender 工程后，需要另行回导地标。

## 数据与验收范围

卫星影像采用 Sentinel-2，原像元约 10 米。地形基于 Copernicus GLO-30 数字表面模型。道路与水系参考 OpenStreetMap。普通建筑高度主要来自预测，没有现场量测。部分地标背面和屋面按实景推定，原国际会展中心采用改建后现状。生成图板仅作视觉参考。模型供展示，不能用于测绘、施工或导航。

Windows 桌面浏览器离线测试中，沙盘未发出外部网络请求。570 帧微旋转有 24 个像素跳变疑点，最大连片 3 像素。详细结果见完整包中的 `验收/断网实测验收报告.html`。

请保留 [第三方署名与许可说明](THIRD_PARTY_NOTICES.md)。[来源表](资料/素材来源表.csv) 内的文件位置以完整交付包为基准。
