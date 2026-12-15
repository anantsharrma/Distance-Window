"""Local API and D1-adapter contract tests. No Cloudflare account required."""
import base64, io, os, sqlite3, tempfile
from types import SimpleNamespace
from fastapi.testclient import TestClient
from src import main
from src.distance_window.database import provider

# D1-shaped adapter backed by real SQLite, to exercise the FastAPI cloud routes.
class Statement:
    def __init__(self,db,sql):self.db=db;self.sql=sql;self.args=()
    def bind(self,*args):self.args=args;return self
    async def first(self):
        with sqlite3.connect(self.db.path) as c:
            c.row_factory=sqlite3.Row;row=c.execute(self.sql,self.args).fetchone();return SimpleNamespace(**dict(row)) if row else None
    async def all(self):
        with sqlite3.connect(self.db.path) as c:
            c.row_factory=sqlite3.Row
            return SimpleNamespace(results=[SimpleNamespace(**dict(row)) for row in c.execute(self.sql,self.args)])
    async def run(self):
        with sqlite3.connect(self.db.path) as c:r=c.execute(self.sql,self.args);return SimpleNamespace(meta=SimpleNamespace(changes=r.rowcount))
class D1:
    def __init__(self,path):
        self.path=path
        self.queries=[]
        with sqlite3.connect(path) as c:c.executescript(open('schema.sql').read());c.executescript(open('database/room_packages.sql').read())
    def prepare(self,sql):
        self.queries.append(sql)
        return Statement(self,sql)
class TestRoomSignals:
    def getByName(self, code):return self
    async def fetch(self,*args,**kwargs):return None

class CloudScope:
    def __init__(self,env):
        self.env=env
        self.env.INVITATIONS=TestRoomSignals()
    async def __call__(self,scope,receive,send):
        await main.app({**scope,'env':self.env},receive,send)

class Limiter:
    success = True
    async def limit(self, options):
        return SimpleNamespace(success=self.success)

cookie_name = '__Host-dw-session'
def headers(token):
    if not token: return {}
    if token.startswith('dw2_'): return {'Cookie':cookie_name+'='+token}
    return {'Authorization':'Bearer '+token}

def post(c,path,body,token=None,status=200):
    r=c.post('/api/'+path,json=body,headers=headers(token))
    assert r.status_code==status,(path,r.status_code,r.text[:200])
    data = r.json()
    if path in ('register','signin') and status==200:
        assert 'token' not in data
        assert all(x in r.headers['set-cookie'].lower() for x in ('httponly','secure','samesite=strict'))
        data['token'] = r.cookies[cookie_name]
    return data

def read(c,t,v=0):
    r=c.get('/api/state',params={'version':v},headers=headers(t))
    assert r.status_code==200,r.text
    return r.json()

def exercise(c,a,b):
    t=a['token'];u=b['token']
    for style in ('Straight jeans','Baggy denim','Parachute cargos','Balloon sweats','Wide pleats','Slim trousers'):
        post(c,'update',{'type':'avatar','patch':{'bottoms':style}},t)
        assert read(c,u)['state']['avatars'][0]['bottoms']==style
    look = dict(bottoms='Slim trousers', build='Muscular', stature='Tall', outfit='Fitted tee', style='Layered', eyes='#514a76')
    for outfit,style in zip(('Flight jacket','Hoodie','Cloud cardigan','Weekend suit','Pullover'),
                            ('Tousled','Quiff','Waves','Blunt bob','Loose bun')):
        post(c,'update',{'type':'avatar','patch':{'outfit':outfit,'style':style}},t)
        saved=read(c,u)['state']['avatars'][0]
        assert saved['outfit']==outfit and saved['style']==style
    partner = read(c,u)['state']['avatars'][1]
    post(c,'update',{'type':'avatar','slot':1,'patch':{**look,'activity':'Sleeping'}},t)
    post(c,'update',{'type':'avatar','patch':dict(build='invalid',bottoms='invalid',outfit='',eyes='invalid')},t)
    avatars = read(c,u)['state']['avatars']
    assert all(avatars[0][key] == value for key,value in look.items()) and avatars[1] == partner
    assert read(c,u)['state']['avatars'][0]['activity']=='Sleeping'
    post(c,'update',{'type':'book','slotId':'2','value':{'title':'Our story','author':'Us','color':'#998877'}},u)
    post(c,'update',{'type':'settings','patch':{'decor':{'wallColor':'#abcdef'}}},t)
    post(c,'update',{'type':'sticker','slotId':'bed','value':{'kind':'Text','text':'Us','color':'#abcdef','size':1}},u)
    # Minimal syntactically recognizable JPEG payload for the validator.
    image='data:image/jpeg;base64,'+base64.b64encode(b'\xff\xd8\xfftest\xff\xd9').decode()
    post(c,'update',{'type':'photo','frame':'gallery3','data':image},t)
    post(c,'update',{'type':'gift','gift':{'id':'gift1','kind':'Cherry','spot':'Desk','message':'Hi'}},u)
    for k in ['Hug','Kiss','Sit on sofa together','Sleep & cuddle']:
        op={'type':'interaction','value':{'id':k,'kind':k,'status':'pending'}}
        post(c,'update',op,t)
        post(c,'update',{'type':'interaction','value':{'id':k,'status':'accepted'}},t,400)
        post(c,'update',{'type':'interaction','value':{'id':k,'status':'accepted'}},u)
        assert read(c,t)['state']['interaction']['status']=='accepted'
        post(c,'update',{'type':'interaction','expectedId':k,'expectedStatus':'pending','value':None},u,409)
        post(c,'update',{'type':'interaction','value':None},u)
    d=read(c,t);s=d['state'];assert s['photos']['gallery3']==image and s['books']['2']['title']=='Our story' and s['stickers']['bed']['text']=='Us' and s['decor']['wallColor']=='#abcdef' and s['gifts'][0]['from']==1
    assert read(c,u,d['version'])=={'version':d['version']}
    assert c.get('/api/state').status_code==401
    return d

with tempfile.TemporaryDirectory() as td:
    os.environ['DW_DB_PATH']=td+'/local.sqlite3';provider.local_repo=None
    with TestClient(main.app) as c:
        assert c.get('/api/health').json()['build']=='1.5'
        assert c.get('/runtime-config.json').json()['cloud'] is False
        assert c.get('/').status_code==200 and "BUILD='1.5'" in c.get('/').text
        assert c.get('/src/main.py').status_code==404
        a=post(c,'create',{'avatar':{'name':'A'}});b=post(c,'join',{'code':a['code'],'avatar':{'name':'B'}})
        d=exercise(c,a,b);provider.local_repo=None;assert read(c,a['token'])==d
    env = SimpleNamespace(DB=D1(td+'/d1.sqlite3'), DW_MAULIK_KEY='a'*64, DW_HEMAKSHI_KEY='b'*64)
    with TestClient(CloudScope(env)) as c:
        post(c,'login',{'slot':0,'key':'a'*64},status=404)
        import hashlib
        old_token = hashlib.sha256(('distance-window-session-v1:'+'a'*64).encode()).hexdigest()
        assert c.get('/api/state',headers={'Authorization':'Bearer '+old_token}).status_code == 401

with tempfile.TemporaryDirectory() as td:
    env = SimpleNamespace(DB=D1(td + '/accounts.sqlite3'), AUTH_LIMIT=Limiter())
    with TestClient(CloudScope(env)) as c:
        def credentials(name):
            return {'username': name, 'password': 'A-long-test-passphrase7'}
        for invalid in ("Short7a", "nocapitals123", "NOLOWERCASE123", "MissingAnyDigit", "A7a" + "x" * 126):
            post(c, 'register', {'username':'alice','password':invalid}, status=400)
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(max_workers=2) as workers:
            outcomes = list(workers.map(lambda name: c.post('/api/register', json=credentials(name)).status_code,
                                        ['CaseTest', ' CASETEST ']))
        assert sorted(outcomes) == [200, 409]
        alice, bob, cara = [post(c, 'register', credentials(n)) for n in ('alice','bob','cara')]
        assert alice['code'] is None
        post(c, 'register', credentials('ALICE'), status=409)
        post(c, 'signin', {**credentials('alice'), 'password':'wrong-password'}, status=401)
        env.AUTH_LIMIT.success=False
        post(c, 'signin', credentials('alice'), status=429)
        env.AUTH_LIMIT.success=True
        assert c.post('/api/signin',json=credentials('alice'),headers={'Origin':'https://elsewhere.example'}).status_code==403
        ta, tb, tc = [person['token'] for person in (alice,bob,cara)]
        assert c.get('/api/state', headers=headers(tb)).status_code == 403
        a = post(c, 'create', {}, ta)
        assert post(c, 'create', {}, ta)['code'] == a['code']
        post(c, 'join', {'code':'invalid'}, tb, 409)
        b = post(c, 'join', {'code':a['code'].lower()}, tb)
        post(c, 'join', {'code':a['code']}, tc, 409)
        saved = exercise(c, {**a,'token':ta}, {**b,'token':tb})
        for version in (0, saved['version']):
            env.DB.queries.clear()
            response = c.get('/api/state', params={'version':version}, headers=headers(ta))
            assert response.headers['cache-control']=='no-store'
            assert response.json()==(saved if version==0 else {'version':version})
            assert len(env.DB.queries)==1
            with sqlite3.connect(env.DB.path) as db:
                plan=db.execute('EXPLAIN QUERY PLAN '+env.DB.queries[0],(str(version),'digest',0,'alice'))
                assert all('SEARCH' in step[3] and 'INDEX' in step[3] for step in plan)
        assert c.get('/api/state',headers={**headers(ta),'X-DW-Member':'bob'}).status_code==401
        assert post(c,'update',{'type':'remove','id':'missing'},ta)=={'version':saved['version']}
        other = post(c, 'create', {}, tc)
        assert other['code'] != a['code'] and not read(c,tc)['state']['gifts']
        post(c, 'join', {'code':other['code']}, tb, 409)
        post(c, 'logout', {}, ta)
        post(c, 'session', {}, ta, 401)
    env.DB = D1(td + '/accounts.sqlite3')
    with TestClient(CloudScope(env)) as c:
        assert post(c, 'session', {}, tb)['state'] == saved['state']
        again = post(c, 'signin', credentials('ALICE'))
        assert again['code'] == a['code'] and again['slot'] == 0
        assert read(c,again['token']) == saved
        with sqlite3.connect(env.DB.path) as db:
            db.execute("UPDATE web_sessions SET expires_at=0")
        post(c,'session',{},again['token'],401)
print('PASS: account registration, room isolation, capacity, restart, sign-out, and cross-device sign-in.')

def check_letters(client, owner, recipient, outsider):
    data = {'id':'ef'*16}
    contents = ('A little thought 🌸\n' * 7500) + 'Love, always.'
    chunks = [contents[i:i+7000] for i in range(0,len(contents),7000)]
    post(client,'letter-part',{**data,'part':2,'body':'out of order'},owner,409)
    for i,chunk in enumerate(chunks):
        post(client,'letter-part',{**data,'part':i,'body':chunk},owner)
    post(client,'letter-part',{**data,'part':0,'body':chunks[0]},owner)
    post(client,'letter-part',{**data,'part':0,'body':'changed'},owner,409)
    query = {**data, 'sender':0, 'part':0}
    post(client,'letter-read',query,recipient,404)
    position = {**data,'part':len(chunks)-1,'x':0,'y':.084,'z':1.3}
    first=post(client,'letter-place',position,owner)
    assert post(client,'letter-place',position,owner)==first
    assert read(client,recipient)['state']['letters']==[first]
    post(client,'letter-read',query,outsider,404)
    actual=''.join(post(client,'letter-read',{**query,'part':i},recipient)['body'] for i in range(len(chunks)))
    assert actual==contents

with tempfile.TemporaryDirectory() as td:
    os.environ['DW_DB_PATH']=td+'/local.sqlite3';provider.local_repo=None
    with TestClient(main.app) as c:
        owner=post(c,'create',{});partner=post(c,'join',{'code':owner['code']});other=post(c,'create',{})
        check_letters(c,owner['token'],partner['token'],other['token'])
    env=SimpleNamespace(DB=D1(td+'/d1.sqlite3'),AUTH_LIMIT=Limiter())
    with TestClient(CloudScope(env)) as c:
        a,b,x=[post(c,'register',credentials(name))['token'] for name in ('sun','moon','sky')]
        room=post(c,'create',{},a);post(c,'join',{'code':room['code']},b);post(c,'create',{},x)
        check_letters(c,a,b,x)
print('PASS: long Unicode letters, retries, partial delivery and room isolation on both backends.')

# Character selection, independent furnishing edits and notification subscriptions.
with tempfile.TemporaryDirectory() as td:
    from src.distance_window.services import push
    env = SimpleNamespace(DB=D1(td+'/studio.sqlite3'),AUTH_LIMIT=Limiter())
    with TestClient(CloudScope(env)) as c:
        def register(name,kind):
            return post(c,'register',{'username':name,'password':'Our-room-password8','characterType':kind})['token']
        owner,guest=register('creator','Female'),register('joiner','Male')
        room=post(c,'create',{},owner);post(c,'join',{'code':room['code']},guest)
        roomstate=read(c,owner)['state']
        assert [(a['name'],a['characterType'],a['build']) for a in roomstate['avatars']]==[
            ('creator','Female','Petite'),('joiner','Male','Athletic')]
        post(c,'update',{'type':'avatar','patch':{'build':'Voluptuous'}},owner)
        post(c,'update',{'type':'avatar','patch':{'build':'Fat'}},guest)
        post(c,'update',{'type':'avatar','patch':{'build':'Muscular'}},owner,400)
        post(c,'update',{'type':'settings','patch':{'decor':{'sofaFriend':'Rose rabbit'}}},owner)
        post(c,'update',{'type':'settings','patch':{'decor':{'fairyLights':'Lavender'}}},guest)
        post(c,'update',{'type':'settings','patch':{'decor':{'sofaFriend':'unknown'}}},guest)
        saved=read(c,guest)['state']
        assert saved['decor']=={'sofaFriend':'Rose rabbit','fairyLights':'Lavender'}
        assert [a['build'] for a in saved['avatars']]==['Voluptuous','Fat']
        keys={'p256dh':push.encode(b'\x04'+b'k'*64),'auth':push.encode(b'a'*16)}
        sub={'endpoint':'https://fcm.googleapis.com/fcm/send/demo','keys':keys}
        post(c,'push-device',sub,guest)
        post(c,'push-device',{**sub,'endpoint':'https://example.org/unknown'},owner,400)
        event=push.notification('avatar',('Missing you',''),saved,0)
        assert event['target']=='room'
        assert push.notification('avatar',('Studying',''),saved,0) is None
        saved['avatars'][0]['activity']='Missing you'
        assert 'misses you' in push.notification('avatar',('Studying',''),saved,0)['body']
        saved['interaction']={'kind':'Hug','status':'pending','from':0}
        assert push.notification('interaction',None,saved,0)['target']=='together'
        assert push.notification('interaction',None,saved,1) is None
        post(c,'logout',{},guest)
        with sqlite3.connect(env.DB.path) as db:
            assert db.execute('SELECT count(*) FROM push_devices').fetchone()==(0,)
print('PASS signup appearance in either slot, body restrictions, shared furnishings, push routing and logout.')

with tempfile.TemporaryDirectory() as td:
    env = SimpleNamespace(DB=D1(td+'/lifecycle.sqlite3'),AUTH_LIMIT=Limiter())
    with TestClient(CloudScope(env)) as c:
        password='Testing-Original-pass9'
        def register(name):
            return post(c,'register',{'username':name,'password':password,'characterType':'Female'})
        def manage(user,action,body,status=200):
            r=c.post('/api/'+action,json=body,headers={**headers(user['token']),'X-DW-Member':user['username']})
            assert r.status_code==status,(action,r.status_code,r.text[:200])
            return r.json()
        owner=register('creator1');guest=register('member2');outside=register('member3')
        separate=post(c,'create',{},outside['token'])
        second=post(c,'signin',{'username':owner['username'],'password':password})
        newcode=manage(owner,'recovery-code',{'currentPassword':password})['recoveryCode']
        recover={'username':owner['username'],'newPassword':'New-password-for-room9','recoveryCode':owner['recoveryCode']}
        post(c,'reset-password',recover,status=400)
        recover['recoveryCode']=newcode
        post(c,'reset-password',{**recover,'newPassword':'weak'},status=400)
        post(c,'reset-password',recover);post(c,'reset-password',recover,status=400)
        for u in (owner,second):post(c,'session',{},u['token'],401)
        owner=post(c,'signin',{'username':owner['username'],'password':recover['newPassword']})
        room=post(c,'create',{},owner['token']);post(c,'join',{'code':room['code']},guest['token'])
        post(c,'letter-part',{'id':'12'*16,'part':0,'body':'Draft'},guest['token'])
        confirm={'currentPassword':password,'confirmation':'DELETE','room':room['code']}
        manage(guest,'delete-room',confirm,403)
        manage(owner,'delete-room',confirm,403)
        manage(owner,'delete-room',{**confirm,'currentPassword':recover['newPassword'],'room':'stale'},409)
        manage(owner,'delete-room',{**confirm,'currentPassword':recover['newPassword']})
        for u in (owner,guest):assert post(c,'session',{},u['token'])['code'] is None
        room=post(c,'create',{},owner['token']);post(c,'join',{'code':room['code']},guest['token'])
        post(c,'letter-part',{'id':'12'*16,'part':0,'body':'New draft'},guest['token'])
        confirm['room']=room['code']
        manage(guest,'delete-account',{**confirm,'confirmation':''},409)
        manage(guest,'delete-account',confirm)
        post(c,'session',{},guest['token'],401)
        assert post(c,'session',{},owner['token'])['code'] is None
        assert post(c,'session',{},outside['token'])['code']==separate['code']
        with sqlite3.connect(env.DB.path) as db:
            assert db.execute('SELECT count(*) FROM letter_parts').fetchone()==(0,)
            for table in ('accounts','web_sessions','members','account_starters','recovery_codes'):
                assert db.execute(f'SELECT count(*) FROM {table} WHERE username=?',(guest['username'],)).fetchone()==(0,)
        room=post(c,'create',{},owner['token'])
        manage(owner,'delete-account',{'room':room['code'],'confirmation':'DELETE','currentPassword':recover['newPassword']})
        assert post(c,'session',{},outside['token'])['code']==separate['code']
print('PASS single-use password recovery, multi-device sign-out, owner-only room deletion, and atomic account cleanup.')

# Exercise email signup, code ownership, expiry, single-use reset and phone test targeting.
from unittest.mock import AsyncMock, patch
import re
from src.distance_window.services import email as email_service

with tempfile.TemporaryDirectory() as td:
    env = SimpleNamespace(DB=D1(td+'/mail.sqlite3'),AUTH_LIMIT=Limiter())
    mailbox = AsyncMock(return_value=True)
    def mail_code():
        payload = mailbox.await_args.args[2]
        code = re.search(r'(?:[A-Z2-7]{4}-){3}[A-Z2-7]{4}',payload['text'])[0]
        assert code in payload['html'] and email_service.LOGO in payload['html']
        return code
    with TestClient(CloudScope(env)) as c, patch.object(email_service,'deliver',mailbox):
        signup = {**credentials('luna'),'email':' Luna@Example.org '}
        post(c,'register',signup,status=503)
        env.RESEND_API_KEY='fixture';env.EMAIL_FROM='fixture@example.org'
        a=post(c,'register',signup);assert a['verifyEmail'] and not a['emailVerified']
        t=a['token']; verification=mail_code()
        other=post(c,'register',credentials('orion'))['token']
        post(c,'signin',{**signup,'username':'luna@example.org'},status=401)
        post(c,'email-verify',{'code':verification},other,400)
        post(c,'email-verify',{'code':verification},t)
        post(c,'email-verify',{'code':verification},t,400)
        assert post(c,'signin',{**signup,'username':'LUNA@example.org'})['emailVerified']
        post(c,'email-link',{'email':'orion@example.org','password':'incorrect'},other,403)
        post(c,'email-link',{**credentials('orion'),'email':'luna@example.org'},other,409)
        post(c,'email-forgot',{'email':'unused@example.org'})
        assert mailbox.await_count==1
        post(c,'email-forgot',{'email':'luna@example.org'})
        reset={'code':mail_code(),'newPassword':'New-moon-password9'}
        post(c,'email-forgot',{'email':'luna@example.org'})
        assert mailbox.await_count==2
        with sqlite3.connect(env.DB.path) as db:
            db.execute("UPDATE email_challenges SET issued=unixepoch()-901")
        post(c,'email-reset',reset,status=400)
        post(c,'email-forgot',{'email':'luna@example.org'})
        reset['code']=mail_code()
        post(c,'email-reset',reset)
        post(c,'email-reset',reset,status=400)
        post(c,'session',{},t,401)
        owner=post(c,'signin',{'username':'luna@example.org','password':reset['newPassword']})['token']
        room=post(c,'create',{},owner);post(c,'join',{'code':room['code']},other)
        choices={'curtainPosition':'Closed','curtainFabric':'Rose velvet','curtainTrim':'Pearl fringe','wallPattern':'Starlight'}
        post(c,'update',{'type':'settings','patch':{'decor':choices}},owner)
        assert read(c,other)['state']['decor']==choices
        post(c,'push-device',sub,owner)
        post(c,'push-test',{},other,409)
        with patch.object(push,'send',AsyncMock(return_value=201)) as send:
            assert post(c,'push-test',{},owner)['accepted']
            assert send.await_args.args[1].endpoint==sub['endpoint']
        new_sub={**sub,'endpoint':sub['endpoint']+'-renewed','previous':sub['endpoint']}
        post(c,'push-renew',new_sub,other)
        with sqlite3.connect(env.DB.path) as db:
            assert db.execute("SELECT endpoint FROM push_devices").fetchone()==(sub['endpoint'],)
        post(c,'push-renew',new_sub,owner)
        with sqlite3.connect(env.DB.path) as db:
            assert db.execute("SELECT endpoint FROM push_devices").fetchone()==(new_sub['endpoint'],)
        with patch.object(push,'send',AsyncMock(return_value=410)):
            post(c,'push-test',{},owner,410)
print('PASS branded signup and recovery email, verified sign-in, single-use codes, shared window treatments and session-specific test push.')

def check_packages(c, owner, partner, room, dbpath):
    def activities(visit, living=False):
        def update(op, status=200, who=owner):
            post(c, "update", {**op, "visit":visit}, who, status)
        def solo(name, status=200):
            update({"type":"avatar","patch":{"activity":name}}, status)
        floor = ["Cooking", "Watching TV"]
        rooms = ["Reading a book","Studying","At the gym","Working","Sleeping","In college"]
        for name in floor+rooms:
            solo(name, 200 if (name in floor)==living else 400)
        solo("Resting")
        downstairs = ["Cook together","Cook & chat","Movie night","Dinner for two","Make out on the kitchen counter","Make out by the window"]
        upstairs = ["Sleep & cuddle","Study together","Read together","Make out on the bed","Make out on the desk"]
        for name in downstairs+upstairs+["Make out on the sofa"]:
            invite={"type":"interaction","value":{"id":"date","kind":name,"status":"pending"}}
            if name in (upstairs if living else downstairs):
                update(invite,400)
                continue
            update(invite)
            accept={"type":"interaction","value":{"id":"date","kind":"Wave","status":"accepted"}}
            update(accept,400)
            update(accept,who=partner)
            pair=read(c,owner)["state"]["interaction"]
            assert pair["kind"]==name and pair["until"]>pair["started"]
            update({"type":"interaction","value":None},who=partner)
    activities("")
    letter='b7'*16
    def switch(token,target,visit=''):
        post(c,'update',{'type':'package','target':target,'visit':visit},token)
        return read(c,partner)['state']['visit']
    post(c,'letter-part',{'id':letter,'part':0,'body':'Keep this in the apartment'},owner)
    post(c,'letter-place',{'id':letter,'part':0,'x':1,'y':.08,'z':1},owner)
    post(c,'update',{'type':'settings','patch':{'decor':{'pillows':'Daisy cushions'}}},owner)
    pending_invite={'id':'hello','kind':'Wave','status':'pending'}
    post(c,'update',{'type':'interaction','value':pending_invite},owner)
    attic=switch(partner,'attic')
    activities(attic)
    s=read(c,owner)['state']
    assert not s['letters'] and s['interaction'] is None and s['decor']=={}
    post(c,'update',{'type':'settings','patch':{'decor':{'nightSky':'Crescent moon'}},'visit':attic},partner)
    def lights(token, patch, status=200):
        post(c,'update',{'type':'settings','patch':patch,'visit':attic},token,status)
    lights(owner,{'lamp':False})
    lights(partner,{'lights':{'desk':True}})
    lights(owner,{'lights':{'fairy':True}})
    for invalid in ({'foo':True},{'main':1},{'desk':'yes'},{},[]):
        lights(partner,{'lights':invalid},400)
    lights(owner,{'lights':{'main':True},'lamp':True},400)
    lights(partner,{'lights':{'lantern':True,'roof':True}})
    selected={'lantern':True,'roof':True,'shelf':False,'desk':True,'fairy':True,'main':False,'reading':False,'bedside':False}
    assert read(c,partner)['state']['lights']==selected
    post(c,'update',{'type':'avatar','patch':{'name':'Moonbeam'},'visit':attic},owner)
    post(c,'update',{'type':'settings','patch':{'lamp':False}},owner,409)
    post(c,'letter-place',{'id':letter,'part':0,'x':1,'y':.08,'z':1},owner,409)
    post(c,'letter-read',{'id':letter,'part':0,'sender':0},partner,404)
    with sqlite3.connect(dbpath) as db:
        db.execute('UPDATE letter_parts SET written=unixepoch()-90000 WHERE room=?',(room,))
        assert db.execute('SELECT package FROM room_package_archives WHERE room=?',(room,)).fetchall()==[('apartment',)]
    post(c,'letter-part',{'id':'e4'*16,'part':0,'body':'New draft'},owner)
    apartment=switch(owner,'apartment',attic)
    s=read(c,partner)['state']
    assert 'lights' not in s and s['lamp']
    def set_light(visit,token,key,value,status=200):
        post(c,'update',{'type':'settings','patch':{'lights':{key:value}},'visit':visit},token,status)
    set_light(apartment,owner,'desk',False)
    set_light(apartment,partner,'ladder',False)
    set_light(apartment,owner,'lantern',True,400)
    bedroom_lights=read(c,owner)['state']['lights']
    assert not bedroom_lights['desk'] and not bedroom_lights['ladder'] and bedroom_lights['bedside']
    assert s['decor']=={'pillows':'Daisy cushions'} and s['avatars'][0]['name']=='Moonbeam'
    assert post(c,'letter-read',{'id':letter,'part':0,'sender':0},partner)['body']=='Keep this in the apartment'
    assert s['interaction'] is None
    post(c,'update',{'type':'package','target':'attic','visit':attic},partner,409)
    attic=switch(partner,'attic',apartment)
    assert read(c,owner)['state']['lights']==selected
    lights(owner,{'lamp':True})
    assert 'lights' not in read(c,partner)['state']
    assert read(c,owner)['state']['decor']=={'nightSky':'Crescent moon'}
    # The central bedroom separates the ground floor from the attic.
    post(c,'update',{'type':'package','target':'living','visit':attic},owner,409)
    apartment=switch(owner,'apartment',attic)
    def layout(token, visit, choice, status=200):
        patch = {'decor': {'livingLayout': choice}}
        post(c,'update',{'type':'settings','patch':patch,'visit':visit},token,status)
    layout(owner,apartment,'Window nook',400)
    living=switch(partner,'living',apartment)
    for invalid in ('Roof', None, True, {}, []):
        layout(owner,living,invalid,400)
    layout(owner,living,'Kitchen wing')
    assert read(c,partner)['state']['decor']['livingLayout']=='Kitchen wing'
    def floor_letter(id_,x,z,status=200):
        post(c,'letter-part',{'id':id_,'part':0,'body':'Meet me here'},owner)
        post(c,'letter-place',{'id':id_,'part':0,'x':x,'y':.012,'z':z,'visit':living},owner,status)
    floor_letter('a8'*16,5.8,-5,400)
    floor_letter('a8'*16,5.8,-1.8)
    layout(partner,living,'Window nook')
    floor_letter('a9'*16,5.8,-1.8,400)
    floor_letter('a9'*16,3,-5,400)
    floor_letter('a9'*16,-.66,-4.72)
    assert read(c,owner)['state']['decor']['livingLayout']=='Window nook'
    assert read(c,owner)['state']['package']=='living'
    set_light(living,owner,'desk',True,400)
    set_light(living,partner,'kitchen',False)
    set_light(living,owner,'arch',False)
    assert read(c,partner)['state']['lights']['steps']
    activities(living,True)
    post(c,'update',{'type':'package','target':'attic','visit':living},owner,409)
    post(c,'update',{'type':'package','target':'living','visit':apartment},owner,409)
    post(c,'update',{'type':'settings','patch':{'decor':{'television':'Sunset hills','kitchen':'Ivory'}},'visit':living},owner)
    gift={'id':'home','kind':'Flower','spot':'Counter'}
    post(c,'update',{'type':'gift','gift':gift,'visit':living},partner)
    apartment=switch(partner,'apartment',living)
    assert read(c,partner)['state']['lights']==bedroom_lights
    assert read(c,partner)['state']['decor']=={'pillows':'Daisy cushions'}
    assert read(c,partner)['state']['letters'][0]['id']==letter
    switch(owner,'living',apartment)
    restored=read(c,partner)['state']
    assert not restored['lights']['kitchen'] and not restored['lights']['arch']
    assert restored['decor']=={'livingLayout':'Window nook','television':'Sunset hills','kitchen':'Ivory'}
    assert restored['gifts'][0]['spot']=='Counter'
    assert {l['id'] for l in restored['letters']}=={'a8'*16,'a9'*16}
    with sqlite3.connect(dbpath) as db:
        assert db.execute('SELECT count(*) FROM room_package_archives WHERE room=?',(room,)).fetchone()==(2,)

with tempfile.TemporaryDirectory() as td:
    os.environ['DW_DB_PATH']=td+'/packages.sqlite';provider.local_repo=None
    with TestClient(main.app) as c:
        a=post(c,'create',{});b=post(c,'join',{'code':a['code']})
        check_packages(c,a['token'],b['token'],a['code'],os.environ['DW_DB_PATH'])
    env=SimpleNamespace(DB=D1(td+'/packages-d1.sqlite'),AUTH_LIMIT=Limiter())
    with TestClient(CloudScope(env)) as c:
        a,b=[post(c,'register',credentials(n))['token'] for n in ['earth','mars']]
        room=post(c,'create',{},a)['code'];post(c,'join',{'code':room},b)
        check_packages(c,a,b,room,env.DB.path)
        with sqlite3.connect(env.DB.path) as db:
            db.execute('DELETE FROM account_rooms WHERE code=?',(room,))
            assert db.execute('SELECT count(*) FROM room_package_archives').fetchone()==(0,)
print('PASS package round trips, stale writes, saved letters, cleanup, shared avatar and room deletion on persistent adapters.')

# The only public support operation is submission. There is no inbox read API.
import asyncio
from src.distance_window.services import support
with tempfile.TemporaryDirectory() as td:
    env = SimpleNamespace(DB=D1(td+'/support.db'), AUTH_LIMIT=Limiter())
    payload = dict(kind='Room',release='d'*20,nonce='a'*32,detail='A report with <b>markup</b> and new lines.')
    origin = {'Origin':'http://testserver','X-DW-Support':'1'}
    with TestClient(CloudScope(env)) as c:
        assert c.get('/api/health').json()['ok']
        assert not c.get('/api/config').json()['reportSenderConfigured']
        assert c.get('/api/bug-report').status_code in (404,405)
        assert c.post('/api/bug-report',json=payload).status_code==403
        assert c.post('/api/bug-report',headers={**origin,'Origin':'https://elsewhere.example'},json=payload).status_code==403
        def submit(**override):
            return c.post('/api/bug-report',json={**payload,**override},headers=origin)
        assert submit(detail='A').status_code==400
        assert submit(detail='X'*2000).status_code==400
        assert submit(detail='X'*13000).status_code==413
        assert submit(kind='server').status_code==400
        report=submit()
        assert report.status_code==202 and report.json()['queued'] and report.json()==submit().json()
        assert c.post('/api/incident',json=dict(kind='browser',release='a'*20),headers=origin).status_code==202
        assert c.post('/api/incident',json=dict(kind='browser',release='a'*20),headers=origin).status_code==202
        assert c.post('/api/incident',json=dict(kind='server',release='a'*20),headers=origin).status_code==400
        env.AUTH_LIMIT.success=False
        assert submit().status_code==429
        env.AUTH_LIMIT.success=True
        asyncio.run(support.flush(env))
        with sqlite3.connect(env.DB.path) as db:
            assert db.execute("SELECT count(*) FROM support_queue").fetchone()[0]==2
        pending=AsyncMock(return_value=False)
        with patch.object(support,'configured',return_value=True),patch.object(support,'send',pending):
            asyncio.run(support.flush(env))
            assert pending.await_count==1
        with sqlite3.connect(env.DB.path) as db:
            assert db.execute('SELECT count(*) FROM support_queue WHERE delivered IS NULL').fetchone()[0]==2
            db.execute('UPDATE support_queue SET due=0')
        sent=[]
        async def send(_env,row):
            sent.append(support.message(row))
            return True
        with patch.object(support,'configured',return_value=True),patch.object(support,'send',send):
            asyncio.run(support.flush(env))
            asyncio.run(support.flush(env))
        assert len(sent)==2 and any('&lt;b&gt;markup&lt;/b&gt;' in msg['html'] for msg in sent)
        with sqlite3.connect(env.DB.path) as db:
            assert not db.execute("SELECT 1 FROM support_queue WHERE detail<>'' OR delivered IS NULL").fetchone()
        assert all(submit(nonce=letter*32).status_code==202 for letter in 'bcd')
        assert submit(nonce='e'*32).status_code==429
        with sqlite3.connect(env.DB.path) as db:
            db.execute("DROP TABLE support_queue")
        assert c.get('/api/health').status_code==503
print('PASS private reports, incident filtering, idempotency, mail retry, data removal and D1 outage.')
