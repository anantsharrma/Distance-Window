import base64, binascii, re, time
BASE=[dict(name='You',skin='#dca17e',hair='#42312f',shirt='#779eac',pants='#514b69',style='Short',glasses=False,activity='Studying',availability='Quiet time',custom='',until=0),dict(name='Partner',skin='#e7b394',hair='#513839',shirt='#c58b9f',pants='#625070',style='Long',glasses=False,activity='Listening to music',availability='Free to talk',custom='',until=0)]
ACT={'Resting','Studying','Working','Sleeping','At the gym','In college','Eating','Listening to music','Walking','Missing you','Private','Custom'}
KINDS={'Cherry','Flower','Still Here','Note','Coffee'}
TOGETHER={'Wave','Hug','Hold hands','Sit together','Sit on sofa together','Sleep & cuddle','Kiss','Dance','Study together'}
FRAMES={'sofa','little','desk','gallery1','gallery2','gallery3'}
STICKERS={'accent','bed','cabinet','door'}
STICKER_KINDS={'Heart','Cherries','Moon & stars','Flower','Sparkles','Text','Custom image'}
def photo_data(data):
    if data is None:return None
    if not isinstance(data,str) or len(data)>95000 or not data.startswith('data:image/jpeg;base64,'):raise ValueError('Invalid photo format or size')
    try:b=base64.b64decode(data.split(',',1)[1],validate=True)
    except (ValueError,binascii.Error):raise ValueError('Invalid photo')
    if not b.startswith(b'\xff\xd8\xff') or not b.endswith(b'\xff\xd9'):raise ValueError('Invalid JPEG photo')
    return data
def sticker_patch(v):
    if not isinstance(v,dict) or v.get('kind') not in STICKER_KINDS:raise ValueError('Invalid sticker')
    kind=v['kind'];color=v.get('color');size=v.get('size');text=str(v.get('text',''))[:24]
    if not isinstance(color,str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',color) or size not in (.65,1,1.25):raise ValueError('Invalid sticker settings')
    data=None
    if kind=='Custom image':
        data=v.get('data')
        if not isinstance(data,str) or len(data)>95000 or not data.startswith(('data:image/webp;base64,','data:image/png;base64,')):raise ValueError('Choose a smaller PNG/WebP sticker')
        try:b=base64.b64decode(data.split(',',1)[1],validate=True)
        except (ValueError,binascii.Error):raise ValueError('Invalid sticker image')
        if data.startswith('data:image/png') and not b.startswith(b'\x89PNG\r\n\x1a\n') or data.startswith('data:image/webp') and not (b.startswith(b'RIFF') and b[8:12]==b'WEBP'):raise ValueError('Invalid sticker image')
    if kind=='Text' and not text.strip():raise ValueError('Sticker text is empty')
    return dict(kind=kind,color=color,size=size,text=text,data=data)
def book_patch(v):
    if not isinstance(v,dict) or not isinstance(v.get('title'),str) or not v['title'].strip() or not isinstance(v.get('color'),str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',v['color']):raise ValueError('Invalid book')
    return dict(title=v['title'].strip()[:48],author=str(v.get('author',''))[:40],color=v['color'])
def duration(kind):return {'Sleep & cuddle':28800000,'Sit on sofa together':1800000,'Sit together':1800000,'Kiss':22000}.get(kind,45000)
def decor_patch(data):
    out={}
    if not isinstance(data,dict):return out
    for k,v in data.items():
        if k in ('wallColor','floorColor','sofaColor','ceilingColor') and isinstance(v,str) and re.fullmatch(r'#[0-9a-fA-F]{6}',v):out[k]=v
        elif k=='floorMaterial' and v in ('Oak','Walnut','Tile','Carpet'):out[k]=v
    return out
def avatar_patch(data):
    out={}
    for k,v in data.items():
        if k in ('skin','hair','shirt','pants') and isinstance(v,str) and re.fullmatch(r'#[0-9a-fA-F]{6}',v):out[k]=v
        elif k=='name' and isinstance(v,str):out[k]=v[:24] or 'Partner'
        elif k=='custom' and isinstance(v,str):out[k]=v[:40]
        elif k=='style' and v in ('Short','Long','Curly','Bun'):out[k]=v
        elif k=='activity' and v in ACT:out[k]=v
        elif k=='availability' and v in ('Free to talk','Busy','Quiet time'):out[k]=v
        elif k=='glasses' and isinstance(v,bool):out[k]=v
        elif k=='until' and isinstance(v,(int,float)):out[k]=max(0,min(int(v),int(time.time()*1000)+86400000))
    return out

# FastAPI API shared by the local Uvicorn server and Cloudflare Python Workers.
import copy, hashlib, hmac, json, secrets
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, FileResponse

BUILD='1.5'
ROOM='OUR-WORLD'
app=FastAPI(title='The Distance Window',version=BUILD,docs_url=None,redoc_url=None,openapi_url=None)
HEADERS={'Cache-Control':'no-store','X-Distance-Window-Build':BUILD,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'}
MAX_BODY=120000
MAX_STATE=1500000

def reply(data,status=200):return JSONResponse(data,status_code=status,headers=HEADERS)
class APIError(Exception):
    def __init__(self,message,status=400):self.message=message;self.status=status

def require_dict(v):
    if not isinstance(v,dict):raise APIError('Invalid request')
    return v

def short(v,n):return v[:n] if isinstance(v,str) else ''
def initial(cloud=False):
    s=dict(avatars=copy.deepcopy(BASE),gifts=[],photos={},stickers={},books={},theme='Night',lamp=True,interaction=None,decor={})
    if cloud:s['avatars'][0]['name']='Maulik';s['avatars'][1]['name']='Hemakshi'
    return s

def encode(s):
    data=json.dumps(s,ensure_ascii=False,separators=(',',':'))
    if len(data.encode('utf-8'))>MAX_STATE:raise APIError('Room storage limit reached')
    return data

def apply(s,d,slot):
    op=d.get('type');now=int(time.time()*1000)
    if op=='avatar':s['avatars'][slot].update(avatar_patch(require_dict(d.get('patch'))))
    elif op=='gift':
        g=require_dict(d.get('gift'));kind=g.get('kind');spot=g.get('spot');gid=short(g.get('id'),40)
        if kind not in KINDS or spot not in ('Windowsill','Desk','Bedside') or not gid:raise APIError('Invalid gift')
        if not any(x['id']==gid for x in s['gifts']):
            if len(s['gifts'])>=60:raise APIError('Room is full')
            s['gifts'].append({'id':gid,'kind':kind,'spot':spot,'from':slot,'message':short(g.get('message'),220),'created':now})
    elif op=='remove':s['gifts']=[g for g in s['gifts'] if g['id']!=d.get('id')]
    elif op=='photo':
        f=d.get('frame')
        if f not in FRAMES:raise APIError('Unknown photo frame')
        data=photo_data(d.get('data'));photos=s.setdefault('photos',{})
        if data is None:photos.pop(f,None)
        else:photos[f]=data
    elif op in ('sticker','book'):
        f=d.get('slotId');value=d.get('value')
        if not isinstance(f,str) or (f not in STICKERS if op=='sticker' else f not in {str(i) for i in range(24)}):raise APIError('Invalid slot')
        items=s.setdefault('stickers' if op=='sticker' else 'books',{})
        if value is None:items.pop(f,None)
        else:items[f]=(sticker_patch if op=='sticker' else book_patch)(value)
    elif op=='settings':
        p=require_dict(d.get('patch'))
        if p.get('theme') in ('Auto','Morning','Day','Evening','Night'):s['theme']=p['theme']
        if isinstance(p.get('lamp'),bool):s['lamp']=p['lamp']
        if 'decor' in p:s.setdefault('decor',{}).update(decor_patch(p['decor']))
    elif op=='interaction':
        x=d.get('value');old=s.get('interaction')
        if x is None:s['interaction']=None
        elif isinstance(x,dict) and x.get('status')=='pending' and x.get('kind') in TOGETHER and short(x.get('id'),40) and (not old or old.get('status')=='accepted' and old.get('until',0)<=now):s['interaction']={'id':short(x['id'],40),'kind':x['kind'],'status':'pending','until':0,'from':slot}
        elif isinstance(x,dict) and x.get('status')=='accepted' and old and old['status']=='pending' and old['from']!=slot and old['id']==x.get('id'):old.update(status='accepted',started=now,until=now+duration(old['kind']))
        else:raise APIError('Invalid invitation')
    else:raise APIError('Unknown action')
    return s

class D1Repository:
    """D1 stores the authoritative room. CAS protects simultaneous edits."""
    def __init__(self,db):self.db=db
    async def init(self):await self.db.prepare('INSERT OR IGNORE INTO world (id,state,version) VALUES (1,?,1)').bind(encode(initial(True))).run()
    async def read(self,code=ROOM,version_only=False):
        sql='SELECT version FROM world WHERE id=1' if version_only else 'SELECT state,version FROM world WHERE id=1'
        row=await self.db.prepare(sql).first()
        if row is None:return None
        return {'version':int(row.version),**({} if version_only else {'state':str(row.state)})}
    async def cas(self,code,v,s):
        r=await self.db.prepare('UPDATE world SET state=?,version=version+1 WHERE id=1 AND version=?').bind(encode(s),v).run()
        return int(r.meta.changes)==1

class SQLiteRepository:
    """Local persistent storage; same API contract as the cloud."""
    def __init__(self):
        import os,sqlite3
        from pathlib import Path
        self.path=Path(os.getenv('DW_DB_PATH',str(Path(__file__).resolve().parents[1]/'worlds.sqlite3')))
        self.path.parent.mkdir(parents=True,exist_ok=True)
        with sqlite3.connect(self.path,timeout=15) as c:c.execute('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY,t0 TEXT NOT NULL,t1 TEXT,state TEXT NOT NULL,version INTEGER NOT NULL)')
    def connect(self):
        import sqlite3
        c=sqlite3.connect(self.path,timeout=15);c.row_factory=sqlite3.Row;return c
    async def read(self,code,version_only=False):
        with self.connect() as c:
            row=c.execute(('SELECT version' if version_only else 'SELECT state,version')+' FROM rooms WHERE code=?',(code,)).fetchone()
            return dict(row) if row else None
    async def cas(self,code,v,s):
        with self.connect() as c:return c.execute('UPDATE rooms SET state=?,version=version+1 WHERE code=? AND version=?',(encode(s),code,v)).rowcount==1
    def create(self,s):
        code=secrets.token_hex(5).upper();token=secrets.token_urlsafe(32)
        with self.connect() as c:c.execute('INSERT INTO rooms VALUES(?,?,?,?,?)',(code,token,None,encode(s),1))
        return dict(code=code,token=token,slot=0,state=s,version=1)
    def join(self,code,avatar):
        with self.connect() as c:
            c.execute('BEGIN IMMEDIATE');row=c.execute('SELECT * FROM rooms WHERE code=?',(code,)).fetchone()
            if not row or row['t1']:raise APIError('Invalid code or room already has two members')
            token=secrets.token_urlsafe(32);s=json.loads(row['state']);s['avatars'][1].update(avatar);v=row['version']+1
            c.execute('UPDATE rooms SET t1=?,state=?,version=? WHERE code=?',(token,encode(s),v,code))
        return dict(code=code,token=token,slot=1,state=s,version=v)
    def authorize(self,token):
        with self.connect() as c:row=c.execute('SELECT code,t0,t1 FROM rooms WHERE t0=? OR t1=?',(token,token)).fetchone()
        if not token or not row:raise APIError('Invalid connection token',401)
        return row['code'],0 if hmac.compare_digest(row['t0'],token) else 1

local_repo=None
def repository(req):
    global local_repo
    env=req.scope.get('env')
    if env is not None:return D1Repository(env.DB)
    if local_repo is None:local_repo=SQLiteRepository()
    return local_repo

def cloud(req):return req.scope.get('env') is not None

def token_for(k):return hashlib.sha256(('distance-window-session-v1:'+k).encode()).hexdigest()
def keys_for(req):
    env=req.scope['env'];keys=[getattr(env,'DW_MAULIK_KEY',None),getattr(env,'DW_HEMAKSHI_KEY',None)]
    if any(not isinstance(k,str) or len(k)<32 for k in keys) or keys[0]==keys[1]:raise APIError('Set two distinct private account keys before signing in',503)
    return keys

def auth(req,repo):
    token=req.headers.get('Authorization','').removeprefix('Bearer ')
    if len(token)>128:raise APIError('Invalid connection token',401)
    if cloud(req):
        for i,k in enumerate(keys_for(req)):
            if hmac.compare_digest(token.encode(),token_for(k).encode()):return ROOM,i
        raise APIError('Invalid connection token',401)
    return repo.authorize(token)

async def parse(req):
    if int(req.headers.get('content-length','0'))>MAX_BODY:raise APIError('Request too large',413)
    parts=[];n=0
    async for chunk in req.stream():
        n+=len(chunk)
        if n>MAX_BODY:raise APIError('Request too large',413)
        parts.append(chunk)
    return require_dict(json.loads(b''.join(parts)))

@app.exception_handler(APIError)
async def api_error(req,exc):return reply({'error':exc.message},exc.status)
@app.exception_handler(Exception)
async def unexpected(req,exc):return reply({'error':'Server unavailable. Check database setup or free quota.'},503)

@app.get('/api/health')
async def health():return reply({'ok':True,'build':BUILD,'backend':'FastAPI'})
@app.get('/api/config')
async def config(req:Request):return reply({'cloud':cloud(req),'build':BUILD,'backend':'FastAPI','sync':'polling'})

@app.post('/api/{action}')
async def post(action:str,req:Request):
    try:
        d=await parse(req);repo=repository(req)
        if action=='login':
            if not cloud(req):raise APIError('Cloud accounts not enabled')
            slot=d.get('slot');key=d.get('key');keys=keys_for(req)
            if type(slot) is not int or slot not in (0,1) or not isinstance(key,str) or len(key)>256 or not hmac.compare_digest(key.encode(),keys[slot].encode()):raise APIError('Incorrect account or access key',401)
            await repo.init();row=await repo.read()
            return reply(dict(code=ROOM,token=token_for(keys[slot]),slot=slot,state=json.loads(row['state']),version=row['version']))
        if action in ('create','join'):
            if cloud(req):raise APIError('Use private cloud sign-in',403)
            av=avatar_patch(require_dict(d.get('avatar',{})))
            if action=='create':
                s=initial();s['avatars'][0].update(av);s['decor']=decor_patch(d.get('decor',{}));return reply(repo.create(s))
            return reply(repo.join(short(d.get('code'),40).strip().upper(),av))
        if action=='update':
            code,slot=auth(req,repo)
            for _ in range(5):
                row=await repo.read(code)
                if not row:raise APIError('Please sign in again',401)
                s=apply(json.loads(row['state']),d,slot)
                if await repo.cas(code,row['version'],s):return reply({'version':row['version']+1})
            raise APIError('Both people edited at once; please retry',409)
        raise APIError('Unknown endpoint',404)
    except (ValueError,TypeError,KeyError,AttributeError,OverflowError) as e:raise APIError('Invalid request or image') from None

@app.get('/api/state')
async def state(req:Request,version:str=''):
    repo=repository(req);code,_=auth(req,repo)
    row=await repo.read(code,True)
    if not row:raise APIError('Please sign in again',401)
    if str(row['version'])==version:return reply(row)
    row=await repo.read(code);return reply(dict(state=json.loads(row['state']),version=row['version']))

@app.get('/{path:path}')
async def assets(path:str,req:Request):
    # Cloudflare handles public assets before invoking the Worker. Local server uses an allowlist.
    if cloud(req):return reply({'error':'Not found'},404)
    from pathlib import Path
    path=path or 'index.html'
    if path not in {'index.html','manifest.webmanifest','sw.js','icon.svg','icon-192.png','icon-512.png'}:return reply({'error':'Not found'},404)
    return FileResponse(Path(__file__).resolve().parents[1]/'public'/path,headers=HEADERS)

try:
    from workers import asgi
    Default=asgi.entrypoint(app)
except ImportError:
    # Normal CPython/Uvicorn for local development.
    pass
