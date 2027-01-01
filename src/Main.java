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
import android.Manifest;
import android.provider.Settings;

public final class Main extends Activity {
 static final String ORIGIN="https://appassets.androidplatform.net/";
 private static String[] requiredPermissions(){
  return Build.VERSION.SDK_INT>=31?
   new String[]{Manifest.permission.BLUETOOTH_SCAN,Manifest.permission.BLUETOOTH_CONNECT}:
   new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
 }
 WebView web;
 TextToSpeech tts;
 volatile boolean chinese=false;
 private volatile boolean foreground;
 private boolean asking;
 private BleLink board;
 final Updater updates=new Updater(this);
 void js(String s){runOnUiThread(()->{if(!isDestroyed()&&!isFinishing())web.evaluateJavascript(s,null);});}
 void immersive(){
  WindowInsetsController c=getWindow().getInsetsController();
  if(c!=null){c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);c.hide(WindowInsets.Type.systemBars());}
 }
 public void onCreate(Bundle state){
  super.onCreate(state);
  board=new BleLink(this);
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
 public void onResume(){super.onResume();foreground=true;web.onResume();js("window.returnToScreen?.()");updates.resume();}
 public void onStop(){foreground=false;board.stop();js("window.leaveScreen?.()");if(tts!=null)tts.stop();web.onPause();super.onStop();}
 public void onDestroy(){board.destroy();if(tts!=null){tts.shutdown();tts=null;}web.destroy();super.onDestroy();}
 public final class Bridge {
  @JavascriptInterface public String version(){try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}catch(Exception e){return "";}}
  @JavascriptInterface public void speak(String message){runOnUiThread(()->{
   if(tts==null||!chinese)return;
   if(message==null||message.isEmpty())tts.stop();else if(message.length()<200)tts.speak(message,TextToSpeech.QUEUE_FLUSH,null,"guide");
  });}
  @JavascriptInterface public void voice(String message,int volume,int speed){runOnUiThread(()->{
   if(tts==null||!chinese||!foreground)return;
   if(message==null||message.isEmpty()||volume<=0){tts.stop();return;}
   if(message.length()>=200)return;
   tts.setSpeechRate(.88f*Math.min(150,Math.max(60,speed))/100f);
   Bundle p=new Bundle();
   p.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME,Math.min(100,volume)/100f);
   tts.speak(message,TextToSpeech.QUEUE_FLUSH,p,"guide");
  });}
  @JavascriptInterface public boolean canSpeak(){return chinese;}
  @JavascriptInterface public boolean speaking(){TextToSpeech engine=tts;return engine!=null&&chinese&&engine.isSpeaking();}
  @JavascriptInterface public void leave(){runOnUiThread(()->moveTaskToBack(true));}
  @JavascriptInterface public boolean hasBluetooth(){return hasAccess();}
  @JavascriptInterface public void enableBluetooth(){runOnUiThread(()->{
   if(!foreground||asking)return;
   if(hasAccess()){js("bluetoothReady()");return;}
   asking=true;
   requestPermissions(requiredPermissions(),18);
  });}
  @JavascriptInterface public void settings(boolean permissions){runOnUiThread(()->{
   if(!foreground)return;
   Intent i=permissions ? new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
     android.net.Uri.fromParts("package",getPackageName(),null)) : new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
   try{startActivity(i);}catch(ActivityNotFoundException e){js("settingsUnavailable()");}
  });}
  @JavascriptInterface public void program(int key,int kind,int op,int id,int up,int down,int offset,int cycles,int a,int b,int lo,int hi,int gamma){
    if(foreground)board.program(key,kind,op,id,up,down,offset,cycles,a,b,lo,hi,gamma);
   }
  @JavascriptInterface public void smooth(int key,int op,int id,int up,int down,int offset,int cycles,int a,int b,int lo,int hi,int gamma){
   if(foreground)board.smooth(key,op,id,up,down,offset,cycles,a,b,lo,hi,gamma);
  }
  @JavascriptInterface public void detach(int key,int id){
    if(foreground)board.detach(key,id);
   }
  @JavascriptInterface public void timed(int key,int op,int id,int duration,int elapsed,int a,int b,int lo,int hi,int gamma20,int profile){
   if(foreground)board.timed(key,op,id,duration,elapsed,a,b,lo,hi,gamma20,profile);
  }
  @JavascriptInterface public void colors(int key,int op,int id,int level,int a,int b){
   if(foreground)board.colors(key,op,id,level,a,b);
  }
  @JavascriptInterface public void instrument(int ticket,int op,int id,int level){
   if(foreground)board.instrument(ticket,op,id,level);
  }
  @JavascriptInterface public void phase(int ticket,int mode,int level){
   if(foreground)board.phase(ticket,mode,level);
  }
  @JavascriptInterface public String readBoard(int ticket){return board.read(ticket);}
  @JavascriptInterface public void watch(boolean enable,int ticket){runOnUiThread(()->{
   if(!enable){board.stop();return;}
   if(!foreground||isDestroyed())return;
   if(!hasAccess()){js("permissionDenied()");return;}
   board.start(ticket);
  });}
  @JavascriptInterface public void answerUpdate(String version,boolean accept){
   runOnUiThread(()->{if(foreground&&!isDestroyed()&&!isFinishing())updates.answer(version,accept);});
  }
  @JavascriptInterface public void update(boolean zh){runOnUiThread(()->updates.check(zh));}
 }
 private boolean hasAccess(){
  for(String p:requiredPermissions())if(checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED)return false;
  return true;
 }
 public void onRequestPermissionsResult(int code,String[] p,int[] result){
  super.onRequestPermissionsResult(code,p,result);
  if(code!=18)return;
  asking=false;
  js(hasAccess()?"bluetoothReady()":"permissionDenied()");
 }
}
