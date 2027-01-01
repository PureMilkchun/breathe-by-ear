package io.github.puremilkchun.breathe;

/** One write at a time. Preserve stop barriers, coalesce brightness and
 * never play an old sound if the radio has been stalled or disconnected. */
final class LightSender {
 static final int INTERVAL_MS=65;
 private byte[] next,stop,mute,action,extra;
 // CLOCK is a firmware-owned segment. 02.11's 800 ms watchdog accepts an
 // identical token as proof of presence; it never repositions the LED curve.
 // Keep the lease on the BLE thread, independent of WebView frame times.
 private byte[] clock;
 // 02.11 can run the quick-test cosine at arbitrary durations via CLOCK,
 // but its whole-program QUICK packet is restricted to 2s + 2s. Keep the
 // two phase deadlines on the BLE thread. The board owns all LED samples.
 private static final class SmoothRun {
  final byte[] rise,fall;
  final int id,up,period,count;
  final long start;
  long due;
  SmoothRun(int op,int id,int up,int down,int at,int count,int a,int b,int lo,int hi,int gamma,long now){
   if((op!=1&&op!=2)||at< -500||at>(op==1?up:down)||count<1||count>99)
    throw new IllegalArgumentException();
   rise=Xun.timed(1,id,up,0,a,b,lo,hi,gamma,0);
   fall=Xun.timed(2,id,down,0,a,b,lo,hi,gamma,0);
   this.id=id;this.up=up;this.period=up+down;this.count=count;
   start=now-at-(op==2?up:0);due=now+Math.max(0,-at);
  }
 }
 private SmoothRun smooth;
 void smooth(int op,int id,int up,int down,int offset,int count,int a,int b,int lo,int hi,int gamma,long now){
  SmoothRun s=new SmoothRun(op,id,up,down,offset,count,a,b,lo,hi,gamma,now);
  forgetClock();next=null;smooth=s;
 }
 void stopSmooth(long now){if(smooth!=null)offer(0,smooth.id,0,now);}
 private void stepSmooth(long now){
  SmoothRun s=smooth;
  if(s==null)return;
  if(clock!=null&&now-refreshAt>=400){stopSmooth(now);return;}
  if(now<s.due)return;
  long elapsed=now-s.start;
  if(now-s.due>=Xun.FRESH_MS||elapsed>=s.period*(long)s.count){
   stopSmooth(now);return;
  }
  int within=(int)(elapsed%s.period);
  boolean rising=within<s.up;
  int offset=within-(rising?0:s.up);
  s.due=now-within+(rising?s.up:s.period);
  clock=null;next=(rising?s.rise:s.fall).clone();
  next[6]=(byte)(offset/2);next[7]=(byte)(offset>>>9);freshAt=now;
 }
 private void renewAt(long now){
  refreshAt=now+RENEW_MS;
  // Do not let a heartbeat occupy the write slot for the next turn.
  if(smooth!=null&&refreshAt+INTERVAL_MS>=smooth.due)refreshAt=smooth.due;
 }
 private long refreshAt,expiresAt;
 private static final int RENEW_MS=230;
 void forgetClock(){
  smooth=null;clock=null;
  if(next!=null&&next[0]==0x2a)next=null;
 }
 private static int u16(byte[] v,int n){return (v[n]&255)|((v[n+1]&255)<<8);}
 private long freshAt,actionAt,extraAt,submitted=-1;
 private int writing=-1;
 private String status="idle";

 void offer(int mode,int level,long now){queue(Xun.light(mode,level),now);}
 void offer(int mode,int id,int level,long now){queue(Xun.command(mode,id,level),now);}
 void colors(int op,int id,int level,int a,int b,long now){
  queue(Xun.colors(op,id,level,a,b),now);
 }
 void timed(byte[] phase,long now){queue(phase,now);}
 private void queue(byte[] v,long now){
  int op=v[1]&255;
  if(op<=5||op==127)forgetClock();
  if(op==127){stop=v;next=mute=action=extra=null;return;}
  if(op==0){
   next=null;
   if(writing!=0||v.length==6)stop=v;
  }else if(op<=5){next=v;freshAt=now;}
  else if(op==19){mute=v;action=null;}
  else if(op<=18){
   if(op==18&&action!=null&&action[1]!=18)return;
   action=v;actionAt=now;
  }else{
   if(op==33&&extra!=null&&extra[1]==32)return;
   extra=v;extraAt=now;
  }
 }
 boolean busy(){return writing>=0;}
 private int interval(){return next!=null&&next[0]==0x2f?40:INTERVAL_MS;}
 long waitMs(long now){
  if(stop!=null||mute!=null||action!=null||extra!=null)return 0;
  if(next==null){
   long idle=clock==null?120:Math.min(120,Math.max(0,refreshAt-now));
   return smooth==null?idle:Math.min(idle,Math.max(0,smooth.due-now));
  }
  return submitted<0?0:Math.max(0,interval()-(now-submitted));
 }
 String status(){return status;}
 boolean stopPending(){return stop!=null||writing==0||writing==127;}
 byte[] take(long now){
  if(busy())return null;
  stepSmooth(now);
  // A suspended radio must never restart an expired segment at the peak.
  if(clock!=null&&(now>=expiresAt||now-refreshAt>=400))clock=null;
  byte[] v;
  if(stop!=null){v=stop;stop=null;}
  else if(mute!=null){v=mute;mute=null;}
  else if(action!=null&&now-actionAt<Xun.FRESH_MS){v=action;action=null;}
  else if(extra!=null&&now-extraAt<Xun.FRESH_MS){v=extra;extra=null;}
  else{
   action=extra=null;
   if(clock!=null&&now>=refreshAt&&next==null){
    renewAt(now);
    submitted=now;writing=clock[1]&255;
    return clock.clone();
   }
   if(next==null||submitted>=0&&now-submitted<interval())return null;
   if(now-freshAt>=Xun.FRESH_MS){next=null;return null;}
   v=next;
   if(v[0]==0x2f)next=null; // never repeat a stale animation sample
   else if(v.length==20){
    next=null; // A run is queued once, never retransmitted by the pump.
    if(v[0]!=45){
     int pos=v[1]==1?4:6,span=(v[pos]&255)|((v[pos+1]&255)<<8);
     int off=(v[8]&255)|((v[9]&255)<<8);
     if(off>=65286)off-=65536;
     off=Math.min(span,off+(int)((now-freshAt)/2));
     v[8]=(byte)off;v[9]=(byte)(off>>>8);
    }
   }else if(v.length==18&&v[0]==0x2a){
    next=null;
    int span=u16(v,4),elapsed=u16(v,6);
    // A completed rise requests a static pose. Bound it even if JS freezes.
    boolean hold=v[1]==1&&elapsed==span;
    expiresAt=freshAt+(hold?30000L:2L*(span-elapsed));
    if(!hold&&now>=expiresAt)return null;
    elapsed=Math.min(span,elapsed+(int)((now-freshAt)/2));
    v[6]=(byte)elapsed;v[7]=(byte)(elapsed>>>8);
    clock=v.clone();renewAt(now);
   }
   submitted=now;
  }
  writing=v[1]&255;
  return v;
 }
 void complete(boolean ok){
  if(busy()&&(writing<=5||writing==127))
    status=!ok?"error":writing==0||writing==127?"off":"sent";
  if(!ok)forgetClock();
  writing=-1;
 }
 void clear(){
  smooth=null;writing=-1;next=stop=mute=action=extra=clock=null;submitted=-1;status="idle";
 }
}
