import Foundation

/// All 36 states + FCT and their 774 LGAs (`shared/nigeria-locations.json`, the same file the web MVP uses).
struct NigeriaLocations: Decodable, Sendable {
    struct State: Decodable, Identifiable, Hashable, Sendable {
        let name: String
        let capital: String
        let zone: String
        let region: String
        let lgas: [String]
        let hospitals: [String]
        var id: String { name }
        var label: String { name == "FCT" ? "FCT, Abuja" : "\(name) State" }
    }
    struct Directory: Decodable, Identifiable, Sendable {
        let id: String
        let name: String
        let what: String
        let url: String
    }
    struct Specialty: Decodable, Identifiable, Sendable {
        let id: String
        let name: String
        let q: String
    }

    let zones: [String: String]
    let directories: [Directory]
    let specialties: [Specialty]
    let states: [State]

    func state(_ name: String?) -> State? { states.first { $0.name == name } }

    static func load(from bundle: Bundle = .main) -> NigeriaLocations {
        guard let url = bundle.url(forResource: "nigeria-locations", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let v = try? JSONDecoder().decode(NigeriaLocations.self, from: data) else {
            fatalError("nigeria-locations.json missing or invalid")
        }
        return v
    }
}

/// Weekly remedies, daily facts, medicine milestones, outbreak heroes and the seasonal outbreak watch.
struct DiscoverContent: Decodable, Sendable {
    struct Remedy: Decodable, Identifiable, Sendable {
        let id: String
        let sf: String
        let `for`: String
        let title: Localized
        let steps: [String]
        let avoid: String
        let seek: String
        let source: String
    }
    struct Fact: Decodable, Sendable { let text: String; let source: String }
    struct Invention: Decodable, Identifiable, Sendable {
        let year: Int
        let title: String
        let by: String
        let story: String
        var id: String { "\(year)-\(title)" }
    }
    struct Hero: Decodable, Identifiable, Sendable {
        let name: String
        let country: String
        let outbreak: String
        let story: String
        var id: String { name }
        var initial: String {
            let n = name.replacingOccurrences(of: "Dr ", with: "").replacingOccurrences(of: "Prof ", with: "")
            return String(n.prefix(1))
        }
    }
    struct Season: Decodable, Identifiable, Sendable {
        let id: String
        let title: String
        let months: [Int]
        let regions: [String]
        let focus: [String]
        let level: Int
        let signs: String
        let prevent: String
    }

    let remedies: [Remedy]
    let facts: [Fact]
    let inventions: [Invention]
    let heroes: [Hero]
    let seasonal: [Season]

    static func load(from bundle: Bundle = .main) -> DiscoverContent {
        guard let url = bundle.url(forResource: "discover", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let v = try? JSONDecoder().decode(DiscoverContent.self, from: data) else {
            fatalError("discover.json missing or invalid")
        }
        return v
    }

    // MARK: Rotation: the same item all week (weekly) or all day (daily), for everyone.

    static func isoWeek(_ date: Date = .now) -> Int {
        Calendar(identifier: .iso8601).component(.weekOfYear, from: date)
    }

    func weekly<T>(_ items: [T], date: Date = .now) -> T {
        let year = Calendar(identifier: .iso8601).component(.yearForWeekOfYear, from: date)
        return items[(Self.isoWeek(date) + year * 53) % items.count]
    }

    func fact(offset: Int = 0, date: Date = .now) -> Fact {
        let day = Calendar.current.ordinality(of: .day, in: .year, for: date) ?? 1
        return facts[(day + offset) % facts.count]
    }

    func seasons(month: Int, region: String?) -> [Season] {
        seasonal.filter { $0.months.contains(month) && (region == nil || $0.regions.contains(region!)) }
    }
}
