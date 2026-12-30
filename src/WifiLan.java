package io.github.puremilkchun.breathe;

import android.net.ConnectivityManager;
import android.net.IpPrefix;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;

import java.io.IOException;
import java.net.*;
import java.util.*;

/** A soft AP may stay connected even when cellular is the default internet route. */
final class WifiLan implements BoardRoute {
 private final ConnectivityManager manager;
 private final Map<Network,WifiPath> paths = new LinkedHashMap<>();
 private ConnectivityManager.NetworkCallback observer;

 WifiLan(ConnectivityManager manager){this.manager=manager;}

 private static final class WifiPath implements BoardRoute.Path {
  final Network network;
  final List<IpPrefix> subnets=new ArrayList<>();
  WifiPath(Network net,LinkProperties props){
   network=net;
   for(LinkAddress link:props.getLinkAddresses()){
    if(link.getAddress() instanceof Inet4Address && link.getPrefixLength()>0)
     subnets.add(new IpPrefix(link.getAddress(),link.getPrefixLength()));
   }
  }
  @Override public HttpURLConnection open(URL url)throws IOException{
   return (HttpURLConnection)network.openConnection(url, Proxy.NO_PROXY);
  }
  @Override public DatagramSocket socket()throws IOException{
   DatagramSocket socket=new DatagramSocket();
   try{network.bindSocket(socket);return socket;}
   catch(IOException|RuntimeException e){socket.close();throw e;}
  }
 }

 @Override public synchronized BoardRoute.Path route(InetAddress board){
  for(WifiPath path:paths.values()){
   for(IpPrefix prefix:path.subnets){
    if(!prefix.contains(board))continue;
    // Skip directed broadcasts and subnet identifiers on split networks too.
    int hostBits=32-prefix.getPrefixLength();
    if(hostBits>=2){
     long host=0;
     for(byte b:board.getAddress())host=host*256+(b&255);
     long mask=(1L<<hostBits)-1;
     if((host&mask)==0||(host&mask)==mask)continue;
    }
    return path;
   }
  }
  return null;
 }
 synchronized void start(){
  if(observer!=null)return;
  NetworkRequest request=new NetworkRequest.Builder()
    .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
    .addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
    .build();
  observer=new ConnectivityManager.NetworkCallback(){
   @Override public void onLinkPropertiesChanged(Network network,LinkProperties props){
    synchronized(WifiLan.this){
     if(observer==this)paths.put(network,new WifiPath(network,props));
    }
   }
   @Override public void onLost(Network network){
    synchronized(WifiLan.this){if(observer==this)paths.remove(network);}
   }
  };
  try{manager.registerNetworkCallback(request,observer);}
  catch(RuntimeException unavailable){observer=null;}
 }
 synchronized void stop(){
  if(observer!=null){
   try{manager.unregisterNetworkCallback(observer);}catch(RuntimeException ignored){}
   observer=null;
  }
  paths.clear();
 }
}
