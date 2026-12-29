"""Maintainer release command. Keys never leave the build computer."""
import json,subprocess,sys
from pathlib import Path
repo='PureMilkchun/breathe-by-ear'
def read(*args):return subprocess.check_output(args,text=True).strip()
def run(*args):subprocess.run(args,check=True)
if read('git','status','--porcelain') or read('git','branch','--show-current')!='main':sys.exit('Commit all changes on main first.')
if read('gh','repo','view','--json','nameWithOwner','--jq','.nameWithOwner').lower()!=repo.lower():sys.exit('Unexpected repository')
run(sys.executable,'build.py')
version=json.loads(Path('build/update.json').read_text())['version']
tag='v'+version
cert=read('git','rev-parse','HEAD')
run('git','push','origin','main')
run('gh','release','create',tag,'build/BreatheByEar.apk','build/update.json','--repo',repo,'--target',cert,'--title','Breathe by Ear '+version,'--generate-notes','--latest')
