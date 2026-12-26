# FirstSign: a health first-answer companion

When someone in the family feels sick, FirstSign gives a fast, safe first answer in **English, Nigerian Pidgin, Yoruba, Hausa or Igbo**. The answer is one of four levels:

| Level | Meaning | What the app offers next |
|---|---|---|
| 🟢 **Home care** | Safe to look after at home for now | Care steps, read aloud, what to watch for |
| 🔵 **See a pharmacist** | A test (e.g. malaria RDT) or the right OTC medicine today | Nearest pharmacy, referral code / QR |
| 🟠 **See a doctor today** | Needs a clinician within 24 h | Paid teleconsult, nearest clinic |
| 🔴 **Go to hospital now** | Possible emergency | One-tap emergency call, nearest hospital |

It's built for families in Nigeria, the rest of Africa and South Asia, especially **parents of young children and carers of elderly relatives**. Age and pregnancy are part of every check, so the same symptom triages differently for a 2-month-old, a pregnant woman or a grandparent.

## New in v6

**Seven new things the app can do**
- **Say what's wrong.** A big coral mic button turns speech into a pre-filled check: "my son has had a fever and cough for 2 days" picks the child, the symptoms and the days. It works where the phone or browser has speech recognition for the language. English is widely covered; Yoruba, Hausa and Igbo often are not. When it isn't available the screen says so and offers typing.
- **Count breaths.** Tap each time the chest rises for a full minute. For under-5s the number is compared with the **WHO IMCI fast-breathing cut-offs** (60 under 2 months, 50 from 2 to 11 months, 40 from 1 to 4 years). Fast breathing raises the answer to "see a doctor today", or "hospital now" for babies under 2 months. Over 5, it shows the number and doesn't judge it.
- **Vaccines.** Nigeria's routine schedule worked out from the child's birthday: what's given, due now or coming up. Birth doses past their usual window say "ask the nurse".
- **Medicines.** Courses with a tick for each dose and reminders. The dose is copied from the pack or prescription. FirstSign never sets one.
- **Health card.** Genotype, blood group, allergies, medicines and an emergency contact, with a QR code a health worker can read without internet.
- **Sickle cell safety rule.** Any fever in someone with SS or SC goes straight to "Go to hospital now".
- **A map of Nigeria** in Care, with your state lit up.

**New look.** A new logo (a pulse that draws a 1, with the first sign glowing above it), a teal and coral colour system, solid cards with glass kept for controls, a home screen that follows the person you pick, and a result gauge in place of the old ladder. **Try with a sample family**, on the welcome screen, fills the app with a clearly labelled demo family for showing it to people.

**Sources for the new clinical content**
- Schedule: [PAN immunization page](https://pan-ng.org/immunization-page/) and the [NPHCDA Immunization FHIR guide](https://build.fhir.org/ig/Nigeria-FHIR-Community/NPHCDA-ImmunizationIG/health-interventions-recommendations.html).
- Breathing cut-offs: [WHO IMCI chart booklet](https://platform.who.int/docs/default-source/mca-documents/policy-documents/operational-guidance/eri-ch-14-01-operationalguidance-2015-imnci-chart-booklet.pdf).
- Sickle cell fever: [CHOP pathway](https://www.chop.edu/clinical-pathway/sickle-cell-disease-with-fever-clinical-pathway). Hospital pathways start at 38.3 to 38.5 °C. FirstSign uses 38 °C, which is more cautious.

## Added in v2 (investor / partner build)

- **All 36 states + FCT and all 774 LGAs.** Users set their state and LGA once, and every search is scoped to it: "pharmacy in Ibadan North, Oyo State, Nigeria" or "primary health centre in Bwari, FCT". The data comes from an open dataset whose per-state counts match INEC's official 774. It's checked by `tests/data.test.mjs`, and the slips in it (e.g. "Kastina", "Sagba/Sagbama") were corrected.
- **Main public hospitals for every state:** teaching hospitals and federal medical centres (e.g. UCH Ibadan, LUTH, AKTH, UMTH, National Hospital Abuja), each one tap from a map.
- **Find a doctor by specialty:** GP, children, women's health, dentist, eye, ENT, skin, mental health, lab, PHC. Each searches the user's LGA, offers a teleconsult, and links to the **MDCN** register to verify a licence.
- **Official directories:** Nigeria Health Facility Registry (every registered facility by state/LGA), MDCN, NCDC (live outbreak reports) and NHIA (insurance).
- **Discover tab**
  - **Home remedy of the week** (16 evidence-informed remedies: home-made ORS, honey for cough, safe fever cooling, burns first aid, saline drops…). Each has steps, a "Don't" line, "Get help if", and a source.
  - **Outbreak watch for your state:** Lassa (Dec–Apr), meningitis in the north (Jan–Jun), measles, cholera and flood season, peak malaria, Harmattan and heat. States with a higher historic burden are flagged. It's labelled as seasonal guidance, with a link to NCDC for live alerts.
  - **Health fact of the day** (28 sourced facts), **medicine breakthrough of the week** (Jenner 1796 → R21 malaria vaccine), **outbreak hero of the week** (Dr Ameyo Adadevoh, Dr Chikwe Ihekweazu, Prof Oyewale Tomori, Dr Muyembe, Dr Khan…), plus full archives.
- The weekly picks are identical on web and iPhone (ISO-week rotation).

> Partner-facing note: **no real doctor profiles, phone numbers or prices are invented.** Doctor discovery uses map search, teleconsult and MDCN verification until partner doctors are onboarded. That's the slot partners fill.

## What's in this folder

```
health-companion/
├── shared/                 ← one source of truth, used by BOTH apps
│   ├── triage-kb.json      symptoms, danger signs, rules, care advice, emergency numbers (5 languages)
│   ├── strings.json        UI text (5 languages)
│   ├── nigeria-locations.json  37 states, 774 LGAs, zones, capitals, main public hospitals, specialties, directories
│   ├── discover.json       weekly remedies, facts, medicine milestones, outbreak heroes, seasonal outbreak watch
│   ├── conditions.json     Conditions tab: 24 common illnesses for women, men, kids and adults
│   ├── vaccines.json       Nigeria routine immunisation schedule
│   ├── nigeria-map.json    state outlines for the Care map
│   ├── engine.js           triage engine + free-text parser (web)
│   └── tracker.js          vaccine due dates + medicine courses (web)
├── mvp/
│   ├── firstsign-mvp.html      ← THE MVP: one self-contained file, works offline, open in any browser
│   └── src/                template + inlined icon set (Lucide, ISC licence)
├── ios/                    ← native iOS 26 app, SwiftUI + Liquid Glass
│   ├── project.yml         XcodeGen spec (bundles shared/*.json into the app)
│   ├── FirstSign/              App, Core (engine, tracker, models), Design, Views
│   └── FirstSignTests/         Swift Testing suite, mirrors the JS tests
├── tools/i18n/            Hausa + Igbo source tables; `python3 tools/i18n/apply.py` merges them into shared/*.json
├── tools/content/          conditions.py → shared/conditions.json (edit the text here, then run it)
├── tests/engine.test.mjs   50 rule and language tests for the engine (incl. Hausa/Igbo parsing and false-positive checks)
├── tests/tracker.test.mjs  52 tests: vaccine dates, medicine courses, breathing cut-offs, sickle cell rule
├── tests/app.e2e.js        40 checks of the real app in a browser
├── tests/data.test.mjs     checks 774 LGAs vs INEC counts, remedies, facts, conditions, vaccines, map, 5-language strings
├── promo/                  the 3D promo video
└── tools/build-mvp.mjs     rebuilds mvp/firstsign-mvp.html from shared/ + src/
```

## 1. The MVP (web, one file)

**Run it:** open `mvp/firstsign-mvp.html` in any phone or desktop browser. There's no install, no server and no network needed. Data stays in that browser (localStorage).

**Features**
- **Ask in your own words.** "my pikin body dey hot and e dey purge", "Ara mi gbóná, orí ń fọ́ mi" or "my son has had a fever and cough for 2 days" pre-fill the check with the symptoms, duration, temperature and probable family member.
- **Danger signs first.** WHO IMCI-style red flags are always asked before symptoms. Any red flag goes straight to "Go to hospital now". Pregnancy and newborn signs appear only when they apply.
- **20 common symptoms** with age-, duration-, severity- and temperature-aware rules.
- **Result screen:** level gauge with four arcs, *why* (every rule that fired), *what to do now*, *go to hospital at once if…*, read-aloud for low-literacy users, share/copy.
- **Conditions tab:** plain-language guides to 24 common illnesses, grouped **Women · Men · Kids · Adults**, with search. Includes H. pylori and stomach ulcer, vaginal yeast infection, menstrual cramps, UTI, bacterial vaginosis, fibroids, gonorrhoea and chlamydia, jock itch, enlarged prostate, groin hernia, erection problems, malaria, diarrhoea, pneumonia, measles, chickenpox, worms, ringworm, typhoid, high blood pressure, diabetes, hepatitis B and piles. Each guide covers what it is, common signs, what helps, when to see a doctor, when to go to hospital now, prevention, a myth-buster and its sources, with the usual first answer (home care → hospital) and a *Check symptoms now* button that opens the triage with the right symptoms. One condition is in the spotlight each day.
- **Family profiles** (age in years and months, pregnancy, long-term conditions and allergies), now under Settings › Family.
- **Symptom diary:** checks are saved automatically (with undo). You can also add notes such as temperature, medicine given or observations. There's a 14-day temperature chart and a **doctor summary** to copy or share.
- **Care:** emergency numbers for 7 countries (NG, GH, KE, ZA, IN, PK, BD), nearest hospital, clinic and pharmacy links, pharmacy referral code, teleconsult booking, and a Family plan.
- English / Pidgin / Yoruba / Hausa / Igbo switch everywhere (Hausa hooked letters ɓ ɗ ƙ ƴ and Igbo dotted vowels are normalised, so people can type with or without them), plus light/dark mode.

**Discover is one-a-day (v5).** It no longer lists all the history at once. It shows the home remedy of the week, **one** piece of health history a day (alternating a medicine breakthrough and an outbreak hero), **one** health fact a day and the seasonal outbreak watch. Tomorrow brings the next one.

**Native iPhone look (v3).** The MVP is built to look and behave like a real iOS app, not a web page:
- On a desktop it runs inside a life-size iPhone frame with a live status bar, Dynamic Island and home indicator. A side panel has demo buttons for each notification type and a dark-mode switch. On a phone it fills the screen and respects the safe areas.
- iOS system colours and type sizes, inset grouped lists with coloured icon squares, large titles that shrink into a blurred nav bar on scroll, a translucent tab bar, segmented controls, switches, steppers, a temperature slider, search fields and swipe-to-delete rows.
- Page sheets that push the screen back (drag down to close), with Cancel / Title / Done bars and slide-in sub-pages (state → LGA).
- **Dynamic Island:** short alerts (saved to diary, with Undo; area set; consult booked) and **Live Activities** with a countdown: a booked video consult and a "recheck temperature" timer. Tap the island to expand it (Cancel / Join).
- **Notification banners** in the iOS style: medicine reminders (set when you log a medicine: 4 h, 6 h, 8 h or a 10-second demo), outbreak alerts for your state and season, "your doctor is ready" and "recheck temperature". With browser permission they are also sent as system notifications when the page is in the background.

**Rebuild after editing rules or text:** `node tools/build-mvp.mjs`. **Test:** `node tests/engine.test.mjs && node tests/tracker.test.mjs && node tests/data.test.mjs`, then `node tests/app.e2e.js` for the browser checks (needs Playwright).

## 2. The iOS app (SwiftUI, iOS 26 Liquid Glass)

**Run it** (Mac with Xcode 26):
```bash
brew install xcodegen
cd health-companion/ios
xcodegen            # creates FirstSign.xcodeproj
open FirstSign.xcodeproj  # pick your team under Signing, then Run (⌘R). Tests: ⌘U
```

**Design.** The app follows Apple's iOS 26 design language:
- **Liquid Glass for controls, solid cards for content.** The tab bar, toolbars, chips and buttons use the system glass (`.glass`, `.glassProminent`, `glassEffect`). Text sits on solid cards, so it stays readable.
- Floating glass **tab bar** that minimises on scroll (`tabBarMinimizeBehavior`). Two actions ride on it on every screen (`tabViewBottomAccessory`): **Tell me what's wrong** and the **emergency number**.
- Glass toolbars with `ToolbarSpacer` groups, `Button(role: .close)`, and sheets with detents that get the system glass background.
- SF Symbols with `symbolEffect`, haptics via `sensoryFeedback` (a warning haptic on "hospital now"), Dynamic Type, VoiceOver labels.
- A Maps-style **nearby care** screen: full-bleed `Map`, glass category switcher, glass result cards with distance, Directions and Call.

**Native extras beyond the MVP:** SwiftData storage on the device, MapKit search for real nearby hospitals, clinics and pharmacies, a Swift Charts temperature chart, a **PDF doctor summary** (A4, ShareLink), a **QR referral code** for pharmacies, spoken advice with `AVSpeechSynthesizer`, speech input with the Speech framework, and local notifications for medicine doses.

> ⚠️ **Not yet built in Xcode.** This was made on Linux, where Apple's UI frameworks don't exist. What has been checked: the triage engine, tracker and content code compile with Swift 6.4 and pass all 15 tests, and every screen type-checks against a hand-written stand-in for SwiftUI. That finds wrong names, types and arguments, but not layout problems or a mistake in the stand-in itself, so expect a few small fixes on the first build.

## Safety design

1. **Deterministic rules, not a free-running chatbot, make the triage decision.** Every answer can be traced to named rules in `triage-kb.json`, and each rule is shown to the user as "Why this advice".
2. **Danger signs always win** and are asked first.
3. **The highest level wins.** Every symptom, age, pregnancy, duration, severity and temperature rule is checked, and the most cautious result is used.
4. **High-risk groups escalate:** babies under 3 months with any fever, anyone with sickle cell disease and a fever, children under 5, adults 65+ and pregnancy.
5. **No drug doses.** The app says "follow the pack dose for age", "no aspirin for children", "test for malaria before antimalarials" and "don't start leftover antibiotics".
6. **Privacy:** health data stays on the device, with no account needed. Sharing is always a user action.

An LLM layer should come **after** the medical partner signs off. It would rephrase answers and handle open questions, behind a backend with the API key (never in the app). The rules engine's level stays authoritative: the model can explain, but never downgrade.

## Before launch (honest checklist)

- [ ] **Clinical sign-off.** A medical partner must review every rule and care line in `triage-kb.json`, including the new breathing and sickle cell rules, and own its version. Run a validation study against nurse triage.
- [ ] **Check the vaccine schedule** against the current NPHCDA card. It was taken from published copies of the schedule, not from NPHCDA directly. Vitamin A and the malaria vaccine aren't in it; the app tells parents to ask.
- [ ] **Native-speaker review** of all Pidgin, Yoruba, Hausa and Igbo text. Hausa and Igbo were machine-drafted and must be reviewed by native speakers with clinical knowledge before launch (marked in-app as under review).
- [ ] **Regulation:** NAFDAC/NHIA position on software as a medical device, NDPA 2023 data protection, and the equivalents in each market. Terms and medical disclaimer reviewed by counsel.
- [ ] Confirm the **emergency numbers** with local authorities. Lagos uses 767/112; other states differ.
- [ ] Replace the demo teleconsult slots and prices with real partners (licensed doctors, MDCN verification), and add payments (Paystack/Flutterwave on web, StoreKit for subscriptions on iOS).
- [ ] Pharmacy referral backend: code lookup, partner list and fee tracking.
- [ ] Verify each state's listed hospitals (names change as FMCs become teaching hospitals) and agree on partner facilities per LGA.
- [ ] Clinician review of the Conditions guides (`tools/content/conditions.py`) and native-speaker review of their local-language names; translate the guide bodies.
- [ ] Clinician review of the Discover remedies and seasonal guidance; translate Discover bodies into Pidgin, Yoruba, Hausa and Igbo (titles already are).
- [ ] Android: the web MVP works now. For native, port `engine.js` logic and reuse the same JSON.

## Business model (as built into the UI)

- **Paid teleconsults:** the user pays per consult and FirstSign takes a commission. The "see a doctor today" result leads straight to booking, with the diary summary attached.
- **Pharmacy referrals:** a referral code / QR on "see a pharmacist" results. Partner pharmacies pay per referred customer.
- **Family plan** (sample ₦1,500/month): up to 8 profiles, 20% off teleconsults, diary sharing, reminders. The free tier covers 2 people with unlimited checks.
- **Later:** B2B for employers and HMOs, as a triage front door that reduces unnecessary hospital visits.

## Evidence behind the problem (from the brief)

WHO projects a shortage of 11.1 million health workers by 2030. Nigeria has about 3.9 doctors per 10,000 people, and 16,000 doctors left in seven years. More than 40 million people a day ask ChatGPT health questions, and 7 in 10 of those conversations happen outside clinic hours. Free general-purpose AI (ChatGPT Health, US, July 2026) is the main competitor. FirstSign's edge is **local languages, local care pathways (malaria testing, pharmacies, emergency numbers), family profiles, and the doctor-ready diary**.
