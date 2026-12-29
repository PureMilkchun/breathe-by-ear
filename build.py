"""Build with JDK 21 and Android SDK 37. Only the standard Python library is required."""
import hashlib,json,os,secrets,subprocess,zipfile,sys
from pathlib import Path
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parent
os.chdir(root)
out=root/'build'
out.mkdir(exist_ok=True)
j=Path(os.environ['JAVA_HOME'])/'bin'
sdk=Path(os.environ['ANDROID_HOME'])
bt=Path(os.environ.get('XUN_BUILD_TOOLS',sdk/'build-tools'/'37.0.0'))
platform=Path(os.environ.get('XUN_PLATFORM',sdk/'platforms'/'android-37'))/'android.jar'
def run(*args):subprocess.run([str(x) for x in args],check=True)
def jar(name,*args):run(j/'java','-jar',bt/'lib'/(name+'.jar'),*args)
key=Path(os.environ['XUN_SIGNING_DIR']).resolve()
if key.is_relative_to(root):raise ValueError('Keep the signing directory outside the repository.')
key.mkdir(exist_ok=True,parents=True)
store=key/'release.p12'
secret=key/'password.secret'
if '--init-key' in sys.argv:
 if secret.exists() or store.exists():raise ValueError('A signing identity already exists.')
 secret.write_text(secrets.token_urlsafe(40),encoding='ascii')
 run(j/'keytool','-genkeypair','-storetype','PKCS12','-alias','xun','-keystore',store,'-storepass:file',secret,'-keyalg','RSA','-keysize','3072','-validity','12000','-dname','CN=Breathe by Ear')
if not store.exists() or not secret.exists():raise ValueError('Provide the original key or explicitly create a new identity with --init-key.')
import tempfile
with tempfile.TemporaryDirectory(dir=out) as tmp:
 t=Path(tmp)
 run(bt/'aapt2','compile','--dir','res','-o',t/'res.zip')
 run(bt/'aapt2','link','-I',platform,'--manifest','AndroidManifest.xml','-A','assets','-o',t/'base.apk',t/'res.zip')
 classes=t/'classes'
 classes.mkdir()
 run(j/'javac','-encoding','UTF-8','--release','11','-cp',platform,'-d',classes,*Path('src').glob('*.java'))
 run(j/'java','-cp',bt/'lib'/'d8.jar','com.android.tools.r8.D8','--release','--min-api','30','--lib',platform,'--output',t,*classes.rglob('*.class'))
 with zipfile.ZipFile(t/'base.apk') as base,zipfile.ZipFile(t/'full.apk','w') as z:
  for item in base.infolist():z.writestr(item.filename,base.read(item),compress_type=item.compress_type)
  z.write(t/'classes.dex','classes.dex',zipfile.ZIP_DEFLATED)
 run(bt/'zipalign','-f','-p','4',t/'full.apk',t/'aligned.apk')
 apk=out/'BreatheByEar.apk'
 jar('apksigner','sign','--ks',store,'--ks-key-alias','xun','--ks-pass','file:'+str(secret),'--v4-signing-enabled','false','--out',apk,t/'aligned.apk')
 jar('apksigner','verify','--verbose','--print-certs',apk)
 run(bt/'zipalign','-c','4',apk)
m=ET.parse('AndroidManifest.xml').getroot()
attr='{http://schemas.android.com/apk/res/android}'
data=dict(code=int(m.get(attr+'versionCode')),version=m.get(attr+'versionName'),sha256=hashlib.sha256(apk.read_bytes()).hexdigest())
(out/'update.json').write_text(json.dumps(data,indent=2),encoding='utf8')
print(apk,data)

