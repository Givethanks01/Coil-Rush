import Foundation

/// Safety-first, deterministic triage. Mirrors `shared/engine.js` rule for rule:
/// danger signs always win, then the highest level any symptom or global rule reaches.
struct TriageInput: Sendable {
    var ageMonths: Int = 360
    var pregnant: Bool = false
    var redFlags: [String] = []
    var symptoms: [String] = []
    var days: Int = 0
    var severity: Int = 1
    var temperature: Double? = nil
    /// Sickle cell disease (SS or SC), not the trait.
    var scd: Bool = false
    /// Breaths counted over one minute.
    var breaths: Int? = nil
}

struct TriageResult: Sendable, Equatable {
    let level: Int
    let levelKey: String
    let reasons: [String]
    let flags: [String]
}

struct ParsedText: Sendable {
    var symptoms: [String] = []
    var days: Int? = nil
    var temperature: Double? = nil
    enum Hint: Sendable { case child, elder }
    var hint: Hint? = nil
}

enum TriageEngine {
    static func holds(_ c: Condition, _ x: TriageInput, fastBreathing: Bool = false) -> Bool {
        if let v = c.minAgeM, !(x.ageMonths >= v) { return false }
        if let v = c.maxAgeM, !(x.ageMonths <= v) { return false }
        if let v = c.minDays, !(x.days >= v) { return false }
        if let v = c.minSeverity, !(x.severity >= v) { return false }
        if let v = c.minTemp { guard let t = x.temperature, t >= v else { return false } }
        if let v = c.pregnant, x.pregnant != v { return false }
        if let v = c.scd, x.scd != v { return false }
        if let v = c.fastBreathing, fastBreathing != v { return false }
        if let v = c.withSymptom, !x.symptoms.contains(v) { return false }
        if let v = c.minSymptoms, !(x.symptoms.count >= v) { return false }
        return true
    }

    /// WHO IMCI cut-offs, under-5s only. No cut-off for older ages: the app shows the number and does not judge it.
    static func breathing(_ kb: KnowledgeBase, ageMonths: Int, rate: Int?) -> (cutoff: Int?, fast: Bool) {
        guard let band = kb.breathing.first(where: { ageMonths <= $0.maxAgeM }) else { return (nil, false) }
        return (band.min, (rate ?? 0) >= band.min)
    }

    /// Sickle cell disease from the genotype field, or from what a person typed under long-term conditions.
    static func hasSCD(genotype: String, conditions: String) -> Bool {
        if ["SS", "SC"].contains(genotype) { return true }
        return conditions.range(of: #"(?i:sickle\s*cell(?!\s*trait))|\b(Hb\s*)?(SS|SC)\b"#, options: .regularExpression) != nil
    }

    static func evaluate(_ kb: KnowledgeBase, _ x: TriageInput) -> TriageResult {
        let fast = breathing(kb, ageMonths: x.ageMonths, rate: x.breaths).fast
        var hits: [(level: Int, why: String)] = []
        if !x.redFlags.isEmpty { hits.append((3, "r_redflag")) }
        for id in x.symptoms {
            guard let s = kb.symptom(id) else { continue }
            hits.append((s.base, s.baseWhy))
            for r in s.rules where holds(r.condition, x, fastBreathing: fast) { hits.append((r.level, r.why)) }
        }
        for r in kb.globalRules where holds(r.condition, x, fastBreathing: fast) { hits.append((r.level, r.why)) }
        let level = hits.map(\.level).max() ?? 0
        var reasons: [String] = []
        for h in hits where h.level == level && !reasons.contains(h.why) { reasons.append(h.why) }
        return TriageResult(level: level, levelKey: kb.level(level).key, reasons: reasons, flags: x.redFlags)
    }

    // MARK: Free text (English, Pidgin, Yoruba, Hausa, Igbo, with or without tone marks)

    static func normalize(_ s: String) -> String {
        let hooked = s.lowercased().replacingOccurrences(of: "ɓ", with: "b").replacingOccurrences(of: "ɗ", with: "d")
            .replacingOccurrences(of: "ƙ", with: "k").replacingOccurrences(of: "ƴ", with: "y")
            .replacingOccurrences(of: "'", with: "").replacingOccurrences(of: "’", with: "")
        let folded = hooked.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil).lowercased()
        let mapped = folded.unicodeScalars.map { u -> Character in
            let c = Character(u)
            return (("a"..."z").contains(c) || ("0"..."9").contains(c) || c == ".") ? c : " "
        }
        return String(mapped).split(separator: " ").joined(separator: " ")
    }

    static func parse(_ kb: KnowledgeBase, _ text: String) -> ParsedText {
        let t = " " + normalize(text) + " "
        var out = ParsedText()
        for s in kb.symptoms {
            let kws = s.kw.values.flatMap { $0 }.map(normalize).filter { $0.count > 2 }
            if kws.contains(where: { t.contains(" \($0) ") || ($0.count > 4 && t.contains(" \($0)")) }) {
                out.symptoms.append(s.id)
            }
        }
        let weeks: Set<String> = ["week", "weeks", "wk", "ose", "mako", "makonni", "izu"]
        if let m = firstMatch(#"(\d+)\s*(days|day|dey|ojo|weeks|week|wk|ose|kwanaki|kwana|makonni|mako|ubochi|izu)\b"#, in: t), let n = Int(m[0]) {
            out.days = weeks.contains(m[1]) ? n * 7 : n
        } else if let m = firstMatch(#"\b(ojo|ose|kwanaki|kwana|makonni|mako|ubochi|izu)\s*(\d+)"#, in: t), let n = Int(m[1]) {
            out.days = weeks.contains(m[0]) ? n * 7 : n
        }
        if out.days == nil, firstMatch(#"\b(yesterday|ana|jiya|unyaahu)\b"#, in: t) != nil { out.days = 1 }
        if out.days == nil, firstMatch(#"\b(today|this morning|lonii|yau|taa)\b"#, in: t) != nil { out.days = 0 }
        if let m = firstMatch(#"\b(3[5-9]|4[0-2])(\.\d)?\s*(c|deg|degrees)?\b"#, in: t), !(m[1].isEmpty && m[2].isEmpty) {
            out.temperature = Double(m[0] + m[1])
        }
        if firstMatch(#"\b(son|daughter|baby|child|kid|pikin|omo|my boy|my girl|yaro|yarinya|jariri|dana|diyata|nwa|nwatakiri)\b"#, in: t) != nil { out.hint = .child }
        else if firstMatch(#"\b(mum|mom|mother|dad|father|grandma|grandpa|mama|papa|baba|iya|grandmother|grandfather|mahaifiya|mahaifi|kaka|tsoho|tsohuwa|nne|nna|nna ochie)\b"#, in: t) != nil { out.hint = .elder }
        return out
    }

    /// Maps a day count onto the answer buttons: 0, 1, 2, 3, 7, 14.
    static func bucketDays(_ n: Int) -> Int { n >= 14 ? 14 : n >= 7 ? 7 : n >= 3 ? 3 : n }

    /// Capture groups of the first match ("" for a group that did not take part).
    private static func firstMatch(_ pattern: String, in s: String) -> [String]? {
        guard let re = try? NSRegularExpression(pattern: pattern),
              let m = re.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)) else { return nil }
        return (1..<m.numberOfRanges).map { i in
            guard let r = Range(m.range(at: i), in: s) else { return "" }
            return String(s[r])
        }
    }
}
