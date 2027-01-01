package io.github.puremilkchun.breathe;

import java.io.*;
import java.nio.*;
import java.util.*;

/** No Android classes. Run against the same wire decoder and light queue as the APK. */
public final class LinkCheck {
 static void check(boolean value){if(!value)throw new AssertionError();}
 static byte[] hex(String s){
  s=s.replace(" ","");
  byte[] r=new byte[s.length()/2];
  for(int i=0;i<r.length;i++)r[i]=(byte)Integer.parseInt(s.substring(i*2,i*2+2),16);
  return r;
 }
 static byte[] frame(int seq,long tick,long boot,int flags){
  return ByteBuffer.allocate(20).order(ByteOrder.LITTLE_ENDIAN)
   .put((byte)1).put((byte)flags).putShort((short)seq).putInt((int)tick)
   .putShort((short)-397).put((byte)3).put((byte)2).putShort((short)72)
   .putShort((short)129).putInt((int)boot).array();
 }
 static void invalid(int mode,int value){
  try{Xun.light(mode,value);throw new AssertionError("bad light");}
  catch(IllegalArgumentException expected){}
 }
 static void expected(byte[] b,String value){check(Arrays.equals(b,hex(value)));}
 static void checkLive(){
  Xun x=new Xun();
  x.next(frame(1,1,17,0xac),10);
  byte[] beacon=hex("2e 02 0b 01 00000000 00000000 00000000 10000000");
  x.extra(beacon,12);check(!x.liveLight());
  beacon[16]=17;x.extra(beacon,13);check(x.liveLight());
  check(x.next(frame(2,41,17,0xac),50).liveLight);
  check(!x.next(frame(1,1,18,0xac),55).liveLight);
  x.clear();check(!x.liveLight());
  LightSender q=new LightSender();
  byte[] first=Xun.colors(1,7,200,1,2),last=Xun.colors(2,9,800,1,2);
  first[0]=last[0]=47;
  q.timed(first,100);check(q.take(100)[2]==7);q.complete(true);
  q.timed(first,120);q.timed(last,130);
  check(q.take(139)==null&&q.waitMs(139)==1&&q.take(140)[2]==9);
  q.complete(true);check(q.take(200)==null);
  q.timed(first,210);q.offer(0,10,0,212);check(q.take(212)[1]==0);
  q.complete(true);check(q.take(280)==null);
  System.out.println("02.11 capability, reset, 40ms, coalescing and stop OK");
 }
 static void checkProgram(){
  Xun x=new Xun();
  x.next(frame(1,1,1,0xa8),10);check(x.clock()&&!x.program());
  x.next(frame(2,41,1,0xac),50);check(x.program());
  byte[] plan=Xun.program(43,1,1,8000,12000,-500,3,0x123456,0xff0011,0,100,20);
  expected(plan,"2b 01 0100 a00f 7017 06ff 123456 ff0011 00 64 14 03");
  LightSender sender=new LightSender();sender.timed(plan,100);
  expected(sender.take(120),"2b 01 0100 a00f 7017 10ff 123456 ff0011 00 64 14 03");
  sender.complete(true);
  check(sender.take(200)==null&&sender.take(350)==null&&sender.take(1200)==null);
  byte[] solo=Xun.program(45,1,11,6000,8000,0,1,1,2,0,80,20);
  sender.timed(solo,2000);check(sender.take(2010)[8]==0);sender.complete(true);
  sender.timed(solo,3000);sender.offer(0,3,0,3001);
  check(sender.take(3001)[1]==0);sender.complete(true);check(sender.take(3150)==null);
  try{Xun.program(45,1,2,60000,8000,0,1,1,2,0,80,20);throw new AssertionError();}
  catch(IllegalArgumentException expected){}
  System.out.println("02.10 program, single submission, lead, bounds, offline and stop OK");
 }
 static void checkDecoder(){
  Xun reader=new Xun();
  byte[] raw=hex("01 00 32 00 71 D1 00 00 59 FD FF FF 00 00 00 00 EF 56 86 90");
  Xun.Frame f=reader.next(raw,500);
  check(f.seq==50&&f.tick==53617&&f.level==-679&&f.boot==0x908656efL);
  check(f.left==-1&&f.right==-1&&f.leftBpm==0&&f.rightBpm==0&&!f.reset);
  check(reader.next(raw,540)==null&&reader.next(raw,1550)==null);
  check(reader.next(null,1600)==null&&reader.next(new byte[19],1600)==null);
  check(reader.next(Arrays.copyOf(raw,21),1600)==null);
  raw[0]=2;check(reader.next(raw,1600)==null);
  f=reader.next(frame(65535,0xfffffff0L,0xfedcba98L,31),1700);
  check(f.reset&&f.boot==0xfedcba98L&&f.flags==31&&f.left==3&&f.leftBpm==72&&f.right==2&&f.rightBpm==0);
  check(f.json().contains("\"active\":true,\"warm\":true,\"masked\":true"));
  f=reader.next(frame(0,24,0xfedcba98L,0),1740);
  check(!f.reset&&f.seq==0&&f.tick==24);
  check(reader.next(frame(65535,0xfffffff0L,0xfedcba98L,0),1742)==null);
  check(reader.next(frame(1,23,0xfedcba98L,0),1742)==null);
  check(reader.next(frame(2,104,0xfedcba98L,4),1820).reset==false);
  check(reader.next(frame(3,144,0xfedcba98L,0),2121).reset);
  check(reader.next(frame(5,445,0xfedcba98L,0),2161).reset);
  check(reader.next(frame(0,3,1,0),2162).reset);
  reader.clear();
  for(int i=0;i<256;i++){
   byte[] b=frame(i,40L*i,1,i);
   b[10]=(byte)i;b[11]=3;
   f=reader.next(b,2600+40L*i);
   check(!f.reset&&f.left==(i>4?-1:i)&&f.leftBpm==(i==3?72:0)&&f.rightBpm==129);
   // Extended assemblies reserve bit 2 for a plan, legacy sensors use it for blowing.
   boolean legacy=(i&32)==0;
   check(f.json().contains("\"flags\":"+(i&(legacy?7:3))+",\"active\":"+(legacy&&(i&4)!=0)));
   check(f.json().contains("\"program\":"+((i&0xac)==0xac)));
  }
 }
 static void checkLights(){
  expected(Xun.light(0,0),"01000000");
  expected(Xun.light(1,500),"0101f401");
  expected(Xun.light(2,1000),"0102e803");
  invalid(0,1);invalid(1,1001);invalid(2,-1);invalid(3,0);invalid(-1,0);
  LightSender q=new LightSender();
  q.offer(1,500,0);expected(q.take(0),"0101f401");
  q.offer(1,600,33);q.offer(1,700,45);
  check(q.take(80)==null&&q.busy());q.complete(true);
  expected(q.take(83),"0101bc02");
  q.complete(true);check(q.status().equals("sent"));
  check(q.take(99)==null);
  expected(q.take(158),"0101bc02"); // renewal, even at a steady level
  q.offer(2,1000,160);q.offer(0,0,166);q.offer(0,0,169);
  check(q.stopPending()&&q.take(172)==null);
  q.complete(true);expected(q.take(177),"01000000");
  q.offer(0,0,179);q.offer(1,1,185);
  check(q.take(267)==null);
  q.complete(true);check(q.status().equals("off"));
  expected(q.take(271),"01010100");
  q.complete(false);check(q.status().equals("error"));
  check(q.take(485)==null);
  q.offer(1,900,500);q.clear();
  check(!q.stopPending()&&!q.busy()&&q.take(589)==null&&q.status().equals("idle"));
  // A regular scheduler dispatches updates inside the 50–100 ms envelope.
  long last=-100;
  for(int t=0;t<30000;t+=24){
   if(t%120==0)q.offer(1,800,t);
   byte[] next=q.take(t);
   if(next!=null){
    check(t-last>=50&&t-last<=100);last=t;q.complete(true);
   }
  }
  q.offer(0,0,30000);expected(q.take(30000),"01000000");q.complete(true);
  check(q.take(30200)==null);
 }
 static void checkHardware(){
  Xun x=new Xun();
  byte[] b=hex("2703 2410 1400 0103 0114 3400 5600 1a00 04030201");
  byte[] t=hex("2803 0200 020100 040002 feff cdab03 000000 ce00");
  check(x.extra(b,5)==null);
  check(!x.next(frame(1,40,0x01020304L,0),10).extended);
  check(x.extra(b,12)==null);
  Xun.Frame x7=x.next(frame(2,80,0x01020304L,96),20);
  check(x7.extended&&!x7.mic);
  Xun.Extra report=x.extra(b,22),trace=x.extra(t,24);
  check(report!=null&&!report.trace&&report.fields.equals("3,4132,20,1,3,1,20,52,86,26"));
  check(trace!=null&&trace.trace&&trace.fields.equals("2,3,258,131076,-2,240589,0,206"));
  check(x.extra(t,321)==null&&x.extra(b,321)==null);
  t[2]=1;check(x.extra(t,24)==null);t[2]=2;t[6]=4;check(x.extra(t,24)==null);
  b[16]=0;check(x.extra(b,23)==null);b[16]=4;
  for(int[] bad:new int[][]{{6,6},{7,4},{8,3},{9,101},{5,255}}){
   byte[] f=b.clone();f[bad[0]]=(byte)bad[1];check(x.extra(f,25)==null);
  }
  check(x.extra(Arrays.copyOf(b,19),25)==null);
  expected(Xun.command(16,0xffff,25),"2710ffff1900");
  expected(Xun.command(5,0xabcd,1000),"2705cdabe803");
  for(int[] bad:new int[][]{{0,0,0},{0,1,1},{1,1,1001},{16,4,101},{18,4,101},{32,1,2},{6,1,0},{19,1,-1},{1,65536,2}}){
   try{Xun.command(bad[0],bad[1],bad[2]);throw new AssertionError();}
   catch(IllegalArgumentException expected){}
  }
  LightSender queue=new LightSender();
  queue.offer(16,1,35,120);queue.offer(18,1,40,122);
  expected(queue.take(125),"271001002300");
  queue.offer(18,1,55,127);queue.offer(19,2,0,129);
  check(queue.take(131)==null);queue.complete(true);
  expected(queue.take(132),"271302000000");queue.complete(true);
  check(queue.take(133)==null);
  queue.offer(1,3,900,155);queue.offer(0,4,0,156);queue.offer(16,5,18,157);
  expected(queue.take(158),"270004000000");queue.complete(true);
  expected(queue.take(165),"271005001200");queue.complete(true);
  queue.offer(17,6,45,170);check(queue.take(470)==null);
  queue.offer(32,7,0,500);queue.offer(33,8,0,510);
  expected(queue.take(515),"272007000000");queue.complete(true);
  queue.offer(3,9,800,522);queue.offer(16,10,25,523);queue.offer(127,11,0,524);
  expected(queue.take(525),"277f0b000000");queue.complete(true);
  check(queue.take(750)==null);
  System.out.println("BLE 02.7 status, two 18-bit sensors, command bounds, priority, mute, timeouts OK");
 }
 static void checkColors(){
  Xun reader=new Xun();
  for(int flags=0;flags<256;flags++){
   Xun.Frame f=reader.next(frame(flags,flags*40,314,flags),flags*40);
   check(reader.rgb()==((flags&160)==160));
   check(f.json().contains("\"rgb\":"+reader.rgb()));
  }
  reader.clear();check(!reader.rgb());
  expected(Xun.colors(5,0x1234,1000,0x00ff00,0x0000ff),"29053412e80300ff000000ff");
  for(int[] a:new int[][]{{0,1,0,0,0},{6,1,10,0,0},{1,0,1,0,0},{3,1,1001,0,0},{2,1,0,-1,0},{2,1,0,1,16777216}}){
   try{Xun.colors(a[0],a[1],a[2],a[3],a[4]);throw new AssertionError();}
   catch(IllegalArgumentException correct){}
  }
  LightSender q=new LightSender();
  q.colors(5,3,0,0,0,0);q.colors(1,4,500,0xff0000,0x0055aa,1);
  expected(q.take(2),"29010400f401ff00000055aa");
  q.colors(5,5,250,0,1,4);q.offer(0,6,0,5);q.complete(true);
  expected(q.take(6),"270006000000");q.complete(true);check(q.take(500)==null);
  q.colors(2,7,20,1,1,700);check(q.take(1000)==null);
  System.out.println("BLE 02.8 RGB capability, frame validation, expiry and stop priority OK");
 }
 static void checkClock(){
  Xun board=new Xun();
  board.next(frame(1,100,7,0xa0),100);check(!board.clock());
  Xun.Frame f=board.next(frame(2,140,7,0xa8),140);
  check(board.clock()&&f.json().contains("\"clock\":true"));
  byte[] first=Xun.timed(1,0x1234,6000,0,0xabcdef,0x090807,0,100,20,1);
  expected(first,"2a013412b80b0000abcdef09080700641401");
  LightSender queue=new LightSender();
  queue.timed(first,1);byte[] packet=queue.take(41);
  check(packet[6]==20);queue.complete(true);
  check(queue.take(111)==null);
  queue.timed(Xun.timed(2,2,120000,119998,0,1,50,99,60,0),120);
  // The request had only 2 ms remaining; 60 ms later it must not relight.
  check(queue.take(180)==null&&!queue.busy());
  expected(Xun.timed(2,2,120000,120000,0,1,50,99,60,0),"2a02020060ea60ea00000000000132633c00");
  queue.timed(Xun.timed(2,2,120000,119994,0,1,50,99,60,0),181);
  expected(queue.take(185),"2a02020060ea5fea00000000000132633c00");queue.complete(true);
  queue.timed(first,190);queue.offer(0,3,0,191);expected(queue.take(191),"270003000000");
  queue.complete(true);check(queue.take(390)==null);
  for(int duration:new int[]{-20,999,120001}){
   try{Xun.timed(1,1,duration,0,1,2,0,100,20,0);throw new AssertionError();}
   catch(IllegalArgumentException good){}
  }
 }
 public static void main(String[] args)throws Exception{
  checkDecoder();checkLights();checkHardware();checkColors();checkClock();checkProgram();checkLive();
  System.out.println("BLE 02.6 decoder, 256 flag/status cases, wraparound, freshness, lamp and stop barrier OK");
  if(args.length!=0){
   // Optional cross-check with bytes emitted by a peripheral implementation.
   Xun reader=new Xun();long arrival=0;
   BufferedReader in=new BufferedReader(new InputStreamReader(System.in));
   for(String line;(line=in.readLine())!=null;){
    Xun.Frame f=reader.next(hex(line),arrival+=40);
    System.out.println(f==null?"null":f.json());
   }
  }
 }
}
