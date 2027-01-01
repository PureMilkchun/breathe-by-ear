# Breathe by Ear · 听息

A bilingual Android demonstration for a hand-held ceramic xun. Choose a conversation or go straight to breathing. Once you pick up the instrument, the experience continues without screen taps.

[Download the signed APK](https://github.com/PureMilkchun/breathe-by-ear/releases/latest/download/BreatheByEar.apk) · [Release history](https://github.com/PureMilkchun/breathe-by-ear/releases)

## 使用

在 Android 11 或更新版本上打开安装包。首次打开默认英文和松石。首页右上角可切换中文。把手机放在面前，选好环境声，点「先聊一会儿」或「直接呼吸」。捧起陶埙后无需点按。演示时屏幕保持常亮。按系统返回键可回到首页。

## 1.12.6 · 02 点开 App

「拍摄 → 拍摄选项 → 02 点开亮度」默认 40%，可在 1%–100% 之间单独调整并自动保存。选镜卡片显示当前值。从图标、首页到捧起提示均保持该亮度。100% 对应 A、B 两路灯带各自的亮度上限。开场微光和呼吸灯曲线不再影响 02。01、03、04 仍沿用微光设置。提示只播一遍，换镜、退后台或失联会停灯。原板 02.11 无需重刷。

## 1.12.5 · 单拍 12 的贴耳提示

选「12 贴耳回听」后轻点右下角，等撤手时间结束，手机先播 “Hold it up to your ear.”，再播放三声埙音，灯光从第一声开始起伏。选「立即」会直接开始提示。提示期间不亮灯，按返回或长按右下角可以取消。中文用已安装的本地语音，缺少中文语音时采用英文原声。

请保持「拍摄选项 → 手机提示与埙声」和「音频 → 播放提示音」开启，语音音量高于零。静音或关闭提示时仍可直接拍灯光。

## 1.12.4 · 12 贴耳回听

连接陶埙，进入「拍摄 → 12 贴耳回听」，准备好后轻点右下角。手机播放三声埙音，陶埙随每声渐亮再渐暗，最后熄灯。保留两路灯色和亮度上限，使用 02.11 的板端渐变。手机波形按音频进度和录音的音量轮廓起伏。

拍摄默认用约 6 秒的三声剪辑。关闭「拍摄选项 → 12 样片三声 · 6 秒」可用约 11 秒的完整录音。关闭「手机提示与埙声」可静音拍摄，灯光和波形按所选版本继续。中途重置、切镜或退到后台会停灯。常规练习仍用原录音。

## 1.12.3 · 02 点开 App

连接陶埙后，选「02 点开 App」，从图标、首页到捧起提示，灯光持续到返回选镜。语音只播一遍，播完可以继续取景。拍完按系统返回键或长按顶部中央收灯。退到后台或断连会停止灯光，重新连接后需要重新选镜。

## 1.12.2 · 跟动画测一轮

在「硬件测试 → 同步」中选择「对灯同款」或「原版曲线」，再点「跟动画测一轮」。默认试用「对灯同款」，让 4 秒快速对灯的曲线按当前吸气、吹气时长展开。灯色、亮度上下限、动画和声音沿用当前设置。

这两个选项只切换试灯。要让正式练习和拍摄也用新曲线，点「用对灯同款 · Apply」。想切回时，选「原版曲线」后点「用原版 · Apply」。两项选择会分别保存。

02.11 已支持这两种曲线。对灯同款使用 0x2A 分段计时，手机在转折处发出下一段时长，段内只续发相同的保活指令。每一步亮度由陶埙自己计算。4 秒快速对灯维持原样，断开蓝牙单独测一轮仍采用原版。

## 1.12.1 · 快速对灯

在「硬件测试 → 同步」点「快速对灯」。4 秒测试立即请求启动，陶埙自己执行 2 秒渐亮和 2 秒渐暗。收到对应的灯带驱动回报后，手机才显示进度。首条整组指令未被确认时，App 自动改发带当前位置的分段计时指令，仍由固件调光。

- 如果两种启动方式都拿不到亮灯回报，App 会提前停止，并区分「未收到启动回报」和「灯带未报亮」。渐暗、熄灯或峰值回报缺失也各有提示。可在「灯带」选择有亮度的颜色，点「亮 30 秒」单独检查，两路都关掉时会提示调色。
- 驱动回报只能说明板端的控制状态。请直接看实物确认是否亮灯。原板 02.11 沿用，不需要重刷。
- 拍摄镜头与定时练习沿用 1.12.0 的板端计时方式。

## 1.12.0 · 预制灯光由陶埙计时

原板已有 02.11，更新 App 即可。长按顶部中央约 1.2 秒，连接后看「同步 → 预制灯光」或「拍摄」页顶部的「陶埙计时」。升级会清除旧版实时跟随偏好。原来的节奏、轮数、颜色、亮度上限和曲线指数保留。

- 定时练习、快速对灯、跟动画测一轮、拍摄台都由固件计算明暗。普通整组呼吸只发一次起始计划。动画、语音与灯光按共同的时长各自推进。暂停、跳段、重新就位或切到后台仍可停灯。
- 01–04 的待机与微光、09 和 10 的高亮起吹改用板端分段计时。手机在同一段内重复相同的连接保活包，固件沿用当前计时。镜头中不会逐帧传亮度。
- 「灯带」手调亮度、调色及「流程 → 按住画面模拟吹气」仍由手机实时控制。拍摄台始终使用预制计时，退出后恢复之前的操作方式。麦克风和心率不改变练习节奏。
- 02.9 支持分段计时，02.10 和 02.11 支持整组计时。没有板端时钟的旧固件仍可手动试灯，预制镜头只预演手机。

## 现场拍摄

长按顶部中央约 1.2 秒，在硬件页点「拍摄」。需要灯光时先连接陶埙，确认显示已连接。可以断开设备只预演手机。选镜不需要从首页走完全程。

1. 选 01–18 或按机位 A 窗侧、B 肩后、C 手机、D 回答、E 桌面筛选。点镜号后停在首帧。
2. 摄影师开始录像。轻点屏幕右下角一次，默认等 2 秒撤手，选镜页也能改为立即、5 秒或 8 秒。02 直接点图标和首页第一项。
3. 结束后保留画面。右下角长按约 0.7 秒重新就位。系统返回或长按顶部中央换镜。02 的亮度保持到换镜。其余机位的待机灯最多保持 30 秒，超时后可重新就位。
4. 「拍摄选项」默认拍英文、用手机提示和回听。可切中文、静音、跳过 02 的图标、让 09 从吸气起拍，或让 13 沿用 App 的回顾示例。颜色、节奏和手机音量沿用调试台。退出时恢复原语言和演示控制。

| 镜号 | 首帧及动作 |
| --- | --- |
| 01–04 | 发现微光、点开、捧起提示、拇指轻触。02 的图标页是 App 内布景，不会退出应用。 |
| 05–06 | 手机只问第一句，06 单独收回答。英文短句剪自本地录音。 |
| 07–10 | 07、08 各走一整轮，08 包括 10 的收尾。09、10 默认从亮处吹气。亮度变化由陶埙计时。 |
| 11–13 | 换手、贴耳、回顾。埙声由手机播放。回顾默认显示 3 次、1 分钟的示例数据。 |
| 14–16 | 手机黑屏，停止灯光。15 和 16 拆装要先手动断电，黑屏与熄灯不会切断电源。 |
| 17–18 | 17 只画设备回传的左右信号。18 手机保持黑屏，陶埙完整亮暗一次。 |

镜头中没有调试浮层，普通点按跳过、按住模拟吹气、环境声暂停。连接中断后不会自动重发当前镜头，请返回列表检查连接再重拍。拍摄台只控制演示和灯光，外部相机独立录制。

## 计时与单板测试

正常定时练习预留约半秒共同准备。拍摄台按镜头的撤手时间起拍。蓝牙传输和灯带刷新会有延迟，面板时间包含固件回报所需的时间。保留 02.11 加快的吹气前段和低亮尾段。4 秒快速对灯采用余弦曲线。

要单独排查灯光，选择「断蓝牙测一轮」。收到陶埙确认后手机会断开。陶埙等待半秒，再独立亮暗一次，结束后可重新连接。请先将吸吹总时长设在 60 秒以内。测试期间手机无法遥控停灯。

## 现场用手机测硬件 · Hardware

**长按手机屏幕顶部中央约 1.2 秒 → 连接 → 允许附近设备。** 即使隐藏顶部标志，入口仍然有效。看到「数据连通」和固件版本后，直接选底部硬件。打开测试台会暂停练习，左上角返回可继续。

| 要试的硬件 | 怎么操作 |
| --- | --- |
| 同步 · Sync | 先点「快速对灯」，观察实物能否随手机一起亮、暗、熄灭。再点「跟动画测一轮」，用当前设置的吸气和吹气时长跑完一轮。需要继续拍摄时点「开始同步练习」。 |
| 扬声器 · Speaker | 把陶埙放在桌上，远离耳朵，低音量起试。点「播放埙声」播放固件内同一段 11.2 秒录音，或「播放两声测试音」。可调陶埙音量、立即停止。此页不会用手机喇叭代播。 |
| 心率 · Pulse | 左右手分别看接触状态、估算 bpm、红光、红外与脉搏波。只有稳定的节律显示估算 bpm。单路缺失可重新探测。 |
| 麦克风 · Mic | 显示电平、峰值、收音曲线，可选择在呼吸画面显示电平。手机决定节奏，麦克风不会触发任何阶段。 |
| 灯带 · Lights | 02.8 起支持自由选色、HEX、色序与 0–100% 亮度。点「同调」切到「分调」，分别选 A 和 B。再点「分调」会把当前选中的颜色及亮度复制给另一条。手动亮 30 秒，可随时熄灭。 |

「仅 A / 仅 B / 一起亮」选择手动测试范围。两路颜色及亮度上限在本机保存，同步对灯和正式练习共用。需要单路参与练习时，把另一路峰值调至 0%。动画亮度曲线按已设峰值的百分比运行。默认 GRB 和 6% 暖白。先低亮度试灯，USB 供电下避免满白。切换色序可校正颜色。旧板保留低亮暖白。

02.7 及以上返回灯带驱动执行状态。测试页只匹配当轮命令序号、模式及亮度，显示收到的驱动反馈及通信往返时间。实际发光和出声要看、听实物。电脑端占用灯光时，在整机测试台点「交还手机」。蓝牙只在用户主动连接后于前台使用。离开测试页停止手动试灯、试音，转到后台关闭链路。重新连接不会补播。

**兼容 02.6**。旧版可以手动控制双灯，提供两侧状态、稳定时的估计值以及收音强弱。无法提供灯光回报、扬声器遥控、单条灯带或原始光学读数。App 会按固件能力开放功能。手机的更新只安装 APK，板端由本机独立更新。

## App 拍摄设置 · Rehearsal

从硬件测试右上角进入「App 设置」。可以切换语言、松石或初荷、动画样式和提示显隐。原先的 24 屏定位、循环练习、计时、两段对话字幕、手机音量、逐条试听、本机预设和检查更新都在这里。普通演示支持轻触跳过，可在「流程」关闭。也可在此临时选择按住模拟吹气。吸气和吹气各 1–120 秒，1–99 轮。「同步」页的拍摄入口使用手机定时。

正常练习和练后回顾的埙声在手机播放。第 15 屏可以重听，点「完成」回到首页。回顾默认示例为 3 分钟、18 次呼吸、每分钟 6 次、HRV 42 到 56 ms，与蓝牙调试数据独立。设备的心率读数不改变音色。App 不上传音频、传感器读数或设备标识。

To check the instrument, hold the top center for 1.2 seconds and choose Connect. Compare the two light indicators with the actual lamp. Speaker controls only operate the instrument on firmware 02.7 and later. The mic is a meter. The phone runs the breathing clock independently. Tap App settings for rehearsal and updates.

## BLE GATT · legacy and extended instruments

The phone scans by service UUID only. The peripheral may advertise without a name. Each new connection discovers services, registers local notifications and waits for a successful CCCD write of `01 00`. Only the first valid packet marks the connection online. All GATT operations use a single worker queue.

| Attribute | UUID | Operation |
| --- | --- | --- |
| Primary service | `f06a0001-0617-4aa6-80ae-a0e6d08b0617` | Scan by UUID |
| Samples | `f06a0002-0617-4aa6-80ae-a0e6d08b0617` | Notify, CCCD 0x2902 |
| Commands | `f06a0003-0617-4aa6-80ae-a0e6d08b0617` | Write or write without response |

Notifications contain 20 bytes, little-endian, approximately every 40 ms. Version u8, flags u8 (flat, clipped, blowing, warm, masked in bits 0–4), sequence u16, tick u32, dBFS ×10 i16, left and right state u8 each, left and right bpm u16 each, boot u32. State 255 means absent. Only state 3 and a positive estimate show bpm. Duplicate and malformed notifications are discarded. Stale samples expire after 300 ms. In version 02.7 flag bit 5 marks the extension and bit 6 marks a missing mic sample. The app ignores legacy breath classifications. A new boot invalidates outstanding tests.

Legacy light writes contain four bytes, version 1, mode (0 stop, 1 inhale, 2 blow), and little-endian level 0–1000. The queue renews the current level during a hold, targets 65 ms, discards superseded brightness and prioritizes `01 00 00 00` on stop. Firmware drops phone control on disconnect or after 800 ms without new commands. USB manual control has priority. GATT delivery alone cannot confirm a physical lighting effect.

### Firmware 02.11

A 20-byte 0x2E notification advertises live support for the current boot. Only explicit manual breath control uses 0x2F with the 0x29 color payload. Preset scenes use the firmware clock even on devices advertising live control. The phone coalesces samples at a minimum 40 ms interval. The board interpolates each target over 40 ms, stops on disconnect or after 800 ms without updates, and honors manual USB control. The local sequence and standalone test remain available. Older firmware retains its previous protocol.

### Firmware 02.10

Extended RGB + clock devices with flag 0x04 support one 20-byte little-endian plan. Types 0x2B, 0x2C and 0x2D select a guided set, a four-second cosine check and an explicitly disconnected single take. Byte 1 is the first phase, 2–3 the nonzero ID, 4–7 the two durations in 2 ms units and 8–9 the first phase offset in the same units (65286–65535 encode a lead of up to 500 ms). Bytes 10–15 hold the two wire colors, 16–18 hold floor, ceiling and gamma × 20. Byte 19 counts remaining breaths including the current one. The board advances by elapsed time without renewals. OFF, USB priority and emergency stop still apply. Only an explicit offline test can start on disconnect, within two seconds of arming and limited to one cycle of at most 60 seconds. Old firmware retains the previous protocol.

### Firmware 02.9

On extended RGB boards, flags masked with 0xA8 equal 0xA8 for a local phase clock. Bit 3 indicates warm-up only on legacy boards. The 18-byte phase write fits the default MTU. Multibyte integers are little-endian.

| Bytes | Value |
| --- | --- |
| 0–3 | 0x2A, direction (1 rise or 2 fall), nonzero u16 phase ID |
| 4–7 | Duration and elapsed time as two u16 values in 2 ms units, maximum 120 s |
| 8–13 | Three ordered peak channel bytes per strip, A then B |
| 14–17 | Minimum and maximum percent, gamma multiplied by 20, curve (0 quick or 1 breathing) |

The first packet starts a local timer from the given offset. Repeating the same phase ID renews the 800 ms watchdog without moving the clock. Android renews the identical packet roughly every 230 ms on its BLE thread, independently of WebView rendering. A completed rise is a stationary pose with a 30 s limit. A lost filming connection requires re-arming the shot. It reports its own target level and phase ID via 0x27. Explicit off, disconnect and USB override take precedence. Use the existing 0x29 path for manual color testing.

### Firmware 02.8

The basic frame advertises color with flag bits 5 and 7 set. Color commands are 12 bytes. Byte 0 is 0x29, byte 1 is a lighting opcode (1–5), then a nonzero request ID and a phase level (0–1000), both little-endian u16. Bytes 6–8 and 9–11 carry the selected peak wire values for A and B, respectively. Each output channel rounds peak × phase / 1000. Manual tests use phase 1000. The existing execution report identifies the command, phase and active strips. Acknowledgments indicate driver state only. Legacy peers keep the original warm white controls.

### Firmware 02.7

All fields are little-endian. The extension requires a fresh version 1 frame with the feature bit set. The original four-byte light command continues to work.

- Command (6 bytes): 0x27, opcode u8, nonzero request ID u16, value u16. Opcodes 0–5 turn off, ramp up, ramp down, select strip A, select B or select both. Levels range from 0 to 1000.
- Opcodes 16 and 17 start the built-in recording and test tones. Opcode 18 renews the matching playback and adjusts its gain (0–100, 02.7 caps gain at 20%, 02.7.1 and later reach that gain at 65% and allow full digital scale at 100%). Opcode 19 mutes. Opcode 32 reprobes both sensors, 33 subscribes temporarily to pulse traces and 127 stops phone-driven outputs. A dropped audio heartbeat stops playback after 1.25 seconds.
- Driver report (20 bytes): 0x27, flags u8, light request u16, level u16, mode u8, active strip mask u8, audio source u8, gain u8, audio request u16, probe request u16, elapsed audio milliseconds u16 and boot u32. On-demand audio initialization may leave the amplifier bit clear before the first play request.
- Optical trace (20 bytes): 0x28, valid mask u8, sequence u16 then left and right groups of red u24, IR u24 and signed pulse i16. Only consumed under a matching frame sequence. Full-scale optical readings are 18-bit. No microphone recording or audio stream crosses BLE.

## 发布与更新

「检查更新」只在主动点击时访问固定 GitHub Releases 地址。读取最新正式版的 update.json，设置页内可选择「稍后」或「下载并安装」。确认后下载对应版本的 APK。校验 SHA-256、包名、版本号和签名一致性，随后由 Android 安装器请求确认。更新沿用同一签名。GitHub 网络受限时可手工传输同一 APK 覆盖安装。

## Build

Use JDK 21, Python 3.10+, Android platform 37 and build tools 37.0.0. Set JAVA_HOME, ANDROID_HOME and XUN_SIGNING_DIR. Keep the signing folder outside this checkout. Optional XUN_PLATFORM and XUN_BUILD_TOOLS select the directories containing android.jar and aapt2. Use a current Android System WebView.

For a new independent signing identity only, run `python build.py --init-key`. Keep both files private. Future builds use `python build.py`. The outputs are build/BreatheByEar.apk and build/update.json. For production of a new demo release, bump both manifest versions, commit the source and run `python publish.py` from the main branch with the project maintainer's authenticated GitHub CLI. Forks must change the application ID, provider authority and updater repository before redistribution.

## Checks

After building, run `python tools/check_console.py`, `python tools/check_device.py`, `python tools/check_summary.py` and `python tools/check_ambience.py` with Playwright Chromium. They exercise the Android bridge, both languages, both scenes, the summary and audio. For the decoder and write queue, run the following from the project root using the JDK.

```shell
javac -encoding UTF-8 --release 11 -d build/check src/Xun.java src/LightSender.java tools/LinkCheck.java
java -cp build/check io.github.puremilkchun.breathe.LinkCheck
```

## Credits

The illustrations and motion are part of this design demo. English narration, ambience and sample playback were prepared with Sound. Inter is distributed under the SIL Open Font License in assets/media/LICENSE. No general license to redistribute the artwork or audio is granted by this repository.
