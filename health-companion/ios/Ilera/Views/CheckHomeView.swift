import SwiftUI
import SwiftData

struct FlowSeed: Identifiable {
    let id = UUID()
    var draft: CheckDraft
    var startStep: Int
}

/// Home: describe it in your own words, pick who is sick, or tap a common symptom.
struct CheckHomeView: View {
    @Environment(AppModel.self) private var app
    @Query(sort: \Person.createdAt) private var people: [Person]
    @Query(filter: #Predicate<DiaryEntry> { $0.kind == "check" }, sort: \DiaryEntry.date, order: .reverse)
    private var checks: [DiaryEntry]
    @State private var text = ""
    @State private var flow: FlowSeed?
    @State private var addingPerson = false
    @State private var showArea = false
    @State private var showRemedy = false
    @FocusState private var askFocused: Bool

    private let quick = ["fever", "cough", "diarrhoea", "vomiting", "headache", "belly", "rash", "breathing"]
    private let columns = [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text(app.t("tagline")).font(.subheadline).foregroundStyle(.secondary)

                    askCard

                    if app.inNigeria && !app.hasArea { AreaCard { showArea = true } }

                    SectionTitle(text: app.t("who_is_sick"))
                    ScrollView(.horizontal) {
                        GlassEffectContainer(spacing: 14) {
                            HStack(spacing: 14) {
                                ForEach(people) { p in
                                    Button { app.activePersonID = p.id } label: {
                                        VStack(spacing: 6) {
                                            Avatar(initial: String(app.displayName(p).prefix(1)).uppercased(), selected: app.activePersonID == p.id)
                                            Text(app.displayName(p)).font(.caption).lineLimit(1).frame(width: 72)
                                        }
                                    }
                                    .buttonStyle(.plain)
                                    .accessibilityAddTraits(app.activePersonID == p.id ? .isSelected : [])
                                }
                                Button { addingPerson = true } label: {
                                    VStack(spacing: 6) {
                                        Image(systemName: "plus").font(.title2).frame(width: 60, height: 60)
                                            .glassEffect(.regular.interactive(), in: Circle())
                                        Text(app.t("add_person")).font(.caption).lineLimit(1).frame(width: 72)
                                    }
                                }
                                .buttonStyle(.plain)
                            }
                            .padding(.vertical, 4)
                        }
                    }
                    .scrollIndicators(.hidden)

                    SectionTitle(text: app.t("symptoms_title"))
                    LazyVGrid(columns: columns, spacing: 10) {
                        ForEach(quick, id: \.self) { id in
                            if let s = app.kb.symptom(id) {
                                Button { start(symptoms: [id]) } label: {
                                    HStack(spacing: 10) {
                                        SymbolBadge(systemName: s.sf)
                                        Text(app.L(s.name)).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                                    }
                                    .glassTile(selected: false)
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }

                    remedyTeaser

                    if !checks.isEmpty {
                        SectionTitle(text: app.t("recent"))
                        ForEach(checks.prefix(3)) { EntryRow(entry: $0) }
                    }

                    Text(app.t("disclaimer")).font(.footnote).foregroundStyle(.secondary).padding(.top, 8)
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .ileraScreen()
            .navigationTitle(app.t("app_name"))
            .screenToolbar()
            .sheet(item: $flow) { CheckFlowView(seed: $0) }
            .sheet(isPresented: $addingPerson) { PersonEditor(person: nil) }
            .sheet(isPresented: $showArea) { AreaPickerView() }
            .sheet(isPresented: $showRemedy) {
                NavigationStack {
                    ScrollView { RemedyHero(remedy: app.discover.weekly(app.discover.remedies)).padding() }
                        .ileraScreen()
                }
                .presentationDetents([.large])
            }
        }
    }

    /// This week's home remedy, one tap from home.
    private var remedyTeaser: some View {
        let r = app.discover.weekly(app.discover.remedies)
        return Button { showRemedy = true } label: {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("\(app.t("remedy_week")) · \(app.t("week_n")) \(DiscoverContent.isoWeek())").font(.caption.weight(.semibold)).opacity(0.85)
                    Text(app.L(r.title)).font(.title3.weight(.bold)).multilineTextAlignment(.leading)
                    Text("\(app.t("good_for")): \(r.for)").font(.subheadline).opacity(0.9)
                }
                Spacer()
                Image(systemName: r.sf).font(.title2).frame(width: 48, height: 48)
                    .background(.white.opacity(0.2), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            .foregroundStyle(.white)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(LinearGradient(colors: [.ileraTeal, Color(hex: "#0A4F49")], startPoint: .topLeading, endPoint: .bottomTrailing),
                        in: RoundedRectangle(cornerRadius: 26, style: .continuous))
        }
        .buttonStyle(.plain)
        .padding(.top, 8)
    }

    private var askCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(app.t("greeting")).font(.headline)
            Text(app.t("ask_examples")).font(.footnote).foregroundStyle(.secondary)
            TextField(app.t("ask_placeholder"), text: $text, axis: .vertical)
                .lineLimit(3...6)
                .focused($askFocused)
                .padding(14)
                .background(.background.opacity(0.5), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            Button { startFromText() } label: {
                Label(app.t("ask_go"), systemImage: "sparkles").frame(maxWidth: .infinity)
            }
            .buttonStyle(.glassProminent)
            .controlSize(.large)
        }
        .glassCard()
    }

    private func startFromText() {
        let parsed = TriageEngine.parse(app.kb, text)
        var pid = app.activePersonID
        if parsed.hint == .child, let c = people.first(where: \.isChild) { pid = c.id }
        if parsed.hint == .elder, let e = people.first(where: \.isElder) { pid = e.id }
        var d = CheckDraft(personID: pid, symptoms: parsed.symptoms)
        d.days = parsed.days.map(TriageEngine.bucketDays) ?? 0
        d.temperature = parsed.temperature
        d.note = String(text.prefix(400))
        askFocused = false
        flow = FlowSeed(draft: d, startStep: people.count > 1 ? 0 : 1)
        text = ""
    }

    private func start(symptoms: [String]) {
        flow = FlowSeed(draft: CheckDraft(personID: app.activePersonID, symptoms: symptoms), startStep: people.count > 1 ? 0 : 1)
    }
}
