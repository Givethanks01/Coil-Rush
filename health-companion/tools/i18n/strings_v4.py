"""UI strings for the Conditions tab and the daily history card, in all 5 languages.
Run: python3 tools/i18n/strings_v4.py   (machine-drafted Pidgin/Yoruba/Hausa/Igbo: needs native-speaker review)"""
import json, os
NEW = {
 'tab_conditions': ('Conditions', 'Sickness', 'Àìsàn', 'Cututtuka', 'Ọrịa'),
 'cond_title': ('Conditions', 'Common sickness', 'Àwọn àìsàn', 'Cututtuka', 'Ọrịa'),
 'cond_sub': ('Common illnesses, explained', 'Sickness wey common, explained well', 'Àwọn àìsàn tó wọ́pọ̀, ní àlàyé', 'Cututtukan da suka fi yawa, a bayyane', 'Ọrịa ndị a na-ahụkarị, a kọwara ha'),
 'cond_today': ('Today\'s spotlight', 'Today own', 'Ti òní', 'Na yau', 'Nke taa'),
 'new_tomorrow': ('A new one every day', 'New one go show tomorrow', 'Òmíràn yóò dé lọ́la', 'Wani sabo gobe', 'Ọhụrụ ọzọ ga-abịa echi'),
 'grp_women': ('Women', 'Women', 'Obìnrin', 'Mata', 'Ụmụ nwanyị'),
 'grp_men': ('Men', 'Men', 'Ọkùnrin', 'Maza', 'Ụmụ nwoke'),
 'grp_kids': ('Kids', 'Pikin dem', 'Ọmọdé', 'Yara', 'Ụmụaka'),
 'grp_adults': ('Adults', 'Big people', 'Àgbàlagbà', 'Manya', 'Ndị okenye'),
 'c_about': ('What it is', 'Wetin e be', 'Kí ni', 'Menene shi', 'Ihe ọ bụ'),
 'c_signs': ('Common signs', 'Signs wey common', 'Àmì tó wọ́pọ̀', 'Alamomin da aka saba', 'Ihe ịrịba ama'),
 'c_care': ('What helps', 'Wetin dey help', 'Ohun tó ń ràn lọ́wọ́', 'Abin da ke taimakawa', 'Ihe na-enyere aka'),
 'c_doctor': ('See a doctor if', 'Go see doctor if', 'Lọ rí dókítà bí', 'Je wurin likita idan', 'Hụ dọkịta ma ọ bụrụ'),
 'c_know': ('Good to know', 'E good make you know', 'Ó dára láti mọ̀', 'Yana da kyau a sani', 'Ọ dị mma ịma'),
 'c_usually': ('Usual first answer', 'Wetin we dey usually talk first', 'Ìdáhùn àkọ́kọ́ tó wọ́pọ̀', 'Amsar farko da aka saba', 'Azịza mbụ a na-enyekarị'),
 'c_check': ('Check symptoms now', 'Check your symptoms now', 'Ṣàyẹ̀wò àmì àìsàn báyìí', 'Duba alamomi yanzu', 'Lelee ihe mgbaàmà ugbu a'),
 'c_search': ('Search conditions', 'Find sickness', 'Wá àìsàn', 'Nemi cuta', 'Chọọ ọrịa'),
 'c_note': ('General information, not a diagnosis. If you\'re worried, see a health worker.',
            'Na general information, no be diagnosis. If e dey worry you, see health worker.',
            'Ìmọ̀ gbogbogbò ni, kì í ṣe àyẹ̀wò àìsàn. Bí ó bá ń dà ọ́ láàmú, rí òṣìṣẹ́ ìlera.',
            'Bayani ne na gaba ɗaya, ba ganewar cuta ba. Idan kana damuwa, ga ma\'aikacin lafiya.',
            'Ozi izugbe, ọ bụghị nchọpụta ọrịa. Ọ bụrụ na ọ na-echegbu gị, hụ onye ọrụ ahụike.'),
 'c_also': ('Also affects', 'E still dey affect', 'Ó tún ń kan', 'Har ila yau yana shafar', 'Ọ na-emetụtakwa'),
 'history_day': ('Today in health history', 'Health history for today', 'Ìtàn ìlera òní', 'Tarihin lafiya na yau', 'Akụkọ ahụike taa'),
 'c_none': ('No match', 'We no see am', 'Kò sí èyí tó bá a mu', 'Ba a samu ba', 'Ahụghị ya'),
}
L = ['en', 'pcm', 'yo', 'ha', 'ig']
if __name__ == '__main__':
    p = os.path.join(os.path.dirname(__file__), '..', '..', 'shared', 'strings.json')
    s = json.load(open(p, encoding='utf8'))
    for k, v in NEW.items(): s[k] = dict(zip(L, v))
    json.dump(s, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
    print('strings', len(s))
