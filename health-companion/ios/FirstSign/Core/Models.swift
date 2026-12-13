import Foundation
import SwiftData

/// A family member. Health data stays on the device (SwiftData), never on a server, unless the user shares it.
@Model
final class Person {
    var id: UUID = UUID()
    var name: String = ""
    var ageMonths: Int = 360
    var pregnant: Bool = false
    var conditions: String = ""
    var createdAt: Date = Date()
    @Relationship(deleteRule: .cascade, inverse: \DiaryEntry.person)
    var entries: [DiaryEntry] = []

    init(name: String, ageMonths: Int, pregnant: Bool = false, conditions: String = "") {
        self.name = name
        self.ageMonths = ageMonths
        self.pregnant = pregnant
        self.conditions = conditions
    }

    var isChild: Bool { ageMonths < 216 }
    var isElder: Bool { ageMonths >= 780 }
    var initial: String { String(name.first ?? "•").uppercased() }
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
    var referralCode: String { "ILR-" + id.uuidString.prefix(4).uppercased() }
}
