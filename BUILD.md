# 东莞 · 旗山莞水新中轴　网页工程

这是交互沙盘的可重建源文件。已完成的单文件放在完整交付包的 `dist/dongguan-sandbox.html`。如果只看沙盘，直接双击成品就能打开。以下操作只用于编辑、重建和复测。

## 一　断网重打包

克隆仓库或解压工程，在根目录打开 PowerShell。装有 Node.js 时，执行下行即可，无需安装 npm 包、下载模型或启动服务器。

```powershell
node scripts/offline.cjs --config build-manifest.json
```

`offline.cjs` 基于附带的 MIT 打包脚本修改，改用随包提供的 `cache/runtime.iife.txt`，保留内嵌资产校验与注入流程。修改清单、材质、模型、图像、JSON 或 `src/shell.html` 后可这样快速打包。若改过 `src/*.js`，需按下一节重新编译。默认输出至本工程内的 `dist/dongguan-sandbox.html`。同名文件会更新，先留存自行编辑的版本。

## 二　重新编译前端

封版环境为 Windows、Node.js 24.19.0、Three.js 0.180.0 和 esbuild 0.28.2。三维运行库使用 MIT 许可。工程提供固定版本清单。清单里的 Playwright Core 仅用于复测。首次安装依赖需要 npm 源或现成缓存，观看成品无需这些依赖。

```powershell
npm.cmd ci --no-fund --no-audit
npm.cmd run build
Get-FileHash dist/dongguan-sandbox.html -Algorithm SHA256
```

`build` 运行 city-sandbox 原始 `scripts/build-offline-html.cjs`。编译和打包使用 `build-manifest.json`。GitHub 版 HTML 的 SHA-256 为 `c9dc7cd84f989fb3eaac85ec9d36d503fe6bb11d7292f63c8022826c720f60d2`。不同压缩库或编译环境可能造成字节差异。改动 JavaScript 后，此步骤生成的 HTML 会使用新代码，`offline.cjs` 内的运行时缓存仍指向原始版本。

| 位置 | 内容 |
|---|---|
| src/main.js、ui.js、shell.html | WebGL 入口、交互面板、搜索档案与抓帧控制 |
| src/core.js、audit.js | 经纬米制约定、四幕灯光、光场读回 |
| src/blocks.js、sky.js、visibility.js | 建筑材质、天空、阴影、后处理、可见性及相机限位 |
| src/motion.js、water.js | 分枝树、飞鸟、车船动画、水面与反射 |
| data、assets | 选区、材质表、地标卡、城市几何、12 个 GLB、派生贴图和母版 |
| raw/commons-photo、boards | 实拍及生成参考图。请保留图像编号、署名和授权条件 |
| 资料、THIRD_PARTY_NOTICES.md | 来源、制作与许可说明 |
| checks | 可选验收及演示拍摄工具，另见下文 |

### 路面与车流数据

- `data/streetwalk.mesh`、`streetlawn.mesh`、`streetside.mesh` 是路侧铺装、种植带和侧石。各文件的小端 uint32 首部记录顶点数和索引数，接着是场景米制 XYZ 的 float32 与从零起算的 uint32 三角索引。推定景观范围与自检见完整包中的「路侧铺装与分层复查.json」。

- `data/transit.json` 中每条 `routes` 依次为 OSM way 编号、道路宽度、车道数、折线点列、单行标记（1 为单行）。每个点以米表示东、北、标高。多个路段可能属于同一个 way。
- `data/motion.json` 中每行 `cars` 依次为从 0 开始的路线索引、初始位置占路线长度的比例、带方向的速度（m/s）、横向偏移（m）、车辆母版号。车道内等间隔发车，24 秒形成一列同间距车流。车辆尺寸保持不变，距路径两端约 5 米以内不显示，5 至 8.4 米间用透明度或多重采样覆盖率过渡。交叉处按扫过区域预先错峰。变更车道后要重测相邻车辆和标高，原排程不再适用。
- 抓帧模式调用 `sandboxCapture.trafficAt(seconds)` 可读到全部车辆的东向、北向、标高、航向、俯仰和缩放六元组。车身缩放值恒为 1，含端点处隐藏的姿态。另用 `sandboxCapture.trafficCoverageAt(seconds)` 查看各车的端点显现系数。灯光秒和环境动态秒分开设定。用 `sandboxCapture.compareOrder(true)` 比较同优先级的不透明对象反序绘制，传 `false` 复原。接口细节见完整包的「资料 / 抓帧接口说明.md」。
- 默认模式可能先以更高的内部分辨率渲染，再缩小并送到屏幕。用 `cityStats().render` 查看输出尺寸 width、height 及三维目标尺寸 sceneWidth、sceneHeight。

## 三　把 Blender 中的地标形状更新到网页

工程与网页分别保存。提供的辅助工具只同步 12 个独立地标的网格、法线与原有材质键。它在后台打开已保存的 .blend，读取第 0 帧，计算修改器后的可渲染网格，去掉米制锚点，导出局部坐标 GLB。工具不写入 .blend 和原始 GLB。重新导出会更新本工程 `edited/` 中对应的 GLB、报告和 `edited-manifest.json`，先备份自己手改的同名文件。

1. 在工程副本中修改。保持 ARCHITECTURE 内以 01–12 开头的集合、地标地理锚点和原有材质名称开头的键。新构件放进相应集合，转为网格，使用该建筑的原有材质。专属四区的键必须全部保留。若需要替换网页材质颜色与参数，另改 `data/pal.json` 和 `data/cards.json` 中的值。网页着色器按 material 名的首段重新建立材质。
2. 把工程副本路径改为实际保存位置。以下示例只更新东莞玉兰大剧院与金鳌洲塔。组合多个编号用逗号分隔。将 `5,12` 改成 `all` 可一次更新全部地标。每次以原清单为起点，重复操作时把所有要保留的修改编号一起传入。
3. 在当前目录运行以下命令。编辑版单独生成在 `dist/dongguan-edited.html`。

```powershell
$blender = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
& $blender -b --factory-startup --disable-autoexec "..\dongguan-sandbox.blend" --python-exit-code 2 -P scripts/export-landmarks.py -- --ids "5,12"
if ($LASTEXITCODE -eq 0) { node scripts/offline.cjs --config edited-manifest.json }
```

若同时改动了前端代码，导出后请执行 `npm.cmd run build:edited`。`edited/report.json` 列出导出前后的尺寸、三角数与材质名。大幅扩建时，检查 `data/cards.json` 中的尺寸和位置、`src/main.js` 中的聚焦距离、相机防碰范围、地标周边普通楼和植被占用。地标沿用地理原点及 6 m 地坪。没有自动更新名称、档案、估高、视角、普通建筑、地形、灯光节点或车辆路径。改动后应重新验收。

## 四　复测与拍摄

从解压根目录执行。复测需要 `npm.cmd ci` 后的 Playwright Core、支持 WebGL 2 的设备与 Edge。没有默认安装位置时先把 `DG_BROWSER` 环境变量设为兼容的浏览器可执行文件路径。测试输出只写入工程内的 `check/`。Playwright 新建离线浏览器上下文，并把单一网页复制到独立子目录，检查加载和渲染过程。

```powershell
npm.cmd run verify
node checks/compare.cjs dist/dongguan-edited.html check/edited.json
node checks/interact.cjs interaction all
node checks/layer-verify.cjs
node checks/micro.cjs micro 15
py -3 checks/jitter.py micro
```

- `compare.cjs` 保存地标对应日夜及 4 个方向的色图和深度 PNG 哈希。对照两个 JSON 的 `frames` 时使用相同浏览器和显卡。渲染存在平台差异，不应把异机像素不同直接认定为错误。
- `interact.cjs` 测试普通模式、交互、流畅度和手机模拟。`layer-verify.cjs` 固定时刻切换飞鸟与地标图层，检查变化与恢复。各测试按顺序运行，避免多个进程占用同一独立目录。
- `micro.cjs` 完整复测约需另留 2.5 GB 临时空间，`jitter.py` 需要 Python 3、NumPy 和 OpenCV。若只复测大剧院，使用 `node checks/micro.cjs single 15 D05` 和 `py -3 checks/jitter.py single`。要测编辑版，可在运行 `micro.cjs` 前设置 `$env:DG_TEST_FILE = "dist/dongguan-edited.html"`。
- `node checks/film.cjs pre` 生成短预演，`node checks/film.cjs night` 和 `node checks/film.cjs day` 会写入工程 `check/films/` 下的 48 秒无声视频。拍摄需要支持 libx264 的 FFmpeg。原始镜位存于 `checks/frames.json`，路径插值与逐帧时间见 `checks/film.cjs`。两段的时间线均连续，镜头按段剪辑，动态环境的起始时刻按镜头单独设定。

### 追加复核

在运行过 `node checks/micro.cjs micro 15` 后，可执行以下两步。反序测试固定相机和时间，在相同分组与优先级内改变不透明对象的次序，再复原。第二步在差异超过 32 的位置分别关闭七种图层。程序按 1,440 × 900 输出读数，其他输出尺寸会报错退出。没有逐点裁片的独立追踪表时，仅测试整幅图像。这里统计的是同一机位改变绘制条件后的敏感性，不能换算成正常播放的闪烁次数。

```powershell
node checks/opaque-test.cjs
node checks/order-layers.cjs
```

车流复测需要 Python 3、NumPy、SciPy 和 Blender 5.3。按实际文件位置修改下面的路径。两轮读取全城 1,152 帧，原始矩阵与姿态约占 280 MiB。最后一步使用适配原车型的有向包围盒，核对两端车间相交、位置差与独立轨迹重算，结果保存在 `check/traffic/validation.json`。车型尺寸变化时请同步调整 `checks/vehicle-audit.py` 里的包络和近邻半径。

```powershell
$blender = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$scene = "..\dongguan-sandbox.blend"
node checks/traffic-replay.cjs
& $blender -b --factory-startup --disable-autoexec --python-exit-code 2 -P checks/blender-transit.py -- $scene
py -3 checks/movement.py $scene
```

网页、数据、第三方图像及其改编物的使用条件见同包的 `THIRD_PARTY_NOTICES.md` 和 `资料/素材来源表.csv`。另有带原始地形、地理数据及许可说明的独立地理快照包。不要把 AI 双视图替代测绘记录。保存本作修改副本时，请更新相应来源和改动记录。
