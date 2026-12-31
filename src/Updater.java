package io.github.puremilkchun.breathe;

import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.provider.Settings;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import org.json.JSONObject;

final class Updater {
 static final String BASE="https://github.com/PureMilkchun/breathe-by-ear/releases/";
 final Main a;
 boolean waiting,busy,zh;
 JSONObject latest;
 Updater(Main a){this.a=a;}
 String t(String en,String cn){return cn+" · "+en;}
 void notice(String s){a.js("report("+JSONObject.quote(s)+")");}
 void ui(Runnable r){a.runOnUiThread(()->{if(!a.isFinishing()&&!a.isDestroyed())r.run();});}
 void fail(){ui(()->{busy=false;notice(t("Could not verify this release. Check GitHub access and retry.","无法获取或验证版本，请检查 GitHub 连接后重试。"));});}
 static byte[] fetch(String link,File file,int limit)throws Exception{
  URL u=new URL(link);
  for(int i=0;i<6;i++){
   String host=u.getHost();
   if(!u.getProtocol().equals("https")||!(host.equals("github.com")||host.endsWith(".githubusercontent.com")))throw new IOException();
   HttpURLConnection c=(HttpURLConnection)u.openConnection();
   c.setConnectTimeout(12000);c.setReadTimeout(30000);c.setUseCaches(false);c.setInstanceFollowRedirects(false);
   c.setRequestProperty("User-Agent","BreatheByEar-Android");
   try{
    int status=c.getResponseCode();
    if(status>=300&&status<400){u=new URL(u,c.getHeaderField("Location"));continue;}
    if(status!=200)throw new IOException();
    ByteArrayOutputStream small=new ByteArrayOutputStream();
    MessageDigest sha=MessageDigest.getInstance("SHA-256");
    try(InputStream in=c.getInputStream();OutputStream out=file==null?small:new FileOutputStream(file)){
     byte[] b=new byte[32768];int n;
     while((n=in.read(b))!=-1){if((limit-=n)<0)throw new IOException();out.write(b,0,n);sha.update(b,0,n);}
    }
    return file==null?small.toByteArray():sha.digest();
   }finally{c.disconnect();}
  }
  throw new IOException();
 }
 void check(boolean chinese){
  if(busy){notice(t("Please wait…","请稍候…"));return;}
  zh=chinese;busy=true;latest=null;
  new Thread(()->{
   try{
    JSONObject info=new JSONObject(new String(fetch(BASE+"latest/download/update.json",null,8192),"UTF-8"));
    String version=info.getString("version");
    long code=info.getLong("code");
    if(!version.matches("[0-9]{1,5}[.][0-9]{1,5}[.][0-9]{1,5}")||code<1)throw new IOException();
    PackageInfo installed=a.getPackageManager().getPackageInfo(a.getPackageName(),0);
    ui(()->{
     busy=false;
     if(code<=installed.getLongVersionCode()){notice(t("Up to date ","已是最新版本")+installed.versionName);return;}
     latest=info;
     a.js("updateReady("+JSONObject.quote(version)+")");
    });
   }catch(Exception e){fail();}
  }).start();
 }
 // Offer a version first. The WebView cannot specify an address or an APK.
 void answer(String version,boolean accept){
  if(busy||latest==null||!latest.optString("version").equals(version))return;
  JSONObject approved=latest;
  latest=null;
  if(accept)download(approved);
 }
 private void download(JSONObject approved){
  busy=true;notice(t("Downloading and verifying…","正在下载并验证…"));
  new Thread(()->{
   File apk=Installer.file(a);
   try{
    byte[] sha=fetch(BASE+"download/v"+approved.getString("version")+"/BreatheByEar.apk",apk,64000000);
    StringBuilder hex=new StringBuilder();
    for(byte b:sha)hex.append(String.format(Locale.ROOT,"%02x",b&255));
    if(!hex.toString().equals(approved.getString("sha256")))throw new IOException();
    PackageManager pm=a.getPackageManager();
    PackageInfo self=pm.getPackageInfo(a.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
    PackageInfo pkg=pm.getPackageArchiveInfo(apk.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
    if(pkg==null||!self.packageName.equals(pkg.packageName)||pkg.getLongVersionCode()<=self.getLongVersionCode()
     ||pkg.getLongVersionCode()!=approved.getLong("code")||!pkg.versionName.equals(approved.getString("version"))
     ||!Arrays.equals(self.signingInfo.getApkContentsSigners(),pkg.signingInfo.getApkContentsSigners()))throw new IOException();
    ui(()->{busy=false;install();});
   }catch(Exception e){apk.delete();fail();}
  }).start();
 }
 void resume(){if(waiting){waiting=false;if(a.getPackageManager().canRequestPackageInstalls())install();else notice(t("Install permission was not granted.","未允许安装，请重新检查更新。"));}}
 void install(){
  try{
   if(!a.getPackageManager().canRequestPackageInstalls()){
    waiting=true;
    a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+a.getPackageName())));return;
   }
   notice(t("Verified. Confirm in Android.","已验证，请在系统安装器中确认。"));
   a.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Installer.URI,Installer.MIME).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
  }catch(Exception e){waiting=false;notice(t("Open the APK from GitHub Releases.","请从 GitHub 的发布页打开安装包。"));}
 }
}
