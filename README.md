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

## 手机直连陶埙 · Direct Wi-Fi

1. 先用有互联网的网络装好更新。板子需要支持热点、`/api/live` 和 XUN1 的固件（装机版 02.5）。仅提供串口的 02.4 不支持直连。
2. 手机加入陶埙热点 `Lull-0617`，系统提示没有互联网时选保持连接。此热点限一部手机。密码由设备提供，仓库和安装包不含凭据。
3. 长按 App 顶部标志约 1.2 秒，切到「联动 Device」。点「试连 Test link」并允许访问本地网络。两个地址默认均为 `192.168.4.1`。用过电脑中转时，展开「连接与地址」，点「直连默认值」。
4. 看到「数据连通」后观察麦克风电平和左右手状态。点「试灯 4 秒」，观察两条灯带是否先渐亮再渐暗。若电脑正在手动调光或已锁定灯带，先在装机测试台点「交还手机」。
5. 拍摄建议用「定时演示」，开启「同步灯光」，关闭点按跳过。勾选「呼吸页显示音量」可额外显示板子的音量波形。关闭调试窗口后从首页开始，或在「演示 Demo」选「呼吸」直接播放。整个练习不用操作手机。

For a board running the hotspot firmware, join its Wi-Fi even without internet. Hold the logo for 1.2 seconds and open **Device**. Tap **Test link**, allow local network access, then **Test light** and observe the physical LEDs. Enable **Mirror light** for a session. The default **Timed demo** works with or without a board. Install updates while connected to the internet.

### 演示与实测的边界

- **定时演示**采用三轮引导。默认吸气 8 秒、吹气 12 秒，二者各可在 2–30 秒间独立调整，下一段生效。灯光帧使用薄纱动画的进度和亮度。麦克风误检、漏检或断线都不改变练习节奏。
- **传感实验**仅本次运行有效。吹口引导结束后先安静片刻，再吹气。App 先等稳定的安静状态，再接受新的吹气。空档显示引导吸气，设备没有测量吸气。屏蔽、预热、信号丢失或板子重启期间不把半口气计入完成轮数。恢复后重新等一口有效吹气。实验时可以按系统返回键退出。
- **试连**只确认手机读取了传感接口。读数包括麦克风数字电平（dBFS）、吹气判断、左右手脉搏状态。只有对应侧在线且报告稳定并返回估算值时才显示 bpm。无新数据时旧值消退。退后台会停止读数，下一次练习需重新开始。
- **试灯**独立发出四秒指令，关闭面板会提前停发。UDP 没有接收回执。「已发灯光指令」只表示手机已发送，请核对实物或查看接收端。切到其他应用、退出或结束练习会发停止指令。断网时的熄灭保护由固件负责。
- 脉搏、音量不改变示例总结或回听音色。捧握、对话及贴耳回听仍采用演示脚本。App 不获取原始录音，不持久化传感器时序，不做诊断或疗效评估。

### 接口和排查

- 所有联动均需主动开启。仅使用选定设备所在子网的 Wi-Fi 路由。即使系统把移动数据作为默认网络，联动也不会绕到蜂窝网络。更新服务另行使用系统默认网络。
- HTTP 读取 `/api/live?boot=0&since=0`，随后用返回的 `boot` 和 `seq` 续读。每次最多处理最后 32 帧 `[毫秒, 十分之一 dBFS, flags]`。标志位 0、1、2 依次代表无变化、接近满幅、吹气。传感实验使用 `blow.active` 并排除 `warm`、`masked` 和无信号帧。`heart.left` 和 `heart.right` 含 `online`、`state` 和可空的 `bpm`，状态 0–4 分别为等待、采集、信号不稳、节律稳定、饱和。
- 若提示加入 Wi-Fi，检查手机是否切走热点。若未响应，核对板子固件和地址。之前拒绝本地网络权限时，可在联动页打开应用权限。连接正常但灯不亮时，核对灯光 IP、同步开关与 USB 控制权。

## 灯光接收端

1. 直连固件接收发往指定私有 IPv4 地址 UDP 47831 端口的 ASCII 帧 `XUN1 session seq mode round durationMs elapsedMs level`。阶段 1、2 分别对应吸气、吹气，轮次为 1–3，时长和进度单位为毫秒，亮度为 0–1000。停止使用 `XUN1 session seq 0 0 0 0 0`。接收端拒收乱序帧，限制实物亮度，连续 800 毫秒无新帧时熄灭。
2. 现有 USB 灯带测试台可使用 tools/receiver.py 中转。电脑和手机在同一可信局域网，手机端的灯光接收 IP 填电脑 IPv4。电脑端绑定此 IP 并仅接受指定手机的包。下列地址仅为示例，请替换为实际地址。默认命令只打印，不操作硬件。

```
python tools/receiver.py --bind 192.168.1.10 --phone 192.168.1.20
```

若要将数据送到现有控制台，须先在电脑本地 127.0.0.1:8787 完成兼容灯带连接与测试，关闭其他效果并全灭。确认信号脚与当前接线匹配后再显式追加 --lights a 或 --lights b 或 --lights both。中转只对已连接的控制台工作，沿用预设的通道顺序和亮度上限，接收超时会请求全灭。请勿同时操作其他控制界面。网络传输和灯带量化会引入延迟和亮度台阶。若硬件仍在做心率测试，请保持预览模式，避免复用同一引脚。


## 发布与更新

「检查更新」只在主动点击时访问固定 GitHub Releases 地址。读取最新正式版的 update.json，确认后下载对应版本的 APK。校验 SHA-256、包名、版本号和签名一致性，随后由 Android 安装器请求确认。更新沿用同一签名。GitHub 网络受限时可手工传输同一 APK 覆盖安装。

## Build

Use JDK 21, Python 3.10+, Android platform 37 and build tools 37.0.0. Set JAVA_HOME, ANDROID_HOME and XUN_SIGNING_DIR. Keep the signing folder outside this checkout. Optional XUN_PLATFORM and XUN_BUILD_TOOLS select the directories containing android.jar and aapt2. Use a current Android System WebView.

For a new independent signing identity only, run `python build.py --init-key`. Keep both files private. Future builds use `python build.py`. The outputs are build/BreatheByEar.apk and build/update.json. For production of a new demo release, bump both manifest versions, commit the source and run `python publish.py` from the main branch with the project maintainer's authenticated GitHub CLI. Forks must change the application ID, provider authority and updater repository before redistribution.

## Checks

After building, run `python tools/check_device.py`, `python tools/check_summary.py` and `python tools/check_ambience.py` with Playwright Chromium. They simulate the Android bridge and verify both languages and scenes. `tools/LinkCheck.java` is an optional JDK loopback test. Compile it together with `src/BoardRoute.java`, `src/Xun.java` and `src/LightSender.java` against an org.json JAR, then run `io.github.puremilkchun.breathe.LinkCheck`. No physical device is needed. Check actual light response and contact quality separately on the assembled hardware.

## Credits

The illustrations and motion are part of this design demo. English narration, ambience and sample playback were prepared with Sound. Inter is distributed under the SIL Open Font License in assets/media/LICENSE. No general license to redistribute the artwork or audio is granted by this repository.
