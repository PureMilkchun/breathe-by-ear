package io.github.puremilkchun.breathe;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.UUID;

/** Assembly 02.6 wire protocol. No Android dependencies or persistent identifiers. */
final class Xun {
 static final UUID SERVICE=UUID.fromString("f06a0001-0617-4aa6-80ae-a0e6d08b0617");
 static final UUID DATA=UUID.fromString("f06a0002-0617-4aa6-80ae-a0e6d08b0617");
 static final UUID LAMP=UUID.fromString("f06a0003-0617-4aa6-80ae-a0e6d08b0617");
 static final UUID CCCD=UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
 static final int FRESH_MS=300;

 static byte[] light(int mode,int level){
  if(mode<0||mode>2||level<0||level>1000||(mode==0&&level!=0))throw new IllegalArgumentException();
  return new byte[]{1,(byte)mode,(byte)level,(byte)(level>>>8)};
 }
 static final class Frame {
  final int flags,seq,level,left,right,leftBpm,rightBpm;
  final long tick,boot,received;
  final boolean reset;
  Frame(ByteBuffer b,long arrival,boolean reset){
   flags=b.get(1)&255;seq=b.getShort(2)&65535;tick=b.getInt(4)&0xffffffffL;
   level=b.getShort(8);left=hand(b.get(10));right=hand(b.get(11));
   leftBpm=left==3?b.getShort(12)&65535:0;
   rightBpm=right==3?b.getShort(14)&65535:0;
   boot=b.getInt(16)&0xffffffffL;received=arrival;this.reset=reset;
  }
  static int hand(byte state){return state>=0&&state<=4?state:-1;}
  // This is built exclusively from local numeric and boolean primitives.
  String json(){
   return "{\"tick\":"+tick+",\"boot\":"+boot+",\"seq\":"+seq+",\"reset\":"+reset+",\"level\":"+level+",\"flags\":"+(flags&7)
    +",\"active\":"+((flags&4)!=0)+",\"warm\":"+((flags&8)!=0)+",\"masked\":"+((flags&16)!=0)
    +",\"left\":["+left+","+leftBpm+"],\"right\":["+right+","+rightBpm+"]}";
  }
 }
 private Frame last;
 void clear(){last=null;}
 Frame next(byte[] bytes,long now){
  if(bytes==null||bytes.length!=20||bytes[0]!=1)return null;
  ByteBuffer b=ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);
  boolean reset=false;
  if(last!=null){
   long boot=b.getInt(16)&0xffffffffL;
   if(boot!=last.boot)reset=true;
   else{
    int step=(b.getShort(2)-last.seq)&65535;
    long elapsed=((b.getInt(4)&0xffffffffL)-last.tick)&0xffffffffL;
    // Compare modulo the firmware counters, including simultaneous wraparound.
    if(step==0||elapsed>=0x80000000L||(step>=32768&&now-last.received<=FRESH_MS))return null;
    reset=now-last.received>FRESH_MS||elapsed>FRESH_MS;
   }
  }
  return last=new Frame(b,now,reset);
 }
}
