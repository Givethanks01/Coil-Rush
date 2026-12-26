import Foundation
import Observation
import AVFoundation

enum Plan: String, Sendable { case free, family
    var personLimit: Int { self == .family ? 8 : 2 }
    var teleconsultDiscount: Double { self == .family ? 0.8 : 1.0 }
}

/// App-wide state: the knowledge base, language, country and plan. Health records live in SwiftData.
@MainActor
@Observable
final class AppModel {
    let kb: KnowledgeBase
    let strings: [String: Localized]
    let locations: NigeriaLocations
    let discover: DiscoverContent
    let conditions: ConditionsContent
    let vaccines: VaccineSchedule
    private let defaults = UserDefaults.standard
    private let speech = AVSpeechSynthesizer()

    var lang: Lang { didSet { defaults.set(lang.rawValue, forKey: "lang") } }
    var countryCode: String { didSet { defaults.set(countryCode, forKey: "country") } }
    var plan: Plan { didSet { defaults.set(plan.rawValue, forKey: "plan") } }
    var consented: Bool { didSet { defaults.set(consented, forKey: "consented") } }
    var activePersonID: UUID?
    /// The user's state and LGA (Nigeria). Empty LGA means "whole state".
    var stateName: String { didSet { defaults.set(stateName, forKey: "state") } }
    var lga: String { didSet { defaults.set(lga, forKey: "lga") } }

    init(bundle: Bundle = .main) {
        kb = KnowledgeBase.load(from: bundle)
        strings = UIStrings.load(from: bundle)
        locations = NigeriaLocations.load(from: bundle)
        discover = DiscoverContent.load(from: bundle)
        conditions = ConditionsContent.load(from: bundle)
        vaccines = VaccineSchedule.load(from: bundle)
        stateName = defaults.string(forKey: "state") ?? ""
        lga = defaults.string(forKey: "lga") ?? ""
        lang = Lang(rawValue: defaults.string(forKey: "lang") ?? "") ?? .en
        countryCode = defaults.string(forKey: "country") ?? (Locale.current.region?.identifier ?? "NG")
        plan = Plan(rawValue: defaults.string(forKey: "plan") ?? "") ?? .free
        consented = defaults.bool(forKey: "consented")
    }

    // MARK: Localisation
    func t(_ key: String) -> String { strings[key]?[lang.rawValue] ?? strings[key]?["en"] ?? key }
    func L(_ value: Localized) -> String { value[lang.rawValue] ?? value["en"] ?? "" }
    func L(_ value: LocalizedList) -> [String] { value[lang.rawValue] ?? value["en"] ?? [] }

    var country: CountryNumbers { kb.country(countryCode) }

    // MARK: Area (state + LGA)
    var inNigeria: Bool { countryCode == "NG" }
    var currentState: NigeriaLocations.State? { inNigeria ? locations.state(stateName) : nil }
    var hasArea: Bool { currentState != nil }
    /// "Ibadan North, Oyo State" or "Oyo State".
    var areaText: String {
        guard let s = currentState else { return "" }
        return lga.isEmpty ? s.label : "\(lga), \(s.label)"
    }
    /// A search phrase scoped to the user's area, e.g. "pharmacy in Ibadan North, Oyo State, Nigeria".
    func scopedQuery(_ what: String) -> String { hasArea ? "\(what) in \(areaText), Nigeria" : what }
    func setArea(state: String, lga: String) { stateName = state; self.lga = lga }
    func levelTitle(_ level: Int) -> String { L(kb.levelText[kb.level(level).key]?.title ?? [:]) }
    func levelSummary(_ level: Int) -> String { L(kb.levelText[kb.level(level).key]?.summary ?? [:]) }
    func displayName(_ p: Person?) -> String {
        guard let p else { return t("me") }
        return p.name.isEmpty ? t("me") : p.name
    }
    func ageText(_ months: Int) -> String {
        months < 24 ? "\(months) \(t("months"))" : "\(months / 12) \(t("years"))"
    }

    // MARK: Triage
    func evaluate(person: Person?, draft: CheckDraft) -> TriageResult {
        TriageEngine.evaluate(kb, TriageInput(
            ageMonths: person?.ageNow ?? 360, pregnant: person?.pregnant ?? false,
            redFlags: draft.flags, symptoms: draft.symptoms, days: draft.days,
            severity: draft.severity, temperature: draft.temperature,
            scd: person?.hasSCD ?? false, breaths: draft.breaths))
    }

    /// The youngest person first: they are the ones a breath count is for.
    func breathing(_ p: Person?, _ rate: Int?) -> (cutoff: Int?, fast: Bool) {
        TriageEngine.breathing(kb, ageMonths: p?.ageNow ?? 360, rate: rate)
    }

    func vaccinePlan(_ p: Person) -> [Tracker.PlannedVisit] {
        guard let b = p.birthDate else { return [] }
        return Tracker.vaccinePlan(vaccines, birth: b, given: p.vaccines, sex: p.sex)
    }

    /// Free text (typed or spoken) becomes a pre-filled check for the right person.
    func draft(from text: String, people: [Person]) -> CheckDraft {
        let parsed = TriageEngine.parse(kb, text)
        let active = people.first { $0.id == activePersonID }
        var pid = activePersonID
        if parsed.hint == .child, active?.isChild != true, let c = people.first(where: \.isChild) { pid = c.id }
        if parsed.hint == .elder, (active?.ageNow ?? 0) < 600, let e = people.first(where: { $0.ageNow >= 600 }) { pid = e.id }
        var d = CheckDraft(personID: pid, symptoms: parsed.symptoms)
        d.days = parsed.days.map(TriageEngine.bucketDays) ?? 0
        d.temperature = parsed.temperature
        d.note = String(text.prefix(400))
        return d
    }

    /// What a health worker reads after scanning the card. Plain text, so it works offline in any scanner.
    func cardText(_ p: Person) -> String {
        func v(_ s: String) -> String { s.isEmpty ? "not set" : s }
        var out = ["FirstSign health card", "Name: \(displayName(p))"]
        if let b = p.birthDate { out.append("Born: \(Tracker.iso(b))") } else { out.append("Age: \(p.ageNow / 12) years") }
        if !p.sex.isEmpty { out.append("Sex: \(p.sex == "f" ? "Female" : "Male")") }
        if p.pregnant { out.append("Pregnant: yes") }
        out += ["Genotype: \(v(p.genotype))", "Blood group: \(v(p.bloodGroup))", "Allergies: \(v(p.allergies))"]
        if !p.conditions.isEmpty { out.append("Conditions: \(p.conditions)") }
        let meds = p.medicines.filter { !$0.state.over && !$0.state.complete }
        if !meds.isEmpty { out.append("Medicines: " + meds.map { "\($0.name) (\($0.dose))" }.joined(separator: "; ")) }
        if !p.contact.isEmpty { out.append("Emergency contact: \(p.contact)") }
        return (out + ["Entered by the owner, not verified."]).joined(separator: "\n")
    }

    func careSteps(for symptoms: [String]) -> [String] {
        var out: [String] = []
        for id in symptoms { for c in L(kb.symptom(id)?.care ?? [:]) where !out.contains(c) { out.append(c) } }
        return Array(out.prefix(9))
    }

    func resultText(_ r: TriageResult, person: Person?, symptoms: [String]) -> String {
        var lines = ["\(t("result_for")) \(displayName(person)): \(levelTitle(r.level))", levelSummary(r.level), "", "\(t("why")):"]
        lines += r.reasons.map { "• " + L(kb.reasons[$0] ?? [:]) }
        lines += r.flags.compactMap { kb.redFlag($0) }.map { "! " + L($0.name) }
        lines += ["", "\(t("what_to_do")):"] + careSteps(for: symptoms).map { "• " + $0 }
        lines += ["", "\(t("watch_for")):"] + L(kb.watchFor).map { "• " + $0 }
        lines += ["", t("disclaimer")]
        return lines.joined(separator: "\n")
    }

    // MARK: Read aloud (helps low-literacy users and tired carers at night)
    func speak(_ text: String) {
        speech.stopSpeaking(at: .immediate)
        let u = AVSpeechUtterance(string: text)
        u.voice = AVSpeechSynthesisVoice(language: lang.speechCode) ?? AVSpeechSynthesisVoice(language: "en-GB")
        u.rate = AVSpeechUtteranceDefaultSpeechRate * 0.95
        speech.speak(u)
    }

    // MARK: Doctor summary
    func doctorReport(for p: Person) -> String {
        let entries = p.entries.sorted { $0.date < $1.date }
        var lines = ["\(t("doctor_report")) — \(displayName(p)) (\(ageText(p.ageNow))\(p.pregnant ? ", " + t("pregnant") : ""))"]
        if !p.conditions.isEmpty { lines.append("\(t("conditions")): \(p.conditions)") }
        if !p.genotype.isEmpty || !p.bloodGroup.isEmpty || !p.allergies.isEmpty {
            lines.append("Genotype: \(p.genotype.isEmpty ? "?" : p.genotype) · Blood group: \(p.bloodGroup.isEmpty ? "?" : p.bloodGroup) · Allergies: \(p.allergies.isEmpty ? "none recorded" : p.allergies)")
        }
        let temps = entries.compactMap(\.temperature)
        if let mx = temps.max() { lines.append(String(format: "Max temperature: %.1f °C over %d readings", mx, temps.count)) }
        lines.append("")
        for e in entries {
            var bits: [String] = []
            if !e.flags.isEmpty { bits.append("DANGER: " + e.flags.compactMap { kb.redFlag($0)?.name["en"] }.joined(separator: "; ")) }
            if !e.symptoms.isEmpty {
                bits.append(e.symptoms.compactMap { kb.symptom($0)?.name["en"] }.joined(separator: ", ") + (e.isCheck ? " (\(e.days)d, severity \(e.severity)/3)" : ""))
            }
            if let temp = e.temperature { bits.append(String(format: "%.1f °C", temp)) }
            if let b = e.breaths { bits.append("\(b) breaths/min") }
            if !e.meds.isEmpty { bits.append("Meds: " + e.meds) }
            if !e.note.isEmpty { bits.append("Note: " + e.note) }
            if let l = e.level { bits.append("FirstSign advice: " + (kb.levelText[kb.level(l).key]?.title["en"] ?? "")) }
            lines.append("\(e.date.formatted(date: .abbreviated, time: .shortened)) — \(bits.joined(separator: " | "))")
        }
        if entries.isEmpty { lines.append(t("diary_empty")) }
        lines += ["", "Generated by FirstSign (guidance only, not a diagnosis)."]
        return lines.joined(separator: "\n")
    }
}

/// The answers being collected in a check.
struct CheckDraft: Equatable {
    var personID: UUID?
    var flags: [String] = []
    var symptoms: [String] = []
    var days: Int = 0
    var severity: Int = 1
    var temperature: Double? = nil
    var breaths: Int? = nil
    var note: String = ""
}
