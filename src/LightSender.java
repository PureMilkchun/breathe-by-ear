package io.github.puremilkchun.breathe;

import java.net.*;
import java.util.concurrent.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicLong;

/** XUN1 is one-way. A successful send is not a receipt or a measurement of emitted light. */
final class LightSender {
 private final ExecutorService io=Executors.newSingleThreadExecutor();
 private final AtomicLong serial=new AtomicLong();
 private final long session=System.currentTimeMillis();
 private final BoardRoute route;
 private String destination;
 private BoardRoute.Path current;
 private DatagramSocket socket;
 private volatile String status="idle";

 LightSender(BoardRoute route){this.route=route;}
 String status(){return status;}
 synchronized void emit(String ip,int mode,int round,int length,int elapsed,int level){
  if(!Xun.allowed(ip)||io.isShutdown()||mode<0||mode>2)return;
  if(mode==0){
   if(round!=0||length!=0||elapsed!=0||level!=0)return;
  }else if(length<1000||length>30000||elapsed<0||elapsed>length||round<1||round>3||level<0||level>1000)return;
  if(destination!=null&&!destination.equals(ip))off();
  destination=mode==0?null:ip;
  long seq=serial.incrementAndGet();
  long submitted=System.nanoTime();
  String body="XUN1 "+session+" "+seq+" "+mode+" "+round+" "+length+" "+elapsed+" "+level;
  io.execute(()->{
   if(mode!=0&&(seq!=serial.get()||System.nanoTime()-submitted>300_000_000L))return;
   try{
    InetAddress host=InetAddress.getByName(ip);
    BoardRoute.Path next=route.route(host);
    if(current!=next)release();
    if(next==null){status="wifi";return;}
    if(socket==null){socket=next.socket();current=next;}
    byte[] b=body.getBytes(StandardCharsets.US_ASCII);
    DatagramPacket packet=new DatagramPacket(b,b.length,host,47831);
    // Duplicate stop datagrams share the same sequence. A late copy can never
    // turn off a newer breath. The firmware also expires stale input after 800 ms.
    for(int i=0;i<(mode==0?3:1);i++)socket.send(packet);
    status=mode==0?"off":"sent";
   }catch(Exception e){status="error";release();}
   finally{if(mode==0)release();}
  });
 }
 private void release(){if(socket!=null)socket.close();socket=null;current=null;}
 synchronized void off(){if(destination!=null)emit(destination,0,0,0,0,0);}
 synchronized void close(Runnable after){
  if(io.isShutdown())return;
  off();io.execute(()->{release();after.run();});io.shutdown();
 }
}
