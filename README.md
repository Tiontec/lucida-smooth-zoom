# Lucida Smooth Zoom · 澄影丝滑变焦

将澄影 iOS 6.6.0 和 Android 4.0.7 的非线性相机变焦复用到新项目。含 Swift、Kotlin 和 JavaScript 实现、弧形转盘，以及覆盖 24、30、60、90、120 Hz 的 6,884 组发布版采样。

- 核心代码放在 [assets/ios](assets/ios)、[assets/android](assets/android) 和 [assets/web](assets/web)。
- [实拍测量与曲线](references/measurement.pdf) 记录了 iPhone 14 Pro 的操作现象。参数来自澄影的实现。
- 运行 `python3 scripts/verify.py` 核对本机可用的实现。原始核心和复用层分开存放。

MIT · Tiontec，保留上游版权声明。
