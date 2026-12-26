"""Nigeria routine childhood immunisation schedule -> shared/vaccines.json.
Cross-checked against the NPHCDA Immunization FHIR guide (v0.9.0) and the Paediatric Association of Nigeria page as quoted
in search results; both must be re-read in full by the medical partner before launch, because schedules change.
Run: python3 tools/content/vaccines.py"""
import json, os
L = ['en', 'pcm', 'yo', 'ha', 'ig']
D = {
 'tb': ('Tuberculosis (TB)', 'TB', 'Ikọ́ ẹ̀gbẹ (TB)', 'Tarin fuka (TB)', 'Ụkwara nta (TB)'),
 'polio': ('Polio', 'Polio', 'Rọparọsẹ̀ (polio)', 'Shan inna (polio)', 'Pọliọ'),
 'hepb': ('Hepatitis B', 'Hepatitis B', 'Hepatitis B', 'Ciwon hanta B', 'Hepatitis B'),
 'penta': ('Diphtheria, tetanus, whooping cough, hepatitis B, Hib', 'Diphtheria, tetanus, whooping cough, hepatitis B, Hib', 'Diphtheria, tetanus, ikọ́ líle, hepatitis B, Hib', 'Makarau, tetanus, tarin shika, hepatitis B, Hib', 'Diphtheria, tetanus, ụkwara ogologo, hepatitis B, Hib'),
 'pcv': ('Pneumonia and meningitis', 'Pneumonia and meningitis', 'Òtútù àyà àti meningitis', 'Ciwon huhu da sankarau', 'Oyi baa na meningitis'),
 'rota': ('Severe diarrhoea', 'Bad purging', 'Ìgbẹ́ gbuuru líle', 'Gudawa mai tsanani', 'Oke afọ ọsịsa'),
 'measles': ('Measles and rubella', 'Measles and rubella', 'Measles (èéyi) àti rubella', 'Ƙyanda da rubella', 'Akpata (measles) na rubella'),
 'yf': ('Yellow fever', 'Yellow fever', 'Ibà pọ́njú', 'Shawara (yellow fever)', 'Yellow fever'),
 'mena': ('Meningitis A', 'Meningitis A', 'Meningitis A', 'Sankarau A', 'Meningitis A'),
 'hpv': ('Cervical cancer', 'Cervical cancer', 'Jẹjẹrẹ ọrùn ilé ọmọ', 'Ciwon dajin bakin mahaifa', 'Kansa ọnụ akpanwa'),
}
d = lambda i, n, f, **k: dict(id=i, name=n, **{'for': f}, **k)
V = [
 dict(id='birth', days=0, doses=[d('bcg', 'BCG', 'tb'), d('opv0', 'OPV 0', 'polio', untilDays=14), d('hepb0', 'Hepatitis B, birth dose', 'hepb', untilDays=14)]),
 dict(id='w6', days=42, weeks=6, doses=[d('opv1', 'OPV 1', 'polio'), d('penta1', 'Pentavalent 1', 'penta'), d('pcv1', 'PCV 1', 'pcv'), d('rota1', 'Rotavirus 1', 'rota'), d('ipv1', 'IPV 1', 'polio')]),
 dict(id='w10', days=70, weeks=10, doses=[d('opv2', 'OPV 2', 'polio'), d('penta2', 'Pentavalent 2', 'penta'), d('pcv2', 'PCV 2', 'pcv'), d('rota2', 'Rotavirus 2', 'rota')]),
 dict(id='w14', days=98, weeks=14, doses=[d('opv3', 'OPV 3', 'polio'), d('penta3', 'Pentavalent 3', 'penta'), d('pcv3', 'PCV 3', 'pcv'), d('rota3', 'Rotavirus 3', 'rota'), d('ipv2', 'IPV 2', 'polio')]),
 dict(id='m9', months=9, doses=[d('mr1', 'Measles-rubella 1', 'measles'), d('yf', 'Yellow fever', 'yf'), d('mena', 'Meningitis A', 'mena')]),
 dict(id='m15', months=15, doses=[d('mr2', 'Measles-rubella 2', 'measles')]),
 dict(id='y9', months=108, years=9, sex='f', doses=[d('hpv', 'HPV', 'hpv')]),
]
if __name__ == '__main__':
    p = os.path.join(os.path.dirname(__file__), '..', '..', 'shared', 'vaccines.json')
    json.dump(dict(version='1.0.0', source='NPHCDA routine immunisation schedule; confirm dates with the child’s health card', diseases={k: dict(zip(L, v)) for k, v in D.items()}, visits=V), open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
    print('vaccines', sum(len(v['doses']) for v in V), 'doses in', len(V), 'visits')
