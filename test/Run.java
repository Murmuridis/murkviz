import nl.mikem.murkviz.GameServer;
import java.io.*;
public class Run { public static void main(String[] a) throws Exception {
  File dir=new File(a[1]); dir.mkdirs();
  GameServer s=new GameServer(p->new FileInputStream(new File(a[0],p)),dir);
  if(a.length>2) s.setQuestionMs(Long.parseLong(a[2]));
  if(a.length>3) s.setShotMs(Long.parseLong(a[3]));
  s.start(8099); System.out.println("port "+s.port()); Thread.sleep(Long.MAX_VALUE); } }
