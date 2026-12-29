const zh=localStorage.lang==='zh', design=localStorage.look==='E'?'E':'C',wire=false
document.documentElement.lang=zh?'zh-CN':'en'
const files={gestures:'media/gestures.png'}
for(let i=1;i<=5;i++)files[design+i]='media/'+design+i+'.png'
const lines={2:'双手捧起陶埙，拇指轻轻放好。',3:'今天过得怎么样？慢慢说。',5:'哪一刻，还留在心里呢？',7:'开场的那一句，可以留到明天再想。现在，我们一起慢慢呼吸。',8:'吸气时稍微离开吹口。呼气时，对准吹口，轻轻地吹。',9:'慢慢吸气。',10:'轻轻吹气。',11:'慢慢放低双手，回到自己的节奏。',12:'把陶埙贴近耳边，听一听刚才的呼吸。'}
const lex={
'Welcome<br>home.':'欢迎回家。','Set your phone in front of you.':'把手机放在面前，双手留给陶埙。','Check in first':'先聊一会儿','Just breathe':'直接呼吸','Sound · ':'环境声 · ',
'Hold it<br>gently.':'轻轻捧起<br>陶埙。','Rest your thumbs on the xun.':'把拇指轻放在感应区。','Waiting for contact':'等待捧稳','How do you<br>feel today?':'今天过得<br>怎么样？','Take your time.':'慢慢说，不着急。','I’m listening.':'我在听。','“I’m home, but I’m still rehearsing tomorrow’s presentation.”':'“已经到家了，脑子里还在排练明天的汇报。”','Which part<br>stays with you?':'哪一刻还<br>留在心里？','“Just the first line. I keep changing it.”':'“开场的第一句。我一直在改。”','That first line<br>can wait.':'那句开场白，<br>明天再想。','Let’s take a few breaths together.':'现在，一起慢慢呼吸。','Find the<br>opening.':'找到吹口。','Breathe in away from the xun.<br>Blow gently into the opening.':'吸气时稍微离开吹口。<br>呼气时，对准吹口轻轻吹。','Breathe in.':'慢慢吸气。','Blow gently.':'轻轻吹气。','At your<br>own pace.':'回到自己的<br>节奏。','Lower your hands when you’re ready.':'准备好了，就慢慢放低双手。','Hold it to<br>your ear.':'贴近耳边。','Listen for the sound of each breath.':'听一听刚才的呼吸。','Your breath,<br>in sound.':'听见呼吸。','Until<br>next time.':'下次见。','You can put the xun down now.':'现在可以放下陶埙了。','One more<br>listen?':'再听一次？','Hear your last session again.':'重温这一段埙声。','Listen again':'再听一次','Return home':'回到首页','Meet<br>your xun.':'连接陶埙。','Choose a device in the hidden menu.':'在调试菜单中选择设备。','Device settings':'设备设置','A little<br>privacy.':'关于对话。','This demo uses sample dialogue. Your microphone stays off.':'演示使用预设对话，不会打开手机麦克风。','Continue with voice':'继续对话','Background<br>sound.':'环境声。','You’ll still hear the voice cues.':'语音引导会继续播放。','Done':'完成','No rush.':'慢慢来。','We can start with a breath.':'也可以从一次呼吸开始。','Take your<br>time.':'慢慢说。','“I’m home, but I’m still…”':'“已经到家了，可我还在……”','Take a<br>moment.':'歇一会儿。','Hold the xun again when you’re ready.':'随时可以重新捧起陶埙。','Paused':'已暂停','Reconnecting.':'正在重连。','You can keep holding the xun.':'继续捧好陶埙。','Looking for your xun':'正在寻找陶埙','A little<br>closer.':'再靠近些。','Bring the xun closer to your lips.<br>Blow when you’re ready.':'让嘴唇靠近吹口。<br>准备好时，轻轻吹气。','Rest here.':'歇一会儿。','Listening':'正在聆听'}
function layout(n){
 let s=english(n)
 // Translate visible phrases (including intentional line breaks), never event handlers.
 if(zh)s=s.split(/(<(?!br>)[^>]+>)/g).map((part,i)=>{
  if(i%2||!part)return part
  return lex[part]??part.replace(/^Sound · /,lex['Sound · '])
 }).join('')
 return s+(n===1?'<button class="lang" onclick="language()">'+(zh?'EN':'中文')+'</button>':'')
}
