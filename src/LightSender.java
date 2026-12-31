package io.github.puremilkchun.breathe;

/** Single-flight writes. Only the newest pending brightness survives a slow radio.
 * A stop is a barrier: any new phase has to wait for that stop to complete. */
final class LightSender {
 static final int INTERVAL_MS=65;
 private byte[] next;
 private boolean stop;
 private long freshAt,submitted=-1;
 private int writing=-1;
 private String status="idle";

 void offer(int mode,int level,long now){
  byte[] value=Xun.light(mode,level);
  if(mode==0){
   next=null;
   if(writing!=0)stop=true;
  }else{
   next=value;freshAt=now;
  }
 }
 boolean busy(){return writing>=0;}
 long waitMs(long now){
  if(stop)return 0;
  if(next==null)return 120;
  return submitted<0?0:Math.max(0,INTERVAL_MS-(now-submitted));
 }
 String status(){return status;}
 boolean stopPending(){return stop||writing==0;}
 byte[] take(long now){
  if(busy())return null;
  if(stop){stop=false;writing=0;return Xun.light(0,0);}
  if(next==null||submitted>=0&&now-submitted<INTERVAL_MS)return null;
  if(now-freshAt>=Xun.FRESH_MS){next=null;return null;}
  // Renew a constant brightness between animation callbacks. If the renderer
  // stalls we cease renewal and the peripheral's own safety timeout applies.
  byte[] result=next;writing=result[1];submitted=now;return result;
 }
 void complete(boolean ok){
  if(busy())status=!ok?"error":writing==0?"off":"sent";
  writing=-1;
 }
 void clear(){
  writing=-1;next=null;stop=false;submitted=-1;status="idle";
 }
}
