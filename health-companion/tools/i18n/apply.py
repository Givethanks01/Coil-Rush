"""Merge Hausa (ha) and Igbo (ig) into the shared JSON files. Run: python3 tools/i18n/apply.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from strings_ha_ig import S
from kb_ha_ig import LEVELS, WATCH, RED, REASONS, SYM
from strings_v4 import NEW
root = os.path.join(os.path.dirname(__file__), '..', '..', 'shared')
P = lambda f: os.path.join(root, f)
def load(f): return json.load(open(P(f), encoding='utf8'))
def dump(f, d): json.dump(d, open(P(f), 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(P(f), 'a').write('\n')

s = load('strings.json')
s['feat2_s'].update(en='English, Pidgin, Yoruba, Hausa and Igbo, typed or read aloud.',
                    pcm='English, Pidgin, Yoruba, Hausa and Igbo, type am or make e read am for you.',
                    yo='Gẹ̀ẹ́sì, Pidgin, Yorùbá, Hausa àti Igbo, kíkọ tàbí kíkà sókè.')
s['translation_note'].update(en='Pidgin, Yoruba, Hausa and Igbo translations are being reviewed by native speakers.',
                             pcm='People wey sabi Pidgin, Yoruba, Hausa and Igbo dey check the translation.',
                             yo='Àwọn tó gbọ́ èdè náà ń ṣàyẹ̀wò ìtumọ̀ Pidgin, Yorùbá, Hausa àti Igbo.')
missing = [k for k in s if k not in S and k not in NEW]
assert not missing, missing
for k, (ha, ig) in S.items(): s[k]['ha'] = ha; s[k]['ig'] = ig
dump('strings.json', s)

kb = load('triage-kb.json')
for key, ((tha, tig), (sha, sig)) in LEVELS.items():
    kb['levelText'][key]['title'].update(ha=tha, ig=tig); kb['levelText'][key]['summary'].update(ha=sha, ig=sig)
kb['watchFor']['ha'], kb['watchFor']['ig'] = WATCH
for r in kb['redFlags']: r['name']['ha'], r['name']['ig'] = RED[r['id']]
for k, v in kb['reasons'].items(): v['ha'], v['ig'] = REASONS[k]
for sy in kb['symptoms']:
    nha, nig, kha, kig, cha, cig = SYM[sy['id']]
    assert len(cha) == len(sy['care']['en']) and len(cig) == len(sy['care']['en']), sy['id']
    sy['name'].update(ha=nha, ig=nig); sy['kw'].update(ha=kha, ig=kig); sy['care'].update(ha=cha, ig=cig)
dump('triage-kb.json', kb)

REM = {
 'home-ors': ("ORS na gida idan babu fakiti", "ORS a na-eme n'ụlọ mgbe enweghị mkpọ"),
 'honey-cough': ("Zuma da ruwan ɗumi don tari", "Mmanụ aṅụ na mmiri ọkụ maka ụkwara"),
 'salt-gargle': ("Kurkure da ruwan ɗumi mai gishiri", "Iji mmiri ọkụ nwere nnu sachaa akpịrị"),
 'safe-fever': ("Rage zazzaɓi ta hanyar da ta dace", "Ibelata ahụ ọkụ n'ụzọ dị mma"),
 'burn-water': ("Ruwan sanyi mai gudu don ƙuna", "Mmiri oyi na-asọ maka ọkụ gbara"),
 'rice-sprain': ("Huta, ƙanƙara, ɗaurewa, ɗagawa", "Izu ike, ice, ike ya, bulie ya elu"),
 'keep-feeding': ("Ci gaba da ciyarwa: koko, ruwan shinkafa da abinci mai laushi", "Gaa n'ihu na-enye nri: akamu, mmiri osikapa na nri dị nro"),
 'saline-nose': ("Digon ruwan gishiri a hanci", "Ntapụ mmiri nnu n'imi"),
 'cool-compress-itch': ("Kyalle mai sanyi don ƙaiƙayi", "Akwa mmiri oyi maka ọkọ"),
 'fibre-water': ("Gwanda, wake da ruwa don maƙarƙashiya", "Okwuru bekee, agwa na mmiri maka afọ mkpọchi"),
 'handwash': ("Wanke hannu na daƙiƙa 20", "Ịsa aka sekọnd 20"),
 'net-routine': ("Al'adar gidan sauro kafin barci", "Omume ụgbụ anwụnta tupu ụra"),
 'warm-cramps': ("Kyalle mai ɗumi don murɗewar ciki", "Akwa mmiri ọkụ maka mgbu afọ"),
 'harmattan-skin': ("Man kaɗe da ruwa don lokacin hunturu", "Ude okwuma na mmiri maka oge ụgụrụ"),
 'clove-tooth': ("Kanumfari don ciwon haƙori kafin ka je wurin likitan haƙori", "Clove maka eze mgbu tupu ị gaa dọkịta eze"),
 'sleep-routine': ("Al'adar barci mai natsuwa", "Omume ụra dị jụụ"),
}
d = load('discover.json')
for r in d['remedies']: r['title']['ha'], r['title']['ig'] = REM[r['id']]
dump('discover.json', d)
print('merged: strings', len(s), 'symptoms', len(kb['symptoms']), 'remedies', len(d['remedies']))
