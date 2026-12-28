# 국가철도공단 '전체_도시철도역사정보' 엑셀에서 노선별 역 순서와 자리를 뽑아 site/metro.js를 만든다.
# 사용법: python3 -I scripts/make-metro.py 엑셀파일 site/metro.js
# 자료: 공공데이터포털 전국도시철도역사정보표준데이터(이용허락범위 제한 없음). 노선 안의 차례는 자료에 없어 아래에 적었다.
import json, math, re, sys, zipfile
from xml.etree import ElementTree as E
N = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
z = zipfile.ZipFile(sys.argv[1])
words = [''.join(t.text or '' for t in s.iter(N + 't')) for s in E.fromstring(z.read('xl/sharedStrings.xml')).iter(N + 'si')]
rows = []
for r in E.fromstring(z.read('xl/worksheets/sheet1.xml')).iter(N + 'row'):
    d = {}
    for c in r.iter(N + 'c'):
        v = c.find(N + 'v')
        if v is not None: d[re.match('[A-Z]+', c.get('r')).group()] = words[int(v.text)] if c.get('t') == 's' else v.text
    if d: rows.append(d)
STRIP = ('한국철도공사', '김포골드라인에스알에스㈜', '남양주도시공사')
def clean(r):
    n = re.sub(r'\s|\(.*?\)', '', r['B'])
    if r.get('L') in STRIP and n.endswith('역') and len(n) > 1: n = n[:-1]
    return {'서울': '서울역'}.get(n, n)
at = {}
for r in rows[1:]:
    try: at.setdefault((r['C'], clean(r)), (float(r['J']), float(r['K'])))
    except (KeyError, ValueError): pass
def nums(code, a, b):  # 역번호가 곧 차례인 노선
    out = []
    for r in rows[1:]:
        if r['C'] == code and re.sub(r'\D', '', r.get('A', '')) and a <= int(re.sub(r'\D', '', r['A'])) <= b: out.append((int(re.sub(r'\D', '', r['A'])), clean(r)))
    seen = []
    for _, n in sorted(out, key=lambda x: x[0]):
        if n not in seen: seen.append(n)
    return seen
w = str.split
ONE = w('연천 전곡 청산 소요산 동두천 보산 동두천중앙 지행 덕정 덕계 양주 녹양 가능 의정부 회룡 망월사 도봉산 도봉 방학 창동 녹천 월계 광운대 석계 신이문 외대앞 회기 청량리 제기동 신설동 동묘앞 동대문 종로5가 종로3가 종각 시청 서울역 남영 용산 노량진 대방 신길 영등포 신도림 구로')
FIVE = nums('S1105', 510, 548)
five2 = w('둔촌동 올림픽공원 방이 오금 개롱 거여 마천')
S, B, D = '수도권', '부산·김해', '대구·경북'
one = ['I4101', 'I4102', 'I1101', 'I4401']
LINES = [
 ['1i', '1호선 연천-인천', '1', S, '#0052a4', one, ONE + w('구일 개봉 오류동 온수 역곡 소사 부천 중동 송내 부개 부평 백운 동암 간석 주안 도화 제물포 도원 동인천 인천')],
 ['1s', '1호선 연천-신창', '1', S, '#0052a4', one, ONE + w('가산디지털단지 독산 금천구청 석수 관악 안양 명학 금정 군포 당정 의왕 성균관대 화서 수원 세류 병점 세마 오산대 오산 진위 송탄 서정리 평택지제 평택 성환 직산 두정 천안 봉명 쌍용 아산 탕정 배방 온양온천 신창')],
 ['2', '2호선', '2', S, '#00a84d', ['S1102'], nums('S1102', 201, 243)],
 ['2s', '2호선 성수지선', '2', S, '#00a84d', ['S1121', 'S1102'], w('성수 용답 신답 용두 신설동')],
 ['2j', '2호선 신정지선', '2', S, '#00a84d', ['S1122', 'S1102', 'S1105'], w('신도림 도림천 양천구청 신정네거리 까치산')],
 ['3', '3호선', '3', S, '#ef7c1c', ['I1103', 'I4106'], w('대화 주엽 정발산 마두 백석 대곡 화정 원당 원흥 삼송') + nums('I1103', 319, 352)],
 ['4', '4호선', '4', S, '#00a5de', ['I1104', 'I4104', 'I4103'], w('진접 오남 별내별가람') + nums('I1104', 409, 434) + w('선바위 경마공원 대공원 과천 정부과천청사 인덕원 평촌 범계 금정 산본 수리산 대야미 반월 상록수 한대앞 중앙 고잔 초지 안산 능길 정왕 오이도')],
 ['5h', '5호선 방화-하남검단산', '5', S, '#996cac', ['S1105'], FIVE + [n for n in nums('S1105', 549, 558) if n not in five2]],
 ['5m', '5호선 방화-마천', '5', S, '#996cac', ['S1105'], FIVE + five2],
 ['6', '6호선', '6', S, '#cd7c2f', ['S1106'], w('역촌 불광 독바위 연신내 구산 응암') + nums('S1106', 616, 648)],
 ['7', '7호선', '7', S, '#747f00', ['S1107'], [n for n in nums('S1107', 709, 750) if n != '총신대입구'] + nums('S1107', 3753, 3763)],
 ['8', '8호선', '8', S, '#e6186c', ['S1108', 'S4108'], w('별내 다산') + nums('S1108', 806, 827)],
 ['9', '9호선', '9', S, '#a49a7c', ['S1109'], nums('S1109', 4101, 4138)],
 ['sb', '수인분당선', '수인', S, '#e0a000', ['I4105', 'I28K1', 'I4102'], w('청량리 왕십리 서울숲 압구정로데오 강남구청 선정릉 선릉 한티 도곡 구룡 개포동 대모산입구 수서 복정 가천대 태평 모란 야탑 이매 서현 수내 정자 미금 오리 죽전 보정 구성 신갈 기흥 상갈 청명 영통 망포 매탄권선 수원시청 매교 수원 고색 오목천 어천 야목 사리 한대앞 중앙 고잔 초지 안산 능길 정왕 오이도 달월 월곶 소래포구 인천논현 호구포 남동인더스파크 원인재 연수 송도 인하대 숭의 신포 인천')],
 ['dx', '신분당선', '신분', S, '#d4003b', ['I11D1'], nums('I11D1', 4, 19)],
 ['gj', '경의중앙선', '경의', S, '#4fae88', ['I4108', 'I4102'], w('문산 파주 월롱 금촌 금릉 운정 야당 탄현 일산 풍산 백마 곡산 대곡 능곡 행신 강매 한국항공대 수색 디지털미디어시티 가좌 홍대입구 서강대 공덕 효창공원앞 용산 이촌 서빙고 한남 옥수 응봉 왕십리 청량리 회기 중랑 상봉 망우 양원 구리 도농 양정 덕소 도심 팔당 운길산 양수 신원 국수 아신 오빈 양평 원덕 용문 지평')],
 ['gc', '경춘선', '경춘', S, '#0c8e72', ['I41K2', 'I4108', 'I4102'], w('청량리 회기 중랑 상봉 망우 신내 갈매 별내 퇴계원 사릉 금곡 평내호평 천마산 마석 대성리 청평 상천 가평 굴봉산 백양리 강촌 김유정 남춘천 춘천')],
 ['ap', '공항철도', '공항', S, '#0090d2', ['I28A1'], w('서울역 공덕 홍대입구 디지털미디어시티 마곡나루 김포공항 계양 검암 청라국제도시 영종 운서 공항화물청사 인천공항1터미널 인천공항2터미널')],
 ['gg', '경강선', '경강', S, '#0054a6', ['I41K5'], w('판교 성남 이매 삼동 경기광주 초월 곤지암 신둔도예촌 이천 부발 세종대왕릉 여주')],
 ['sh', '서해선', '서해', S, '#74a30f', ['I41WS'], w('일산 풍산 백마 곡산 대곡 능곡 김포공항 원종 부천종합운동장 소사 소새울 시흥대야 신천 신현 시흥시청 시흥능곡 달미 선부 초지 시우 원시')],
 ['ui', '우이신설선', '우이', S, '#9aa83a', ['L11UI'], nums('L11UI', 110, 122)],
 ['sl', '신림선', '신림', S, '#6789ca', ['L11SL'], nums('L11SL', 401, 411)],
 ['gp', '김포골드라인', '김포', S, '#a17800', ['L41G1'], nums('L41G1', 100, 109)],
 ['uj', '의정부경전철', '의정', S, '#e08f00', ['L41U1'], nums('L41U1', 110, 125)],
 ['yi', '용인에버라인', '용인', S, '#509f22', ['L41E1'], nums('L41E1', 110, 124)],
 ['i1', '인천 1호선', '1', S, '#5f93c9', ['S2801'], nums('S2801', 3107, 3139)],
 ['i2', '인천 2호선', '2', S, '#ed8b00', ['S2802'], nums('S2802', 3201, 3227)],
 ['b1', '부산 1호선', '1', B, '#f06a00', ['S2601'], nums('S2601', 95, 134)],
 ['b2', '부산 2호선', '2', B, '#5da81f', ['S2602'], nums('S2602', 201, 243)],
 ['b3', '부산 3호선', '3', B, '#bb8c00', ['S2603'], nums('S2603', 301, 317)],
 ['b4', '부산 4호선', '4', B, '#217dcb', ['L2604'], nums('L2604', 401, 414)],
 ['bg', '부산김해경전철', '김해', B, '#8652a1', ['L48B1'], nums('L48B1', 1, 21)],
 ['bd', '동해선', '동해', B, '#0054a6', ['I26K6'], w('부전 거제해맞이 거제 교대 동래 안락 부산원동') + [n for n in nums('I26K6', 8007, 8023) if n != '부산원동']],  # 자료의 번호는 일광 뒤지만 실제 자리는 안락과 재송 사이다
 ['d1', '대구 1호선', '1', D, '#d93f5c', ['S2701'], nums('S2701', 115, 149)],
 ['d2', '대구 2호선', '2', D, '#00997a', ['S2702'], nums('S2702', 216, 244)],
 ['d3', '대구 3호선', '3', D, '#e59a00', ['S2703'], nums('S2703', 312, 341)],
 ['dg', '대경선', '대경', D, '#0054a6', ['I27K7'], nums('I27K7', 7001, 7008)],
 ['g1', '광주 1호선', '1', '광주·대전', '#009088', ['S2901'], nums('S2901', 100, 119)],
 ['j1', '대전 1호선', '1', '광주·대전', '#007448', ['S3001'], nums('S3001', 101, 122)],
]
km = lambda a, b: math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(a[0])))
out, bad = [], 0
for id, name, mark, city, color, codes, names in LINES:
    pts = []
    for n in names:
        p = next((at[c, n] for c in codes if (c, n) in at), None)
        if not p: print('자리 없음', name, n); bad += 1; p = (0, 0)
        pts.append(p)
    legs = [km(a, b) for a, b in zip(pts, pts[1:])]; mid = sorted(legs)[len(legs) // 2]
    turns = [f'{names[i]}-{names[i+1]} {x:.1f}km' for i, x in enumerate(legs) if x > max(4 * mid, 4) or x < .25]
    # 앞뒤를 바꾸면 더 짧아지는 역은 차례가 틀렸을 수 있다
    for i in range(1, len(pts) - 2):
        if km(pts[i-1], pts[i+1]) + km(pts[i], pts[i+2]) + .6 < km(pts[i-1], pts[i]) + km(pts[i+1], pts[i+2]): turns.append(f'차례? {names[i]}/{names[i+1]}')
    if len(set(names)) != len(names): turns.append('겹친 이름')
    print(f'{name:14} {len(names):3}역 {names[0]}~{names[-1]}', '|', ', '.join(turns))
    out.append(dict(id=id, name=name, mark=mark, city=city, color=color, loop=id == '2', stops=[[n, round(p[0], 4), round(p[1], 4)] for n, p in zip(names, pts)]))
if bad: sys.exit('자리를 못 찾은 역이 있다')
js = ',\n'.join('  ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out)
open(sys.argv[2], 'w').write('// make-metro.py가 만든다. 직접 고치지 않는다. 자료: 국가철도공단 전국도시철도역사정보표준데이터(2026-06-30 기준, 이용허락범위 제한 없음)\n(root => {\n  const METRO = [\n' + js + '\n  ];\n  if (typeof module !== \'undefined\') module.exports = METRO; else root.METRO = METRO;\n})(typeof self !== \'undefined\' ? self : this);\n')
