"""XUN1 receiver for a trusted rehearsal LAN. Default is a readout only."""
import argparse,ipaddress,json,socket,time,http.client,re
def local(s):
    ip=ipaddress.IPv4Address(s)
    if not any(ip in ipaddress.ip_network(n) for n in ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','127.0.0.0/8']):
        raise ValueError('Use a local address')
    return str(ip)
def decode(data):
    if not re.fullmatch(rb'XUN1( [0-9]{1,15}){7}',data):return
    session,seq,mode,iteration,duration,elapsed,level=map(int,data.split()[1:])
    if mode==0:
        if any((iteration,duration,elapsed,level)):return
    elif mode not in (1,2) or not (1<=iteration<=3 and 1000<=duration<=30000 and elapsed<=duration and level<=1000):return
    return session,seq,mode,iteration,duration,elapsed,level
def panel(**params):
    c=http.client.HTTPConnection("127.0.0.1",8787,timeout=1)
    try:
        if params:c.request('POST','/api/control',json.dumps(params),{'X-Lull-Panel':'1','Content-Type':'application/json'})
        else:c.request('GET','/api/status')
        r=c.getresponse()
        if r.status!=200:raise RuntimeError(r.status)
        obj=json.loads(r.read(16384))
        if not obj.get('connected') or obj.get('error'):raise RuntimeError('Connect the board in the local panel first.')
        return obj
    finally:c.close()
class Light:
    def __init__(self,scope):
        self.scope=scope
        self.last=None
        self.busy=False
        if scope:
            info=panel()
            expected={'a':1,'b':2,'both':3}[scope]
            if (info['ready']&expected)!=expected or info['effect'] or any(info['pixels']):
                raise RuntimeError('Check output availability, stop all effects and clear the panel before arming.')
            self.limit=min(18,info['level'])
            self.order=info['order']
    def apply(self,level):
        if not self.scope:return
        value=max(1,round(level*self.limit/1000))
        if self.last==value:return
        self.last=value
        panel(cmd='settings',order=self.order,level=value)
        if not self.busy:
            self.busy=True
            panel(cmd='paint',scope=self.scope,color='#ffe4b0')
    def stop(self):
        if self.busy:
            panel(cmd='stop')
            panel(cmd='settings',order=self.order,level=self.limit)
            self.busy=False
            self.last=None
def run():
    ap=argparse.ArgumentParser()
    ap.add_argument('--bind',required=True,type=local,help='Specific IP of this computer')
    ap.add_argument('--phone',required=True,type=local,help='Accept only this phone IP')
    ap.add_argument('--lights',choices=['a','b','both'],help='Explicitly arm an already connected test panel')
    args=ap.parse_args()
    with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as sock:
        sock.bind((args.bind,47831));sock.settimeout(.08)
        light=Light(args.lights)
        stamp=(0,0);last=None
        print("Lamp output:",args.lights or "off / preview only",flush=True)
        try:
            while True:
                if last and time.monotonic()-last>.8:
                    light.stop();last=None;print("Signal expired",flush=True)
                try:packet,peer=sock.recvfrom(256)
                except socket.timeout:continue
                if peer[0]!=args.phone:continue
                frame=decode(packet)
                if not frame or frame[:2]<=stamp:continue
                stamp=frame[:2]
                _,_,mode,index,duration,elapsed,level=frame
                print(['Off','Inhale','Exhale'][mode],index,elapsed,duration,level,flush=True)
                if not mode:light.stop();last=None
                else:light.apply(level);last=time.monotonic()
        finally:light.stop()
if __name__=='__main__':run()
