package io.github.puremilkchun.breathe;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

public final class Installer extends ContentProvider {
 static final Uri URI=Uri.parse("content://io.github.puremilkchun.breathe.update/BreatheByEar.apk");
 static final String MIME="application/vnd.android.package-archive";
 static File file(Context c){return new File(c.getCacheDir(),"verified.apk");}
 public boolean onCreate(){return true;}
 public String getType(Uri uri){return URI.equals(uri)?MIME:null;}
 public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
  if(!URI.equals(uri)||!"r".equals(mode))throw new FileNotFoundException();
  return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 public Cursor query(Uri uri,String[] p,String s,String[] args,String order){
  if(!URI.equals(uri))return null;
  if(p==null)p=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
  MatrixCursor m=new MatrixCursor(p);MatrixCursor.RowBuilder r=m.newRow();
  for(String key:p){
   if(OpenableColumns.DISPLAY_NAME.equals(key))r.add("BreatheByEar.apk");
   else if(OpenableColumns.SIZE.equals(key))r.add(file(getContext()).length());else r.add(null);
  }
  return m;
 }
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
 public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
 public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}
