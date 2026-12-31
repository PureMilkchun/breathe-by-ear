# Breathe by Ear · 听息

A bilingual Android demonstration for a hand-held ceramic xun. Choose a conversation or go straight to breathing. Once you pick up the instrument, the experience continues without screen taps.

[Download the signed APK](https://github.com/PureMilkchun/breathe-by-ear/releases/latest/download/BreatheByEar.apk) · [Release history](https://github.com/PureMilkchun/breathe-by-ear/releases)

## 使用

在 Android 11 或更新版本上打开安装包。首次打开默认英文和松石。首页右上角可切换中文。把手机放在面前，选好环境声，点「先聊一会儿」或「直接呼吸」。捧起陶埙后无需点按。演示时屏幕保持常亮。按系统返回键可回到首页。

## 练后回顾 · Session summary

贴耳回听结束并放下陶埙后，松石和初荷均自动进入第 15 屏。点「最后三次呼吸」重听预录埙声，可暂停或继续。点「完成」返回首页。长按顶部标志约 1.2 秒，选择「流程 → 15 练后回顾 · Summary → 停在此屏」即可直接查看。

两套界面共用可编辑的示例数据（默认3 分钟、18 次呼吸、平均每分钟 6 次、HRV 42 到 56 ms）。这些数值用于展示效果，与当前演示的三轮定时引导、传感实验相互独立。回放光点跟随预录声音，不读取心率。

## 全屏调试台 · Controls

长按顶部中央约 1.2 秒。标志隐藏时，原来的位置仍然有效。打开调试台会暂停计时、声音和灯光，保留当前的蓝牙连接。点左上角返回或右上角「继续」恢复播放。定时引导从当前进度继续，传感和按住模式从这一轮的吸气重新开始。返回其他应用时会停止试灯、断开蓝牙。

| 页签 | 可以直接操作的内容 |
| --- | --- |
| 流程 Flow | 选择全部 24 屏，停在此屏、从此播放、单屏循环，调阶段进度，选起始轮，直接进入对话或呼吸。可开启整组循环，在呼吸中选择本轮结束后收尾。 |
| 节奏 Timing | 吸气和吹气各 1–120 秒、1–99 轮。单独改开场、对话、思考、打字、收尾、回听及分支的时长。数字可以直接点开输入。 |
| 联动 Device | 连接与断开、试灯、恒亮、熄灯、亮度上下限、曲线、麦克风波形、吹气触发与结束时间、两手状态、收帧及连接事件。 |
| 声音 Audio | 试听每一条录音，单独控制环境音、引导和埙声音量。语音可跟随界面或独立选择英文录音、中文系统离线语音。 |
| 设置 Settings | 语言、主题、动画、背景流光、提示显隐、练后回顾示例、三套本机预设、恢复默认值、检查更新。 |

调试台中英文并排。调试状态条默认关闭，在「设置 → 显隐」中打开，能边播边看进度，点状态条即可重回调试台。普通演示轻点一次跳过当前步骤，可关闭。交互页等待操作。循环播放时可从调试台直接切换画面。

**拍摄预设**仅在此手机保存。载入后使用定时模式，保留蓝牙连接。保存到已有位置需要第二次确认。「全部还原」保留三个预设。调试中输入的两段用户字幕只在内存中使用，中文和英文各自编辑，不写入预设，不更改英文录音。语音片段长度固定，缩短场景会截断语音。中文发声取决于手机的离线中文语音包。

Hold the top center for 1.2 seconds. The full-screen console pauses the take and turns off the lamp, keeping BLE connected. **Flow** selects any of 24 scenes and can hold, seek or loop. **Timing** changes phase lengths, rounds, dialogue timing and typed replies. **Device** handles connection, lamps and input. **Audio** previews individual clips. **Settings** controls language, look, three motion styles, visual layers, summary samples, three local presets and updates. The optional monitor doubles as a shortcut back to the console.

## 蓝牙直连陶埙 · Bluetooth LE

1. 配合整机 02.6 固件。打开蓝牙，长按顶部中央进入「联动 Device」，点「连接 Connect」并允许附近设备权限。手机可保留正常网络。无需系统预配对。一次连接一部手机。
2. 等到「数据连通 Online」，观察波形和左右手状态。稳定且有读数时才显示估算 bpm。若无法连接，确认其他手机或电脑的蓝牙客户端已经断开。
3. 点「试灯 4 秒」检查两条灯带是否先亮后暗。试灯使用设定的曲线。「恒亮」独立设置亮度，最多 30 秒。切换调试页、关闭调试台、采样中断或进入后台都会停掉试灯。百分比相对固件允许的最高亮度。电脑接管过灯光时请先点「交还手机」。
4. **试灯与练习同步分开。** 拍摄前确认「同步灯光 Mirror light」已开启，旧版的开关状态会保留。若关闭，联动页显示提示，可点按开启。App 记录指令发出状态，实物亮度请看灯带。
5. 选「定时」，进入「节奏」设置时长，回「流程」选择画面。结束后点「断开」或退出应用。在应用内切换语言、主题和画面可沿用连接。切换到其他应用后需要重新连接。

Assembly 02.6 uses Bluetooth LE. Keep your normal network. Open **Device**, tap **Connect** and grant Nearby devices. Wait for **Online**. Run **Test light**, then check **Mirror light** separately. Release any computer USB override first. Select **Timed** for filming. Leaving the app ends the connection.

### 演示与传感

- **定时**默认三轮，每轮吸气 8 秒、吹气 12 秒。LED 跟随动画。切换至传感实验前，演示计时始终独立运行，传感误检或掉线不影响进度。
- **按住吹气**适合无板排练。进入呼吸画面后，按住中下部吹气，松开回到吸气。此时普通点按跳过不影响正在进行的呼吸。
- **传感实验**需先连通。可使用板子返回的吹气标志，或用陶埙的电平数据在手机上设阈值和回差。可调整开始前安静、吹气确认和结束确认的时长。空档用吸气动画表示。预热、屏蔽或无变化的采样不推进呼气。中断的呼气不会计为完成。重新连通后要先有一段安静。主动断开后恢复定时输入。
- **数据范围**。应用不保存蓝牙地址、原始声音或生理记录，诊断区只在内存中保留最近的连接事件。蓝牙接口支持双灯带同步暖白，固件暂未提供单独调色、单条灯带选取与喇叭控制。回顾示例和预录音频保持独立。

### BLE GATT · protocol v1

The phone scans by service UUID only. The peripheral may advertise without a name. Each new connection discovers services, registers local notifications and waits for a successful CCCD write of `01 00`. Only the first valid packet marks the connection online. All GATT operations use a single worker queue.

| Attribute | UUID | Operation |
| --- | --- | --- |
| Primary service | `f06a0001-0617-4aa6-80ae-a0e6d08b0617` | Scan by UUID |
| Samples | `f06a0002-0617-4aa6-80ae-a0e6d08b0617` | Notify, CCCD 0x2902 |
| Light | `f06a0003-0617-4aa6-80ae-a0e6d08b0617` | Write or write without response |

Notifications contain 20 bytes, little-endian, approximately every 40 ms. Version u8, flags u8 (flat, clipped, blowing, warm, masked in bits 0–4), sequence u16, tick u32, dBFS ×10 i16, left and right state u8 each, left and right bpm u16 each, boot u32. State 255 means absent. Only state 3 and a positive estimate show bpm. Duplicate and malformed notifications are discarded. Stale samples expire after 300 ms. A new boot or reconnection resets gesture detection.

Light writes contain four bytes, version 1, mode (0 stop, 1 inhale, 2 blow), and little-endian level 0–1000. The queue renews the current level during a hold, targets 65 ms, discards superseded brightness and prioritizes `01 00 00 00` on stop. Firmware drops phone control on disconnect or after 800 ms without new commands. USB manual control has priority. GATT delivery alone cannot confirm a physical lighting effect.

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
