package io.github.puremilkchun.breathe;

import java.net.*;
import java.util.concurrent.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicLong;

/** Latest frame wins. The receiver must expire stale output even if no stop arrives. */
final class LightSender {
 private final ExecutorService io=Executors.newSingleThreadExecutor();
 private final AtomicLong serial=new AtomicLong();
 private final long session=System.currentTimeMillis();
 private String destination;
 private DatagramSocket socket;
 synchronized void emit(String ip,int mode,int round,int length,int elapsed,int level){
  if(!Xun.allowed(ip)||io.isShutdown()||mode<0||mode>2)return;
  if(mode!=0&&(length<1000||length>30000||elapsed<0||elapsed>length||round<1||round>3||level<0||level>1000))return;
  destination=mode==0?null:ip;
  long seq=serial.incrementAndGet();
  String body="XUN1 "+session+" "+seq+" "+mode+" "+round+" "+length+" "+elapsed+" "+level;
  io.execute(()->{
   if(seq!=serial.get()&&mode!=0)return;
   try{
    if(socket==null)socket=new DatagramSocket();
    byte[] b=body.getBytes(StandardCharsets.US_ASCII);
    socket.send(new DatagramPacket(b,b.length,InetAddress.getByName(ip),47831));
   }catch(Exception ignored){if(socket!=null)socket.close();socket=null;}
  });
 }
 synchronized void off(){if(destination!=null)emit(destination,0,0,0,0,0);}
 synchronized void close(){off();io.execute(()->{if(socket!=null)socket.close();});io.shutdown();}
}
