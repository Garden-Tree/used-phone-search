"""data.json と img/ を作る。使い方: PYTHONUTF8=1 python longform/2027-01-09-iphone-all-2027/gen-data.py（リポジトリの根から）"""
import json,re,os
from PIL import Image, ImageOps
D='longform/2027-01-09-iphone-all-2027';A='longform/assets/commons/';W=' / Wikimedia Commons'
os.makedirs(f'{D}/img',exist_ok=True)
def img(src,out,box=None,mx=950):
    im=ImageOps.exif_transpose(Image.open(A+src)).convert('RGB')
    if box:
        w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    im.thumbnail((mx,mx));im.save(f'{D}/img/{out}',quality=92);return f'{D}/img/{out}'
MD='メイド理世 / CC BY-SA 4.0'+W;CF='茅野ふたば / CC BY-SA 4.0'+W;AK='Ahmad Ali Karim / CC0'+W
i8=(img('hand-iphone8-silver-tinhte.jpg','8.jpg',(0.15,0,0.85,1)),'IPhone 8 silver — Tinh tế Photo / CC0'+W)
xr=(img('iphonexr-coral-chinofutaba.jpg','xr.jpg',(0.1,0.02,0.9,0.96)),'iPhone XR Coral — '+CF)
r11=(img('iphone11-red-ahmadkurdi44.jpg','11.jpg',(0.12,0.12,0.86,0.82)),'iPhone 11 RED — Ahmadkurdi44 / CC BY-SA 4.0'+W)
v11=(img('iphone11-purple-rberchie.jpg','11b.jpg'),'iPhone 11 — Rberchie / CC BY-SA 4.0'+W)
se2=(img('iphone-se2-back-red-sethwhales.jpg','se2.jpg'),'iPhone SE (2020) Product Red — Seth Whales / CC BY-SA 4.0'+W)
se3=(img('iphone-se3-back-starlight-meidoriyo.jpg','se3.jpg',(0.1,0.17,0.9,0.86)),'iPhone SE 3 Starlight back — '+MD)
se3f=(img('iphone-se3-front-red-toad40.jpg','se3f.jpg'),'iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0'+W)
btn=(img('touchid-homebutton-iphone5s-randychiu.jpg','button.jpg'),'IPhone 5S Home Button — randychiu / CC BY 2.0'+W)
g12=(img('iphone12-green-back-chinofutaba.jpg','12.jpg',(0.2,0.12,0.8,0.62)),'iPhone 12 Green — '+CF)
b12=(img('iphone12-blue-camera-kkpcw.jpg','12b.jpg'),'iPhone 12 — KKPCW / CC BY-SA 4.0'+W)
b13=(img('iphone13-tora.jpg','13.jpg'),'iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W)
f13=(img('iphone13-front-meidoriyo.jpg','13f.jpg',(0,0.1,1,0.84)),'iPhone 13 — '+MD)
p13=(img('iphone13pro-sierra-nocase-nutzer.jpg','13pro.jpg'),'IPhone 13 Pro Sierrablau — NutzerAusBerlin / CC0'+W)
m13=(img('iphone13mini-display-chinofutaba-up.jpg','13mini-front.jpg',(0.18,0.08,0.8,0.9)),'iPhone 13 mini display — '+CF)
i14=(img('iphone14-blue-back-hand-kkpcw.jpg','14.jpg'),'IPhone 14 - 3 — KKPCW / CC BY-SA 4.0'+W)
p14=(img('iphone14pro-screen-purple-igeeksblog.jpg','14pro.jpg',(0.3,0.05,0.7,0.97)),'IPhone 14 Pro — iGeeksBlog / CC BY-SA 4.0'+W)
p15=(img('iphone15pro-back-naturaltitanium-meidoriyo.jpg','15pro.jpg',(0.2,0.13,0.8,0.68)),'Back view of iPhone 15 Pro Natural titanium — '+MD)
k16=(img('iphone16-ultramarine.png','16.jpg',(0.08,0.03,0.92,0.98)),'iPhone 16 Ultramarine Rear — Padgriffin / CC BY 4.0'+W)
k17=(img('iphone17-back-lavender-azuresaturn.jpg','17.jpg'),'iPhone 17 (Lavender) — AzureSaturn / CC0'+W)
e17=(img('iphone17e-back-chinofutaba.jpg','17e.jpg',(0,0.06,1,0.95)),'iPhone 17e — '+CF)
air=(img('iphoneair-skyblue-ahmadalikarim.jpg','air.jpg',(0.1,0.08,0.9,0.85)),'Sky Blue iPhone Air — '+AK)
m17=(img('iphone17promax-silver-ahmadalikarim.jpg','17pm.jpg',(0.1,0.04,0.9,0.9)),'Silver iPhone 17 Pro Max — '+AK)
# 数字（data-query.log 2027-01-02 13:42 JST・lib/appleRepairPrices.ts）
FIX={'12':45800,'13':45800,'15':45800,'SE2':20800};USED={'12':36080,'13':50980,'15':90100,'SE2':20680}
def co(text,accent,cue,color='cyan',dur=5.0):
    assert accent in text,text
    return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
def im(p,cue):return dict(src=p[0],credit=p[1],cue=cue)
def ip(text,cue,icon=None,**k):
    d=dict(text=text,cue=cue,**k)
    if icon:d['icon']=icon
    return d
def photo(heading,p,points,images=(),**k):return dict(type='photo',heading=heading,src=p[0],credit=p[1],points=points,images=[im(*x) for x in images],**k)
bgm0=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
bgm=[dict(bgm0[i],**{'from':f}) for i,f in ((0,1),(1,2),(2,7),(3,11),(1,15),(2,18),(3,21),(1,23))]
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))

add('iPhone診断所、開店なのだ！',None,photo('iPhone診断所',i14,[
 ip('患者さん','コメントで、65台も','users',badge='65台',tone='blue'),ip('電池','SEが2台。見た目は','battery-low',badge='どっちも75%'),ip('見た目','双子なのだ','copy',badge='そっくり',tone='blue')],
 [(se2,'SEが2台。見た目は'),(se3,'双子なのだ')],
 callouts=[co('助手は つむぎ','助手','院長と呼ぶのだ','gold',3.0),co('全員 電池交換？','電池交換','でも大丈夫なのだ','gold',4.0),co('1台は 誤診','誤診','院長、片方は','red',4.0),co('同じ75%で 答えは逆','逆','同じSEで、同じ75%','red',4.0)],
 fx=[dict(cue='iPhone診断所、本日開店',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.4,overlay='longform/assets/fx/burst-zunda.png')]))

ANS=[['15以降','◯ そのまま'],['13・14・SE3','◯ 続投'],['12','△ 境目'],['11以下・SE2','× 次の1台へ']]
add('全機種の答え、先に出します','全機種の答え',dict(type='table',heading='全機種の答え',columns=['機種','答え'],large=True,preview=True,focus=True,rows=[
 dict(cells=ANS[0],cue='まず、15から上の人'),dict(cells=ANS[1],cue='14は、次の組'),dict(cells=ANS[2],cue='次が12。ここが'),dict(cells=ANS[3],cue='iPhone 8から11まで')],
 callouts=[co('電池が弱ったら 電池だけ交換','電池だけ','電池が弱ったら、電池','cyan',4.0),co('毎日困っている → 替える','替える','毎日困っているなら替える','gold',5.0),co('SE2は 中身が11と同じ','中身','SEの第2世代も、この','red',5.0),co('mini・Pro Max → 数字で見る','数字','miniやPro Maxの','gold',5.0),co('同じ機種でも 困りごとで変わる','困りごと','早いって。同じ機種','red',4.0),co('章ごとに 見られます','章ごと','機種ごとに章を','cyan',5.0)]))

add('診断で見るのは3つだけ','見るのは3つ',dict(type='checklist',heading='診断で見る3つ',items=[
 dict(text='新しいiOS',sub='いつまで届く？',icon='calendar-check',cue='1つ目は、新しいiOS',checkCue='2つ目は、電池'),dict(text='電池の最大容量',sub='設定 → バッテリー',icon='battery-medium',cue='2つ目は、電池',checkCue='3つ目は、何なのだ'),dict(text='毎日の困りごと',sub='いちばん大事',icon='circle-alert',cue='毎日の困りごと。写真',checkCue='全員、電池交換に決まって')],
 callouts=[co('見るのは 3つだけ','3つだけ','見るのは、3つだけ','gold',3.0),co('止まらない でもアプリが減る','アプリ','止まらないよ。ただ','gold',5.0),co('年数は 過去実績からの見込み','見込み','だから今日は、これまで','cyan',5.0),co('院長の14 最大容量 82%','82%','ぼくの14は、82%','gold',4.0),co('新品と比べた 電池の大きさ','新品','今日の残りじゃなくて','cyan',5.0),co('区切りは 80%','80%','そうそう。区切りは','red',5.0),co('79%でも 夜まで持てばOK','OK','しないよ。夜まで','cyan',4.5),co('困っていない → 急がない','急がない','ここがいちばん大事','gold',5.0),co('登録すると 毎週とどく','登録','ぜんぜん違ったよ','gold',4.5),co('今日の中古の値段 → 概要欄','概要欄','今日の中古の値段','cyan',5.0)]))

add('iPhone 8・X：電話は元気、困るのは銀行','8・X',photo('iPhone 8・X',i8,[
 ip('最大容量','iPhone 8だね','battery-low',badge='73%'),ip('銀行アプリ','銀行アプリ。年末から','landmark',mark='×'),ip('電話・写真','電話も写真も','phone',mark='◯'),ip('家で音楽・動画','家で音楽を','music',mark='◯')],
 [(i8,'もっと古い6s')],
 stamp=dict(text='次の／1台へ',cue='ただ、毎日持ち歩く',x=0.27,y=0.6,size=190),
 callouts=[co('電池の前に アプリ','アプリ','院長、待って','gold',3.5),co('新しいiOS もう来ない','来ない','iPhone 8とXには','red',5.0),co('6s・初代SEも 答えは同じ','同じ','発売から10年前後','gold',4.0),co('銀行ごとの日付 → 別の動画','別の動画','銀行ごとの日付','cyan',4.0),co('6s 82% → でも次の1台','次の1台','82%の6sがいる','red',5.0),co('機種の古さが 先に来る','先','すごく大事に','red',4.5)]))

add('XR・XS：電池83%でも、替えどき','XR・XS',photo('iPhone XR・XS',xr,[
 ip('最大容量','今度はXRなのだ','battery-medium',badge='83%',tone='green'),ip('今のiOS 27','XRとXSには','refresh-cw-off',mark='×'),ip('銀行アプリ','今のところはね','landmark',mark='△'),ip('売ると','きれいなXRで','hand-coins',badge='約7,000円',tone='blue'),ip('電池交換','約1.6万円。','battery-charging',badge='約1.6万円')],
 [(b13,'同じ大きさなら、13が'),(xr,'売ったら、いくらに')],
 stamp=dict(text='次の／1台へ',cue='だから、そのお金は',x=0.27,y=0.6,size=190),
 callouts=[co('80%以上でも 不合格','不合格','不合格です','red',3.0),co('新しい機能の列から 外れた','外れた','うん。新しい機能が','red',4.0),co('使えなくなる前に 選ぶ','前に','だから、急に使えなく','gold',4.5),co('中古の13 → 同じ6.1インチ','6.1インチ','同じ大きさなら、13が','cyan',5.0),co('電池代が 本体の2倍','2倍','電池のほうが、本体の','red',4.0)]))

add('11・11 Pro：秋までに、ゆっくり探す','11・11 Pro',photo('iPhone 11・11 Pro',r11,[
 ip('新しいiOS','来ているよ。でも','calendar-clock',badge='今年の秋ごろまで'),ip('売ると','11は、きれいでも','hand-coins',badge='約1.1万円',tone='blue'),ip('電池交換','XRと同じで','battery-charging',badge='約1.6万円'),ip('5G・MagSafe','5Gにつながらない','signal',mark='×'),ip('広い・夜の写真','そこは、今でも','camera',mark='◯')],
 [(v11,'なら、82%の人は'),(r11,'11で、ほかに'),(v11,'でも、カメラは2つ'),(r11,'夏休みの宿題')],
 stamp=dict(text='秋まで／に探す',cue='70%くらいまで減って',x=0.27,y=0.58,size=190),
 callouts=[co('11が3台 11 Proが2台','11 Pro','11が3台、11 Pro','gold',4.0),co('秋に外れても 止まらない','止まらない','秋に外れても、その日','cyan',4.5),co('82% → 電池代は待つ','待つ','今日あわてて替え','red',4.5),co('使い続けてもOK 秋で一区切り','秋で一区切り','ずっと使うなら、それでも','cyan',4.0),co('11 Pro → 先にAppleへ確認','Apple','11 Proは、Appleの','gold',5.0),co('次の対象 いつもは6月に分かる','6月','次のiOSの対象は','gold',5.5),co('夕方に切れる → 待たずにOK','待たず','70%くらいまで減って','cyan',4.5)]))

add('同じSEの75%、答えが逆になる理由','SEの答え合わせ',dict(type='table',heading='同じSE 同じ75%',columns=['','SE2','SE3'],large=True,center=True,rows=[
 dict(cells=['最大容量','75%','75%'],icon='battery-low',cue='2台とも、SE。電池は'),dict(cells=['中身','11と同じ','13と同じ'],good=[2],icon='cpu',cue='第2世代の中身は'),dict(cells=['新しいiOS','今年の秋','2029年秋'],good=[2],icon='calendar-check',cue='第2世代は、11と一緒で'),dict(cells=['答え','× 次の1台','△ 電池交換'],icon='stethoscope',cue='そういうこと。第3世代')],
 callouts=[co('違うのは 中身のチップ','チップ','見た目じゃ分からない','gold',4.5),co('設定 → 一般 → 情報 で確認','情報','あけないで。設定の','cyan',5.0),co('双子ではなく 2歳違い','2歳違い','双子じゃなくて','gold',3.5),co('2年の差','2年','2年も違うのだ','red',3.5),co('電池代は 同じ 1万2,000円','同じ','それが、どっちも','gold',5.0),co('SE2は 84%でも次の1台','84%','もう1人、84%','red',5.5),co('75%は続投 84%は替えどき','替えどき','75%のお兄さんは','red',5.0),co('機種が先 → %はあと','機種が先','ここが今日いちばん','gold',6.0)]))

add('SE第2世代の人の、次の1台','SE2の次は？',photo('ホームボタンが いい人へ',btn,[
 ip('ホームボタン','ホームボタンがないと','circle-dot',badge='ほしい',tone='blue'),ip('次の1台','そういう人は、中古の','smartphone',badge='中古のSE3',tone='green'),ip('相場','相場は約2.8万円','tag',badge='約2.8万円'),ip('電池85%以上','相場は約2.8万円','battery-medium',badge='半分以上',tone='green',say='電池が85%')],
 [(se3f,'そういう人は、中古の'),(se3,'相場は約2.8万円')],
 callouts=[co('第2世代の使い切り方 → 別の動画','別の動画','第2世代をどう','cyan',4.0)]))

add('12・12 mini・12 Pro：ちょうど境目','12シリーズ',photo('iPhone 12シリーズ',g12,[
 dict(text='5G',cue='12は5Gも使えるし',chips=['5G','MagSafe','有機EL']),ip('新しいiOS','新しいiOSも、これまで','calendar-check',badge='2028年秋',tone='blue'),ip('容量いっぱい','合図は3つ','hard-drive',num=1),ip('夕方に電池切れ','64GBの人に多いね','battery-low',num=2),ip('画面割れ','画面が割れている。直すと','phone-crack',num=3)],
 [(b12,'11になかったもの'),(g12,'売値と電池代が'),(b12,'運動会で、いいところ')],
 stamp=dict(text='困った／ら交換',cue='1つでも、毎日',x=0.27,y=0.6,size=190),
 callouts=[co('全員 電池交換は 半分当たり','半分当たり','今回は、半分くらい','gold',3.0),co('売値と電池代 どっちも約1.5万円','約1.5万円','売値と電池代が','red',5.5),co('画面の修理 約4.6万円','約4.6万円','画面が割れている。直すと','red',5.5),co('直す前に 次の1台と見比べる','見比べる','割れている人は、直す','cyan',4.5),co('1つでも毎日 → 替えてOK','1つでも','1つでも、毎日','cyan',4.0)]))

add('12の診察：電池100%と73%','12の診察',dict(type='table',heading='12の患者さん',columns=['困りごと','答え'],large=True,focus=True,rows=[
 dict(cells=['12 mini 100%','◯ そのまま'],say='電池は100%',icon='battery-full',cue='それは、そのまま。替える'),dict(cells=['12 mini 73%','△ 電池交換'],say='73%',icon='battery-low',cue='電池交換！！！'),dict(cells=['写真でいっぱい','◯ iCloudへ'],icon='images',cue='写真でいっぱいなら'),dict(cells=['アプリでいっぱい','× 次の1台へ'],icon='hard-drive',cue='アプリでいっぱいの')],
 callouts=[co('12 mini 電池100%','100%','じゃあ、診察するのだ','gold',4.0),co('12 mini 電池73%','73%','次も12 mini','gold',4.5),co('小さいスマホの 会費','会費','小さいスマホを使い続け','gold',4.0),co('2028年まで使うと 月千円以下','月千円以下','2028年まで使う','cyan',5.0),co('電池を替えても 64GBのまま','64GBのまま','いいところに気づいた','red',5.0),co('iCloud 50GB 月180円','月180円','写真でいっぱいなら','cyan',5.0),co('12 Pro 望遠つきで続けやすい','望遠','考え方は同じ。望遠','gold',5.0)]))

add('65台の診断結果、発表なのだ！','65台の結果',dict(type='gauges',heading='65台の診断結果',unit='台',max=65,items=[
 dict(label='◯ そのまま',value=36,cue='まず、そのままでいい',say='36台'),dict(label='△ 電池交換',value=11,cue='11台。',say='11台'),dict(label='× 次の1台へ',value=18,cue='残りの18台が',say='18台')],
 callouts=[co('36台 → 半分より多い','半分','半分より多いのだ','cyan',3.5),co('全員交換 → 誤診','誤診','院長、それを誤診','red',3.0),co('80%以上でも 次の1台へ 6台','6台','しかも18台のうち','red',5.5),co('まだ登録していない人 9割以上','9割以上','実は、見てくれて','gold',5.5),co('後半は 13から上','13から上','後半は、13から上','cyan',4.5),co('後半 13以上でも替えていい人','13以上','起きて。13から','gold',4.5),co('後半 春の新型を待つ？','春の新型','それに、春の新型','cyan',5.0)]))

add('13・13 mini・13 Pro：電池だけ替えて続投','13シリーズ',photo('iPhone 13シリーズ',b13,[
 ip('新しいiOS','2029年の秋ごろまで、届く','calendar-check',badge='2029年秋',tone='blue'),ip('13 80%','替えない！そのまま','battery-medium',mark='◯',badge='そのまま',tone='green'),ip('13 Pro 75%','隣の13 Proは','battery-low',mark='△',badge='交換'),ip('電池85%以上','お店に並んでいる','store',badge='5台に1台')],
 [(f13,'13は、2年半以上先'),(p13,'隣の13 Proは'),(b13,'それなら、電池が元気な'),(f13,'5台に4台は')],
 stamp=dict(text='続投',cue='手元の13を、大事に',x=0.28,y=0.6,size=190),
 callouts=[co('中身は SE3と同じ','SE3','機種が先なのだ','gold',4.0),co('80%で夜まで持つ → そのまま','そのまま','夜まで持つなら、まだ','cyan',5.0),co('電池交換 約1.6万円','約1.6万円','13の仲間は','gold',3.5),co('中古に買い直しても 電池は弱い','弱い','5台に4台は','red',4.0),co('買い直し 約5.1万円 → 電池 約1.6万円','約1.6万円','相場は約5.1万円','cyan',5.0)]))

add('13にないもの、本当に困る？','13にないもの',photo('13にないもの 困る？',f13,[
 ip('USB-C','USB-Cなのだ','usb',mark='×'),ip('AppleのAI','そう。あとは、文章','sparkles',mark='×'),dict(text='地図',cue='地図も動画も支払い',chips=['地図','動画','支払い']),ip('13 Pro','13 Proなら3倍','telescope',badge='3倍望遠',tone='blue'),ip('13 mini','小さいiPhoneは','smartphone',badge='最後のmini',tone='green')],
 [(b13,'替えていいのは'),(p13,'13 Proなら3倍'),(m13,'13 miniは、どう')],
 callouts=[co('ないと困る → 少ない','少ない','困る人は少ない','cyan',4.0),co('画面割れ・遠くを撮る → 替えてOK','替えてOK','替えていいのは','gold',5.0),co('13 mini → 朝100%で出かける','朝100%','小さい機種は電池','gold',5.0)]))

add('14・14 Plus・14 Pro：院長の1台','14シリーズ',photo('院長の iPhone 14',i14,[
 ip('新しいiOS','それなら、2029年','calendar-check',badge='2029年秋',tone='blue'),ip('最大容量 82%','82%で、夜まで','battery-medium',mark='◯'),ip('急に電源オフ','それは、%に関係なく','power-off',badge='点検へ'),ip('本体のふくらみ','うん。あと、本体が','triangle-alert',badge='使わず相談'),ip('電池交換','電池交換は、14から','battery-charging',badge='約1.7万円',tone='blue')],
 [(i14,'お母さんの14は'),(p14,'14 Proの人は、何か'),(i14,'大きいぶん電池')],
 stamp=dict(text='続投',cue='診断の結果、ぼくの',x=0.28,y=0.6,size=190),
 callouts=[co('院長が 患者に','患者','院長が、患者に','gold',3.0),co('機種 → 電池 → 困りごと','困りごと','じゃあ、自分で診断','cyan',4.0),co('チップは 13とほぼ同じ','ほぼ同じ','13と、ほとんど','gold',4.0),co('顔に落ちる → iPhoneは無実','無実','それは、iPhoneの','red',3.5),co('車の事故を検出 → 14から','14から','おめでとう。14には','cyan',5.0),co('14 Pro 見込みは1年長い','1年長い','14 Proは、中身が','cyan',5.0),co('14 Pro なめらか画面・常時表示','常時表示','画面もなめらかで','gold',5.0),co('14 Plus 電池長持ち → 続投','続投','大きいぶん電池','cyan',5.0)]))

add('15・15 Pro：名前は1文字、中身は別もの','15・15 Pro',dict(type='table',heading='15と15 Pro',preview=True,columns=['','15','15 Pro'],large=True,center=True,rows=[
 dict(cells=['新しいiOS','2030年秋','2031年秋'],icon='calendar-check',cue='うん。15は、2030年'),dict(cells=['USB-C','◯','◯'],icon='usb',cue='15で大きいのは'),dict(cells=['AppleのAI','×','◯'],good=[2],icon='sparkles',cue='そこに、大きな違い'),dict(cells=['3倍望遠','×','◯'],good=[2],icon='telescope',cue='3倍の望遠と、なめらか',say='3倍の望遠'),dict(cells=['なめらか画面','×','◯'],good=[2],icon='zap',cue='3倍の望遠と、なめらか',say='なめらかな画面')],
 callouts=[co('15 電池88% → そのまま','そのまま','電池は88%。困り','gold',4.0),co('パソコンと 同じケーブル','同じケーブル','パソコンも、ゲーム機','cyan',4.0),co('14まで 500回充電で80%','500回','14までは、500回','gold',5.0),co('15は 1,000回','1,000回','1,000回。','red',4.0),co('同じ年でも ここが境目','境目','使えないの。同じ年に','red',4.5),co('AIだけのために 替えない','替えない','AIのためだけに','cyan',4.0),co('長いメールを読む人 → 次で考える','次で','長いメールを毎日','gold',4.5),co('15 Plus 100% → そのまま','100%','15 Plusの人も','cyan',4.0)]))

add('16・17・Air・18 Pro：長持ちの設定だけ','16から上',photo('長持ちのコツ',e17,[
 ip('熱くしない','長持ちのコツは、3つ','thermometer',num=1),ip('充電 80%','2つ目は、充電を','battery-medium',num=2,badge='15〜'),ip('半分でしまう','使わない1台は','archive',num=3)],
 [(k17,'15から上の14台は'),(k16,'長持ちのコツは、3つ'),(k17,'2つ目は、充電を'),(air,'外で長く使う日は'),(i8,'引き出しのiPhone 8を'),(m17,'新しい機種で替えて')],
 callouts=[co('17e 292回充電 → 100%','100%','17eの人が来て','gold',5.0),co('15以降の14台 いちばん低くて88%','88%','15から上の14台は','cyan',5.0),co('充電中は 休ませる','休ませる','それ、いちばん熱く','red',4.0),co('設定 → バッテリー → 充電','充電','設定の「バッテリー」から','cyan',5.0),co('14まで → 充電の最適化','充電の最適化','15から上だけなの','gold',5.0),co('外で使う日は 100%でOK','100%','外で長く使う日は','cyan',5.0)]))

add('画面が割れた人：直すか、替えるか','画面が割れたら',dict(type='pairs',heading='直す？ 中古に替える？',preview=True,unit='円',legend=['画面の修理','中古の相場'],colors=['price','brand600'],focus=True,rows=[
 dict(label='12',a=FIX['12'],b=USED['12'],diffLabel='替える',cue='約3.6万円。'),dict(label='SE2',a=FIX['SE2'],b=USED['SE2'],diffLabel='替える',cue='修理代と中古の値段が'),dict(label='13',a=FIX['13'],b=USED['13'],diffLabel='電池で決める',cue='ここが迷うところ'),dict(label='15',a=FIX['15'],b=USED['15'],diffLabel='直す',cue='15は、中古で')],
 callouts=[co('割れた人は 診断が変わる','変わる','割れた人だけは','gold',5.0),co('12の画面 約4.6万円','約4.6万円','Appleだと、約4.6','red',3.5),co('12まで → 次の1台','次の1台','だから12までは','red',4.5),co('電池も弱い → 替える','替える','電池も弱っているなら','gold',5.0),co('14 画面＋電池 約6.3万円','約6.3万円','14も、画面と電池','gold',5.5),co('15以降 → 直す','直す','修理は、その半分','cyan',4.5),co('小さいヒビも 早めに点検','早めに','指を切ったり','red',4.5),co('AppleCare+ → 先に確認','先に確認','あと、AppleCare+','cyan',5.5),co('設定 → 一般 → AppleCareと保証','AppleCareと保証','設定の「一般」から','gold',5.0)]))

add('春の新型、待つ？待たない？','春の新型',dict(type='flow',heading='春の新型 待つ？',preview=True,q='今、毎日困っている？',keepAll=True,branches=[
 dict(label='困っている',mark='×',answer='待たない',cue='待たなくていいよ'),dict(label='困っていない',mark='◯',answer='待てる',cue='12から上で、今の1台')],
 callouts=[co('18・18e Appleは未発表','未発表','その前に、大事な','red',5.5),co('3月ごろまでに という報道','報道','新しい18と18eが','gold',5.0),co('値段も中身も 決まっていない','決まっていない','記者の人の見通し','red',5.0),co('困っている人は 3月を待たない','待たない','でも、3月に新しい','red',3.5),co('見るのは 毎日の困りごと','困りごと','見るところは、1つ','gold',4.5),co('11以下・SE2で困っている → 今','今','11から前の人と','red',5.0),co('新品の17e → 18eと見比べる','18e','とくに、新品の17e','cyan',5.5),co('新型のあとの値段 分からない','分からない','新型が出たあとの','red',5.0),co('11で困っていない → 6月まで','6月','11の人で困って','gold',5.0),co('20周年のiPhone これも報道だけ','報道だけ','それも、報道だけ','red',5.0),co('電池は 待ってくれない','待ってくれない','電池は、3年待って','red',4.0),co('今週いちばん 困ったことは？','困ったこと','迷ったら、「今週','gold',5.0)]))

NEXT=lambda a,b,c,i,**k:dict(cells=[a,b],cue=c,icon=i,**k)
add('次の1台は、困りごとで選ぶ','次の1台',dict(type='table',heading='困りごとで 選ぶ',preview=True,columns=['困りごと','次の1台'],large=True,focus=True,rows=[
 NEXT('ボタンがいい','中古のSE3','中古の、SE第3世代なのだ','circle-dot'),NEXT('安く','中古の13','正解。2台目は','piggy-bank'),NEXT('遠くを撮る','中古の15 Pro','3台目、遠くを','telescope'),NEXT('広く・近く撮る','中古の16','4台目が、中古の16','flower-2')],
 callouts=[co('新しい順ではなく 困りごとで','困りごと','新しい順じゃなくて','cyan',4.0),co('中古の13 約5.1万円','約5.1万円','約5.1万円だったのだ','gold',3.5),co('11・XRから13 2年は長く','2年','11やXRから替える','cyan',5.0),co('12から13 延びるのは1年','1年','そこは注意。12から','red',5.0),co('12の人 → もう少し上を見る','もう少し上','12の人は、もう少し','gold',4.5),co('15 Pro・16 どっちも約11万円','約11万円','相場は、どっちも','gold',4.5),co('遠く → 15 Pro 長く → 16','16','遠くを撮るなら15 Pro','cyan',5.5),co('16 電池85%以上が 約9割','約9割','16は、電池のいい','gold',5.0)]))

add('新品の17eと17、呼ばれない14と16e','17eと17',photo('新品で選ぶなら',e17,[
 ip('新品の17e','新品が、約12万円','tag',badge='124,800円'),ip('256GBから','でしょ。最初から','hard-drive',mark='◯'),ip('広い写真','弱点もあるよ','image-upscale',mark='×'),ip('SIMカード','あと、SIMカード','card-sim',mark='×',badge='eSIM',tone='blue'),ip('17 動画','画面と電池にこだわる','battery-full',badge='30時間',tone='green')],
 [(k16,'そう。集合写真を'),(e17,'あと、SIMカード'),(k17,'画面と電池にこだわる'),(i14,'14と16eが、呼ばれて'),(k16,'そう。16eは')],
 callouts=[co('中古との差 約4,000円 → 新品','新品','新品が、約12万円','gold',5.0),co('集合写真が多い → 16','16','そう。集合写真を','cyan',5.0),co('動画の時間 13は19時間','19時間','13が19時間だから','gold',4.5),co('14 中身は13 でも1万円以上高い','1万円以上高い','14は、中身が13と','red',5.0),co('14 持っている → 続投 今から → 13','続投','持っている人は続投','cyan',4.5),co('16eに 約1万円足すと 16','16','そう。16eは','gold',5.0),co('大手18店の値段 → 概要欄','概要欄','大手18店の値段を','cyan',5.0)]))

add('中古で失敗しない3つ','中古の見方',dict(type='checklist',heading='中古で見る3つ',items=[
 dict(text='電池の数字',sub='書いてある店で買う',icon='battery-medium',cue='1つ目は、電池の数字',checkCue='2つ目は、保証'),dict(text='保証の長さ',sub='初期不良だけ〜1年',icon='shield-check',cue='2つ目は、保証',checkCue='3つ目は、新品との差'),dict(text='新品との差',sub='17eは 約4,000円',icon='tag',cue='3つ目は、新品との差',checkCue='中古なら安いとは')],
 callouts=[co('安さだけで 飛びつかない','飛びつかない','院長、手を止めて','red',4.0),co('あとで電池代 約1.6万円','約1.6万円','13なら、約1.6万円','red',4.0),co('電池と保証で しぼり込み → 概要欄','概要欄','概要欄のサイトなら','cyan',5.0)]))

add('古い1台、売る？家族に渡す？','古い1台は？',dict(type='flow',heading='古い1台 どうする？',preview=True,q='機種は？',keepAll=True,branches=[
 dict(label='12以降',mark='◯',answer='家族に・売る',cue='長く使ってもらうなら',say='12から上'),dict(label='11',mark='△',answer='秋までのつなぎ',cue='長く使ってもらうなら',say='11は'),dict(label='8・X',mark='△',answer='家で使う',cue='8やXは売っても')],
 callouts=[co('売る・渡す・家で使う','渡す','売るか、家族に渡すか','gold',5.0),co('11は「秋まで」と 先に伝える','先に伝える','あげてから「秋まで」','red',4.0),co('電池の数字も 見てあげる','電池の数字','電池の数字も見て','cyan',5.0),co('ボタンに慣れた人 → SE3','SE3','ボタンに慣れている','cyan',5.0),co('売るなら 割れる前','割れる前','売るなら、画面が','red',4.0),co('1 まず バックアップ','バックアップ','順番があるの','cyan',4.0),co('先に消すと iCloudの写真も消える','消える','それは危ない','red',5.5),co('2 サインアウト → 3 消去','サインアウト','先に、iCloudから','gold',6.0)]))

add('まとめ：院長、最後の診断','まとめ',dict(type='table',heading='全機種の答え',columns=['機種','答え'],large=True,rows=[
 dict(cells=ANS[0],cue='15から上は、そのまま'),dict(cells=ANS[1],cue='80%まではそのまま'),dict(cells=ANS[2],cue='境目なのだ。毎日'),dict(cells=ANS[3],cue='8から11と、SEの')],
 stamp=dict(text='その／まま',cue='そのまま使うに、決定',x=0.83,y=0.3,size=200),
 callouts=[co('12 電池だけ弱った → 電池交換','電池交換','電池交換なのだ','cyan',3.5),co('11で困っていない → 6月まで','6月','困っていない11の','gold',4.5),co('機種が先 → %はあと','機種が先','機種が先で、%はあと','gold',4.0),co('機種と 最大容量 → コメント','コメント','今の機種と、電池の','cyan',5.5),co('65台のみなさん ありがとう','ありがとう','65台のみなさん','gold',4.5)]))

add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='IPHONE12_ID',title='iPhone 12、2027年も使う？'),dict(id='fVGbmOALHII',title='iPhone SE2、2027年も使う？')]))
json.dump(dict(date='2027-01-02',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2027-01-02 13:42 JST・18店）',
 thumbnail=dict(lines=['iPhone全機種','2027年も使う？'],badge=[dict(text='答えは'),dict(text='4つ',red=True)],footer='【2027年完全版】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
# 章の題と cue が台本と合うか・章の中で順番どおりか
s=open(f'{D}/script.md',encoding='utf8').read().split('## 声を作る前')[0]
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
    # 絵が変わらない時間（文字数から）
    hit=[any(q in l for q in cues(c['scene'])) for l in L];run=0;st=None
    for l,h in zip(L,hit):
        if h:run=0
        run+=len(l.split(': ',1)[1])
        if run>75 and not h:print('変化なし',round(run/6.45),'秒',c['title'],'…',l[:30])
