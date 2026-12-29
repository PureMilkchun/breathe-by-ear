# Breathe by Ear · 听息

A bilingual Android demonstration for a hand-held ceramic xun. Choose a conversation or go straight to breathing. Once you pick up the instrument, the experience continues without screen taps.

[Download the signed APK](https://github.com/PureMilkchun/breathe-by-ear/releases/latest/download/BreatheByEar.apk) · [Release history](https://github.com/PureMilkchun/breathe-by-ear/releases)

## 使用

在 Android 11 或更新版本上打开安装包。首次打开默认英文和松石。首页右上角可切换中文。把手机放在面前，选好环境声，点「先聊一会儿」或「直接呼吸」。捧起陶埙后无需点按。演示时屏幕保持常亮。按系统返回键可回到首页。

长按任意画面顶部的品牌标志约 1.2 秒，打开演示调试菜单。可切换语言、松石和初荷，选择自动演示或设备输入，预览 24 个画面，跳到呼吸或回听，以及检查更新。切换语言、场景或输入会重置当前演示。单屏预览会停止自动推进。

英文引导和回听使用预录音频。中文使用设备上的离线普通话语音，缺少相应语音时保留中文字幕和非语言音频。完整薄纱效果需要支持浮点渲染的 WebGL 2。画面、音频和字体随安装包离线提供。

## 设备输入

默认脚本包含三轮吸气和轻吹，8 秒和 12 秒是示例时长。交谈、捧稳、贴耳、放下及回听均为预设演示。没有手机录音、实时对话识别、心率分析或医疗评估。

可选的 Wi-Fi 输入只接管吹气。让手机与兼容固件位于可信的同一局域网。在菜单填写板子的实际私有 IPv4 地址，点「连接」。默认地址仅是示例。Android 17 需要用户允许本地网络访问。试连成功后返回首页开始，也可从菜单直接进入呼吸。若没有兼容设备，切回「自动演示」。

- 固定请求为 HTTP GET `/api/live?boot=0&since=0`，随后用返回的 boot、seq 更新游标。不会写入固件或控制执行器。明文数据仅适合可信本地网络。
- 最小响应示例为 `{"boot":1,"seq":14,"blow":{"active":true,"warm":false,"masked":false}}`。合格帧需 warm 和 masked 同时为 false。
- 连续有效的 active 从假到真进入轻吹，从真到假完成这一口。吸气是间隔引导。失效或断联不算吹完，持续中断转入重连。合格信号恢复后重做被打断的这一口。三口后进入预录回听。
- 后续可替换 src/Xun.java 的传输方式，保留 reading(ok, active, valid) 契约。演示不缓存设备采样，也不向 GitHub 上传读数。

## 发布与更新

「检查更新」只在主动点击时访问固定 GitHub Releases 地址。读取最新正式版的 update.json，确认后下载对应版本的 APK。校验 SHA-256、包名、版本号和签名一致性，随后由 Android 安装器请求确认。更新沿用同一签名。GitHub 网络受限时可手工传输同一 APK 覆盖安装。

## Build

Use JDK 21, Python 3.10+, Android platform 37 and build tools 37.0.0. Set JAVA_HOME, ANDROID_HOME and XUN_SIGNING_DIR. Keep the signing folder outside this checkout. Optional XUN_PLATFORM and XUN_BUILD_TOOLS select the directories containing android.jar and aapt2. Use a current Android System WebView.

For a new independent signing identity only, run `python build.py --init-key`. Keep both files private. Future builds use `python build.py`. The outputs are build/BreatheByEar.apk and build/update.json. For production of a new demo release, bump both manifest versions, commit the source and run `python publish.py` from the main branch with the project maintainer's authenticated GitHub CLI. Forks must change the application ID, provider authority and updater repository before redistribution.

## Credits

The illustrations and motion are part of this design demo. English narration, ambience and sample playback were prepared with Sound. Inter is distributed under the SIL Open Font License in assets/media/LICENSE. No general license to redistribute the artwork or audio is granted by this repository.
