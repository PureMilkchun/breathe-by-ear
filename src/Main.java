package io.github.puremilkchun.breathe;

import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.view.*;
import android.webkit.*;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.JSONObject;

public final class Main extends Activity {
 static final String ORIGIN="https://appassets.androidplatform.net/";
 static final String LAN="android.permission.ACCESS_LOCAL_NETWORK";
 WebView web;
 TextToSpeech tts;
 volatile boolean chinese=false;
 String pending;
 boolean probeOnly;
 final LightSender light=new LightSender();
 final Updater updates=new Updater(this);
 final ScheduledExecutorService sensor=Executors.newSingleThreadScheduledExecutor();
 ScheduledFuture<?> loop;
 int generation;
 void js(String s){runOnUiThread(()->{if(!isDestroyed()&&!isFinishing())web.evaluateJavascript(s,null);});}
 void immersive(){
  WindowInsetsController c=getWindow().getInsetsController();
  if(c!=null){c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);c.hide(WindowInsets.Type.systemBars());}
 }
 public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  getWindow().setDecorFitsSystemWindows(false);
  web=new WebView(this);
  web.setBackgroundColor(0xffedf4e4);
  setContentView(web); immersive();
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);
  s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setTextZoom(100);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !r.getUrl().toString().equals(ORIGIN+"index.html");}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.startsWith(ORIGIN)){
     String path=u.substring(ORIGIN.length());
     if(path.matches("(media/)?[A-Za-z0-9_-]+[.](png|js|css|html|woff2)")){
      String type=path.endsWith(".js")?"application/javascript":path.endsWith(".png")?"image/png":path.endsWith(".woff2")?"font/woff2":path.endsWith(".css")?"text/css":"text/html";
      try{return new WebResourceResponse(type,type.startsWith("text")||type.contains("javascript")?"UTF-8":null,200,"OK",Collections.singletonMap("Cache-Control","no-store"),getAssets().open(path));}catch(IOException ignored){}
     }
    }
    return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
   }
  });
  tts=new TextToSpeech(this,result->runOnUiThread(()->{
   if(result!=TextToSpeech.SUCCESS||tts==null||tts.getVoices()==null)return;
   for(Voice v:tts.getVoices())if(v.getLocale().getLanguage().equals("zh")&&!v.isNetworkConnectionRequired()&&
     (v.getLocale().getCountry().isEmpty()||v.getLocale().getCountry().equals("CN"))&&
     !v.getFeatures().contains("notInstalled")&&tts.setVoice(v)==TextToSpeech.SUCCESS){
      tts.setSpeechRate(.88f);chinese=true;break;
   }
  }));
  web.addJavascriptInterface(new Bridge(),"Host");
  web.loadUrl(ORIGIN+"index.html");
  if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,()->js("backPressed()"));
 }
 public void onBackPressed(){js("backPressed()");}
 public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)immersive();}
 public void onResume(){super.onResume();web.onResume();js("window.returnToScreen?.()");updates.resume();}
 public void onStop(){light.off();js("leaveScreen()");cancelWatch();if(tts!=null)tts.stop();web.onPause();super.onStop();}
 public void onDestroy(){light.close();cancelWatch();sensor.shutdownNow();if(tts!=null){tts.shutdown();tts=null;}web.destroy();super.onDestroy();}
 public final class Bridge {
  @JavascriptInterface public String version(){try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}catch(Exception e){return "";}}
  @JavascriptInterface public void speak(String message){runOnUiThread(()->{
   if(tts==null||!chinese)return;
   if(message==null||message.isEmpty())tts.stop();else if(message.length()<200)tts.speak(message,TextToSpeech.QUEUE_FLUSH,null,"guide");
  });}
  @JavascriptInterface public boolean canSpeak(){return chinese;}
  @JavascriptInterface public void leave(){runOnUiThread(()->moveTaskToBack(true));}
  @JavascriptInterface public void enableLAN(){runOnUiThread(()->{
   if(Build.VERSION.SDK_INT>=37&&checkSelfPermission(LAN)!=PackageManager.PERMISSION_GRANTED)
    requestPermissions(new String[]{LAN},18);
  });}
  @JavascriptInterface public void phase(String ip,int mode,int round,int length,int elapsed,int level){
   if(Build.VERSION.SDK_INT<37||checkSelfPermission(LAN)==PackageManager.PERMISSION_GRANTED)
    light.emit(ip,mode,round,length,elapsed,level);
  }
  @JavascriptInterface public void probe(String ip){runOnUiThread(()->connect(ip,true));}
  @JavascriptInterface public void watch(String ip){runOnUiThread(()->connect(ip,false));}
  @JavascriptInterface public void update(boolean zh){runOnUiThread(()->updates.check(zh));}
 }
 void cancelWatch(){generation++;if(loop!=null)loop.cancel(false);loop=null;}
 void connect(String ip,boolean once){
  cancelWatch();pending=null;
  if(!Xun.allowed(ip))return;
  if(Build.VERSION.SDK_INT>=37&&checkSelfPermission(LAN)!=PackageManager.PERMISSION_GRANTED){
   pending=ip;probeOnly=once;requestPermissions(new String[]{LAN},17);return;
  }
  int g=generation;Xun stream=new Xun(ip);
  Runnable r=()->{
   final String result=stream.next(once);
   runOnUiThread(()->{if(g==generation)js(result);});
  };
  if(once)sensor.execute(r);else loop=sensor.scheduleWithFixedDelay(r,0,100,TimeUnit.MILLISECONDS);
 }
 public void onRequestPermissionsResult(int code,String[] p,int[] result){
  super.onRequestPermissionsResult(code,p,result);
  if(code==18){if(result.length==0||result[0]!=PackageManager.PERMISSION_GRANTED)js("permissionDenied()");return;}
  if(code!=17||pending==null)return;
  if(result.length>0&&result[0]==PackageManager.PERMISSION_GRANTED)connect(pending,probeOnly);
  else js("permissionDenied()");
 }
}
