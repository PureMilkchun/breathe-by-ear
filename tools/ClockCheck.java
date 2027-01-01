package io.github.puremilkchun.breathe;

import java.util.Arrays;

/** Plain JDK test for the BLE queue. No device or Android classes required. */
public final class ClockCheck {
 private static void expect(boolean ok,String s){if(!ok)throw new AssertionError(s);}
 private static byte[] phase(int id,int ms,int at,int op){
  return Xun.timed(op,id,ms,at,0xff8000,0x109020,0,100,20,1);
 }
 private static byte[] send(LightSender q,long now){
  byte[] p=q.take(now);
  expect(p!=null,"missing packet at "+now);
  q.complete(true);
  return p;
 }
 public static void main(String[] args){
  LightSender q=new LightSender();
  q.timed(Xun.program(43,1,231,8000,12000,-500,3,0x080607,0x080607,0,100,20),0);
  byte[] whole=send(q,8);
  expect(whole[0]==43&&whole[19]==3,"wrong program");
  for(int i=10;i<61000;i+=10)expect(q.take(i)==null,"program streamed twice");
  q.timed(phase(255,1000,1000,1),61000);
  byte[] hold=send(q,61010);
  int count=0;
  for(int t=61011;t<93000;t+=10){
   byte[] p=q.take(t);
   if(p!=null){
    expect(t<91000&&Arrays.equals(hold,p),"hold is not bounded/stable");
    count++;q.complete(true);
   }
  }
  expect(count>100&&count<135,"unexpected watchdog rate");
  q.timed(phase(256,12000,0,2),94000);
  byte[] fall=send(q,94008);
  // The first packet compensates the queue delay. Renew only the identical phase.
  expect((fall[6]&255)==4,"wrong initial offset");
  for(int t=94009;t<100000;t+=13){
   byte[] p=q.take(t);
   if(p!=null){expect(Arrays.equals(fall,p),"changed segment");q.complete(true);}
  }
  q.offer(0,0,100001);
  expect(send(q,100001)[1]==0,"stop did not win");
  expect(q.take(100260)==null,"old renewal after stop");
  q.timed(phase(257,2000,0,1),101000);
  send(q,101000);
  q.colors(5,258,615,0x020202,0x030303,101002);
  expect(send(q,101100)[0]==0x29,"manual color did not preempt");
  // Static RGB may be repeated by the existing manual sender for up to 300 ms.
  byte[] again=q.take(101240);
  if(again!=null){expect(again[0]==0x29&&again[1]==5,"old clock replaced manual control");q.complete(true);}
  expect(q.take(101340)==null,"manual light packet outlived its lease");
  q.timed(phase(259,4000,0,1),102000);
  send(q,102000);
  expect(q.take(102900)==null,"restarted expired token");
  q.timed(phase(260,2000,0,1),103000);
  send(q,103000);
  q.offer(127,261,0,103010);
  expect(send(q,103010)[1]==127&&q.take(103250)==null,"background stop");
  q.timed(phase(262,2000,0,2),104000);
  send(q,104000);q.forgetClock();
  expect(q.take(104250)==null,"stale renewal on a new boot");
  q.timed(phase(263,2000,0,2),105000);
  send(q,105000);q.clear();
  expect(q.take(105250)==null,"stale renewal on disconnect");
  System.out.println("One-shot group, fixed heartbeat, time bounds, takeover and stop OK");
 }
}
