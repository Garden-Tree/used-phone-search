# data-query.log から「1年あたり」と「3か月待ったら1年あたりはどう変わったか」を出す。使い方: python -I calc.py data-query.log
# 期限の見込み＝同じチップが初めて出た年＋8年の秋（11・SE2 は 2027年秋。5万円の回と同じ数え方）。今＝2026年12月下旬→9月下旬まで
import sys,re
END={'A13':2027,'A14':2028,'A15':2029,'A16':2030,'A17':2031,'A18':2032,'A19':2033,'A20':2034}
rows=[]
for l in open(sys.argv[1],encoding='utf-8'):
    c=[x.strip() for x in l.split(' | ')]
    if len(c)<18 or not c[0].startswith('iPhone'): continue
    chip=re.match(r'A\d+',c[17]).group(0); now=int(c[2]); f=c[4].split('(')[0]
    y=END[chip]-2026-0.25; old=int(f) if f!='-' else None
    rows.append((now/y,c[0],c[1],now,int(c[3]),END[chip],y,int(c[11]) if old else None,float(c[12]) if old else None,old/(y+0.25) if old else None,c[13],c[14]))
print('1年あたり | 機種 | 容量 | 相場 | 在庫 | 見込み | あと年 | 10/1→今 | % | 10/1の1年あたり | 85%以上 | 新品')
for r in sorted(rows): print(' | '.join([f'{r[0]:.0f}',r[1],r[2],str(r[3]),str(r[4]),str(r[5]),f'{r[6]:.2f}',str(r[7]),str(r[8]),f'{r[9]:.0f}' if r[9] else '-',r[10],r[11]]))
print('新品17e 1年あたり',round(124800/6.75),'/ 13＋電池交換',round((50859+15600)/2.75),'/ 17e−13 値札差',124800-50859)
