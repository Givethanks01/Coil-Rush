import Foundation

/// The national routine immunisation schedule (`shared/vaccines.json`, the same file the web MVP uses).
struct VaccineSchedule: Decodable, Sendable {
    struct Dose: Decodable, Identifiable, Sendable {
        let id: String
        let name: String
        let `for`: String
        let untilDays: Int?
    }
    struct Visit: Decodable, Identifiable, Sendable {
        let id: String
        let days: Int?
        let months: Int?
        let years: Int?
        let sex: String?
        let doses: [Dose]
    }
    let version: String
    let source: String
    let diseases: [String: Localized]
    let visits: [Visit]

    static func load(from bundle: Bundle = .main) -> VaccineSchedule {
        guard let url = bundle.url(forResource: "vaccines", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let v = try? JSONDecoder().decode(VaccineSchedule.self, from: data) else {
            fatalError("vaccines.json missing or invalid")
        }
        return v
    }
}

/// One medicine course, as plain values so it can be tested without a database.
struct MedicineCourse: Sendable {
    var start: String
    var days: Int
    var times: [String]
    var taken: Set<String> = []
    var skip: Set<String> = []
}

/// Vaccine due dates and medicine courses. Mirrors `shared/tracker.js` rule for rule.
/// Dates are local calendar days written "YYYY-MM-DD"; a dose key is "YYYY-MM-DD@HH:MM".
enum Tracker {
    static var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = .current
        return c
    }

    // MARK: Days

    static func iso(_ d: Date) -> String {
        let c = calendar.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    static func day(_ s: String) -> Date? {
        let p = s.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        return calendar.date(from: DateComponents(year: p[0], month: p[1], day: p[2]))
    }

    static func addDays(_ d: Date, _ n: Int) -> Date { calendar.date(byAdding: .day, value: n, to: d) ?? d }

    /// Stays inside the target month: 31 Jan + 1 month = 28 or 29 Feb.
    static func addMonths(_ d: Date, _ n: Int) -> Date { calendar.date(byAdding: .month, value: n, to: d) ?? d }

    static func ageMonths(birth: Date, now: Date = .now) -> Int {
        let b = calendar.startOfDay(for: birth), t = calendar.startOfDay(for: now)
        return max(0, calendar.dateComponents([.month], from: b, to: t).month ?? 0)
    }

    // MARK: Vaccines

    enum DoseState: String, Sendable {
        case given, due, next
        /// The usual window has closed (birth doses), so a nurse decides, not the app.
        case ask
    }
    struct PlannedDose: Identifiable, Sendable {
        let dose: VaccineSchedule.Dose
        let state: DoseState
        let on: String?
        var id: String { dose.id }
    }
    struct PlannedVisit: Identifiable, Sendable {
        let visit: VaccineSchedule.Visit
        let due: Date
        let doses: [PlannedDose]
        var id: String { visit.id }
    }
    struct Summary: Sendable { let total: Int, given: Int, due: Int, next: PlannedVisit? }

    static func vaccinePlan(_ s: VaccineSchedule, birth: Date, given: [String: String], sex: String?, now: Date = .now) -> [PlannedVisit] {
        let b = calendar.startOfDay(for: birth), today = calendar.startOfDay(for: now)
        return s.visits.filter { v in v.sex == nil || (sex ?? "").isEmpty || v.sex == sex }.map { v in
            let due = v.days.map { addDays(b, $0) } ?? addMonths(b, v.months ?? 0)
            return PlannedVisit(visit: v, due: due, doses: v.doses.map { x in
                let state: DoseState
                if given[x.id] != nil { state = .given }
                else if today < due { state = .next }
                else if let u = x.untilDays, today > addDays(b, u) { state = .ask }
                else { state = .due }
                return PlannedDose(dose: x, state: state, on: given[x.id])
            })
        }
    }

    static func summary(_ plan: [PlannedVisit]) -> Summary {
        let all = plan.flatMap(\.doses)
        return Summary(total: all.count, given: all.filter { $0.state == .given }.count, due: all.filter { $0.state == .due }.count,
                       next: plan.first { v in v.doses.contains { $0.state == .next } })
    }

    // MARK: Medicines

    static let times: [Int: [String]] = [1: ["08:00"], 2: ["08:00", "20:00"], 3: ["08:00", "14:00", "20:00"], 4: ["06:00", "12:00", "18:00", "23:00"]]

    struct CourseDose: Identifiable, Sendable {
        let key: String, day: Int, time: String, at: Date, taken: Bool
        var id: String { key }
    }
    struct CourseState: Sendable {
        let all: [CourseDose], today: [CourseDose], taken: Int, day: Int, over: Bool, next: CourseDose?
        var total: Int { all.count }
        var complete: Bool { !all.isEmpty && taken == all.count }
    }

    static func doses(_ m: MedicineCourse) -> [CourseDose] {
        guard let s = day(m.start) else { return [] }
        var out: [CourseDose] = []
        for i in 0..<max(0, m.days) {
            let d = addDays(s, i), dk = iso(d)
            for t in m.times {
                let key = "\(dk)@\(t)"
                if m.skip.contains(key) { continue }
                let p = t.split(separator: ":").compactMap { Int($0) }
                let at = calendar.date(bySettingHour: p.first ?? 0, minute: p.count > 1 ? p[1] : 0, second: 0, of: d) ?? d
                out.append(CourseDose(key: key, day: i + 1, time: t, at: at, taken: m.taken.contains(key)))
            }
        }
        return out
    }

    static func course(_ m: MedicineCourse, now: Date = .now) -> CourseState {
        let all = doses(m), today = iso(now)
        let start = day(m.start) ?? now
        let n = (calendar.dateComponents([.day], from: start, to: calendar.startOfDay(for: now)).day ?? 0) + 1
        return CourseState(all: all, today: all.filter { iso($0.at) == today }, taken: all.filter(\.taken).count,
                           day: max(1, min(m.days, n)), over: n > m.days, next: all.first { !$0.taken && iso($0.at) >= today })
    }

    /// Times already gone when a course starts mid-day are skipped, so nobody is told they missed a dose they never had.
    static func skipPast(start: String, times: [String], now: Date = .now) -> Set<String> {
        guard start == iso(now) else { return [] }
        let c = calendar.dateComponents([.hour, .minute], from: now), mins = (c.hour ?? 0) * 60 + (c.minute ?? 0)
        return Set(times.filter { t in
            let p = t.split(separator: ":").compactMap { Int($0) }
            return (p.first ?? 0) * 60 + (p.count > 1 ? p[1] : 0) < mins - 60
        }.map { "\(start)@\($0)" })
    }
}
