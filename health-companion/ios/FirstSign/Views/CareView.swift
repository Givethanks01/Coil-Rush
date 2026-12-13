import SwiftUI
import SwiftData
import MapKit
import CoreImage.CIFilterBuiltins

enum CareCategory: String, CaseIterable, Identifiable {
    case hospital, clinic, pharmacy, phc
    var id: String { rawValue }
    var query: String { self == .phc ? "primary health centre" : rawValue }
    var sf: String {
        switch self {
        case .hospital: "cross.fill"
        case .clinic: "building.2.fill"
        case .pharmacy: "pills.fill"
        case .phc: "house.fill"
        }
    }
    var color: Color {
        switch self {
        case .hospital: .level(3)
        case .clinic: .level(2)
        case .pharmacy: .level(1)
        case .phc: .brandTeal
        }
    }
    var titleKey: String { self == .phc ? "primary_care" : "find_\(rawValue)" }
}

/// Get care, scoped to the user's state and LGA: emergency numbers, nearby care, the state's main public
/// hospitals, find a doctor by specialty, teleconsult, pharmacy referral, official directories and plans.
struct CareView: View {
    @Environment(AppModel.self) private var app
    @Query(filter: #Predicate<DiaryEntry> { $0.kind == "check" }, sort: \DiaryEntry.date, order: .reverse)
    private var checks: [DiaryEntry]
    @State private var showTeleconsult = false
    @State private var showPlans = false
    @State private var showReferral = false
    @State private var showArea = false
    @State private var specialty: NigeriaLocations.Specialty?

    private let grid = [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    EmergencyNumbersCard()
                    if app.inNigeria { AreaCard { showArea = true } }

                    SectionTitle(text: app.t("nearby"))
                    if app.hasArea {
                        Text("\(app.t("search_in")) \(app.areaText)").font(.subheadline).foregroundStyle(.secondary)
                    }
                    GlassEffectContainer(spacing: 10) {
                        LazyVGrid(columns: grid, spacing: 10) {
                            ForEach(CareCategory.allCases) { c in
                                NavigationLink { CareMapView(category: c) } label: {
                                    HStack(spacing: 10) {
                                        SymbolBadge(systemName: c.sf, color: c.color)
                                        Text(app.t(c.titleKey)).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                                    }
                                    .glassTile(selected: false)
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }

                    if let state = app.currentState {
                        SectionTitle(text: "\(app.t("main_hospitals")) \(state.label)")
                        ForEach(state.hospitals, id: \.self) { h in
                            NavigationLink { CareMapView(category: .hospital, customQuery: h, title: h) } label: {
                                HStack(spacing: 12) {
                                    SymbolBadge(systemName: "cross.case.fill", color: .level(3))
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(h).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                                        Text(app.t("open_map")).font(.caption).foregroundStyle(.secondary)
                                    }
                                    Spacer()
                                    Image(systemName: "map").foregroundStyle(.secondary)
                                }
                                .glassTile(selected: false)
                            }
                            .buttonStyle(.plain)
                        }
                        Text(app.t("verify_note")).font(.footnote).foregroundStyle(.secondary)
                    }

                    SectionTitle(text: app.t("find_doctor"))
                    LazyVGrid(columns: grid, spacing: 10) {
                        ForEach(app.locations.specialties) { sp in
                            Button { specialty = sp } label: {
                                HStack(spacing: 10) {
                                    SymbolBadge(systemName: Self.specialtySymbol[sp.id] ?? "stethoscope")
                                    Text(sp.name).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                                }
                                .glassTile(selected: false)
                            }
                            .buttonStyle(.plain)
                        }
                    }

                    HStack(alignment: .top, spacing: 12) {
                        SymbolBadge(systemName: "video.fill", color: .level(2), size: 44)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(app.t("telemed")).font(.headline)
                            Text(app.t("telemed_sub")).font(.subheadline).foregroundStyle(.secondary)
                            Button { showTeleconsult = true } label: {
                                Label(app.t("talk_doctor"), systemImage: "stethoscope").frame(maxWidth: .infinity)
                            }
                            .buttonStyle(.glassProminent).controlSize(.large).padding(.top, 6)
                        }
                    }
                    .glassCard()

                    Button { showReferral = true } label: {
                        HStack(spacing: 12) {
                            SymbolBadge(systemName: "qrcode", color: .level(1), size: 44)
                            VStack(alignment: .leading) {
                                Text(app.t("pharmacy_ref")).font(.headline)
                                Text(app.t("pharmacy_ref_sub")).font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.leading)
                            }
                        }
                        .glassTile(selected: false)
                    }
                    .buttonStyle(.plain)
                    .disabled(checks.isEmpty)

                    if app.inNigeria {
                        SectionTitle(text: app.t("official"))
                        ForEach(app.locations.directories) { d in
                            if let url = URL(string: d.url) {
                                Link(destination: url) {
                                    HStack(spacing: 12) {
                                        SymbolBadge(systemName: Self.directorySymbol[d.id] ?? "building.columns.fill")
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(d.name).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                                            Text(d.what).font(.caption).foregroundStyle(.secondary).multilineTextAlignment(.leading)
                                        }
                                        Spacer()
                                        Image(systemName: "arrow.up.right").foregroundStyle(.secondary)
                                    }
                                    .glassTile(selected: false)
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }

                    Button { showPlans = true } label: {
                        HStack(spacing: 12) {
                            SymbolBadge(systemName: "crown.fill", color: .brandCoral, size: 44)
                            VStack(alignment: .leading) {
                                Text(app.t("plans_title")).font(.headline)
                                Text("\(app.t("current_plan")): \(app.t(app.plan == .family ? "plan_family" : "plan_free"))").font(.footnote).foregroundStyle(.secondary)
                            }
                            Spacer()
                            Text(app.t("upgrade")).font(.subheadline.weight(.semibold)).foregroundStyle(Color.brandCoral)
                        }
                        .glassTile(selected: false)
                    }
                    .buttonStyle(.plain)
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .brandScreen()
            .navigationTitle(app.t("care_title"))
            .screenToolbar()
            .sheet(isPresented: $showTeleconsult) { TeleconsultView(person: nil, level: checks.first?.level) }
            .sheet(isPresented: $showPlans) { PlansView() }
            .sheet(isPresented: $showReferral) { if let e = checks.first { ReferralView(entry: e) } }
            .sheet(isPresented: $showArea) { AreaPickerView() }
            .sheet(item: $specialty) { DoctorFinderView(specialty: $0) }
        }
    }

    static let specialtySymbol = ["gp": "stethoscope", "paeds": "figure.and.child.holdinghands", "obgyn": "heart.text.square.fill",
                                  "dental": "mouth.fill", "eye": "eye.fill", "ent": "ear.fill", "skin": "allergens",
                                  "mental": "brain.head.profile", "lab": "testtube.2", "phc": "house.fill"]
    static let directorySymbol = ["nhfr": "building.columns.fill", "mdcn": "checkmark.seal.fill", "ncdc": "megaphone.fill", "nhia": "shield.lefthalf.filled"]
}

/// "Your area" card, or a prompt to set it.
struct AreaCard: View {
    @Environment(AppModel.self) private var app
    var onChange: () -> Void

    var body: some View {
        Button(action: onChange) {
            HStack(spacing: 12) {
                SymbolBadge(systemName: "mappin.and.ellipse", size: 44)
                VStack(alignment: .leading, spacing: 2) {
                    if let s = app.currentState {
                        Text("\(app.t("your_area")) · \(app.locations.zones[s.zone] ?? "")").font(.caption).foregroundStyle(.secondary)
                        Text(app.areaText).font(.headline).multilineTextAlignment(.leading)
                    } else {
                        Text(app.t("set_area")).font(.headline)
                        Text("37 states · 774 LGAs").font(.caption).foregroundStyle(.secondary)
                    }
                }
                Spacer()
                Text(app.hasArea ? app.t("change") : "").font(.subheadline.weight(.semibold)).foregroundStyle(Color.brandCoral)
                Image(systemName: "chevron.right").foregroundStyle(.tertiary)
            }
            .glassTile(selected: false, radius: 24)
        }
        .buttonStyle(.plain)
    }
}

/// Pick a state, then one of its LGAs (searchable), or the whole state.
struct AreaPickerView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List(app.locations.states) { s in
                NavigationLink {
                    LGAListView(state: s) { lga in app.setArea(state: s.name, lga: lga); dismiss() }
                } label: {
                    LabeledContent {
                        Text("\(s.lgas.count) LGAs").monospacedDigit()
                    } label: {
                        Text(s.label)
                        Text("\(app.locations.zones[s.zone] ?? "") · \(s.capital)")
                    }
                }
                .listRowBackground(app.stateName == s.name ? Color.brandCoral.opacity(0.12) : nil)
            }
            .navigationTitle(app.t("state"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
        }
    }
}

struct LGAListView: View {
    @Environment(AppModel.self) private var app
    let state: NigeriaLocations.State
    var onPick: (String) -> Void
    @State private var query = ""

    private var shown: [String] {
        let q = TriageEngine.normalize(query)
        return q.isEmpty ? state.lgas : state.lgas.filter { TriageEngine.normalize($0).contains(q) }
    }

    var body: some View {
        List {
            if query.isEmpty {
                Button { onPick("") } label: { Label("Whole state", systemImage: "map") }
            }
            ForEach(shown, id: \.self) { lga in
                Button { onPick(lga) } label: {
                    HStack {
                        Text(lga).foregroundStyle(.primary)
                        Spacer()
                        if app.stateName == state.name && app.lga == lga { Image(systemName: "checkmark").foregroundStyle(Color.brandCoral) }
                    }
                }
            }
        }
        .searchable(text: $query, prompt: app.t("search_lga"))
        .navigationTitle(state.label)
    }
}

/// Find a doctor by specialty: search the user's LGA on the map, talk to a doctor now, or verify a licence.
struct DoctorFinderView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    let specialty: NigeriaLocations.Specialty
    @State private var showTeleconsult = false
    @State private var showArea = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text(app.t("find_doctor_sub")).foregroundStyle(.secondary)
                    if app.inNigeria && !app.hasArea { AreaCard { showArea = true } }
                    NavigationLink {
                        CareMapView(category: .clinic, customQuery: specialty.q, title: specialty.name)
                    } label: {
                        Label("\(app.t("search_in")) \(app.hasArea ? app.areaText : app.t("nearby").lowercased())", systemImage: "magnifyingglass")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glassProminent).controlSize(.large)
                    Button { showTeleconsult = true } label: {
                        Label(app.t("talk_doctor"), systemImage: "video.fill").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glass).controlSize(.large)
                    if app.inNigeria, let mdcn = app.locations.directories.first(where: { $0.id == "mdcn" }), let url = URL(string: mdcn.url) {
                        VStack(alignment: .leading, spacing: 6) {
                            Label(app.t("verify_doctor"), systemImage: "checkmark.seal.fill").font(.headline)
                            Text(mdcn.what).font(.subheadline).foregroundStyle(.secondary)
                            Link("mdcn.gov.ng", destination: url)
                        }
                        .glassCard()
                    }
                    Text(app.t("demo_note")).font(.footnote).foregroundStyle(.secondary)
                }
                .padding()
            }
            .brandScreen()
            .navigationTitle(specialty.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
            .sheet(isPresented: $showTeleconsult) { TeleconsultView(person: nil, level: nil) }
            .sheet(isPresented: $showArea) { AreaPickerView() }
        }
    }
}

struct EmergencyNumbersCard: View {
    @Environment(AppModel.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("\(app.t("emergency")) · \(app.country.name)").font(.headline)
            ForEach(app.country.numbers) { n in
                if let url = URL(string: "tel:\(n.n)") {
                    Link(destination: url) {
                        HStack {
                            Image(systemName: "phone.fill")
                            Text(n.label)
                            Spacer()
                            Text(n.n).font(.title2.weight(.bold)).monospacedDigit()
                        }
                        .padding(.horizontal, 14).padding(.vertical, 10)
                        .frame(maxWidth: .infinity)
                    }
                    .foregroundStyle(.primary)
                    .glassEffect(.regular.tint(Color.level(3).opacity(0.25)).interactive(), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                    .accessibilityLabel("\(n.label) \(n.n)")
                }
            }
        }
        .glassCard()
    }
}

/// Full-screen map of care, Maps-style. Searches inside the user's LGA (geocoded) when set,
/// else around their location; `customQuery` searches for a named hospital or a specialty.
struct CareMapView: View {
    @Environment(AppModel.self) private var app
    @State var category: CareCategory
    var customQuery: String? = nil
    var title: String? = nil
    @State private var position: MapCameraPosition = .userLocation(fallback: .region(Self.fallbackRegion))
    @State private var region = Self.fallbackRegion
    @State private var items: [MKMapItem] = []
    @State private var searching = false
    @State private var locator = CLLocationManager()

    // Lagos, used until we know the user's area or location.
    static let fallbackRegion = MKCoordinateRegion(center: CLLocationCoordinate2D(latitude: 6.5244, longitude: 3.3792),
                                                   span: MKCoordinateSpan(latitudeDelta: 0.12, longitudeDelta: 0.12))

    var body: some View {
        Map(position: $position) {
            UserAnnotation()
            ForEach(items, id: \.self) { item in
                Marker(item: item).tint(category.color)
            }
        }
        .mapControls { MapUserLocationButton(); MapCompass(); MapScaleView() }
        .onMapCameraChange(frequency: .onEnd) { ctx in region = ctx.region }
        .safeAreaInset(edge: .top) {
            if customQuery == nil {
                Picker("", selection: $category) {
                    ForEach(CareCategory.allCases) { Text(app.t($0.titleKey)).tag($0) }
                }
                .pickerStyle(.segmented)
                .padding(6)
                .glassEffect(in: Capsule())
                .padding(.horizontal)
            }
        }
        .safeAreaInset(edge: .bottom) { resultsStrip }
        .navigationTitle(title ?? app.t(category.titleKey))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { Task { await search(useVisibleRegion: true) } } label: { Image(systemName: "arrow.clockwise") }
                    .accessibilityLabel("Search this area")
            }
        }
        .task(id: category) {
            locator.requestWhenInUseAuthorization()
            await search(useVisibleRegion: false)
        }
    }

    private var resultsStrip: some View {
        ScrollView(.horizontal) {
            GlassEffectContainer(spacing: 12) {
                HStack(spacing: 12) {
                    if searching { ProgressView().padding().glassEffect() }
                    if !searching && items.isEmpty {
                        Text("No results here yet. Move the map and tap refresh.").font(.subheadline).padding().glassEffect(in: RoundedRectangle(cornerRadius: 20))
                    }
                    ForEach(items, id: \.self) { item in resultCard(item) }
                }
                .padding(.horizontal).padding(.bottom, 8)
            }
        }
        .scrollIndicators(.hidden)
    }

    private func resultCard(_ item: MKMapItem) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(item.name ?? app.t(category.titleKey)).font(.headline).lineLimit(2)
            if let d = distance(to: item) {
                Text(d).font(.subheadline).foregroundStyle(.secondary)
            }
            HStack {
                Button {
                    item.openInMaps(launchOptions: [MKLaunchOptionsDirectionsModeKey: MKLaunchOptionsDirectionsModeDriving])
                } label: { Label("Directions", systemImage: "arrow.triangle.turn.up.right.diamond.fill") }
                .buttonStyle(.glassProminent).tint(category.color)
                if let phone = item.phoneNumber, let url = URL(string: "tel:\(phone.filter { $0.isNumber || $0 == "+" })") {
                    Link(destination: url) { Image(systemName: "phone.fill") }.buttonStyle(.glass)
                }
            }
        }
        .padding(14)
        .frame(width: 250, alignment: .leading)
        .glassEffect(in: RoundedRectangle(cornerRadius: 24, style: .continuous))
    }

    private func distance(to item: MKMapItem) -> String? {
        guard let me = locator.location else { return nil }
        let c = item.placemark.coordinate
        let meters = me.distance(from: CLLocation(latitude: c.latitude, longitude: c.longitude))
        return Measurement(value: meters / 1000, unit: UnitLength.kilometers).formatted(.measurement(width: .abbreviated, numberFormatStyle: .number.precision(.fractionLength(1))))
    }

    /// Where to search: the visible map (on refresh), else the user's LGA/state, else their location, else Lagos.
    private func searchRegion(useVisibleRegion: Bool) async -> MKCoordinateRegion {
        if useVisibleRegion { return region }
        if app.hasArea,
           let place = try? await CLGeocoder().geocodeAddressString("\(app.areaText), Nigeria").first,
           let c = place.location?.coordinate {
            let meters: CLLocationDistance = app.lga.isEmpty ? 80_000 : 15_000
            return MKCoordinateRegion(center: c, latitudinalMeters: meters, longitudinalMeters: meters)
        }
        if let me = locator.location { return MKCoordinateRegion(center: me.coordinate, latitudinalMeters: 8000, longitudinalMeters: 8000) }
        return region
    }

    private func search(useVisibleRegion: Bool) async {
        searching = true
        defer { searching = false }
        let area = await searchRegion(useVisibleRegion: useVisibleRegion)
        if !useVisibleRegion { withAnimation(.smooth) { position = .region(area) } }
        let req = MKLocalSearch.Request()
        req.naturalLanguageQuery = customQuery ?? category.query
        req.region = area
        req.resultTypes = .pointOfInterest
        if customQuery == nil {
            switch category {
            case .hospital: req.pointOfInterestFilter = MKPointOfInterestFilter(including: [.hospital])
            case .pharmacy: req.pointOfInterestFilter = MKPointOfInterestFilter(including: [.pharmacy])
            case .clinic, .phc: break
            }
        }
        let found = (try? await MKLocalSearch(request: req).start())?.mapItems ?? []
        let center = CLLocation(latitude: area.center.latitude, longitude: area.center.longitude)
        let here = locator.location ?? center
        items = found.sorted { a, b in
            let la = CLLocation(latitude: a.placemark.coordinate.latitude, longitude: a.placemark.coordinate.longitude)
            let lb = CLLocation(latitude: b.placemark.coordinate.latitude, longitude: b.placemark.coordinate.longitude)
            return here.distance(from: la) < here.distance(from: lb)
        }
    }
}

/// Paid teleconsult (the main revenue line: commission per consult). Demo slots until medical partners are onboard.
struct TeleconsultView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    let person: Person?
    let level: Int?
    @State private var booked: String?

    private struct Option: Identifiable { let name: String; let price: Double; let wait: String; let sf: String; var id: String { name } }
    private let options = [
        Option(name: "General practitioner", price: 3500, wait: "15 min", sf: "stethoscope"),
        Option(name: "Children’s doctor (paediatrics)", price: 5000, wait: "30 min", sf: "figure.and.child.holdinghands"),
        Option(name: "Women’s health / antenatal", price: 5000, wait: "45 min", sf: "heart.text.square.fill"),
        Option(name: "Mental health counsellor", price: 6000, wait: "Today", sf: "brain.head.profile")
    ]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    if let booked {
                        VStack(spacing: 10) {
                            Image(systemName: "checkmark.circle.fill").font(.system(size: 54)).foregroundStyle(Color.level(0))
                                .symbolEffect(.bounce, value: booked)
                            Text(app.t("booked")).font(.title2.bold())
                            Text("\(booked) · \(app.t("doctor_report")) ✓").foregroundStyle(.secondary)
                        }
                        .frame(maxWidth: .infinity).glassCard()
                    } else {
                        Text(app.t("telemed_sub")).foregroundStyle(.secondary)
                        ForEach(options) { o in
                            HStack(spacing: 12) {
                                SymbolBadge(systemName: o.sf)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(o.name).font(.headline)
                                    HStack(spacing: 6) {
                                        Text("Next: \(o.wait) ·")
                                        Text(price(o.price)).monospacedDigit()
                                        if app.plan == .family { Text("−20%").font(.caption.bold()).foregroundStyle(Color.brandCoral) }
                                    }
                                    .font(.subheadline).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Button(app.t("book")) { withAnimation(.smooth) { booked = o.name } }
                                    .buttonStyle(.glassProminent)
                            }
                            .glassCard(radius: 22, padding: 14)
                        }
                    }
                    Text(app.t("demo_note")).font(.footnote).foregroundStyle(.secondary)
                }
                .padding()
            }
            .brandScreen()
            .navigationTitle(app.t("telemed"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
        }
        .presentationDetents([.medium, .large])
    }

    private func price(_ base: Double) -> String {
        "\(app.country.currency)\(Int(base * app.plan.teleconsultDiscount).formatted())"
    }
}

/// Pharmacy referral code + QR: the pharmacist sees the check summary; FirstSign earns a referral fee.
struct ReferralView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    let entry: DiaryEntry

    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                Text(app.t("pharmacy_ref_sub")).multilineTextAlignment(.center).foregroundStyle(.secondary)
                if let img = qr(entry.referralCode) {
                    Image(uiImage: img).interpolation(.none).resizable().scaledToFit().frame(width: 200, height: 200)
                        .padding(16).background(.white, in: RoundedRectangle(cornerRadius: 24))
                }
                Text(entry.referralCode).font(.system(size: 30, weight: .bold, design: .monospaced)).kerning(3)
                HStack {
                    Text(app.displayName(entry.person))
                    if let l = entry.level { LevelPill(level: l) }
                }
                NavigationLink { CareMapView(category: .pharmacy) } label: {
                    Label(app.t("find_pharmacy"), systemImage: "mappin.and.ellipse").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent).controlSize(.large)
                Text(app.t("demo_note")).font(.footnote).foregroundStyle(.secondary)
            }
            .padding()
            .glassCard()
            .padding()
            .frame(maxHeight: .infinity, alignment: .top)
            .brandScreen()
            .navigationTitle(app.t("pharmacy_ref"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
        }
    }

    private func qr(_ text: String) -> UIImage? {
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(text.utf8)
        guard let out = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 10, y: 10)),
              let cg = CIContext().createCGImage(out, from: out.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}

/// One tap from anywhere: numbers to call, nearest hospital, and the danger signs.
struct EmergencySheet: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    EmergencyNumbersCard()
                    NavigationLink { CareMapView(category: .hospital) } label: {
                        Label(app.t("find_hospital"), systemImage: "cross.fill").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glassProminent).tint(Color.level(3)).controlSize(.large)
                    VStack(alignment: .leading, spacing: 10) {
                        Text(app.t("watch_for")).font(.headline)
                        ForEach(app.kb.redFlags.prefix(9)) { f in
                            Label(app.L(f.name), systemImage: f.sf).foregroundStyle(.primary)
                        }
                    }
                    .glassCard()
                }
                .padding()
            }
            .brandScreen()
            .navigationTitle(app.t("emergency"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
        }
        .presentationDetents([.medium, .large])
    }
}
