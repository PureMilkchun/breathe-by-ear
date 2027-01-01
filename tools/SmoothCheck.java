package io.github.puremilkchun.breathe;

import java.util.Arrays;

/** Test phase deadlines on a simulated monotonic clock. No Android device. */
public final class SmoothCheck {
 static void check(boolean value,String msg){if(!value)throw new AssertionError(msg);}
 static int u16(byte[] a,int i){return (a[i]&255)|((a[i+1]&255)<<8);}
 static byte[] take(LightSender q,long now){
  byte[] p=q.take(now);
  if(p!=null)q.complete(true);
  return p;
 }
 static void setup(LightSender q,int op,int up,int down,int offset,int cycles){
  q.smooth(op,502,up,down,offset,cycles,0xcca071,0x4488ee,0,87,23,0);
 }
 static void whole(int op,int up,int down,int offset,int cycles,int tick){
  LightSender q=new LightSender();
  setup(q,op,up,down,offset,cycles);
  int start=-offset-(op==2?up:0),len=up+down,end=start+len*cycles;
  int idx=-1,last=-1,steps=0,off=0;
  byte[] previous=null;
  // The renderer does not run or signal the BLE queue during this loop.
  for(int t=0;t<end+1200;t+=tick){
   byte[] a=take(q,t);
   if(a==null)continue;
   check(t>=start,"fired during preparation");
   check(u16(a,2)==502,"wrong identity");
   if(t>=end){
    check(a[1]==0&&a.length==6&&t-end<tick,"late or incorrect stop");
    off++;continue;
   }
   check(a.length==18&&a[0]==42&&a[17]==0,"must be board cosine");
   int ix=(t-start)/len,part=(t-start)%len;
   boolean rise=part<up;
   int current=2*ix+(rise?0:1);
   check(a[1]==(rise?1:2)&&u16(a,4)*2==(rise?up:down),"wrong direction");
   check(a[14]==0&&a[15]==87&&a[16]==23,"settings changed");
   if(idx==current){
    check(Arrays.equals(a,previous)&&t-last<400,"heartbeat altered curve");
   }else{
    int expected=part-(rise?0:up);
    check(Math.abs(expected-u16(a,6)*2)<=2,"wrong start offset");
    check(idx<0||current==idx+1,"missed turn");
    check(Arrays.equals(a,Xun.timed(a[1],502,rise?up:down,2*u16(a,6),0xcca071,0x4488ee,0,87,23,0)),"colour or speed changed");
    idx=current;steps++;previous=a;
   }
   last=t;
  }
  check(steps==2*cycles-(op==2?1:0)&&off==1,"unexpected phases or missing stop");
 }
 public static void main(String[] args){
  whole(1,8000,12000,-500,1,13);
  whole(1,3000,4000,0,3,10);
  whole(2,4700,6200,1770,2,17);
  whole(1,1000,1000,0,99,7);
  whole(1,120000,120000,0,3,20);
  whole(1,9100,7300,3650,7,19);
  for(int k=0;k<8;k++){
   LightSender q=new LightSender();
   setup(q,1,2000,3000,0,3);
   check(take(q,0)[1]==1,"no rise");
   switch(k){
    case 0:q.offer(0,0,12);check(take(q,12)[1]==0,"stop");break;
    case 1:q.clear();break;
    case 2:q.forgetClock();break;
    case 3:q.offer(127,104,0,8);check(take(q,8)[1]==127,"background");break;
    case 4:q.colors(5,80,200,0x121212,0x221100,14);
           check(take(q,91)[0]==41,"colour takeover");break;
    case 5:q.stopSmooth(33);check(take(q,33)[1]==0,"stale route");break;
    case 6:check(take(q,1050)[1]==0,"stalled radio");break;
    case 7:check(q.take(230)!=null,"no keepalive");q.complete(false);break;
   }
   for(int t=1100;t<18000;t+=43)check(take(q,t)==null,"zombie after cancel "+k);
  }
  LightSender q=new LightSender();
  setup(q,1,3000,4000,-500,1);
  check(take(q,499)==null&&q.waitMs(499)==1,"lead");
  q.offer(0,1,0,499);check(take(q,499)[1]==0&&take(q,510)==null,"armed cancel");
  for(int cycles:new int[]{0,100}){
   try{setup(q,1,2000,2000,0,cycles);throw new AssertionError("invalid repeat count");}
   catch(IllegalArgumentException expected){}
  }
  System.out.println("Smooth clock OK: durations, repeats, offsets, colours, watchdog and cancellation");
 }
}
