import Foundation
import SwiftData

/// A family member. Health data stays on the device (SwiftData), never on a server, unless the user shares it.
@Model
final class Person {
    var id: UUID = UUID()
    var name: String = ""
    /// Age as typed. `ageNow` is what the rules use: it follows the birthday when one is set.
    var ageMonths: Int = 360
    var birthDate: Date?
    /// "f", "m" or empty.
    var sex: String = ""
    var pregnant: Bool = false
    var conditions: String = ""
    // Health card
    var genotype: String = ""
    var bloodGroup: String = ""
    var allergies: String = ""
    var contact: String = ""
    /// Vaccine dose id -> the day it was given ("YYYY-MM-DD").
    var vaccines: [String: String] = [:]
    var createdAt: Date = Date()
    @Relationship(deleteRule: .cascade, inverse: \DiaryEntry.person)
    var entries: [DiaryEntry] = []
    @Relationship(deleteRule: .cascade, inverse: \Medicine.person)
    var medicines: [Medicine] = []

    init(name: String, ageMonths: Int, pregnant: Bool = false, conditions: String = "") {
        self.name = name
        self.ageMonths = ageMonths
        self.pregnant = pregnant
        self.conditions = conditions
    }

    var ageNow: Int { birthDate.map { Tracker.ageMonths(birth: $0) } ?? ageMonths }
    var isChild: Bool { ageNow < 216 }
    var isElder: Bool { ageNow >= 780 }
    var hasSCD: Bool { TriageEngine.hasSCD(genotype: genotype, conditions: conditions) }
    var initial: String { String(name.first ?? "•").uppercased() }
}

/// A course of medicine. The dose is whatever the pharmacist or doctor wrote: FirstSign never sets one.
@Model
final class Medicine {
    var id: UUID = UUID()
    var name: String = ""
    var dose: String = ""
    var start: String = ""
    var days: Int = 3
    var times: [String] = []
    var taken: [String] = []
    var skip: [String] = []
    var createdAt: Date = Date()
    var person: Person?

    init(name: String, dose: String, days: Int, times: [String], person: Person?, now: Date = .now) {
        self.name = name
        self.dose = dose
        self.days = days
        self.times = times
        self.person = person
        start = Tracker.iso(now)
        skip = Array(Tracker.skipPast(start: Tracker.iso(now), times: times, now: now))
    }

    var course: MedicineCourse { MedicineCourse(start: start, days: days, times: times, taken: Set(taken), skip: Set(skip)) }
    var state: Tracker.CourseState { Tracker.course(course) }
    func toggle(_ key: String) {
        if let i = taken.firstIndex(of: key) { taken.remove(at: i) } else { taken.append(key) }
    }
}

/// One line in the symptom diary: a triage check, or a note (temperature, medicine, observation).
@Model
final class DiaryEntry {
    var id: UUID = UUID()
    var date: Date = Date()
    var kind: String = Kind.note.rawValue
    var symptoms: [String] = []
    var flags: [String] = []
    var days: Int = 0
    var severity: Int = 1
    var temperature: Double?
    /// Breaths counted in one minute.
    var breaths: Int?
    var meds: String = ""
    var note: String = ""
    var level: Int?
    var reasons: [String] = []
    var person: Person?

    enum Kind: String { case check, note }

    init(kind: Kind, person: Person?) {
        self.kind = kind.rawValue
        self.person = person
    }

    var isCheck: Bool { kind == Kind.check.rawValue }
    /// Short code a partner pharmacy can look up for this check.
    var referralCode: String { "FS-" + id.uuidString.prefix(4).uppercased() }
}
