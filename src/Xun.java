package io.github.puremilkchun.breathe;
import java.net.*;
import java.io.*;
import org.json.JSONObject;
import org.json.JSONArray;

/** One read-only stream. Invalid and masked frames never count as a release. */
final class Xun {
 final String address;
 long seq,boot;
 Xun(String ip){if(!allowed(ip))throw new IllegalArgumentException();address=ip;}
 static boolean allowed(String ip){
  if(ip==null||!ip.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}"))return false;
  String[] oct=ip.split("[.]");
  for(String v:oct)if(Integer.parseInt(v)>255||!v.equals(Integer.toString(Integer.parseInt(v))))return false;
  return ip.startsWith("10.")||ip.startsWith("192.168.")||oct[0].equals("172")&&Integer.parseInt(oct[1])>=16&&Integer.parseInt(oct[1])<=31;
 }
 String next(boolean probe){
  HttpURLConnection c=null;
  try{
   c=(HttpURLConnection)new URL("http://"+address+"/api/live?boot="+boot+"&since="+seq).openConnection(Proxy.NO_PROXY);
   c.setConnectTimeout(900);c.setReadTimeout(900);c.setInstanceFollowRedirects(false);c.setUseCaches(false);
   if(c.getResponseCode()!=200)throw new IOException();
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();
   try(InputStream in=c.getInputStream()){
    byte[] buf=new byte[4096];int n;
    while((n=in.read(buf))!=-1){if(bytes.size()+n>512000)throw new IOException();bytes.write(buf,0,n);}
   }
   JSONObject root=new JSONObject(bytes.toString("UTF-8")),b=root.getJSONObject("blow");
   seq=root.optLong("seq");boot=root.optLong("boot");
   boolean active=b.getBoolean("active"),valid=!b.getBoolean("warm")&&!b.getBoolean("masked");
   JSONArray data=root.optJSONArray("data"),levels=new JSONArray();
   if(data!=null)for(int i=Math.max(0,data.length()-32);i<data.length();i++){
    JSONArray row=data.optJSONArray(i);
    if(row!=null&&row.length()>1&&!row.isNull(1))levels.put(row.getInt(1));
   }
   return probe?"probeResult(true)":"reading(true,"+active+","+valid+","+levels+")";
  }catch(Exception ignored){return probe?"probeResult(false)":"reading(false,false,false)";}
  finally{if(c!=null)c.disconnect();}
 }
}
