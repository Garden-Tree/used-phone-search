"""data.json と img/ を作る。使い方: python longform/2027-01-07-iphone12-2027/draw.py → 同 gen-data.py（リポジトリの根から）"""
import json,re
from PIL import Image, ImageOps
D='longform/2027-01-07-iphone12-2027';A='longform/assets/commons/';W=' / Wikimedia Commons'
def img(src,out,box=None,mx=950):
    im=ImageOps.exif_transpose(Image.open(A+src)).convert('RGB')
    if box:
        w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    im.thumbnail((mx,mx));im.save(f'{D}/img/{out}',quality=92);return f'{D}/img/{out}'
b12=img('iphone12-green-back-chinofutaba.jpg','12-back.jpg',(0.2,0.12,0.8,0.62))
c12=img('iphone12-blue-camera-kkpcw.jpg','12-blue.jpg')
f13=img('iphone13-front-meidoriyo.jpg','13-front.jpg',(0,0.1,1,0.84))
b13=img('iphone13-tora.jpg','13-back.jpg')
C12='iPhone 12 Green — 茅野ふたば / CC BY-SA 4.0'+W
C12B='iPhone 12 — KKPCW / CC BY-SA 4.0'+W
C13F='iPhone 13 — メイド理世 / CC BY-SA 4.0'+W
C13B='iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W
OWN='イラスト：自作（イメージ）'
full,photos,apps,icloud=(f'{D}/img/{n}.jpg' for n in('full','photos','apps','icloud'))
# 数字（data-query-0101.log 2027-01-01 23:13 JST）。公開の前日に取り直してここを直す
SELL,BATT=16800,15600
U13,U16=55980,109980
A13,A16=U13-SELL,U16-SELL
yen=lambda v:f'{v:,}円'
def co(text,accent,cue,color='cyan',dur=5.0):
    assert accent in text,text
    return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
def im(src,credit,cue):return dict(src=src,credit=credit,cue=cue)
def ip(text,cue,icon=None,**k):
    d=dict(text=text,cue=cue,**k)
    if icon:d['icon']=icon
    return d
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,7,12)):b['from']=f
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('集合写真が撮れないのだ！',None,dict(type='photo',heading='集合写真の日',src=c12,credit=C12B,points=[
 ip('容量がいっぱい','「容量がいっぱい」って','hard-drive',mark='×'),ip('大事な写真','全部、大事な写真','images',badge='全部'),ip('みんな 待機中','みんな、笑顔のまま','users')],
 images=[im(full,OWN,'「容量がいっぱい」って'),im(b12,C12,'全部、大事な写真')],
 callouts=[co('iPhone 12 64GB','64GB','先輩の12、64GBだもん','red',4.0)],
 fx=[dict(cue='みんな、笑うのだ',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.4,overlay='longform/assets/fx/burst-zunda.png'),dict(cue='「容量がいっぱい」って',off=0.05,se='sad')]))
B=[dict(label='電池だけ',answer='電池交換'),dict(label='写真でいっぱい',answer='写真を外へ'),dict(label='アプリでいっぱい',answer='買い替え')]
add('答え：困っているのは、電池？容量？','答え',dict(type='flow',heading='iPhone 12、2027年も使う？',q='困っているのは？',keepAll=True,branches=[
 dict(B[0],cue='困っているのが電池だけなら',say='電池交換'),dict(B[1],cue='アプリでいっぱいの人は、買い替え',say='写真でいっぱい'),dict(B[2],cue='アプリでいっぱいの人は、買い替え',say='買い替え')],
 callouts=[co('iPhone 12 iOS 27に対応','iOS 27','使えるよ。iOS 27'),co('電池を替えても 64GBのまま','64GBのまま','待って。電池を','red'),co('写真なら 買い替えなし','買い替えなし','うん。やり方は','gold',4.5),co('安い13の 落とし穴','落とし穴','替える人も、いちばん','red',5.0),co('今日の値段 概要欄のサイト','概要欄のサイト','それは後半で','cyan',4.5)]))
add('12は、まだこんなに持っている','12の実力',dict(type='photo',heading='iPhone 12が もう持っているもの',src=b12,credit=C12,points=[
 dict(text='5G',cue='5Gにつながったのも',chips=['5G','平たい形']),dict(text='有機EL',cue='画面は有機ELで',chips=['有機EL','超広角']),dict(text='MagSafe',cue='背中に磁石で',chips=['MagSafe']),ip('容量と電池','保存できる量と、電池','battery-low',badge='見るのは2つ')],
 images=[im(c12,C12B,'広い写真も撮れる'),im(b12,C12,'背中に磁石で')],
 callouts=[co('今のiPhoneの 土台','土台','12って、実は','gold',4.5)]))
add('いつまで使える？2028年の秋が目安','いつまで？',dict(type='until',heading='iPhone 12の節目 過去実績からの見込み',start=2020,end=2030,today=2027.02,rows=[
 dict(label='新しいiOS',**{'from':2020.8},to=2028.7,text='2028年秋',cue='これまでのiPhoneだと'),dict(label='Appleの修理',**{'from':2020.8},to=2028.7,text='2028年9月',cue='Appleの修理も',pick=True),dict(label='早いとき',**{'from':2020.8},to=2027.7,text='2027年秋',cue='12は、今年の秋まで')],
 callouts=[co('販売終了から 最低5年は修理','最低5年','お店に出すのをやめて','cyan',4.5),co('2023年9月＋5年＝2028年9月','2028年9月','12がお店から消えたのは','gold',4.5),co('XR 1年早く対象外','1年早く','ただ、iOSのほうは','red',5.0),co('電話・写真 そのまま使える','そのまま使える','外れても、電話や写真','cyan',5.0),co('次のiOSの対象 いつもは6月に発表','6月','次のiOSの対象は','gold',4.5)]))
add('電池だけの人は、替えて続ける','電池だけの人',dict(type='photo',heading='電池を 替えていい人',src=c12,credit=C12B,points=[
 ip('夕方に切れる','夕方に電池が切れて',num=1),ip('最大容量','夕方に電池が切れて',num=2,badge='80%未満'),ip('空き容量','夕方に電池が切れて',num=3,badge='ある')],
 images=[im(b12,C12,'1日もつなら')],
 callouts=[co(f'電池交換 Apple {yen(BATT)}',yen(BATT),'Appleの電池交換は','gold',4.5),co('設定 → バッテリー','バッテリー','設定の「バッテリー」','cyan',4.5),co('80%以上で1日もつ → そのまま','そのまま','1日もつなら','cyan',4.0),co('何%で替える？ 右上のiマーク','右上のiマーク','何%で替えるかは','gold',5.0),co('1年以内に替える → 電池はそのまま','電池はそのまま','1年以内に買い替える','red',5.0)]))
add('写真でいっぱいの人は、買い替えなくていい','写真の人',dict(type='photo',heading='写真でいっぱいなら iCloudに預ける',src=photos,credit=OWN,points=[
 ip('何でいっぱい？','その棒で','search',num=1,badge='写真'),ip('iCloud 50GB','50GBで、月180円','cloud',num=2,badge='月180円'),ip('最適化をオン','「ストレージを最適化」','settings',num=3),ip('iPhoneで消す','待って！それをやると','trash-2',mark='×')],
 images=[im(icloud,OWN,'それなら、写真をiCloud'),im(b12,C12,'64GBの12なら')],
 callouts=[co('設定 → 一般 → iPhoneストレージ','iPhoneストレージ','設定の「一般」から','cyan',5.0),co('元の写真は iCloudに残る','iCloudに残る','iCloudにあるよ','cyan',5.0),co('片方で消すと 両方消える','両方消える','待って！それをやると','red',5.0),co('足りなければ 200GB 月540円','月540円','64GBの12なら','gold',5.0),co('買い替えの前に 月180円','月180円','買い替えの前に、まず','gold',4.0)]))
add('アプリでいっぱいの人が、やりがちな失敗','アプリの人',dict(type='photo',heading='アプリでいっぱいの人',src=apps,credit=OWN,points=[
 ip('iCloudに逃がす','ゲームやLINEは','cloud-off',mark='×'),ip('12の128GB','それなら、12の128GB','rotate-ccw',mark='×'),ip('13以上','そう。13から上は','arrow-up',mark='◯',badge='128GB〜',tone='green')],
 images=[im(c12,C12B,'それなら、12の128GB'),im(b13,C13B,'そう。13から上は')],
 callouts=[co('買い直しても 2028年秋のまま','2028年秋のまま','中身は同じ12だから','red',5.0),co('お金を払っても 時間は増えない','時間は増えない','お金を払っても','red',4.0)]))
add('替え先は13と16。15がいない理由','替え先の2台',dict(type='bars',heading='12を売って 足すお金',unit='円',preview=True,focus=True,rows=[
 dict(label='13',sub='中古 128GB',median=A13,say='約3.9万円',cue='すると足すお金は'),dict(label='16',sub='中古 128GB',median=A16,say='約9.3万円',cue='すると足すお金は')],
 callouts=[co('14 チップは13とほぼ同じ','13とほぼ同じ','14は、チップが','red',5.0),co('15＋約2万円＝16','16','15は、あと約2万円','gold',5.0),co(f'12を売ると {yen(SELL)}',yen(SELL),'先輩の12は、傷が','gold',5.0),co('電池85%以上でそろえた値段','電池85%以上','すると足すお金は','cyan',5.0),co('安い13の 落とし穴','落とし穴','決める前に','red',4.0)]))
add('種明かし：13に替えても、延びるのは1年','種明かし',dict(type='until',heading='新しいiOSはいつまで？ 過去実績からの見込み',start=2020,end=2033,today=2027.02,rows=[
 dict(label='12',**{'from':2020.8},to=2028.7,text='2028年秋',cue='今の12が、2028年'),dict(label='13',**{'from':2021.7},to=2029.7,text='2029年秋',cue='2029年の秋ごろ'),dict(label='16',**{'from':2024.7},to=2032.7,text='2032年秋',cue='16なら、2032年',pick=True)],
 callouts=[co('13に替えても ＋1年','＋1年','1年しか延びない','red',5.0),co('16なら ＋4年','＋4年','高いほうが、ずっと','gold',4.0),co(f'1年延ばすお金 13は {yen(A13)}・16は {yen(A16//4)}',yen(A16//4),'1年延ばすのに','gold',6.0),co('まだ登録していない人 9割以上','9割以上','実は、見てくれている','red',5.0)]))
add('それでも13が合う人','13が合う人',dict(type='photo',heading='iPhone 13が 合う人',src=f13,credit=C13F,points=[
 dict(text='同じ',cue='充電ケーブルも',chips=['ケーブル','消音スイッチ']),ip('容量','今と同じ使い心地で','hard-drive',badge='128GB〜',tone='green'),ip('動画再生','動画を見られる時間','battery-full',badge='17→19時間',tone='green'),ip('電池85%以上','電池の数字。85%','battery-low',badge='2割')],
 images=[im(b13,C13B,'横の消音スイッチも'),im(f13,C13F,'動画を見られる時間'),im(b13,C13B,'電池の数字。85%')],
 callouts=[co('値段より先に 電池の数字','電池の数字','残りの8台は','red',4.0),co('大手18店の 在庫から調査','大手18店','このチャンネルは','cyan',5.0),co('店ごとの電池の数字 概要欄のサイト','概要欄のサイト','店ごとの電池の数字','gold',4.5)]))
add('16に替えると変わるもの。15 Proとどっち？','16と15 Pro',dict(type='table',heading='12から替えて 変わるもの',columns=['','12','16','15 Pro'],large=True,center=True,focus=True,rows=[
 dict(cells=['USB-C','×','◯','◯'],icon='usb',cue='まず、充電がUSB-C'),dict(cells=['マクロ撮影','×','◯','◯'],icon='flower-2',cue='写真は、花や料理'),dict(cells=['AppleのAI','×','◯','◯'],icon='sparkles',cue='長いメールを'),dict(cells=['なめらか画面','×','×','◯'],good=[3],icon='zap',cue='画面のなめらかさは'),dict(cells=['3倍ズーム','×','×','◯'],good=[3],icon='telescope',cue='なめらかな画面と3倍'),dict(cells=['新しいiOS','2028年','2032年','2031年'],good=[2],icon='calendar-check',cue='ただ、使える見込みは')],
 callouts=[co('中古の値段 16 ≒ 15 Pro','≒','中古だと、16と','cyan',4.5),co('電池85%以上 16は9割・15 Proは5割','16は9割','ただ、使える見込みは','gold',6.0)]))
add('替える前に、今日やること3つ','今日やること',dict(type='checklist',heading='今日やること',items=[
 dict(text='容量の中身を見る',sub='設定 → 一般 → iPhoneストレージ',icon='hard-drive',cue='1つ目は、何で',checkCue='2つ目は、電池'),dict(text='電池の数字を見る',sub='設定 → バッテリー',icon='battery-low',cue='2つ目は、電池',checkCue='正解。3つ目は'),dict(text='買取額を見る',sub='概要欄のサイト',icon='hand-coins',cue='正解。3つ目は',checkCue='ケースを外すのは')],
 callouts=[co('本体割れ 16,800円 → 4,500円','4,500円','約1.7万円だったのが','red',5.0),co('買取と下取りの動画 右上のiマーク','右上のiマーク','お店で差も出るよ','gold',5.0)]))
add('まとめ：ぼくはこれにするのだ','まとめ',dict(type='flow',heading='iPhone 12、2027年も使う？',q='困っているのは？',keepAll=True,branches=[
 dict(B[0]),dict(B[1],sub='月180円',pick=True),dict(B[2],sub='長く使うなら16')],
 stamp=dict(text='これに／決定',cue='ぼくは、これに決定なのだ',x=0.59,y=0.715,size=130),
 callouts=[co('16は 6月の発表のあとで','6月の発表','6月の発表を見て','cyan',4.0),co('長く使う → 16・使い心地そのまま → 13','16','長く使うなら16','gold',4.5),co('64GB？128GB？ コメントで','コメントで','みんなの12は','gold',6.0)]))
add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='BATTERY0103',title='電池何%で替える？'),dict(id='H3PNQ5AEWAY',title='2027年、中古iPhoneは待つと下がる？')]))
json.dump(dict(date='2027-01-01',shops=18,showNextHud=True,source='script.md（data-query-0101.log・集計 2027-01-01 23:13 JST・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['iPhone 12','2027年も使う？'],badge=[dict(text='64GBが'),dict(text='限界',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
# 章の題と cue が台本と合うか
s=open(f'{D}/script.md',encoding='utf8').read().split('## 概要欄')[0]
P=re.split(r'\n## \d+:\d\d ',s)[1:]
def cues(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in('cue','checkCue','chipCue'):yield v
            else:yield from cues(v)
    elif isinstance(o,list):
        for v in o:yield from cues(v)
assert len(P)==len(ch),(len(P),len(ch))
for p,c in zip(P,ch):
    if p.split('\n')[0]!=c['title']:print('題',p.split('\n')[0],c['title'])
    L=[l for l in p.splitlines() if re.match('(つむぎ|ずんだもん): ',l)]
    for q in cues(c['scene']):
        n=sum(q in l for l in L)
        if n!=1:print('cue',n,c['title'],q)
