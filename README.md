# Breathe by Ear · 听息

A bilingual Android demonstration for a hand-held ceramic xun. Choose a conversation or go straight to breathing. Once you pick up the instrument, the experience continues without screen taps.

[Download the signed APK](https://github.com/PureMilkchun/breathe-by-ear/releases/latest/download/BreatheByEar.apk) · [Release history](https://github.com/PureMilkchun/breathe-by-ear/releases)

## 使用

在 Android 11 或更新版本上打开安装包。首次打开默认英文和松石。首页右上角可切换中文。把手机放在面前，选好环境声，点「先聊一会儿」或「直接呼吸」。捧起陶埙后无需点按。演示时屏幕保持常亮。按系统返回键可回到首页。

## 练后回顾 · Session summary

贴耳回听结束并放下陶埙后，松石和初荷均自动进入第 15 屏。点「最后三次呼吸」重听预录埙声，可暂停或继续。点「完成」返回首页。长按顶部标志约 1.2 秒，选择「指定画面 → 15 练后回顾 · Summary → 停在此页」即可直接查看。

两套界面共用示例数据（3 分钟、18 次呼吸、平均每分钟 6 次、HRV 42 到 56 ms）。这些数值用于展示效果，与当前演示的三轮定时引导、传感实验相互独立。回放光点跟随预录声音，不读取心率。

## 演示与跳转

轻点一次跳过当前一步，不点就按原流程继续。可以在调试菜单关闭跳过，拍摄时避免误触。长按顶部标志约 1.2 秒，进入中英并排的调试菜单。选「演示 Demo」可调节吸气、吹气时长，选择从对话、呼吸或回听开始。指定画面支持静态预览和从此处播放，没有自动后续的辅助画面只支持预览。「设置 Settings」提供语言、场景和检查更新。

对话使用样例台词。追问和回应前会有短暂思考动效，随后文字逐字显示，同时开始语音。开启系统减少动态效果时，直接显示完整回复。英文使用预录，中文使用系统离线语音。未接入实时 AI，也不使用手机麦克风。

## 蓝牙直连陶埙 · Bluetooth LE

Android 1.4.0 对应 **装机固件 02.6**。打开蓝牙，保持手机原有网络，无需热点或系统配对。只允许一部手机连接。原型没有强制加密或绑定，仅在受控环境使用。旧固件 02.5 的热点模式请参考 [1.3.0 的说明](https://github.com/PureMilkchun/breathe-by-ear/tree/v1.3.0)。

1. 先选画面和语言。长按屏幕上方中央标志约 1.2 秒，选择 **联动 Device → 连接 Connect**。Android 12 及以上按提示允许「附近的设备」。Android 11 的蓝牙扫描需要定位权限和开启系统定位。仅点连接时请求授权。
2. 等待 **数据连通 Online**。右侧的 # 为通知序号。此时可观察麦克风音量、吹气状态和左右手状态。仅稳定且有数值的手显示估算 bpm，离线时显示「未检测到」。如果提示等待采样或检查采样，请先查看板端麦克风采集。若提示未找到陶埙，请检查固件、供电和是否已有其他蓝牙客户端占用。
3. 在首页打开联动，点 **试灯 4 秒**，看两条灯带是否同时渐亮两秒、渐暗两秒，然后熄灭。试灯时切换调试标签、关闭调试窗或进入后台将结束试灯。若电脑接管过灯光，在整机测试台点「交还手机」。App 只知道指令的发送情况，亮暗效果请看实物。
4. 拍摄选 **定时演示**，勾选 **同步灯光**，按需打开「呼吸页显示音量」。在「演示」里调节吸气和吹气时长并关闭点按跳过。关掉面板开始练习，或用「演示 → 呼吸」直接进入。练习、回听和回顾无需操作手机。
5. 返回首页会停止当前灯光，保留手动建立的连接，方便再拍。要结束连接，点 **断开**。进入后台或切换画面、语言会断开连接，回来后可重新点连接。

The 1.4.0 app uses BLE with assembly 02.6. Keep your usual network. Hold the top logo for 1.2 seconds, open **Device**, tap **Connect** and allow nearby device access. Once **Online**, run **Test light** from home. Check for a two-second rise and a two-second fade on the instrument. Release USB control first. Use **Mirror light** with **Timed demo** when filming. Reconnect after leaving the app or switching theme or language. Offline playback always works without a board.

### 演示与传感

- **定时演示**默认三轮，吸气 8 秒、吹气 12 秒，各可在 2–30 秒独立调整。灯光跟随薄纱动画的当前亮度。吹气误检、漏检或断线均不改变练习计时。短暂掉线会尝试重连，重连后只发当前进度。
- **传感实验**需先连通。吹口引导结束后先安静片刻，识别新的一次吹气，再通过持续安静判断结束。间隙按吸气演示。预热、屏蔽或无变化的采样不会推进呼气。数据中断时放弃未完成的这一口，恢复后等新的安静基线。断开连接后恢复定时。即使关闭同步灯光，也能单独看电平。
- **隐私**。只在前台连设备。音量、动作和双手状态只用于当前会话，应用不保存蓝牙地址、原始声音或生理记录。蓝牙不传原始录音，不控制喇叭或各通道颜色。练后回顾的示例数值和预录埙声保持独立。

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

「检查更新」只在主动点击时访问固定 GitHub Releases 地址。读取最新正式版的 update.json，确认后下载对应版本的 APK。校验 SHA-256、包名、版本号和签名一致性，随后由 Android 安装器请求确认。更新沿用同一签名。GitHub 网络受限时可手工传输同一 APK 覆盖安装。

## Build

Use JDK 21, Python 3.10+, Android platform 37 and build tools 37.0.0. Set JAVA_HOME, ANDROID_HOME and XUN_SIGNING_DIR. Keep the signing folder outside this checkout. Optional XUN_PLATFORM and XUN_BUILD_TOOLS select the directories containing android.jar and aapt2. Use a current Android System WebView.

For a new independent signing identity only, run `python build.py --init-key`. Keep both files private. Future builds use `python build.py`. The outputs are build/BreatheByEar.apk and build/update.json. For production of a new demo release, bump both manifest versions, commit the source and run `python publish.py` from the main branch with the project maintainer's authenticated GitHub CLI. Forks must change the application ID, provider authority and updater repository before redistribution.

## Checks

After building, run `python tools/check_device.py`, `python tools/check_summary.py` and `python tools/check_ambience.py` with Playwright Chromium. They exercise the Android bridge, both languages, both scenes, the summary and audio. For the decoder and write queue, run the following from the project root using the JDK.

```shell
javac -encoding UTF-8 --release 11 -d build/check src/Xun.java src/LightSender.java tools/LinkCheck.java
java -cp build/check io.github.puremilkchun.breathe.LinkCheck
```

## Credits

The illustrations and motion are part of this design demo. English narration, ambience and sample playback were prepared with Sound. Inter is distributed under the SIL Open Font License in assets/media/LICENSE. No general license to redistribute the artwork or audio is granted by this repository.
