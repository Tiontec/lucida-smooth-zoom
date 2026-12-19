# 从曲线回放到真机验收

在解压后的 `lucida-smooth-zoom` 目录中执行。脚本使用 Python 3.9+ 标准库。固件、拍照权限和签名证书都不参与数值回放。

## 1 · 检查运动内核

```sh
# 比对原始记录，再运行本机已安装的 Node.js、Swift 和 Kotlin
python3 scripts/verify.py

# 严格模式，缺任一工具就会失败
python3 scripts/verify.py --engines swift kotlin web

# 对照自行移植的输出
python3 scripts/verify.py --engines fixtures --check /path/to/trace.txt
```

`SKIP` 表示工具缺失。只运行 `--engines fixtures` 会检查两份原始记录，未执行目标工程。建议先跑基础对照，再让宿主或新语言实现同一输入序列，把真实输出交给 `--check`。测试所需工具包括 Swift 编译器、Kotlin/JVM 编译器和 JDK，或 Node.js 18+，按所选平台安装。

### 回放协议

[Swift 输入](../tests/swift/main.swift) · [Kotlin 输入](../tests/kotlin/Compare.kt) · [JS 输入](../tests/web-replay.cjs)

每个刷新率从新实例开始。按 24、30、60、90、120 Hz 的顺序执行。范围 0.5× 至 100×，初值 0.5×。不向正式设备写入这些模拟倍率。

1. 依次点按 `3, 0.5, 1, 2, 3, 30, 100, 0.5`，每档运行 `2 × Hz` 帧。每帧前进 `1/Hz` 秒。
2. 延用当前运动实例，创建宽度 390、快扫档 30、初始时间 0 的手势，主刻度使用测试代码中的对数数组。`i` 从 1 到 240，弧长增量 `(i % 12 − 4) × 0.6`，采样时间 `i/Hz`。每次先 `move`，再 `follow`，最后前进一帧。
3. 在 `240/Hz` 秒正常松手并跟随松手结果。继续 100 帧，`i` 从 1 开始，第 4 帧点 0.5，第 8 帧点 9，第 16 帧改为跟随 2。第 `i` 帧使用 `[0.011, 0.028, 0.004, 0.031, 0.150][i % 5]` 秒。

每帧计算**之后**输出一行，用空格分隔。第 1、3 段各三列 `camera selection dial`。第 2 段再附加两列 `move返回值 edgeOffset`。不要附标题或舍入。每个刷新率 `16 × Hz + 340` 行，共 6,884 行。对照 [iOS](../tests/fixtures/ios-6.6.0.txt) 和 [Android](../tests/fixtures/android-4.0.7.txt) 发布版内核生成的数值记录。双精度绝对误差上限为 1e−9，测试点位于平台转换为 Float 或硬件量化之前。

## 2 · 编译控件和接入示例

```sh
# macOS，Xcode 和 iOS Simulator SDK
bash scripts/check-ios.sh

# Linux，JDK 21、Kotlin 2.3.20、Android SDK 36
# ANDROID_HOME 指向 SDK，也可以用 ANDROID_JAR 指向 android.jar
bash scripts/check-android.sh
```

iOS 检查 UIKit、AVFoundation 和示例的类型。Android 编译 Compose 控件及 CameraX 示例并运行 JUnit。Android 脚本从 Google Maven 和 Maven Central 下载[固定依赖](../tests/kotlin/dependencies.txt)，逐个核对 SHA-256。可把 `LUCIDA_CACHE` 指向已有的同名依赖目录。回放中的模拟 Choreographer 检查突发输入、复位和回调释放。接入后另行执行宿主工程已有的构建和测试流程。

## 3 · 真机验收

| 操作 | 观察重点 |
| --- | --- |
| 在支持的倍率间往返点按，途中改点 | 选中态即时更新，画面连贯，反向时无旧方向的拖尾 |
| 长按、慢拖跨过 1×、快速扫过多档 | 手指可连续控制，慢移能微调，快扫时刻度领先画面 |
| 停住再抬手、拖到边缘后反向、系统取消手势 | 不漂移、不锁死，边缘回弹仅发生在刻度上 |
| 前后摄、普通和专业模式、横竖屏、进出后台 | 范围按当前设备重建，原会话停止写入，静止后无持续刷新 |
| 录制视频时推拉并回看成片 | 对比取景和成片构图，检查切镜亮度、对焦、防抖裁切及丢帧 |
| 不同刷新率及低电量模式 | 用真实时间比较，记录帧间隔和变焦写入，排查多重缓动 |

数值回放可以验证输入相同时的曲线。真实相机仍会受镜头切换、曝光、传感器读出与设备负载影响。提交结果时分别记录设备、格式、系统版本、自动化结果和未测项。
