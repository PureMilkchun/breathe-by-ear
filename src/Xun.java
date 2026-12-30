package io.github.puremilkchun.breathe;

import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONException;

/** Read-only assembly 02.5 /api/live stream. Only normalized primitives reach the WebView. */
final class Xun {
 private final String address;
 private final BoardRoute route;
 private long seq,boot;
 private volatile boolean cancelled;
 Xun(String ip,BoardRoute route){
  if(!allowed(ip))throw new IllegalArgumentException();
  address=ip;this.route=route;
 }
 static boolean allowed(String ip){
  if(ip==null||!ip.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}"))return false;
  String[] oct=ip.split("[.]");
  for(String v:oct)if(Integer.parseInt(v)>255||!v.equals(Integer.toString(Integer.parseInt(v))))return false;
  if(oct[3].equals("255"))return false;
  return ip.startsWith("10.")||ip.startsWith("192.168.")||oct[0].equals("172")&&Integer.parseInt(oct[1])>=16&&Integer.parseInt(oct[1])<=31;
 }
 private static long counter(JSONObject obj,String key)throws JSONException{
  Object raw=obj.get(key);
  if(!(raw instanceof Number))throw new JSONException(key);
  long n=((Number)raw).longValue();
  if(n<0||n>0xffffffffL||n!=((Number)raw).doubleValue())throw new JSONException(key);
  return n;
 }
 private static boolean flag(JSONObject obj,String key)throws JSONException{
  Object raw=obj.get(key);
  if(!(raw instanceof Boolean))throw new JSONException(key);
  return (Boolean)raw;
 }
 private static int integer(Object raw,int missing){
  if(!(raw instanceof Number))return missing;
  Number n=(Number)raw;
  return n.intValue()==n.doubleValue()?n.intValue():missing;
 }
 private static JSONArray hand(JSONObject heart,String side)throws JSONException{
  if(heart==null)return null;
  JSONObject h=heart.optJSONObject(side);
  if(h==null)return null;
  boolean online=flag(h,"online");
  int state=integer(h.opt("state"),-1),bpm=integer(h.opt("bpm"),0);
  if(state<0||state>4)return null;
  JSONArray out=new JSONArray();
  out.put(online?state:-1);
  out.put(online&&state==3&&bpm>0&&bpm<1000?bpm:0);
  return out;
 }
 String decode(String body)throws JSONException{
  JSONObject root=new JSONObject(body);
  long next=counter(root,"seq"),device=counter(root,"boot");
  JSONObject b=root.getJSONObject("blow");
  boolean active=flag(b,"active"),warm=flag(b,"warm"),masked=flag(b,"masked");
  boolean reset=boot!=0&&(device!=boot||next<seq||next-seq>32);
  JSONArray data=root.getJSONArray("data"),levels=new JSONArray();
  int flags=0;
  for(int i=Math.max(0,data.length()-32);i<data.length();i++){
   JSONArray row=data.getJSONArray(i);
   if(row.isNull(1))continue;
   int value=integer(row.get(1),Integer.MAX_VALUE);
   if(value< -2000||value>200)throw new JSONException("level");
   flags=row.length()>2?integer(row.get(2),-1):0;
   if(flags<0||flags>255)throw new JSONException("flags");
   levels.put(value);
  }
  boolean fresh=levels.length()>0&&(device!=boot||next!=seq);
  JSONObject result=new JSONObject();
  result.put("ok",true);
  result.put("reset",reset);
  result.put("active",active);
  result.put("warm",warm);
  result.put("masked",masked);
  result.put("fresh",fresh);
  result.put("flags",flags&7);
  result.put("levels",fresh?levels:new JSONArray());
  JSONObject heart=root.optJSONObject("heart");
  result.put("left",hand(heart,"left"));
  result.put("right",hand(heart,"right"));
  seq=next;boot=device;
  return result.toString();
 }
 void cancel(){
  cancelled=true;
  // Never run socket I/O on the activity thread. The reader owns its short timeout.
 }
 String next(){
  HttpURLConnection c=null;
  try{
   BoardRoute.Path path=route.route(InetAddress.getByName(address));
   if(path==null)return "{\"error\":\"wifi\"}";
   c=path.open(new URL("http://"+address+"/api/live?boot="+boot+"&since="+seq));
   if(cancelled)return "{\"error\":\"stopped\"}";
   c.setConnectTimeout(850);c.setReadTimeout(850);
   c.setInstanceFollowRedirects(false);c.setUseCaches(false);
   if(c.getResponseCode()!=200)return "{\"error\":\"protocol\"}";
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();
   long limit=System.nanoTime()+1_500_000_000L;
   try(InputStream in=c.getInputStream()){
    byte[] buf=new byte[4096];int n;
    while((n=in.read(buf))!=-1){
     if(cancelled||System.nanoTime()>limit||bytes.size()+n>512000)throw new IOException();
     bytes.write(buf,0,n);
    }
   }
   return decode(new String(bytes.toByteArray(),StandardCharsets.UTF_8));
  }catch(JSONException e){return "{\"error\":\"protocol\"}";}
  catch(SecurityException e){return "{\"error\":\"permission\"}";}
  catch(Exception e){return "{\"error\":\"offline\"}";}
  finally{if(c!=null)c.disconnect();}
 }
}
