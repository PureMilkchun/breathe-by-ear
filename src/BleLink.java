package io.github.puremilkchun.breathe;

import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.ParcelUuid;
import android.os.SystemClock;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.List;

/** Foreground-only BLE central. All platform callbacks and GATT operations are
 * serialized on the BLE looper. The WebView can only read a bounded value buffer. */
final class BleLink {
 private final Context app;
 private final HandlerThread thread=new HandlerThread("Xun BLE");
 private final Handler io;
 private boolean ending;
 private final Xun decoder=new Xun();
 private final LightSender lights=new LightSender();
 private final ArrayDeque<Xun.Frame> samples=new ArrayDeque<>();
 private final ArrayDeque<Xun.Extra> details=new ArrayDeque<>();
 private final BluetoothAdapter adapter;
 private BluetoothLeScanner scanner;
 private ScanCallback scan;
 private BluetoothGatt gatt;
 private BluetoothGattCharacteristic data,lamp;
 private BluetoothGattDescriptor cccd;
 private int writeType,stopType,attempts,generation,pendingKey;
 private boolean requested,closing,subscribed,hasData;
 private long lastData=-1,writeAt;
 private volatile int ticket;
 private volatile String state="idle";
 private volatile String tx="idle";
 private Runnable timeout;
 private final Runnable pump=this::drain;

 BleLink(Context ctx){
  thread.start();io=new Handler(thread.getLooper());
  app=ctx.getApplicationContext();
  BluetoothManager manager=app.getSystemService(BluetoothManager.class);
  adapter=manager==null?null:manager.getAdapter();
 }
 private static long now(){return SystemClock.elapsedRealtime();}

 // Never enqueue an unbounded list of callbacks while the renderer is busy.
 synchronized String read(int key){
  if(ticket!=key)return "";
  long at=now();
  StringBuilder body=new StringBuilder(520);
  body.append("{\"state\":\"").append(state).append("\",\"light\":\"").append(tx).append("\",\"samples\":[");
  boolean first=true,skipped=false;
  while(!samples.isEmpty()){
   Xun.Frame f=samples.removeFirst();
   long age=at-f.received;
   if(age>Xun.FRESH_MS){skipped=true;continue;}
   if(!first)body.append(',');
   body.append('[').append(age).append(',').append(f.json()).append(']');
   first=false;
  }
  body.append("],\"extra\":[");
  first=true;
  while(!details.isEmpty()){
   Xun.Extra x=details.removeFirst();
   long age=at-x.received;
   if(age>Xun.FRESH_MS)continue;
   if(!first)body.append(',');
   body.append('[').append(age).append(',').append(x.trace?1:0).append(',').append(x.fields).append(']');
   first=false;
  }
  return body.append("],\"skipped\":").append(skipped).append('}').toString();
 }
 private synchronized void clearSamples(){samples.clear();details.clear();}
 private synchronized void enqueue(Xun.Extra f){
  if(details.size()>=24)details.removeFirst();
  details.addLast(f);
 }
 private synchronized void enqueue(Xun.Frame frame){
  if(frame.reset)clearSamples();
  if(samples.size()>=12)samples.removeFirst();
  samples.addLast(frame);
 }
 private void cancelTimeout(){
  if(timeout!=null)io.removeCallbacks(timeout);
  timeout=null;
 }
 private void deadline(long delay,Runnable action){
  cancelTimeout();timeout=action;io.postDelayed(action,delay);
 }
 private void stopScan(){
  ScanCallback current=scan;scan=null;
  if(current!=null&&scanner!=null)try{scanner.stopScan(current);}catch(RuntimeException ignored){}
  scanner=null;
 }
 private int soloToken;
 private void release(){
  soloToken=0;
  generation++;cancelTimeout();io.removeCallbacks(pump);
  stopScan();
  BluetoothGatt old=gatt;
  gatt=null;cccd=null;lamp=null;data=null;
  subscribed=false;hasData=false;closing=false;lastData=-1;
  decoder.clear();clearSamples();lights.clear();tx="idle";
  if(old!=null){
   try{old.disconnect();}catch(RuntimeException ignored){}
   try{old.close();}catch(RuntimeException ignored){}
  }
 }
 private void fail(String reason){
  requested=false;release();state=reason;
 }
 private void lost(){
  if(closing||!requested){finishClose();return;}
  release();
  if(++attempts>3){fail("lost");return;}
  state="retry";
  deadline(900L*attempts,this::scanForBoard);
 }
 private void problem(RuntimeException error){
  if(closing)finishClose();else if(error instanceof SecurityException)fail("permission");else lost();
 }

 void start(int key){io.post(()->begin(key));}
 void stop(){io.post(this::end);}
 void destroy(){io.post(()->{
  ending=true;end();
  if(!closing)thread.quitSafely();
 });}
 private void begin(int key){
  if(ending)return;
  if(requested&&key==ticket)return;
  // A second connect can arrive while the previous stop is completing.
  if(closing){pendingKey=key;return;}
  release();ticket=key;requested=true;attempts=0;
  scanForBoard();
 }

 private void scanForBoard(){
  if(!requested||closing)return;
  if(adapter==null){fail("unsupported");return;}
  try{
   if(!adapter.isEnabled()){fail("disabled");return;}
   scanner=adapter.getBluetoothLeScanner();
   if(scanner==null){fail("disabled");return;}
   state=attempts==0?"scanning":"retry";
   ScanFilter filter=new ScanFilter.Builder().setServiceUuid(new ParcelUuid(Xun.SERVICE)).build();
   ScanSettings settings=new ScanSettings.Builder()
    .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).setReportDelay(0).build();
   scan=new ScanCallback(){
    @Override public void onScanResult(int type,ScanResult result){
     io.post(()->{
      if(scan!=this||!requested||result==null||result.getDevice()==null)return;
      // The service is in the primary advertisement. Never require a name or MAC.
      if(!filter.matches(result))return;
      stopScan();connect(result.getDevice());
     });
    }
    @Override public void onBatchScanResults(List<ScanResult> batch){
     for(ScanResult r:batch)onScanResult(0,r);
    }
    @Override public void onScanFailed(int error){
     io.post(()->{if(scan==this)fail(error==SCAN_FAILED_FEATURE_UNSUPPORTED?"unsupported":"scanError");});
    }
   };
   scanner.startScan(Collections.singletonList(filter),settings,scan);
   deadline(12000,()->{if(scan!=null){if(attempts==0)fail("notFound");else lost();}});
  }catch(RuntimeException e){problem(e);}
 }
 @SuppressWarnings("deprecation")
 private void connect(BluetoothDevice device){
  cancelTimeout();state="connecting";
  final int which=++generation;
  BluetoothGattCallback events=new BluetoothGattCallback(){
   private boolean valid(BluetoothGatt link){return generation==which&&gatt==link&&link!=null;}
   @Override public void onConnectionStateChange(BluetoothGatt link,int status,int change){
    io.post(()->{
     if(!valid(link))return;
     if(status!=BluetoothGatt.GATT_SUCCESS||change==BluetoothProfile.STATE_DISCONNECTED){lost();return;}
     if(change!=BluetoothProfile.STATE_CONNECTED||closing||!state.equals("connecting"))return;
     state="discovering";
     try{if(!link.discoverServices()){lost();return;}deadline(8000,BleLink.this::lost);}
     catch(RuntimeException e){problem(e);}
    });
   }
   @Override public void onServicesDiscovered(BluetoothGatt link,int status){
    io.post(()->{
     if(!valid(link)||closing||!state.equals("discovering"))return;
     if(status!=BluetoothGatt.GATT_SUCCESS){lost();return;}
     subscribe(link);
    });
   }
   @Override public void onDescriptorWrite(BluetoothGatt link,BluetoothGattDescriptor desc,int status){
    io.post(()->{
     if(!valid(link)||closing||desc!=cccd||subscribed||!state.equals("subscribing"))return;
     if(status!=BluetoothGatt.GATT_SUCCESS){lost();return;}
     cancelTimeout();subscribed=true;state="waiting";
     io.post(pump);
     deadline(2800,()->{if(!hasData)state="noSamples";});
    });
   }
   @Override public void onCharacteristicChanged(BluetoothGatt link,BluetoothGattCharacteristic c,byte[] bytes){
    receive(link,c,bytes);
   }
   @Override public void onCharacteristicChanged(BluetoothGatt link,BluetoothGattCharacteristic c){
    // On Android 13+ the callback carrying a value snapshot is used instead.
    if(Build.VERSION.SDK_INT<33)receive(link,c,c.getValue());
   }
   private void receive(BluetoothGatt link,BluetoothGattCharacteristic c,byte[] bytes){
    if(bytes==null||bytes.length!=20)return;
    final long arrival=now();
    final byte[] copy=bytes.clone();
    io.post(()->{
     if(!valid(link)||closing||!subscribed||c!=data||now()-arrival>Xun.FRESH_MS)return;
     if(copy[0]!=1){
      Xun.Extra x=decoder.extra(copy,arrival);
      if(x!=null)enqueue(x);
      return;
     }
     long previousBoot=decoder.boot();
     Xun.Frame frame=decoder.next(copy,arrival);
     if(frame==null)return;
     if(hasData&&frame.boot!=previousBoot)lights.forgetClock();
     if(!hasData){cancelTimeout();hasData=true;}
     lastData=arrival;attempts=0;
     enqueue(frame);state="online";
    });
   }
   @Override public void onCharacteristicWrite(BluetoothGatt link,BluetoothGattCharacteristic c,int status){
    io.post(()->{
     if(!valid(link)||c!=lamp||!lights.busy())return;
     boolean ok=status==BluetoothGatt.GATT_SUCCESS;
     lights.complete(ok);tx=lights.status();
     if(closing&&!lights.stopPending()){finishClose();return;}
     if(!ok){lost();return;}
     drain();
    });
   }
   @Override public void onServiceChanged(BluetoothGatt link){
    io.post(()->{if(valid(link))lost();});
   }
  };
  try{
   if(Build.VERSION.SDK_INT>=37){
    BluetoothGattConnectionSettings options=new BluetoothGattConnectionSettings.Builder()
      .setTransport(BluetoothDevice.TRANSPORT_LE).setAutoConnectEnabled(false)
      .setAutomaticMtuEnabled(false).build();
    gatt=device.connectGatt(options,io::post,events);
   }else{
    gatt=device.connectGatt(app,false,events,BluetoothDevice.TRANSPORT_LE);
   }
   if(gatt==null){lost();return;}
   deadline(10000,this::lost);
  }catch(RuntimeException e){problem(e);}
 }
 @SuppressWarnings("deprecation")
 private void subscribe(BluetoothGatt link){
  try{
   BluetoothGattService service=link.getService(Xun.SERVICE);
   data=service==null?null:service.getCharacteristic(Xun.DATA);
   lamp=service==null?null:service.getCharacteristic(Xun.LAMP);
   cccd=data==null?null:data.getDescriptor(Xun.CCCD);
   if(cccd==null||lamp==null||(data.getProperties()&BluetoothGattCharacteristic.PROPERTY_NOTIFY)==0){
    fail("protocol");return;
   }
   int properties=lamp.getProperties();
   boolean regular=(properties&BluetoothGattCharacteristic.PROPERTY_WRITE)!=0;
   boolean fast=(properties&BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE)!=0;
   if(!regular&&!fast){fail("protocol");return;}
   // Stream current values without an ATT round trip. For the stop barrier use
   // a response if supported, so that close() can wait for the last command.
   writeType=fast?BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE:BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT;
   stopType=regular?BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT:writeType;
   if(!link.setCharacteristicNotification(data,true)){lost();return;}
   state="subscribing";byte[] value=BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE.clone();
   boolean ok;
   if(Build.VERSION.SDK_INT>=33)ok=link.writeDescriptor(cccd,value)==BluetoothStatusCodes.SUCCESS;
   else{cccd.setValue(value);ok=link.writeDescriptor(cccd);}
   if(!ok){lost();return;}
   deadline(5000,this::lost);
  }catch(RuntimeException e){problem(e);}
 }

 void program(int key,int kind,int op,int id,int up,int down,int offset,int cycles,int a,int b,int lo,int hi,int gamma){
  long at=now();
  io.post(()->{
   if(key!=ticket||!requested||closing||!subscribed||!hasData||!decoder.program())return;
   long t=now();
   if(t-at>=Xun.FRESH_MS||t-lastData>Xun.FRESH_MS)return;
   try{lights.timed(Xun.program(kind,op,id,up,down,offset,cycles,a,b,lo,hi,gamma),at);}
   catch(IllegalArgumentException bad){return;}
   soloToken=kind==45?id:0;
   if(!lights.busy()&&lights.waitMs(t)==0)drain();
  });
 }
 // Only the explicitly armed one-breath test can detach without STOP.
 void detach(int key,int id){
  io.post(()->{
   if(key!=ticket||!requested||closing||!subscribed||id==0||soloToken!=id)return;
   requested=false;finishClose();
  });
 }
 void smooth(int key,int op,int id,int up,int down,int offset,int cycles,int a,int b,int lo,int hi,int gamma){
  long at=now();
  io.post(()->{
   long t=now();
   if(key!=ticket||!requested||closing||!subscribed||!hasData||!decoder.clock()||
      t-at>=Xun.FRESH_MS||t-lastData>Xun.FRESH_MS)return;
   try{lights.smooth(op,id,up,down,offset,cycles,a,b,lo,hi,gamma,at);}
   catch(IllegalArgumentException bad){return;}
   soloToken=0;
   if(!lights.busy())drain();
  });
 }
 void timed(int key,int op,int id,int duration,int elapsed,int a,int b,int lo,int hi,int gamma20,int profile){
  long at=now();
  io.post(()->{
   if(key!=ticket||!requested||closing||!subscribed||!hasData||!decoder.clock())return;
   long t=now();
   if(t-at>=Xun.FRESH_MS||t-lastData>Xun.FRESH_MS)return;
   try{lights.timed(Xun.timed(op,id,duration,elapsed,a,b,lo,hi,gamma20,profile),at);}
   catch(IllegalArgumentException bad){return;}
   if(!lights.busy()&&lights.waitMs(t)==0)drain();
  });
 }
 void colors(int key,int op,int id,int level,int a,int b){
  long at=now();
  io.post(()->{
   if(key!=ticket||!requested||closing||!subscribed||!hasData||!decoder.rgb())return;
   long t=now();
   if(t-at>=Xun.FRESH_MS||t-lastData>Xun.FRESH_MS)return;
   try{
    byte[] v=Xun.colors(op,id,level,a,b);
    if(decoder.liveLight()&&(op==1||op==2))v[0]=0x2f;
    lights.timed(v,at);
   }catch(IllegalArgumentException bad){return;}
   if(!lights.busy())drain();
  });
 }
 void instrument(int key,int op,int id,int level){
  long at=now();
  io.post(()->{
   if(key!=ticket||!requested||closing||!subscribed||!hasData||!decoder.extended())return;
   long t=now();
   if(op!=0&&op!=19&&op!=127&&(t-at>=Xun.FRESH_MS||t-lastData>Xun.FRESH_MS))return;
   try{lights.offer(op,id,level,at);}catch(IllegalArgumentException bad){return;}
   if(!lights.busy()&&lights.waitMs(t)==0)drain();
  });
 }
 void phase(int key,int mode,int level){
  long sentAt=now();
  io.post(()->{
   if(mode==0||now()-sentAt<Xun.FRESH_MS)offer(key,mode,level,sentAt);
  });
 }
 private void offer(int key,int mode,int level,long at){
  if(key!=ticket||!requested||closing||!subscribed||!hasData)return;
  if(mode<0||mode>2||level<0||level>1000||mode==0&&level!=0)return;
  lights.offer(mode,level,at);
  if(!lights.busy()&&(mode==0||lights.waitMs(at)==0))drain();
 }
 @SuppressWarnings("deprecation")
 private void drain(){
  io.removeCallbacks(pump);
  if(gatt==null||!subscribed)return;
  long t=now();
  if(!closing&&hasData&&t-lastData>Xun.FRESH_MS&&state.equals("online")){
   clearSamples();state="stale";
  }
  if(!closing&&hasData&&t-lastData>=800)lights.stopSmooth(t);
  if(lights.busy()&&t-writeAt>550){lost();return;}
  byte[] frame=lights.take(t);
  if(frame!=null){
   try{
    boolean ok;
    writeAt=t;
    // Quick light uses the same write path as manual lamp tests. Its
    // confirmation comes from the driver's token, not from a GATT response.
    boolean barrier=(frame.length==20&&frame[0]!=0x2c)||frame[0]==0x2a||
       frame[1]==0||(frame[1]>=16&&frame[1]!=18&&frame[1]!=33);
    int type=barrier?stopType:writeType;
    if(Build.VERSION.SDK_INT>=33)ok=gatt.writeCharacteristic(lamp,frame,type)==BluetoothStatusCodes.SUCCESS;
    else{lamp.setWriteType(type);lamp.setValue(frame);ok=gatt.writeCharacteristic(lamp);}
    if(!ok){lights.complete(false);lost();return;}
   }catch(RuntimeException e){problem(e);return;}
  }
  if(gatt!=null&&subscribed){
   // Target the next actual due time rather than rounding it to a polling tick.
   // Completion wakes the queue earlier if a write has been in flight.
   long current=now();
   long delay=lights.busy()?Math.max(1,551-(current-writeAt)):lights.waitMs(current);
   if(hasData&&state.equals("online"))delay=Math.min(delay,Math.max(1,301-(current-lastData)));
   io.postDelayed(pump,delay);
  }
 }
 private void finishClose(){
  int next=pendingKey;pendingKey=0;
  release();state="idle";
  if(ending)thread.quitSafely();else if(next>0)begin(next);
 }
 private void end(){
  pendingKey=0;if(closing)return;
  requested=false;cancelTimeout();clearSamples();
  if(!subscribed||gatt==null){finishClose();return;}
  closing=true;state="idle";
  if(decoder.extended())lights.offer(127,1,0,now());
  else lights.offer(0,0,now());
  // Let the final stop finish, but never keep a stale GATT instance indefinitely.
  deadline(320,this::finishClose);drain();
 }
}
