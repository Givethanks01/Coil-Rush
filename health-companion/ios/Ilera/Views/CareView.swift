import SwiftUI
import SwiftData
import MapKit
import CoreImage.CIFilterBuiltins

enum CareCategory: String, CaseIterable, Identifiable {
    case hospital, clinic, pharmacy
    var id: String { rawValue }
    var query: String { rawValue }
    var sf: String {
        switch self {
        case .hospital: "cross.fill"
        case .clinic: "building.2.fill"
        case .pharmacy: "pills.fill"
        }
    }
    var color: Color {
        switch self {
        case .hospital: .level(3)
        case .clinic: .level(2)
        case .pharmacy: .level(1)
        }
    }
    var titleKey: String { "find_\(rawValue)" }
}

/// Get care: emergency numbers, nearby care, teleconsult, pharmacy referral and plans.
struct CareView: View {
    @Environment(AppModel.self) private var app
    @Query(filter: #Predicate<DiaryEntry> { $0.kind == "check" }, sort: \DiaryEntry.date, order: .reverse)
    private var checks: [DiaryEntry]
    @State private var showTeleconsult = false
    @State private var showPlans = false
    @State private var showReferral = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    EmergencyNumbersCard()

                    SectionTitle(text: app.t("nearby"))
                    GlassEffectContainer(spacing: 10) {
                        VStack(spacing: 10) {
                            ForEach(CareCategory.allCases) { c in
                                NavigationLink { CareMapView(category: c) } label: {
                                    HStack(spacing: 12) {
                                        SymbolBadge(systemName: c.sf, color: c.color)
                                        Text(app.t(c.titleKey)).font(.headline)
                                        Spacer()
                                        Image(systemName: "chevron.right").foregroundStyle(.tertiary)
                                    }
                                    .glassTile(selected: false)
                                }
                                .buttonStyle(.plain)
                            }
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

                    Button { showPlans = true } label: {
                        HStack(spacing: 12) {
                            SymbolBadge(systemName: "crown.fill", color: .ileraCoral, size: 44)
                            VStack(alignment: .leading) {
                                Text(app.t("plans_title")).font(.headline)
                                Text("\(app.t("current_plan")): \(app.t(app.plan == .family ? "plan_family" : "plan_free"))").font(.footnote).foregroundStyle(.secondary)
                            }
                            Spacer()
                            Text(app.t("upgrade")).font(.subheadline.weight(.semibold)).foregroundStyle(Color.ileraCoral)
                        }
                        .glassTile(selected: false)
                    }
                    .buttonStyle(.plain)
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .ileraScreen()
            .navigationTitle(app.t("care_title"))
            .screenToolbar()
            .sheet(isPresented: $showTeleconsult) { TeleconsultView(person: nil, level: checks.first?.level) }
            .sheet(isPresented: $showPlans) { PlansView() }
            .sheet(isPresented: $showReferral) { if let e = checks.first { ReferralView(entry: e) } }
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

/// Full-screen map of nearby care, Maps-style: glass category switcher on top, result cards at the bottom.
struct CareMapView: View {
    @Environment(AppModel.self) private var app
    @State var category: CareCategory
    @State private var position: MapCameraPosition = .userLocation(fallback: .region(Self.fallbackRegion))
    @State private var region = Self.fallbackRegion
    @State private var items: [MKMapItem] = []
    @State private var searching = false
    @State private var locator = CLLocationManager()

    // Lagos, used until the user allows location.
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
            Picker("", selection: $category) {
                ForEach(CareCategory.allCases) { Text(app.t($0.titleKey)).tag($0) }
            }
            .pickerStyle(.segmented)
            .padding(6)
            .glassEffect(in: Capsule())
            .padding(.horizontal)
        }
        .safeAreaInset(edge: .bottom) { resultsStrip }
        .navigationTitle(app.t(category.titleKey))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { Task { await search() } } label: { Image(systemName: "arrow.clockwise") }
                    .accessibilityLabel("Search this area")
            }
        }
        .task(id: category) {
            locator.requestWhenInUseAuthorization()
            try? await Task.sleep(for: .milliseconds(400))
            await search()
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

    private func search() async {
        searching = true
        defer { searching = false }
        let req = MKLocalSearch.Request()
        req.naturalLanguageQuery = category.query
        req.region = locator.location.map { MKCoordinateRegion(center: $0.coordinate, latitudinalMeters: 8000, longitudinalMeters: 8000) } ?? region
        req.resultTypes = .pointOfInterest
        switch category {
        case .hospital: req.pointOfInterestFilter = MKPointOfInterestFilter(including: [.hospital])
        case .pharmacy: req.pointOfInterestFilter = MKPointOfInterestFilter(including: [.pharmacy])
        case .clinic: break
        }
        let found = (try? await MKLocalSearch(request: req).start())?.mapItems ?? []
        let here = locator.location
        items = found.sorted { a, b in
            guard let here else { return false }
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
                                        if app.plan == .family { Text("−20%").font(.caption.bold()).foregroundStyle(Color.ileraCoral) }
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
            .ileraScreen()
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

/// Pharmacy referral code + QR: the pharmacist sees the check summary; Ilera earns a referral fee.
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
            .ileraScreen()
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
            .ileraScreen()
            .navigationTitle(app.t("emergency"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
        }
        .presentationDetents([.medium, .large])
    }
}
