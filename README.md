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

## 节奏与传感器

- 默认定时演示。吸气 8 秒、轻吹 12 秒，各可独立设置为 2–30 秒，下一段对应动作开始时生效。三轮后进入预录回听。吸气空档为引导，未测量真实吸气。
- 「联动 Device」中麦克风和灯光可以指定不同地址。需要使用可信局域网和本地网络权限。未启用联动时可完全离线演示。
- 「显示实测音量」仅在呼吸阶段读取兼容固件的音量历史。手机请求 HTTP GET `/api/live?boot=0&since=0`，以后按返回的 boot、seq 续读。data 元素为时间戳、十分之一 dB 电平与标志位。图形是音量包络，不是气流量。无新数据时隐藏。定时演示中即使有误检、漏检、断线也不改变时序。
- 「传感实验」只在手动选中后启用，重启回到定时演示。合格帧需 blow.warm 和 blow.masked 同时为 false，连续有效的 blow.active 变化驱动呼气。断开不计完成。试连成功只表明接口存在，不代表灯光已接通。持握、对话及回听仍为预设。
- 所有声音与动作都是演示用途，不给出诊断或疗效评价。

## 可选灯光接收端

默认关闭。「同步灯光」向指定私有 IPv4 地址的 UDP 47831 端口发送当前动画帧。没有配对或回执，请以接收程序实际输出为准。当前支持两条集成路径。

1. 开发板固件接收 XUN1 帧。ASCII 空格分隔，依次为 XUN1、会话编号、递增序号、阶段、轮次、阶段时长毫秒、已过毫秒、归一化亮度 0–1000。阶段 1 吸气、2 吹气、0 停止。亮度取自当前薄纱的运动参数。接收端需处理乱序，限制亮度，并在连续 800 毫秒无新帧时熄灭。早期只读固件不会自动支持这一协议。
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

## Credits

The illustrations and motion are part of this design demo. English narration, ambience and sample playback were prepared with Sound. Inter is distributed under the SIL Open Font License in assets/media/LICENSE. No general license to redistribute the artwork or audio is granted by this repository.
