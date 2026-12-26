import Foundation

/// A value keyed by language code: "en", "pcm" (Nigerian Pidgin), "yo" (Yoruba), "ha" (Hausa), "ig" (Igbo).
typealias Localized = [String: String]
typealias LocalizedList = [String: [String]]

/// The shared triage knowledge base (`shared/triage-kb.json`). The web MVP reads the same file.
struct KnowledgeBase: Decodable, Sendable {
    let version: String
    let levels: [Level]
    let levelText: [String: LevelText]
    let watchFor: LocalizedList
    let redFlags: [RedFlag]
    let reasons: [String: Localized]
    let globalRules: [Rule]
    let breathing: [BreathingBand]
    let symptoms: [Symptom]
    let emergencyNumbers: [CountryNumbers]

    func symptom(_ id: String) -> Symptom? { symptoms.first { $0.id == id } }
    func redFlag(_ id: String) -> RedFlag? { redFlags.first { $0.id == id } }
    func level(_ id: Int) -> Level { levels[max(0, min(levels.count - 1, id))] }
    func country(_ code: String) -> CountryNumbers { emergencyNumbers.first { $0.country == code } ?? emergencyNumbers[0] }

    static func load(from bundle: Bundle = .main) -> KnowledgeBase {
        guard let url = bundle.url(forResource: "triage-kb", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let kb = try? JSONDecoder().decode(KnowledgeBase.self, from: data) else {
            fatalError("triage-kb.json missing or invalid. The app must not run without its safety rules.")
        }
        return kb
    }
}

struct Level: Decodable, Identifiable, Sendable {
    let id: Int
    let key: String
    let color: String
    let sf: String
}

struct LevelText: Decodable, Sendable {
    let title: Localized
    let summary: Localized
}

struct Condition: Decodable, Sendable {
    var minAgeM: Int?
    var maxAgeM: Int?
    var minDays: Int?
    var minSeverity: Int?
    var minTemp: Double?
    var pregnant: Bool?
    var withSymptom: String?
    var minSymptoms: Int?
    var scd: Bool?
    var fastBreathing: Bool?

    enum CodingKeys: String, CodingKey {
        case minAgeM, maxAgeM, minDays, minSeverity, minTemp, pregnant, minSymptoms, scd, fastBreathing
        case withSymptom = "with"
    }
}

/// WHO IMCI fast-breathing cut-off for one age band (under 5 only).
struct BreathingBand: Decodable, Sendable {
    let maxAgeM: Int
    let min: Int
}

struct Rule: Decodable, Sendable {
    let condition: Condition
    let level: Int
    let why: String
    enum CodingKeys: String, CodingKey { case condition = "if", level, why }
}

struct RedFlag: Decodable, Identifiable, Sendable {
    let id: String
    let sf: String
    let name: Localized
    let show: Condition?

    /// Pregnancy and newborn signs are only asked when they can apply.
    func applies(ageMonths: Int, pregnant: Bool) -> Bool {
        guard let show else { return true }
        if show.pregnant == true { return pregnant }
        if let max = show.maxAgeM { return ageMonths <= max }
        return true
    }
}

struct Symptom: Decodable, Identifiable, Sendable {
    let id: String
    let sf: String
    let base: Int
    let baseWhy: String
    let name: Localized
    let kw: LocalizedList
    let rules: [Rule]
    let care: LocalizedList
    let asksTemp: Bool?
}

struct CountryNumbers: Decodable, Identifiable, Sendable {
    struct Number: Decodable, Identifiable, Sendable {
        let label: String
        let n: String
        var id: String { n }
    }
    let country: String
    let name: String
    let numbers: [Number]
    let currency: String
    var id: String { country }
}

enum Lang: String, CaseIterable, Identifiable, Sendable {
    case en, pcm, yo, ha, ig
    var id: String { rawValue }
    var label: String {
        switch self {
        case .en: "English"
        case .pcm: "Pidgin"
        case .yo: "Yorùbá"
        case .ha: "Hausa"
        case .ig: "Igbo"
        }
    }
    var speechCode: String {
        switch self { case .yo: "yo-NG"; case .ha: "ha-NG"; case .ig: "ig-NG"; default: "en-NG" }
    }
}

enum UIStrings {
    static func load(from bundle: Bundle = .main) -> [String: Localized] {
        guard let url = bundle.url(forResource: "strings", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let s = try? JSONDecoder().decode([String: Localized].self, from: data) else { return [:] }
        return s
    }
}
