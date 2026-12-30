package io.github.puremilkchun.breathe;

import com.sun.net.httpserver.HttpServer;
import org.json.JSONArray;
import org.json.JSONObject;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;

/** Local-only acceptance test using the unmodified production HTTP reader and UDP sender. */
public final class LinkCheck {
 static final String IP="192.168.4.1";
 static void check(boolean condition){if(!condition)throw new AssertionError();}
 static String fixture(long boot,long seq,String rows){
  return "{\"boot\":"+boot+",\"seq\":"+seq+",\"ms\":123456,"+
   "\"blow\":{\"active\":true,\"warm\":false,\"masked\":false},"+
   "\"heart\":{\"left\":{\"online\":true,\"state\":3,\"bpm\":79},"+
   "\"right\":{\"online\":true,\"state\":2,\"bpm\":78}},\"data\":"+rows+"}";
 }
 static final class Stub implements BoardRoute.Path {
  final InetAddress loop;
  final int http,udp;
  Stub(InetAddress loop,int http,int udp){this.loop=loop;this.http=http;this.udp=udp;}
  public HttpURLConnection open(URL u)throws IOException{
   check(u.getHost().equals(IP)&&u.getProtocol().equals("http")&&u.getPort()==-1);
   return (HttpURLConnection)new URL("http",loop.getHostAddress(),http,u.getFile()).openConnection(Proxy.NO_PROXY);
  }
  public DatagramSocket socket()throws SocketException{
   return new DatagramSocket(0,loop){
    @Override public void send(DatagramPacket p)throws IOException{
     check(p.getAddress().getHostAddress().equals(IP)&&p.getPort()==47831);
     super.send(new DatagramPacket(p.getData(),p.getLength(),loop,udp));
    }
   };
  }
 }
 static String recv(DatagramSocket s)throws IOException{
  DatagramPacket p=new DatagramPacket(new byte[160],160);s.receive(p);
  return new String(p.getData(),0,p.getLength(),StandardCharsets.US_ASCII);
 }
 public static void main(String[] args)throws Exception{
  for(String ip:new String[]{"10.1.2.3",IP,"172.16.0.1","172.31.44.1"})check(Xun.allowed(ip));
  for(String ip:new String[]{"localhost","8.8.8.8","172.32.0.4","127.0.0.1","10.1.2.255","010.0.2.8","192.168.4.01","10.1.2.3:4","10.0.0.256"})check(!Xun.allowed(ip));
  InetAddress local=InetAddress.getByName("127.0.0.1");
  HttpServer server=HttpServer.create(new InetSocketAddress(local,0),0);
  AtomicReference<String> json=new AtomicReference<>(),url=new AtomicReference<>();
  server.createContext("/api/live",req->{
   url.set(req.getRequestURI().toString());
   byte[] b=json.get().getBytes(StandardCharsets.UTF_8);
   req.sendResponseHeaders(200,b.length);
   try(OutputStream stream=req.getResponseBody()){stream.write(b);}
  });
  server.start();
  try(DatagramSocket recorder=new DatagramSocket(0,local)){
   recorder.setSoTimeout(2000);
   Stub target=new Stub(local,server.getAddress().getPort(),recorder.getLocalPort());
   BoardRoute route=address->target;
   Xun x=new Xun(IP,route);
   String rows="[[1,-812,0],[2,-639,4]]";
   json.set(fixture(4294967293L,101,rows));
   JSONObject in=new JSONObject(x.next());
   check(url.get().equals("/api/live?boot=0&since=0")&&in.getBoolean("fresh")&&in.getBoolean("active"));
   check(in.getJSONArray("left").getInt(1)==79&&in.getJSONArray("right").getInt(1)==0);
   check(in.getInt("flags")==4&&in.getJSONArray("levels").getInt(1)==-639);
   in=new JSONObject(x.next());
   check(url.get().equals("/api/live?boot=4294967293&since=101"));
   check(!in.getBoolean("fresh")&&in.getJSONArray("levels").length()==0);
   json.set(fixture(4294967293L,102,rows).replace("\"state\":2","\"state\":4").replace("\"online\":true","\"online\":false"));
   in=new JSONObject(x.next());
   check(in.getJSONArray("left").getInt(0)==-1&&in.getJSONArray("left").getInt(1)==0);
   json.set(fixture(32,1,"[]").replace("\"masked\":false","\"masked\":true"));
   in=new JSONObject(x.next());check(in.getBoolean("reset")&&!in.getBoolean("fresh")&&in.getBoolean("masked"));
   json.set(fixture(32,106,rows));
   check(new JSONObject(x.next()).getBoolean("reset"));
   json.set(fixture(32,107,rows).replace("\"bpm\":79","\"bpm\":\"79\""));
   check(new JSONObject(x.next()).getJSONArray("left").getInt(1)==0);
   for(String bad:new String[]{"no response",fixture(33,108,"[[0,5000,0]]"),fixture(32,108,rows).replace("true","\"true\""),fixture(32,108,"[[0,\"-701\",4]]")}){
    json.set(bad);check(new JSONObject(x.next()).getString("error").equals("protocol"));
    check(url.get().equals("/api/live?boot=32&since=107"));
   }
   check(new JSONObject(new Xun(IP,a->null).next()).getString("error").equals("wifi"));
   x.cancel();check(new JSONObject(x.next()).getString("error").equals("stopped"));
   LightSender sender=new LightSender(route);
   CountDownLatch closed=new CountDownLatch(1);
   try{
    sender.emit(IP,2,1,0,10,999);
    sender.emit(IP,1,3,30000,4100,1001);
    sender.emit(IP,1,3,30000,7100,978);
    String first=recv(recorder);String session=first.split(" ")[1];
    check(first.equals("XUN1 "+session+" 1 1 3 30000 7100 978"));
    sender.emit(IP,2,3,2000,1750,120);
    check(recv(recorder).equals("XUN1 "+session+" 2 2 3 2000 1750 120"));
    sender.off();
    for(int i=0;i<3;i++)check(recv(recorder).equals("XUN1 "+session+" 3 0 0 0 0 0"));
   }finally{sender.close(closed::countDown);}
   check(closed.await(2,TimeUnit.SECONDS)&&sender.status().equals("off"));
   System.out.println("Local HTTP, restart, sample validity, two pulse channels, UDP sequence and shutdown OK");
  }finally{server.stop(0);}
 }
}
