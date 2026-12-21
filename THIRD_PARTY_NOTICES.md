# 东莞 · 旗山莞水新中轴 · 来源、署名与授权

本作包含多种来源的资料。查看、编辑或再次分发前，请把各条目的作者、许可和加工说明一同保留。配套的[素材来源表](资料/素材来源表.csv)列出文件、原始网页、作者、许可链接、时间和变换。网页中的「资料来源」也可离线查看。地址、层数和建造资料仅摘录事实，未将来源网页及未明确授权的网页照片打包。

## 地图与几何

© OpenStreetMap contributors · Open Database License 1.0 · [版权及署名](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。

采用 Geofabrik 广东省 OSM 区域提取和 Overpass 快照。在限定范围内进行坐标转换、道路分层、楼宇去重、裁切、匹配预测高度、岸坡重构等。地图与由 OSM 派生的地理数据库按 ODbL 1.0 提供，见[可机读的地理快照](资料/地理快照.zip)与[完整许可](资料/许可/ODbL-1.0.txt)。快照也列出独立数据源及相应许可。对外分发时一并保留相应的可机读数据库，或依该许可提供获取途径。地理数据库许可不改变独立程序、照片和专属素材各自的权利。

### 建筑功能及高度预测

- Zheng, Yue、Zhang, Xucai、Liu, Geng、Che, Yangzi、Zeng, Youli、Yi, Yan、Zhuang, Caigang、Liu, Xiaoping. CBMF: the building main function dataset of China. Zenodo, 2026. [DOI 10.5281/zenodo.18595960](https://doi.org/10.5281/zenodo.18595960).
- Che, Yangzi、Li, Xuecao、Liu, Xiaoping、Wang, Yuhao、Liao, Weilin、Zheng, Xianwei、Zhang, Xucai、Xu, Xiaocong、Shi, Qian、Zhu, Jiajun、Zhang, Honghui、Yuan, Hua、Dai, Yongjiu. 3D-GloBFP: the first global three-dimensional building footprint dataset. Zenodo, 2025. [版本 10.5281/zenodo.15487006](https://doi.org/10.5281/zenodo.15487006) · [概念 DOI 10.5281/zenodo.11397014](https://doi.org/10.5281/zenodo.11397014).

两项源数据均为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本作使用 CBMF 中的建筑功能、足迹与来自 3D-GloBFP 的预测高度，经选区裁切、OSM 对位、估值限制与分类简化。逐栋索引、来源和修正另列。未使用受非商业条款约束的其他楼库。资料出处不表示作者认可本模型。

## 卫星正射视图

Contains modified Copernicus Sentinel data 2026.

[Sentinel-2 L2A 产品 S2B_49QGF_20261129_0_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_49QGF_20261129_0_L2A)，UTC 2026-11-29 03:11:36。取 TCI、B04 和 B08 的局部窗口，重投影、插值、调色并生成覆盖指数。保留来源说明及[Sentinel 数据使用声明](资料/许可/Copernicus-Sentinel.pdf)。[在线条款](https://dataspace.copernicus.eu/terms-and-conditions)。原像元 10 米，可辨道路走向与植被分布，无法替代建筑测量或高分航空底图。

## 高程

[Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/) · [原块目录](https://earth-search.aws.element84.com/v1/collections/cop-dem-glo-30/items/Copernicus_DSM_COG_10_N23_00_E113_00_DEM)。高程层取附录中 WorldDEM-30 的使用条件。附件提供[原始许可](资料/许可/Copernicus-DEM.pdf)。按原像元截取数据，并将场景地形平滑和裁边。

© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.

Skadi 高程块只核对点高，未随包分发。参考 [Terrain Tiles 数据归属](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

## 标牌、渲染与打包

- [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) · Copyright 2014–2021 Adobe，Reserved Font Name “Source”。标牌以字形轮廓转为几何，参阅 [SIL OFL 1.1](资料/许可/Noto-Sans-SC-OFL.txt)。
- [Three.js r180](https://github.com/mrdoob/three/tree/r180) 及随附渲染组件，保留 [MIT 许可](资料/许可/ThreeJS-MIT.txt)。
- [kyrieAi-lab/city-sandbox](https://github.com/kyrieAi-lab/city-sandbox) 的坐标转换与离线构建脚本，Copyright (c) 2026 Kyrie11123，保留 [MIT 许可](资料/许可/city-sandbox-MIT.txt)。
- Blender、esbuild、Playwright 及其他采集测试工具用于制作，离线主页面无需安装这些工具。素材和程序直接嵌入主文件。

## 44 张实拍和 24 张推演图板

实拍出自 Wikimedia Commons。保留原始条目和作者，使用站点提供的预览版本，未将生成图混入实拍。每张图片的作者、日期、编号及许可见下表。归属以原图条目为准。许可文本包括 [CC BY 4.0](资料/许可/CC-BY-4.0.txt)、[CC BY-SA 3.0](资料/许可/CC-BY-SA-3.0.txt)、[CC BY-SA 4.0](资料/许可/CC-BY-SA-4.0.txt) 与 [CC0 1.0](资料/许可/CC0-1.0.txt)。

12 张外观双视图和 12 张四区材质板由 Seedream 5.5 经 OpenRouter 生成。输入照片经图像模型重构，生成的视角、纹理、构造、文字和尺度可能偏离实景。AI 推演不是独立实景证据。实际材质按局部象限取样、镜像重复、混合和局部凹凸处理。含 BY-SA 来源的图板及其相应改编部分按原相同方式共享条款提供。输入 CC0 不表示平台生成物另获 CC0 授权。使用时请保留变化说明、署名和相关许可，并参考[服务条款](https://openrouter.ai/terms)。[任务、提示词和费用](资料/Seedream%205.5/生成任务与费用.csv)按记录逐张列出。建筑物、标识及其他第三方权益不因本项目新增授权。

| 档案 | Commons 条目与原图名 | 作者 | 许可 | 日期 |
|---|---|---|---|---|
| D01 | [#136632529 · Minying International Trade Center, Dongguan-2022.jpg](https://commons.wikimedia.org/?curid=136632529) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2022-03-02 |
| D01 | [#194403657 · 东莞民盈国贸大厦T2 13122024.jpg](https://commons.wikimedia.org/?curid=194403657) | TaiZiThee 832 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | 2024-12-13 |
| D01 | [#121764958 · Minying International Trade Center T2 in 2021.jpg](https://commons.wikimedia.org/?curid=121764958) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2022-07-28 |
| D01 | [#115808081 · 東莞國際貿易中心-2022.jpg](https://commons.wikimedia.org/?curid=115808081) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2022-03-02 |
| D01 | [#159629525 · Qifeng Park, Dongguan, Guangdong China (February 12, 2025) (76).jpg](https://commons.wikimedia.org/?curid=159629525) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-02-12 |
| D01 | [#182524853 · 东莞市民中心（2025年12月20日）.jpg](https://commons.wikimedia.org/?curid=182524853) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-12-20 |
| D02 | [#46465652 · Dongguan jour.JPG](https://commons.wikimedia.org/?curid=46465652) | Le Chevreusier | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2015-07-26 |
| D02 | [#46005938 · DONGGUAN FINANCIAL CENTER.JPG](https://commons.wikimedia.org/?curid=46005938) | Archimusic | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2015-08-22 |
| D02 | [#87854917 · 東莞國際貿易中心.jpg](https://commons.wikimedia.org/?curid=87854917) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2019-07-18 |
| D02 | [#80590633 · 旗峰山顶看南城.jpg](https://commons.wikimedia.org/?curid=80590633) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2019-07-18 |
| D03 | [#163470951 · Dongguan People’s Government (April 12, 2025).jpg](https://commons.wikimedia.org/?curid=163470951) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-04-12 |
| D03 | [#163470948 · Dongguan People’s Government (2) (April 12, 2025).jpg](https://commons.wikimedia.org/?curid=163470948) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-04-12 |
| D04 | [#163470956 · Conference Mansion (April 12, 2025).jpg](https://commons.wikimedia.org/?curid=163470956) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-04-12 |
| D04 | [#156692857 · GD 廣東 Guangdong 東莞 Guangguan 東城區 DongCheng Meeting Mansion 東莞大道 Dongguan Avenue Dadao Blvd December 2024 R12S.jpg](https://commons.wikimedia.org/?curid=156692857) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D04 | [#156667671 · DG 東莞 DongGuan 南城區 Nancheng 鴻福路 HongFu Road 開會大廈 Meeting Mansion night December 2024 R12S 01.jpg](https://commons.wikimedia.org/?curid=156667671) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D05 | [#163470966 · Dongguan Yulan Theatre (April 12, 2025).jpg](https://commons.wikimedia.org/?curid=163470966) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-04-12 |
| D05 | [#137004523 · Dongguan Yulan Theatre.jpg](https://commons.wikimedia.org/?curid=137004523) | X-SHLIED | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2023-09-01 |
| D05 | [#147036678 · DG 東莞 DongGuan 南城區 Nancheng 鴻福路 HongFu Road 東莞玉蘭大劇院 Dongguan Yulan Theatre March 2024 R12S.jpg](https://commons.wikimedia.org/?curid=147036678) | Loo LaLa GDong 0392 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-03-30 |
| D05 | [#156667280 · DG 東莞 DongGuan 南城區 Nancheng 鴻福路 HongFu Road 東莞露天廣場 outdoor square 東莞玉蘭大劇院 Dongguan Yulan Theatre night December 2024 R12S 04.jpg](https://commons.wikimedia.org/?curid=156667280) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D06 | [#163470960 · Dongguan Library (April 12, 2025).jpg](https://commons.wikimedia.org/?curid=163470960) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-04-12 |
| D06 | [#156691718 · GD 廣東 Guangdong 東莞 Dongguan 東城區 DongCheng 東莞圖書館 Dongguan Library December 2024 R12S 01.jpg](https://commons.wikimedia.org/?curid=156691718) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D06 | [#156691720 · GD 廣東 Guangdong 東莞 Dongguan 東城區 DongCheng 東莞圖書館 Dongguan Library December 2024 R12S 02.jpg](https://commons.wikimedia.org/?curid=156691720) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D07 | [#163470961 · Dongguan Exhibition Hall (April 12, 2025).jpg](https://commons.wikimedia.org/?curid=163470961) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-04-12 |
| D07 | [#146992681 · DG 東莞 DongGuan 南城區 Nancheng 鴻福路 HongFu Road 東莞展覽館 DongGuan Exhibition Center March 2024 R12S 201.jpg](https://commons.wikimedia.org/?curid=146992681) | Loo LaLa GDong 0392 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-03-30 |
| D08 | [#147036155 · DG 東莞 DongGuan 南城區 Nancheng 元美中路 2 YuanMei Middle Road 東莞市科學技術博物館 Dongguan Science and Technology Museum March 2024 R12S 500.jpg](https://commons.wikimedia.org/?curid=147036155) | Loo LaLa GDong 0392 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-03-30 |
| D08 | [#147024814 · DG 東莞 DongGuan 南城區 Nancheng 元美中路 2 YuanMei Middle Road 東莞市科學技術博物館 Dongguan Science and Technology Museum signs March 2024 R12S.jpg](https://commons.wikimedia.org/?curid=147024814) | Loo LaLa GDong 0392 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-03-30 |
| D09 | [#156693008 · GD 廣東 Guangdong 東莞 Dongguan 東城區 DongCheng 市民服務中心 Citizen Service Center 鴻福路 Hengfu Road 東莞大道 Dongguan Avenue Dadao Blvd December 2024 R12S 02.jpg](https://commons.wikimedia.org/?curid=156693008) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D09 | [#156693007 · GD 廣東 Guangdong 東莞 Dongguan 東城區 DongCheng 市民服務中心 Citizen Service Center 鴻福路 Hengfu Road 東莞大道 Dongguan Avenue Dadao Blvd December 2024 R12S 01.jpg](https://commons.wikimedia.org/?curid=156693007) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D09 | [#156710358 · GD 廣東 Guangdong 東莞 Dongguan 東城區 DongCheng 市民服務中心 Citizen Service Center 鴻福路 Hengfu Road 東莞大道 Dongguan Avenue Dadao Blvd December 2024 R12S 25.jpg](https://commons.wikimedia.org/?curid=156710358) | TaiZiThee 832 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2024-12-13 |
| D10 | [#145020216 · 20160210 Keyuan, Dongguan 01.jpg](https://commons.wikimedia.org/?curid=145020216) | Windmemories | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2016-02-10 |
| D10 | [#145020218 · 20160210 Keyuan, Dongguan 05.jpg](https://commons.wikimedia.org/?curid=145020218) | Windmemories | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2016-02-10 |
| D10 | [#145020222 · 20160210 Keyuan, Dongguan 03.jpg](https://commons.wikimedia.org/?curid=145020222) | Windmemories | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2016-02-10 |
| D10 | [#145020215 · 20160210 Keyuan, Dongguan 02.jpg](https://commons.wikimedia.org/?curid=145020215) | Windmemories | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2016-02-10 |
| D10 | [#77664321 · 可园 20190330 183749.jpg](https://commons.wikimedia.org/?curid=77664321) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2019-03-30 |
| D10 | [#4796364 · Keyuan6.jpg](https://commons.wikimedia.org/?curid=4796364) | Citibay | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |  |
| D11 | [#77664281 · 迎恩门城楼 20190330 173302.jpg](https://commons.wikimedia.org/?curid=77664281) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2019-03-30 |
| D11 | [#93390644 · 东莞迎恩门城楼 2020-08-20.jpg](https://commons.wikimedia.org/?curid=93390644) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2020-08-20 |
| D11 | [#46167858 · Nightscape of Ying'en Men.jpg](https://commons.wikimedia.org/?curid=46167858) | Lin Jianna（林剑娜） | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2016-01-07 |
| D11 | [#77664297 · 迎恩门城楼 3.jpg](https://commons.wikimedia.org/?curid=77664297) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2019-03-30 |
| D12 | [#77127157 · Dongguan Jin'aozhou Pagoda 2019.02.13 14-21-38.jpg](https://commons.wikimedia.org/?curid=77127157) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2019-02-13 |
| P13 | [#93642383 · 东莞旗峰公园灯笼 DJI 0618 (3).jpg](https://commons.wikimedia.org/?curid=93642383) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2020-04-01 |
| P13 | [#93642382 · 东莞旗峰公园灯笼 DJI 0620 (3).jpg](https://commons.wikimedia.org/?curid=93642382) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2020-04-01 |
| P13 | [#159629417 · Qifeng Park, Dongguan, Guangdong China (February 12, 2025) (71).jpg](https://commons.wikimedia.org/?curid=159629417) | 茅野ふたば | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2025-02-12 |
| P13 | [#98983270 · Qifeng Park1682.jpg](https://commons.wikimedia.org/?curid=98983270) | David290 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2019-07-18 |

### 生成图板的输入和改编说明

| 图板 | 输入实拍与作者 | 适用说明 |
|---|---|---|
| D01-study.jpg | #194403657 TaiZiThee 832、#136632529 David290 | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D01-material.jpg | #194403657 TaiZiThee 832 | 输入实拍 CC BY 4.0，生成物使用条件另见服务条款 |
| D02-study.jpg | #46465652 Le Chevreusier、#46005938 Archimusic | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D02-material.jpg | #46465652 Le Chevreusier | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D03-study.jpg | #163470951 茅野ふたば、#163470948 茅野ふたば | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D03-material.jpg | #163470951 茅野ふたば | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D04-study.jpg | #156692857 TaiZiThee 832、#163470956 茅野ふたば | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D04-material.jpg | #156692857 TaiZiThee 832 | 输入实拍 CC0，生成物使用条件另见服务条款 |
| D05-study.jpg | #147036678 Loo LaLa GDong 0392、#137004523 X-SHLIED | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D05-material.jpg | #147036678 Loo LaLa GDong 0392 | 输入实拍 CC0，生成物使用条件另见服务条款 |
| D06-study.jpg | #156691718 TaiZiThee 832、#163470960 茅野ふたば | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D06-material.jpg | #156691718 TaiZiThee 832 | 输入实拍 CC0，生成物使用条件另见服务条款 |
| D07-study.jpg | #163470961 茅野ふたば | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D07-material.jpg | #163470961 茅野ふたば | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D08-study.jpg | #147036155 Loo LaLa GDong 0392 | 输入实拍 CC0，生成物使用条件另见服务条款 |
| D08-material.jpg | #147036155 Loo LaLa GDong 0392 | 输入实拍 CC0，生成物使用条件另见服务条款 |
| D09-study.jpg | #156693008 TaiZiThee 832、#156693007 TaiZiThee 832 | 输入实拍 CC0，生成物使用条件另见服务条款 |
| D09-material.jpg | #156693008 TaiZiThee 832 | 输入实拍 CC0，生成物使用条件另见服务条款 |
| D10-study.jpg | #145020222 Windmemories、#145020216 Windmemories | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D10-material.jpg | #145020222 Windmemories | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D11-study.jpg | #77664281 David290、#93390644 David290 | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D11-material.jpg | #77664281 David290 | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D12-study.jpg | #77127157 David290 | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
| D12-material.jpg | #77127157 David290 | 输入含 CC BY-SA 4.0，改编沿用 CC BY-SA 4.0 |
