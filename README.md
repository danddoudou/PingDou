# 豆豆工坊 · PingDou

把照片、插画和像素画转换成带 MARD 色号的拼豆图纸。可以逐格改色、统计用量，也可以按拼板柱距打印。图片只在浏览器内处理。

**[下载最新版 ZIP](https://github.com/danddoudou/PingDou/archive/refs/heads/main.zip)** · [查看色卡数据](palette.js)

![豆豆工坊编辑器，中央为草莓小猫图纸，两侧为转换设置和用豆清单](docs/editor.png)

## 快速开始

1. 下载 ZIP 并完整解压。用 Chrome 或 Edge 打开文件夹中的 `index.html`，无需安装依赖或启动服务器。
2. 先用内置的草莓小猫试拼。勾选「色号」查看每颗豆的编号，点击右侧清单高亮同色格子。点击两侧栏标题可以收起或展开。
3. 点击「导出图纸」保存带图例的 PNG。用豆清单右上角可下载 CSV。刷新或关闭网页会丢失编辑，请先导出。

离线转发时请把 `index.html`、`style.css`、`app.js`、`convert.js`、`palette.js` 保存在同一个目录中。

## 制作图纸

1. 选择、拖入或粘贴图片。透明度低于 50% 的采样点留空，白色参与配色。
2. 设置宽度（4–160 格），高度按比例取整，最多 240 格。像素画按中心点取色，插画选取每格 5 × 5 个采样点的众数，照片使用浏览器平滑缩小。按 CIEDE2000 最近色匹配，限色时按用量保留高频色并重映射其余颜色。
3. 修改参数后点击「重新生成图纸」。手工更改会在重新生成后清除。点清单高亮色号，画笔颜色按钮可在整个色库中选色。
4. PNG 每格等宽等高，始终含色号和网格。CSV 单独导出。打印必须使用工具内的「打印 / PDF」，从 PNG 打印无法保证物理大小。

## 实物核对

用直尺量 21 根连续定位柱中首尾两根的中心距离，除以 20 得到柱距，单位为毫米。可输入自定义柱距。A4 纵向、无边距、关闭页眉页脚、100% 实际大小。先试印一页，核对 50 mm 标尺和板角。PDF 每页标明行列范围。

## 色卡来源与校色

MARD 221 数据来自 [pomodiary/bitbead.app](https://github.com/pomodiary/bitbead.app/tree/main/data)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)），经 [XwLu/pindou](https://github.com/XwLu/pindou/blob/main/data/mard221.json) 整理，原始文件 Git blob 为 a9a1e2993f53f79246a1bbd3cf4f89d64d522855。这里只保留编号和 HEX，使用 [Zippland 对照表](https://github.com/Zippland/perler-beads/blob/master/src/app/colorSystemMapping.json) 核对基础色号和色值。

这是社区色卡，尚未逐色实测。管理色卡可下载 JSON 模板，用手头色卡的 sRGB 数据替换对应值并重新导入。不同品牌请使用对应的自定义色卡。不要用屏幕截图判断实物色差。

## 网格定位

从左上角第 1 行、第 1 列开始数。每 5 格一道中线，每 10 格一道粗线。四边标尺位于图纸外，分页沿用整张图的行列编号。PNG 包含四边各 48 像素的标尺区。

图纸下方按色号排列全图用量，左侧为色号，右侧为颗数。透明空格不计。PNG 自带图例，打印时从最后一张图纸下方开始排，空间不足自动续页。
