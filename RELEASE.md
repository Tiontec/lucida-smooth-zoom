## 澄影丝滑变焦 AI 技能包

第一次公开独立的澄影变焦实现。下载 **lucida-smooth-zoom.zip**，把整包和要修改的相机工程交给 AI，告诉它先读 `SKILL.md`。包内的 `PROMPT.md` 有完整提示词。

### 从哪里开始

| 资产 | 用法 |
| --- | --- |
| **lucida-smooth-zoom.zip** | 可直接交给 AI 的完整技能目录，含 Swift、Kotlin、JavaScript、接入示例、设计参数、测试、离线试玩及 MIT 许可 |
| **lucida-smooth-zoom-demo.html** | 下载后用浏览器打开，点按或滑动倍率条，观察目标、刻度和画面的响应 |
| **lucida-zoom-measurements.pdf** | 查看两段 iPhone 14 Pro 参考视频与澄影曲线的对照 |
| **SHA256SUMS.txt** | 核对上述三个文件是否下载完整 |

### 这一版包含什么

- 原样保留澄影 iOS 6.6.0 与 Android 4.0.7 的运动内核，拆出 UIKit 和 Compose 控件，附 AVFoundation 与 CameraX 示例。
- 点按立即选中、推近和拉远分别调速。转盘支持慢拖微调、快速跨档、档位吸附、短惯性、反向制动和边界回弹。
- 提供覆盖 24、30、60、90、120 Hz 的 6,884 个采样点，可逐帧验证其他平台的实现。

[双端编译与测试记录](https://github.com/Tiontec/lucida-smooth-zoom/actions/runs/50456035595) · [验收步骤](https://github.com/Tiontec/lucida-smooth-zoom/blob/v1.0.0/references/testing.md)

数值回放验证的是软件响应曲线。真实切镜、录像和防抖表现取决于接入设备，需要在目标机型上验证。
