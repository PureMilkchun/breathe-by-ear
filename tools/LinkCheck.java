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
   check(f.json().contains("\"flags\":"+(i&7)+",\"active\":"+((i&4)!=0)));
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
 public static void main(String[] args)throws Exception{
  checkDecoder();checkLights();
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
