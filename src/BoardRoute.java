package io.github.puremilkchun.breathe;

import java.io.IOException;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URL;

/** Access to the board's local subnet only. The updater still uses the default network. */
interface BoardRoute {
 interface Path {
  HttpURLConnection open(URL url) throws IOException;
  DatagramSocket socket() throws IOException;
 }
 Path route(InetAddress board);
}
