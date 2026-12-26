import Testing
import Foundation
@testable import FirstSign

/// Same cases as tests/tracker.test.mjs. Vaccine dates, medicine courses, breathing cut-offs and the sickle cell rule.
struct TrackerTests {
    let vax = VaccineSchedule.load(from: .main)
    let kb = KnowledgeBase.load(from: .main)

    func at(_ s: String, _ h: Int = 9, _ m: Int = 41) -> Date {
        Tracker.calendar.date(bySettingHour: h, minute: m, second: 0, of: Tracker.day(s)!)!
    }
    func states(_ dob: String, _ given: [String: String] = [:], now: String, sex: String? = nil) -> [String: Tracker.DoseState] {
        let plan = Tracker.vaccinePlan(vax, birth: Tracker.day(dob)!, given: given, sex: sex, now: at(now))
        return Dictionary(uniqueKeysWithValues: plan.flatMap(\.doses).map { ($0.id, $0.state) })
    }

    @Test func dates() {
        #expect(Tracker.iso(Tracker.addMonths(Tracker.day("2026-01-31")!, 1)) == "2026-02-28")
        #expect(Tracker.iso(Tracker.addMonths(Tracker.day("2024-02-29")!, 108)) == "2033-02-28")
        #expect(Tracker.ageMonths(birth: Tracker.day("2023-10-15")!, now: at("2026-10-14")) == 35)
        #expect(Tracker.ageMonths(birth: Tracker.day("2023-10-15")!, now: at("2026-10-15")) == 36)
        #expect(Tracker.ageMonths(birth: Tracker.day("2027-01-01")!, now: at("2026-10-15")) == 0)
    }

    @Test func vaccineStates() {
        let newborn = states("2026-12-14", now: "2026-12-14")
        #expect(newborn["bcg"] == .due && newborn["opv0"] == .due && newborn["hepb0"] == .due && newborn["opv1"] == .next)
        #expect(states("2026-11-02", now: "2026-12-14")["penta1"] == .due)
        #expect(states("2026-11-03", now: "2026-12-14")["penta1"] == .next)
        let six = states("2026-11-02", now: "2026-12-14")
        #expect(six["opv0"] == .ask && six["hepb0"] == .ask && six["bcg"] == .due)
        #expect(states("2026-11-02", ["opv0": "2026-11-02"], now: "2026-12-14")["opv0"] == .given)
        #expect(states("2020-01-01", now: "2026-12-14", sex: "f")["hpv"] != nil)
        #expect(states("2020-01-01", now: "2026-12-14", sex: "m")["hpv"] == nil)
        #expect(states("2020-01-01", now: "2026-12-14")["hpv"] != nil)
    }

    @Test func vaccineSummary() {
        let given = ["bcg": "x", "opv0": "x", "hepb0": "x"]
        let s = Tracker.summary(Tracker.vaccinePlan(vax, birth: Tracker.day("2026-03-01")!, given: given, sex: "m", now: at("2026-12-14")))
        #expect(s.given == 3 && s.due == 17 && s.next?.id == "m15")
    }

    @Test func medicineCourse() {
        let m = MedicineCourse(start: "2026-12-13", days: 3, times: Tracker.times[2]!, taken: ["2026-12-13@08:00", "2026-12-13@20:00", "2026-12-14@08:00"])
        let c = Tracker.course(m, now: at("2026-12-14"))
        #expect(c.day == 2 && c.total == 6 && c.taken == 3 && !c.complete)
        #expect(c.next?.key == "2026-12-14@20:00")
        #expect(c.today.count == 2)
        #expect(Tracker.course(m, now: at("2026-12-20")).over)
        #expect(Tracker.skipPast(start: "2026-12-14", times: Tracker.times[3]!, now: at("2026-12-14", 15, 30)) == ["2026-12-14@08:00", "2026-12-14@14:00"])
        #expect(Tracker.doses(MedicineCourse(start: "2026-12-14", days: 2, times: Tracker.times[3]!, skip: ["2026-12-14@08:00"])).count == 5)
    }

    @Test func breathingCutOffs() {
        let cases: [(Int, Int, Bool)] = [(0, 59, false), (0, 60, true), (1, 60, true), (2, 49, false), (2, 50, true), (11, 50, true),
                                         (12, 39, false), (12, 40, true), (59, 40, true), (60, 80, false), (400, 40, false)]
        for (age, rate, fast) in cases { #expect(TriageEngine.breathing(kb, ageMonths: age, rate: rate).fast == fast, "\(age) months, \(rate)") }
        #expect(TriageEngine.breathing(kb, ageMonths: 60, rate: 30).cutoff == nil)
        #expect(TriageEngine.evaluate(kb, .init(ageMonths: 38, symptoms: ["cough"], breaths: 46)) == TriageResult(level: 2, levelKey: "doctor", reasons: ["r_fast_breathing"], flags: []))
        #expect(TriageEngine.evaluate(kb, .init(ageMonths: 1, symptoms: ["cough"], breaths: 64)).level == 3)
        #expect(TriageEngine.evaluate(kb, .init(ageMonths: 38, symptoms: ["cough"], breaths: 28)).level == 0)
    }

    @Test func sickleCell() {
        #expect(TriageEngine.evaluate(kb, .init(ageMonths: 200, symptoms: ["fever"], scd: true)).reasons == ["r_scd_fever"])
        #expect(TriageEngine.evaluate(kb, .init(ageMonths: 200, symptoms: ["cough"], temperature: 38, scd: true)).level == 3)
        #expect(TriageEngine.evaluate(kb, .init(ageMonths: 200, symptoms: ["fever"])).level == 1)
        #expect(TriageEngine.evaluate(kb, .init(ageMonths: 200, symptoms: ["cough"], scd: true)).level == 0)
        let cases: [(String, String, Bool)] = [("SS", "", true), ("SC", "", true), ("AS", "", false), ("AA", "", false), ("", "Sickle cell disease", true),
                                               ("", "sickle cell trait", false), ("", "HbSS", true), ("", "asthma", false), ("", "SCOLIOSIS", false), ("", "pressure", false), ("", "", false)]
        for (g, c, want) in cases { #expect(TriageEngine.hasSCD(genotype: g, conditions: c) == want, "\(g)/\(c)") }
    }
}
