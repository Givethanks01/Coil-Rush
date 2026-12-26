"""UI strings for voice, breath counter, vaccines, medicine courses and the health card, in all 5 languages.
Also adds the sickle-cell and fast-breathing reasons to the knowledge base.
Run: python3 tools/i18n/strings_v6.py   (machine-drafted Pidgin/Yoruba/Hausa/Igbo: needs native-speaker review)"""
import json, os
NEW = {
 # voice
 'vc_title': ('Tell me what’s wrong', 'Tell me wetin dey happen', 'Sọ ohun tó ń ṣẹlẹ̀ fún mi', 'Me ke damunka?', 'Gwa m ihe na-eme'),
 'vc_speak': ('Speak', 'Talk', 'Sọ̀rọ̀', 'Yi magana', 'Kwuo okwu'),
 'vc_tap': ('Tap the circle and speak', 'Tap the circle, then talk', 'Tẹ àyíká náà kí o sì sọ̀rọ̀', 'Taɓa da’irar ka yi magana', 'Metụ okirikiri ahụ ma kwuo okwu'),
 'vc_listening': ('Listening…', 'I dey hear you…', 'Mò ń gbọ́…', 'Ina sauraro…', 'Ana m ege ntị…'),
 'vc_off': ('Voice isn’t available here. Type it, or tap an example.', 'Voice no dey work here. Type am, or tap example.', 'Ohùn kò ṣiṣẹ́ níbí. Tẹ̀ ẹ́, tàbí yan àpẹẹrẹ kan.', 'Murya ba ta aiki a nan. Rubuta, ko ka taɓa misali.', 'Olu anaghị arụ ọrụ ebe a. Dee ya, ma ọ bụ metụ ihe atụ.'),
 'vc_type': ('Type instead', 'Type am instead', 'Tẹ̀ ẹ́ dípò', 'Rubuta maimakon haka', 'Dee ya kama'),
 'vc_try': ('Try saying', 'You fit talk like this', 'Gbìyànjú láti sọ', 'Gwada cewa', 'Nwaa ikwu'),
 'vc_priv': ('Your phone’s own service turns speech into text. FirstSign keeps no recording.', 'Your phone service dey change your voice to text. FirstSign no dey keep the recording.', 'Iṣẹ́ fóònù rẹ ló ń sọ ohùn di ọ̀rọ̀. FirstSign kì í tọ́jú ohùn náà.', 'Sabis ɗin wayarka ne ke mayar da murya rubutu. FirstSign ba ya adana muryar.', 'Ọrụ ekwentị gị na-agbanwe olu ka ọ bụrụ ederede. FirstSign anaghị edebe olu ahụ.'),
 # home
 'hm_today': ('Today', 'Today', 'Òní', 'Yau', 'Taa'),
 'hm_clear': ('Nothing due today', 'Nothing dey to do today', 'Kò sí ohun tó yẹ lónìí', 'Babu abin da ya rage yau', 'Ọ dịghị ihe fọdụrụ taa'),
 'hm_tools': ('Health tools', 'Health tools', 'Irinṣẹ́ ìlera', 'Kayan aikin lafiya', 'Ngwá ọrụ ahụike'),
 'hm_last': ('Last check', 'Last check', 'Àyẹ̀wò tó kẹ́yìn', 'Duban ƙarshe', 'Nlele ikpeazụ'),
 # breath counter
 'br_title': ('Count breaths', 'Count breath', 'Ka ìmí', 'Ƙirga numfashi', 'Gụọ iku ume'),
 'br_sub': ('Fast breathing in a small child can mean pneumonia.', 'If small pikin dey breathe fast, e fit be pneumonia.', 'Mímí kíákíá lára ọmọ kékeré lè jẹ́ àmì òtútù àyà.', 'Saurin numfashi a ƙaramin yaro na iya nufin ciwon huhu.', 'Iku ume ọsọ ọsọ na nwatakịrị nwere ike ịbụ oyi baa.'),
 'br_how': ('Child calm, shirt lifted. Tap each time the chest rises, for one full minute.', 'Make pikin calm, raise the cloth. Tap anytime the chest go up, for one full minute.', 'Kí ọmọ fara balẹ̀, gbé aṣọ sókè. Tẹ̀ ẹ́ nígbàkúùgbà tí àyà bá gbé sókè, fún ìṣẹ́jú kan gbáko.', 'Yaro ya natsu, a ɗaga riga. Taɓa duk lokacin da ƙirji ya tashi, tsawon minti ɗaya cikakke.', 'Ka nwata nọrọ jụụ, welie uwe. Metụ oge ọ bụla obi buliri elu, otu nkeji zuru ezu.'),
 'br_tap': ('Tap each breath', 'Tap every breath', 'Tẹ ìmí kọ̀ọ̀kan', 'Taɓa kowane numfashi', 'Metụ iku ume ọ bụla'),
 'br_start': ('Start', 'Start', 'Bẹ̀rẹ̀', 'Fara', 'Malite'),
 'br_rate': ('breaths a minute', 'breath for one minute', 'ìmí ní ìṣẹ́jú kan', 'numfashi a minti', 'iku ume n’otu nkeji'),
 'br_fast': ('Fast for this age', 'E too fast for this age', 'Ó yára jù fún ọjọ́ orí yìí', 'Ya yi sauri ga wannan shekaru', 'Ọ dị ọsọ karịa maka afọ a'),
 'br_ok': ('Not fast for this age', 'E no fast for this age', 'Kò yára jù fún ọjọ́ orí yìí', 'Bai yi sauri ga wannan shekaru ba', 'Ọ dịghị ọsọ maka afọ a'),
 'br_none': ('The cut-offs here are for children under 5. Tell a health worker this number.', 'The numbers for here na for pikin under 5. Tell health worker this number.', 'Ìwọ̀n tó wà níbí jẹ́ fún ọmọ tí kò tó ọdún márùn-ún. Sọ nọ́ńbà yìí fún òṣìṣẹ́ ìlera.', 'Ma’aunin nan na yara ’yan ƙasa da shekara 5 ne. Gaya wa ma’aikacin lafiya wannan lamba.', 'Ọnụọgụ ndị a bụ maka ụmụaka na-erubeghị afọ 5. Gwa onye ọrụ ahụike nọmba a.'),
 'br_limit': ('Fast from', 'E fast from', 'Ó yára láti', 'Sauri daga', 'Ọsọ site na'),
 'br_again': ('Count again', 'Count again', 'Tún kà', 'Sake ƙirga', 'Gụọ ọzọ'),
 'br_use': ('Add to a check', 'Put am for check', 'Fi kún àyẹ̀wò', 'Saka a cikin dubawa', 'Tinye na nlele'),
 # vaccines
 'vx_title': ('Vaccines', 'Vaccine', 'Àjẹsára', 'Rigakafi', 'Ọgwụ mgbochi'),
 'vx_sub': ('Nigeria routine schedule', 'Nigeria vaccine timetable', 'Ètò àjẹsára Nàìjíríà', 'Jadawalin rigakafi na Najeriya', 'Usoro ọgwụ mgbochi Naịjirịa'),
 'vx_given': ('Given', 'Don take', 'A ti fún un', 'An yi', 'Enyela'),
 'vx_due': ('Due now', 'E don reach', 'Ó tó àkókò', 'Lokaci ya yi', 'Oge eruola'),
 'vx_next': ('Coming up', 'E dey come', 'Tó ń bọ̀', 'Mai zuwa', 'Na-abịa'),
 'vx_ask': ('Ask the nurse', 'Ask nurse', 'Béèrè lọ́wọ́ nọ́ọ̀sì', 'Tambayi ma’aikaciyar jinya', 'Jụọ nọọsụ'),
 'vx_girls': ('Girls', 'Girls', 'Ọmọbìnrin', '’Yan mata', 'Ụmụ agbọghọ'),
 'vx_birth': ('At birth', 'When dem born am', 'Nígbà ìbí', 'Lokacin haihuwa', 'Mgbe a mụrụ ya'),
 'vx_weeks': ('weeks', 'weeks', 'ọ̀sẹ̀', 'makonni', 'izu'),
 'vx_dob': ('Date of birth', 'Birthday', 'Ọjọ́ ìbí', 'Ranar haihuwa', 'Ụbọchị ọmụmụ'),
 'vx_need': ('Add a date of birth to see when each vaccine is due.', 'Put birthday make you see when each vaccine go reach.', 'Fi ọjọ́ ìbí kún un láti rí ìgbà tí àjẹsára kọ̀ọ̀kan yẹ.', 'Saka ranar haihuwa don ganin lokacin kowane rigakafi.', 'Tinye ụbọchị ọmụmụ ka ị hụ mgbe ọgwụ mgbochi ọ bụla ruru.'),
 'vx_note': ('Your child’s health card comes first. Routine vaccines are free at government health centres. Ask there about vitamin A drops and the malaria vaccine.', 'Follow your pikin health card first. Routine vaccine na free for government health centre. Ask dem about vitamin A and malaria vaccine.', 'Káàdì ìlera ọmọ rẹ ló ṣáájú. Àjẹsára jẹ́ ọ̀fẹ́ ní ilé ìlera ìjọba. Béèrè níbẹ̀ nípa vitamin A àti àjẹsára ibà.', 'Katin lafiyar yaronka shi ne farko. Rigakafi kyauta ne a cibiyoyin lafiya na gwamnati. Tambayi game da bitamin A da rigakafin maleriya.', 'Kaadị ahụike nwa gị bu ụzọ. Ọgwụ mgbochi bụ n’efu n’ụlọ ọrụ ahụike gọọmentị. Jụọ ebe ahụ maka vitamin A na ọgwụ mgbochi ịba.'),
 'vx_late': ('Missed one? Go to the nearest health centre and ask what can still be given.', 'You miss one? Go nearest health centre, ask which one dem fit still give.', 'Ṣé o pàdánù ọ̀kan? Lọ sí ilé ìlera tó súnmọ́ kí o béèrè èyí tí wọ́n ṣì lè fún un.', 'Ka rasa ɗaya? Je cibiyar lafiya mafi kusa ka tambayi wanda za a iya bayarwa har yanzu.', 'Ị tụfuru otu? Gaa n’ụlọ ọrụ ahụike kacha nso jụọ nke a ka nwere ike inye.'),
 # medicines
 'md_title': ('Medicines', 'Medicine', 'Òògùn', 'Magunguna', 'Ọgwụ'),
 'md_add': ('Add medicine', 'Add medicine', 'Fi òògùn kún un', 'Ƙara magani', 'Tinye ọgwụ'),
 'md_name': ('Medicine name', 'Medicine name', 'Orúkọ òògùn', 'Sunan magani', 'Aha ọgwụ'),
 'md_dose': ('Dose on the pack or prescription', 'Dose wey dey the pack or wey doctor write', 'Ìwọ̀n tó wà lórí páálí tàbí ìwé dókítà', 'Adadin da ke kan kwali ko takardar likita', 'Ọnụọgụ dị na igbe ma ọ bụ nke dọkịta dere'),
 'md_times': ('Times a day', 'How many times for one day', 'Ìgbà mélòó lójúmọ́', 'Sau nawa a rana', 'Ugboro ole n’ụbọchị'),
 'md_days': ('Days', 'Days', 'Ọjọ́', 'Kwanaki', 'Ụbọchị'),
 'md_day': ('Day', 'Day', 'Ọjọ́', 'Rana', 'Ụbọchị'),
 'md_doses': ('doses', 'doses', 'ìlò', 'sha', 'ọnụọgụ'),
 'md_taken': ('Taken', 'Don take', 'Ti lò ó', 'An sha', 'Aṅụọla'),
 'md_none': ('No medicine being tracked', 'No medicine dey here', 'Kò sí òògùn níbí', 'Babu maganin da ake bi', 'Enweghị ọgwụ a na-eso'),
 'md_rule': ('FirstSign never sets a dose. Use the one your pharmacist or doctor gave. Finish antibiotics and malaria medicine, even when they feel better.', 'FirstSign no dey give dose. Use the one wey pharmacist or doctor give you. Finish antibiotic and malaria medicine, even if body don better.', 'FirstSign kì í yan ìwọ̀n òògùn. Lo èyí tí apòògùn tàbí dókítà fún ọ. Lo òògùn kòkòrò àti ti ibà tán, bí ara bá tilẹ̀ ti yá.', 'FirstSign ba ya ƙayyade adadin magani. Yi amfani da na likita ko mai magani. Kammala maganin ƙwayoyin cuta da na maleriya, ko da an ji sauƙi.', 'FirstSign anaghị ekpebi ọnụọgụ ọgwụ. Jiri nke ọkà ọgwụ ma ọ bụ dọkịta nyere. Ṅụchaa ọgwụ nje na nke ịba, ọ bụrụgodị na ahụ dị mma.'),
 'md_left': ('left', 'remain', 'ló kù', 'ya rage', 'fọdụrụ'),
 'md_complete': ('Course finished', 'Medicine don finish', 'Òògùn ti parí', 'An gama magani', 'Ọgwụ agwụla'),
 # health card
 'hc_title': ('Health card', 'Health card', 'Káàdì ìlera', 'Katin lafiya', 'Kaadị ahụike'),
 'hc_blood': ('Blood group', 'Blood group', 'Irú ẹ̀jẹ̀', 'Rukunin jini', 'Otu ọbara'),
 'hc_geno': ('Genotype', 'Genotype', 'Genotype', 'Genotype', 'Genotype'),
 'hc_allergy': ('Allergies', 'Wetin body no dey like', 'Ẹ̀hun', 'Rashin jituwa (allergy)', 'Ihe ahụ na-ajụ'),
 'hc_contact': ('Emergency contact', 'Who to call for emergency', 'Ẹni tí a ó pè ní pàjáwìrì', 'Wanda za a kira a gaggawa', 'Onye a ga-akpọ na mberede'),
 'hc_unset': ('Not set', 'Never put', 'Kò tíì sí', 'Ba a saka ba', 'Etinyebeghị'),
 'hc_scan': ('A health worker can scan this to read the card. Works without internet.', 'Health worker fit scan am read the card. E dey work without internet.', 'Òṣìṣẹ́ ìlera lè ya èyí láti ka káàdì náà. Ó ń ṣiṣẹ́ láìsí íńtánẹ́ẹ̀tì.', 'Ma’aikacin lafiya zai iya duba wannan don karanta katin. Yana aiki ba tare da intanet ba.', 'Onye ọrụ ahụike nwere ike ịnyocha nke a iji gụọ kaadị ahụ. Ọ na-arụ ọrụ na-enweghị ịntanetị.'),
 'hc_edit': ('Edit', 'Change am', 'Ṣàtúnṣe', 'Gyara', 'Dezie'),
 'hc_scd': ('Sickle cell disease: any fever needs hospital care the same day.', 'Sickle cell: any fever mean say make una go hospital same day.', 'Àìsàn sickle cell: ibà èyíkéyìí nílò ilé ìwòsàn lọ́jọ́ náà.', 'Ciwon sikila: kowane zazzaɓi na buƙatar asibiti a ranar.', 'Ọrịa sickle cell: ahụ ọkụ ọ bụla chọrọ ụlọ ọgwụ n’otu ụbọchị ahụ.'),
 'sx': ('Sex', 'Man or woman', 'Akọ tàbí abo', 'Jinsi', 'Nwoke ma ọ bụ nwanyị'),
 'sx_f': ('Female', 'Woman', 'Obìnrin', 'Mace', 'Nwanyị'),
 'sx_m': ('Male', 'Man', 'Ọkùnrin', 'Namiji', 'Nwoke'),
 'sm_try': ('Try with a sample family', 'Try am with sample family', 'Gbìyànjú pẹ̀lú ẹbí àpẹẹrẹ', 'Gwada da iyalin misali', 'Jiri ezinụlọ ihe atụ nwalee'),
 'sm_tag': ('Sample family. Not real people.', 'Sample family. No be real people.', 'Ẹbí àpẹẹrẹ. Kì í ṣe ènìyàn gidi.', 'Iyalin misali. Ba mutanen gaske ba ne.', 'Ezinụlọ ihe atụ. Ọ bụghị ezigbo mmadụ.'),
 'sm_clear': ('Start fresh', 'Start fresh', 'Bẹ̀rẹ̀ tuntun', 'Fara sabo', 'Malite ọhụrụ'),
 'br_60': ('A 60-second count', 'Count for 60 seconds', 'Kíkà ìṣẹ́jú-àáyá 60', 'Ƙirga na daƙiƙa 60', 'Ọgụgụ sekọnd 60'),
 'ch_fever': ('fever', 'fever', 'ibà', 'zazzaɓi', 'ahụ ọkụ'),
 'c_for': ('For', 'For', 'Fún', 'Don', 'Maka'),
 'conditions': ('Long-term conditions', 'Sickness wey don tey', 'Àìsàn ọlọ́jọ́ pípẹ́', 'Cututtuka na dogon lokaci', 'Ọrịa ogologo oge'),
 'undo': ('Undo', 'Undo', 'Dá a padà', 'Soke', 'Mebie'),
 'tap_confirm': ('Tap again to confirm', 'Tap again if you sure', 'Tẹ̀ ẹ́ lẹ́ẹ̀kan sí i láti jẹ́rìí', 'Sake taɓawa don tabbatarwa', 'Metụ ọzọ iji kwado'),
 'now_word': ('now', 'now', 'báyìí', 'yanzu', 'ugbu a'),
 'all_word': ('All', 'All', 'Gbogbo', 'Duka', 'Ha niile'),
}
REASONS = {
 'r_scd_fever': ('Fever with sickle cell disease can become serious within hours. Go to hospital today.', 'Fever plus sickle cell fit turn serious within hours. Go hospital today.', 'Ibà pẹ̀lú àìsàn sickle cell lè le gan-an láàárín wákàtí díẹ̀. Lọ sí ilé ìwòsàn lónìí.', 'Zazzaɓi tare da ciwon sikila na iya yin tsanani cikin sa’o’i. Je asibiti yau.', 'Ahụ ọkụ na ọrịa sickle cell nwere ike ịka njọ n’ime awa ole na ole. Gaa ụlọ ọgwụ taa.'),
 'r_fast_breathing': ('The breath count is fast for this age. It can be a sign of pneumonia.', 'The breath count too fast for this age. E fit be sign of pneumonia.', 'Ìmí tí a kà yára jù fún ọjọ́ orí yìí. Ó lè jẹ́ àmì òtútù àyà.', 'Numfashin da aka ƙirga ya yi sauri ga wannan shekaru. Yana iya zama alamar ciwon huhu.', 'Iku ume a gụrụ dị ọsọ maka afọ a. Ọ nwere ike ịbụ ihe ịrịba ama nke oyi baa.'),
}
# WHO IMCI fast-breathing cut-offs (breaths a minute, full 60-second count, calm child).
BREATHING = [{'maxAgeM': 1, 'min': 60}, {'maxAgeM': 11, 'min': 50}, {'maxAgeM': 59, 'min': 40}]
RULES = [
 {'if': {'scd': True, 'with': 'fever'}, 'level': 3, 'why': 'r_scd_fever'},
 {'if': {'scd': True, 'minTemp': 38}, 'level': 3, 'why': 'r_scd_fever'},
 {'if': {'fastBreathing': True}, 'level': 2, 'why': 'r_fast_breathing'},
 {'if': {'fastBreathing': True, 'maxAgeM': 1}, 'level': 3, 'why': 'r_fast_breathing'},
]
L = ['en', 'pcm', 'yo', 'ha', 'ig']
if __name__ == '__main__':
    base = os.path.join(os.path.dirname(__file__), '..', '..', 'shared')
    p = os.path.join(base, 'strings.json'); s = json.load(open(p, encoding='utf8'))
    for k, v in NEW.items(): assert len(v) == 5, k; s[k] = dict(zip(L, v))
    json.dump(s, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
    p = os.path.join(base, 'triage-kb.json'); kb = json.load(open(p, encoding='utf8'))
    for k, v in REASONS.items(): kb['reasons'][k] = dict(zip(L, v))
    kb['version'] = '1.1.0'
    kb['note'] = kb['note'].replace('Yoruba and Pidgin text needs', 'Pidgin, Yoruba, Hausa and Igbo text needs')
    kb['breathing'] = BREATHING
    kb['globalRules'] = [r for r in kb['globalRules'] if r['why'] not in REASONS] + RULES
    json.dump(kb, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
    print('strings', len(s), 'global rules', len(kb['globalRules']))
