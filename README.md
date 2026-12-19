# 澄影丝滑变焦 · Lucida Smooth Zoom

**点一下 3×，档位先亮，画面从当前倍率平滑推近。** 按住倍率条左右滑动，转盘先跟手，取景画面随后追上。慢拖可以微调，快扫可以跨档，中途反向也能立刻接手。

[**下载 AI 技能包 ZIP**](https://github.com/Tiontec/lucida-smooth-zoom/releases/latest/download/lucida-smooth-zoom.zip)　·　[**在线试玩**](https://htmlpreview.github.io/?https://github.com/Tiontec/lucida-smooth-zoom/blob/368ead85dacb86e6b981257d13d55e4d338ce33a/assets/web/index.html)　·　[实测报告 PDF](references/measurement.pdf)　·　[全部发布资产](https://github.com/Tiontec/lucida-smooth-zoom/releases/latest)

![在线试玩界面。转盘控制热气球插画的取景范围，右侧对照目标、刻度和画面的变化。](references/preview.png)

## 交给 AI 使用

把上面的 **lucida-smooth-zoom.zip** 连同你的相机工程交给 AI，复制这句话即可。

> 请先读压缩包里的 SKILL.md，用原版曲线把澄影的点按、转盘和已有的双指变焦接入我的相机。保留现有功能，按真实镜头范围适配。完成后跑回放对比并编译工程，列出还需要真机检查的地方。

完整提示词见 [PROMPT.md](PROMPT.md)。支持目录式技能的工具也可以解压后加载 `lucida-smooth-zoom/SKILL.md`。普通聊天工具需要能读取附件和工程。GitHub 自动生成的仓库源码压缩包也可用于开发，发布资产里的专用 ZIP 另外包含已合并好的 `demo.html`。

**想先试手感**，点上方「在线试玩」即可在浏览器打开，不用下载。点 3×，再长按或左右滑动倍率条。观察黄色刻度线与紫色画面线之间的距离，试着在画面尚未停稳时反向操作。试玩使用矢量插画，不需要摄像头权限。需要离线使用时，可从[发行版下载离线 HTML](https://github.com/Tiontec/lucida-smooth-zoom/releases/latest/download/lucida-smooth-zoom-demo.html)。

## 接入工程

| 用途 | 源码或文档 |
| --- | --- |
| 让其他 AI 接手 | [技能入口](SKILL.md) · [参数与公式](references/design.md) · [接入教程](references/integration.md) |
| iOS | [Swift 内核](assets/ios/ZoomMotion.swift) · [UIKit 转盘](assets/ios/DualZoomControl.swift) · [AVFoundation 写入](assets/ios/CaptureZoom.swift) · [会话示例](examples/ios/ZoomBinding.swift) |
| Android | [Kotlin 内核](assets/android/ZoomMotion.kt) · [帧调度](assets/android/ZoomAnimator.kt) · [Compose 转盘](assets/android/ZoomWheel.kt) · [CameraX 示例](examples/android/CameraZoom.kt) |
| Web 和跨语言移植 | [JS 内核](assets/web/zoom.js) · [手势与绘制](assets/web/demo.js) · [页面源码](assets/web/index.html) |
| 验收 | [回放协议和真机检查表](references/testing.md) · [GitHub Actions](https://github.com/Tiontec/lucida-smooth-zoom/actions) |

相机只接收运动模型输出的 `camera` 倍率。点按时标签立即确认目标，画面先加速再收住。拖动时采用对数刻度和速度增益。0.5× 至 3× 在 60 Hz 回放中从 10% 走到 90% 约需 333 ms，拉远约需 283 ms。硬件切镜、曝光、防抖和系统延迟仍需在目标设备验证。

## 验证和打包

```sh
python3 scripts/verify.py
python3 scripts/package.py
```

第一条命令比对两端发布版的 6,884 个采样点，并检测本机已安装的 Swift、Kotlin 和 Node.js。第二条生成 `dist/` 下的技能包、单文件演示、PDF 和 SHA-256 校验清单。验证新语言的移植时，按[测试手册](references/testing.md)生成相同输入的输出，再运行 `python3 scripts/verify.py --engines fixtures --check trace.txt`。

## 代码来源与开源许可

Swift 和 Kotlin 运动内核直接取自以下两个澄影版本，逐字节保留。

- [澄影 iOS 6.6.0 · fb2b392](https://github.com/Tiontec/lucida-camera-iOS/blob/fb2b3924218618decf41b5e10cbb4c377da54a04/Rebuild/Sources/ZoomMotion.swift)
- [澄影 Android 4.0.7 · 3ac5077](https://github.com/Tiontec/lucida-android-phone/blob/3ac5077f5388b23a79ff2bcbbb628388d62cf271/core/domain/src/main/java/com/littlekenzy/lumencam/domain/model/ZoomMotion.kt)

独立控件移除了对澄影宿主设置和主题的依赖。[原控件快照](references/upstream/DualZoomControl.swift.txt)和同目录的 Kotlin 文件可用于对照。JS 为等价移植。设计参考了 iPhone 14 Pro 的两段视频测量，仓库只包含澄影实现及测量结果，不包含 Apple 私有源码或用户的原始视频。

采用 [MIT 许可](LICENSE)，允许复制、修改和商用。分发时请保留版权和许可声明，包含 [Android 上游声明](references/upstream/LICENSE-Android.txt)。
