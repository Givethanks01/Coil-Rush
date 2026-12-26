import Testing
import Foundation
@testable import FirstSign

/// Same checks as tests/data.test.mjs: the bundled location and Discover data are complete.
struct ContentTests {
    let loc = NigeriaLocations.load(from: .main)
    let disc = DiscoverContent.load(from: .main)
    let cond = ConditionsContent.load(from: .main)

    @Test func allStatesAndLGAs() {
        #expect(loc.states.count == 37)
        #expect(loc.states.reduce(0) { $0 + $1.lgas.count } == 774)
        #expect(loc.state("Kano")?.lgas.count == 44)
        #expect(loc.state("Bayelsa")?.lgas.count == 8)
        #expect(loc.state("FCT")?.lgas.contains("Bwari") == true)
        #expect(loc.states.allSatisfy { !$0.hospitals.isEmpty && loc.zones[$0.zone] != nil })
    }

    @Test func weeklyRotationIsStableWithinAWeek() {
        let monday = Calendar(identifier: .iso8601).date(from: DateComponents(year: 2026, month: 12, day: 7))!
        let sunday = monday.addingTimeInterval(6 * 86_400)
        #expect(disc.weekly(disc.remedies, date: monday).id == disc.weekly(disc.remedies, date: sunday).id)
        #expect(disc.weekly(disc.remedies, date: monday).id != disc.weekly(disc.remedies, date: sunday.addingTimeInterval(86_400)).id)
    }

    @Test func seasonalWatch() {
        let decNorth = disc.seasons(month: 12, region: "north").map(\.id)
        #expect(decNorth.contains("lassa") && decNorth.contains("harmattan"))
        #expect(!disc.seasons(month: 3, region: "south").map(\.id).contains("csm"))
        #expect(disc.seasons(month: 3, region: "north").map(\.id).contains("csm"))
    }

    @Test func conditionsCoverEveryGroup() {
        for g in ConditionsContent.groupOrder { #expect(cond.inGroup(g).count >= 5) }
        for id in ["hpylori", "yeast", "cramps", "gono"] { #expect(cond.conditions.contains { $0.id == id }) }
        #expect(cond.conditions.allSatisfy { c in ["en", "pcm", "yo", "ha", "ig"].allSatisfy { c.name[$0] != nil } })
    }

    @Test func oneHistoryItemAndSpotlightPerDay() {
        let morning = Calendar.current.date(from: DateComponents(year: 2026, month: 12, day: 14, hour: 7))!
        let evening = morning.addingTimeInterval(14 * 3600)
        let tomorrow = morning.addingTimeInterval(86_400)
        #expect(disc.historyOfTheDay(morning).id == disc.historyOfTheDay(evening).id)
        #expect(disc.historyOfTheDay(morning).id != disc.historyOfTheDay(tomorrow).id)
        #expect(cond.spotlight(date: morning).id != cond.spotlight(date: tomorrow).id)
        #expect(disc.history.count == disc.inventions.count + disc.heroes.count)
    }
}
