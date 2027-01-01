package io.github.puremilkchun.breathe;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.UUID;

/** Assembly 02.6 baseline and opt-in 02.7 instruments. No Android dependencies or persistent identifiers. */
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
  final boolean reset,extended,mic;
  boolean liveLight;
  Frame(ByteBuffer b,long arrival,boolean reset){
   flags=b.get(1)&255;extended=(flags&32)!=0;mic=!extended||(flags&64)==0;seq=b.getShort(2)&65535;tick=b.getInt(4)&0xffffffffL;
   level=b.getShort(8);left=hand(b.get(10));right=hand(b.get(11));
   leftBpm=left==3?b.getShort(12)&65535:0;
   rightBpm=right==3?b.getShort(14)&65535:0;
   boot=b.getInt(16)&0xffffffffL;received=arrival;this.reset=reset;
  }
  static int hand(byte state){return state>=0&&state<=4?state:-1;}
  // This is built exclusively from local numeric and boolean primitives.
  String json(){
   return "{\"liveLight\":"+liveLight+",\"program\":"+(extended&&(flags&140)==140)+",\"clock\":"+(extended&&(flags&136)==136)+",\"rgb\":"+(extended&&(flags&128)!=0)+",\"tick\":"+tick+",\"boot\":"+boot+",\"seq\":"+seq+",\"reset\":"+reset+",\"level\":"+level+",\"flags\":"+(flags&(extended?3:7))
    +",\"active\":"+(!extended&&(flags&4)!=0)+",\"warm\":"+(!extended&&(flags&8)!=0)+",\"masked\":"+((flags&16)!=0)
    +",\"extended\":"+extended+",\"mic\":"+mic+",\"left\":["+left+","+leftBpm+"],\"right\":["+right+","+rightBpm+"]}";
  }
 }
 static final int BENCH=0x27,TRACE=0x28;
 static byte[] command(int op,int id,int level){
  if(id<1||id>65535||level<0)throw new IllegalArgumentException();
  int max;
  switch(op){
   case 0:case 19:case 32:case 33:case 127:max=0;break;
   case 1:case 2:case 3:case 4:case 5:max=1000;break;
   case 16:case 17:case 18:max=100;break;
   default:throw new IllegalArgumentException();
  }
  if(level>max)throw new IllegalArgumentException();
  return new byte[]{BENCH,(byte)op,(byte)id,(byte)(id>>>8),(byte)level,(byte)(level>>>8)};
 }
 static int word(ByteBuffer b,int pos){return b.getShort(pos)&65535;}
 static int tri(ByteBuffer b,int pos){return word(b,pos)|((b.get(pos+2)&255)<<16);}
 static final class Extra {
  final boolean trace;
  final String fields;
  final long received;
  Extra(boolean trace,String fields,long at){this.trace=trace;this.fields=fields;received=at;}
 }
 boolean rgb(){return extended()&&(last.flags&128)!=0;}
 boolean clock(){return rgb()&&(last.flags&8)!=0;}
 // 02.9: timestamps are 2 ms units. A repeated token is a watchdog
 // refresh or a late join, never a new brightness sample.
 boolean program(){return clock()&&(last.flags&4)!=0;}
 static byte[] program(int kind,int op,int id,int up,int down,int offset,int cycles,int a,int b,int lo,int hi,int gamma){
  int span=op==1?up:down;
  if(kind<43||kind>45||up<1000||up>120000||down<1000||down>120000||
     offset< -500||offset>span||cycles<1||cycles>99||
     (kind==44&&(cycles!=1||op!=1||up!=2000||down!=2000))||
     (kind==45&&(cycles!=1||op!=1||offset!=0||up+down>60000)))throw new IllegalArgumentException();
  byte[] rgb=timed(op,id,span,0,a,b,lo,hi,gamma,1);
  return ByteBuffer.allocate(20).order(ByteOrder.LITTLE_ENDIAN).put((byte)kind)
   .put((byte)op).putShort((short)id).putShort((short)(up/2)).putShort((short)(down/2))
   .putShort((short)(offset/2)).put(rgb,8,9).put((byte)cycles).array();
 }
 static byte[] timed(int op,int id,int duration,int elapsed,int a,int b,int lo,int hi,int gamma20,int profile){
  if((op!=1&&op!=2)||duration<1000||duration>120000||elapsed<0||elapsed>duration||
    lo<0||lo>=hi||hi>100||gamma20<8||gamma20>60||profile<0||profile>1)
    throw new IllegalArgumentException();
  byte[] rgb=colors(op,id,0,a,b);
  return ByteBuffer.allocate(18).order(ByteOrder.LITTLE_ENDIAN).put((byte)0x2a)
   .put((byte)op).putShort((short)id).putShort((short)(duration/2)).putShort((short)(elapsed/2))
   .put(rgb,6,6).put((byte)lo).put((byte)hi).put((byte)gamma20).put((byte)profile).array();
 }
 static byte[] colors(int op,int id,int level,int a,int b){
  if(op<1||op>5||((a|b)&0xff000000)!=0)throw new IllegalArgumentException();
  byte[] data=java.util.Arrays.copyOf(command(op,id,level),12);
  data[0]=0x29;
  for(int i=0;i<3;i++){
   int shift=16-8*i;
   data[6+i]=(byte)(a>>>shift);data[9+i]=(byte)(b>>>shift);
  }
  return data;
 }
 boolean extended(){return last!=null&&last.extended;}
 private long liveBoot=-1;
 boolean liveLight(){return program()&&last.boot==liveBoot;}
 Extra extra(byte[] bytes,long now){
  if(!extended()||bytes==null||bytes.length!=20||now-last.received>FRESH_MS)return null;
  ByteBuffer b=ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);
  int flags=b.get(1)&255;
  if(bytes[0]==0x2e){
   if(program()&&flags==2&&bytes[2]==11&&(bytes[3]&1)!=0&&(b.getInt(16)&0xffffffffL)==last.boot)liveBoot=last.boot;
   return null;
  }
  if(bytes[0]==BENCH){
   if((b.getInt(16)&0xffffffffL)!=last.boot||word(b,4)>1000||(bytes[6]&255)>5||
      (bytes[7]&255)>3||(bytes[8]&255)>2||(bytes[9]&255)>100)return null;
   return new Extra(false,flags+","+word(b,2)+","+word(b,4)+","+bytes[6]+","+bytes[7]+","+bytes[8]+","+bytes[9]+","+word(b,10)+","+word(b,12)+","+word(b,14),now);
  }
  if(bytes[0]!=TRACE||word(b,2)!=last.seq||flags>3)return null;
  int lr=tri(b,4),li=tri(b,7),rr=tri(b,12),ri=tri(b,15);
  if((lr|li|rr|ri)>262143)return null;
  return new Extra(true,word(b,2)+","+flags+","+lr+","+li+","+b.getShort(10)+","+rr+","+ri+","+b.getShort(18),now);
 }
 private Frame last;
 long boot(){return last==null?-1:last.boot;}
 void clear(){last=null;liveBoot=-1;}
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
  last=new Frame(b,now,reset);
  if(last.boot!=liveBoot)liveBoot=-1;
  last.liveLight=liveLight();
  return last;
 }
}
