import SwiftUI
import SwiftData

struct FlowSeed: Identifiable {
    let id = UUID()
    var draft: CheckDraft
    var startStep: Int
}

/// Home: say what's wrong, see what today needs for the person you picked, and reach the health tools.
struct CheckHomeView: View {
    private enum Sheet: String, Identifiable { case breath, vaccines, medicines, card, addPerson, area, remedy; var id: String { rawValue } }

    @Environment(AppModel.self) private var app
    @Query(sort: \Person.createdAt) private var people: [Person]
    @Query(sort: \Medicine.createdAt) private var meds: [Medicine]
    @Query(filter: #Predicate<DiaryEntry> { $0.kind == "check" }, sort: \DiaryEntry.date, order: .reverse)
    private var checks: [DiaryEntry]
    @State private var text = ""
    @State private var flow: FlowSeed?
    @State private var sheet: Sheet?
    @FocusState private var askFocused: Bool
    @Binding var voice: Bool

    private let quick = ["fever", "cough", "diarrhoea", "vomiting", "headache", "belly", "rash", "breathing"]
    private var person: Person? { people.first { $0.id == app.activePersonID } ?? people.first }
    private var active: [Medicine] { meds.filter { !$0.state.over && !$0.state.complete } }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    PersonStrip(people: people, selected: person?.id, onAdd: { sheet = .addPerson }) { app.activePersonID = $0.id }
                    ask
                    if app.inNigeria && !app.hasArea { AreaCard { sheet = .area } }
                    today
                    SectionTitle(text: app.t("hm_tools"))
                    tools
                    SectionTitle(text: app.t("common_symptoms"))
                    FlowLayout {
                        ForEach(quick, id: \.self) { id in
                            if let s = app.kb.symptom(id) {
                                Button { start(symptoms: [id]) } label: {
                                    Label(app.L(s.name), systemImage: s.sf).font(.subheadline.weight(.medium)).padding(.horizontal, 14).frame(minHeight: 44)
                                        .background(Color(uiColor: .secondarySystemGroupedBackground), in: Capsule())
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                    remedyTeaser
                    Text(app.t("disclaimer")).font(.footnote).foregroundStyle(.secondary).padding(.top, 8)
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .brandScreen()
            .navigationTitle(greeting)
            .screenToolbar()
            .sheet(item: $flow) { CheckFlowView(seed: $0) }
            .sheet(isPresented: $voice) { VoiceView { ask($0) } }
            .sheet(item: $sheet) { s in
                switch s {
                case .breath: BreathCounterView { p, n in after { flow = FlowSeed(draft: CheckDraft(personID: p?.id, breaths: n), startStep: 1) } }
                case .vaccines: VaccinesView()
                case .medicines: MedicinesView()
                case .card: HealthCardView()
                case .addPerson: PersonEditor(person: nil)
                case .area: AreaPickerView()
                case .remedy:
                    NavigationStack { ScrollView { RemedyHero(remedy: app.discover.weekly(app.discover.remedies)).padding() }.brandScreen() }
                }
            }
        }
    }

    private var greeting: String {
        let h = Calendar.current.component(.hour, from: .now)
        return app.t(h < 12 ? "good_morning" : h < 17 ? "good_afternoon" : "good_evening")
    }

    // MARK: Ask

    private var ask: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(app.t("greeting")).font(.title2.bold()).frame(maxWidth: 230, alignment: .leading)
            TextField(app.t("ask_placeholder"), text: $text, prompt: Text(app.t("ask_placeholder")).foregroundStyle(.white.opacity(0.7)), axis: .vertical)
                .lineLimit(2...5).focused($askFocused).submitLabel(.go)
                .padding(14).background(.white.opacity(0.14), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            HStack(spacing: 10) {
                Button { askFocused = false; voice = true } label: { Label(app.t("vc_speak"), systemImage: "mic.fill").frame(maxWidth: .infinity) }
                    .tint(.brandCoral).buttonStyle(.borderedProminent)
                Button { text.trimmingCharacters(in: .whitespaces).isEmpty ? start(symptoms: []) : ask(text) } label: { Text(app.t("ask_go")).foregroundStyle(Color.brandInk).frame(maxWidth: .infinity) }
                    .tint(.white).buttonStyle(.borderedProminent)
            }
            .buttonBorderShape(.capsule).controlSize(.large).fontWeight(.semibold)
        }
        .foregroundStyle(.white)
        .padding(20)
        .background {
            ZStack(alignment: .topTrailing) {
                LinearGradient(colors: [Color(hex: "#0F8F83"), .brandInk], startPoint: .bottomLeading, endPoint: .topTrailing)
                RadialGradient(colors: [.brandCoral.opacity(0.7), .clear], center: .topTrailing, startRadius: 0, endRadius: 190)
                PulseShape().stroke(.white.opacity(0.5), style: StrokeStyle(lineWidth: 7, lineCap: .round, lineJoin: .round)).frame(width: 130, height: 130).offset(x: 14, y: -26)
            }
            .clipShape(RoundedRectangle(cornerRadius: 32, style: .continuous))
        }
        .environment(\.colorScheme, .dark)
    }

    private func ask(_ t: String) {
        askFocused = false
        let d = app.draft(from: t, people: people)
        text = ""
        after { flow = FlowSeed(draft: d, startStep: people.count > 1 ? 0 : 1) }
    }

    private func start(symptoms: [String]) {
        flow = FlowSeed(draft: CheckDraft(personID: person?.id, symptoms: symptoms), startStep: people.count > 1 ? 0 : 1)
    }

    /// One sheet has to finish closing before the next can open.
    private func after(_ work: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + 0.45, execute: work) }

    // MARK: Today

    @ViewBuilder private var today: some View {
        if let p = person {
            let mine = active.filter { $0.person?.id == p.id }, due = Tracker.summary(app.vaccinePlan(p)).due, last = checks.first { $0.person?.id == p.id }
            SectionTitle(text: "\(app.t("hm_today")) · \(app.displayName(p))")
            VStack(spacing: 0) {
                if p.hasSCD { row("exclamationmark.triangle.fill", Color.level(3), "\(app.t("hc_geno")) \(p.genotype)", app.t("hc_scd")) { sheet = .card } }
                ForEach(mine) { m in
                    HStack(spacing: 12) {
                        IconSquare(systemName: "pills.fill", color: .purple)
                        VStack(alignment: .leading) { Text(m.name); Text(m.dose).font(.subheadline).foregroundStyle(.secondary) }
                        Spacer()
                        ForEach(m.state.today) { d in
                            Button { m.toggle(d.key); remind() } label: {
                                VStack(spacing: 3) {
                                    Image(systemName: d.taken ? "checkmark.circle.fill" : "circle").font(.title).foregroundStyle(d.taken ? Color.level(0) : Color.secondary.opacity(0.5))
                                    Text(d.time).font(.caption2).monospacedDigit().foregroundStyle(.secondary)
                                }
                                .frame(minWidth: 44)
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("\(m.name) \(d.time)\(d.taken ? ", " + app.t("md_taken") : "")")
                        }
                    }
                    .padding(.vertical, 12)
                    Divider().padding(.leading, 44)
                }
                if due > 0 { row("syringe.fill", .cyan, app.t("vx_title"), "\(due) · \(app.t("vx_due"))") { sheet = .vaccines } }
                if let last, let l = last.level { row(app.kb.level(l).sf, Color.level(l), app.levelTitle(l), "\(app.t("hm_last")) · \(last.date.formatted(.dateTime.day().month(.abbreviated)))") { flow = FlowSeed(draft: CheckDraft(personID: p.id, symptoms: last.symptoms), startStep: 1) } }
                if mine.isEmpty && due == 0 && last == nil && !p.hasSCD {
                    Label(app.t("hm_clear"), systemImage: "checkmark.circle.fill").foregroundStyle(.secondary).frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 14)
                }
            }
            .card(padding: 14)
            .sensoryFeedback(.success, trigger: mine.reduce(0) { $0 + $1.taken.count })
        }
    }

    private func row(_ icon: String, _ color: Color, _ title: String, _ sub: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                IconSquare(systemName: icon, color: color)
                VStack(alignment: .leading, spacing: 1) { Text(title); Text(sub).font(.subheadline).foregroundStyle(.secondary).multilineTextAlignment(.leading) }
                Spacer()
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
            .padding(.vertical, 12).contentShape(.rect)
        }
        .buttonStyle(.plain)
    }

    private func remind() {
        let title = app.t("md_title")
        Task { await MedicineReminders.refresh(meds, title: title) { app.displayName($0) } }
    }

    // MARK: Tools

    private var tools: some View {
        let kid = people.filter { $0.ageNow < 120 && $0.birthDate != nil }.min { $0.ageNow < $1.ageNow }
        let vax = kid.map { Tracker.summary(app.vaccinePlan($0)) }
        let doses = active.map(\.state), taken = doses.reduce(0) { $0 + $1.taken }, total = doses.reduce(0) { $0 + $1.total }
        return LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
            tool("wind", .blue, "br_title", app.t("br_60"), nil) { sheet = .breath }
            tool("syringe.fill", .cyan, "vx_title", vax.map { "\(app.displayName(kid)) · \($0.given)/\($0.total)" } ?? app.t("vx_sub"), vax.map { Double($0.given) / Double(max(1, $0.total)) }) { sheet = .vaccines }
            tool("pills.fill", .purple, "md_title", total > 0 ? "\(taken)/\(total) \(app.t("md_doses"))" : app.t("md_none"), total > 0 ? Double(taken) / Double(total) : nil) { sheet = .medicines }
            tool("person.text.rectangle.fill", .brandCoral, "hc_title", [person?.genotype, person?.bloodGroup].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · "), nil) { sheet = .card }
        }
    }

    private func tool(_ icon: String, _ color: Color, _ key: String, _ sub: String, _ progress: Double?, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 4) {
                IconSquare(systemName: icon, color: color, size: 42).padding(.bottom, 8)
                Text(app.t(key)).font(.headline)
                Text(sub.isEmpty ? app.t("hc_unset") : sub).font(.subheadline).foregroundStyle(.secondary).lineLimit(2).multilineTextAlignment(.leading)
                Spacer(minLength: 0)
                if let progress { ProgressView(value: progress).tint(color) }
            }
            .frame(minHeight: 126, alignment: .topLeading)
            .card(padding: 16)
        }
        .buttonStyle(.plain)
    }

    /// This week's home remedy, one tap from home.
    private var remedyTeaser: some View {
        let r = app.discover.weekly(app.discover.remedies)
        return Button { sheet = .remedy } label: {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("\(app.t("remedy_week")) · \(app.t("week_n")) \(DiscoverContent.isoWeek())").font(.subheadline.weight(.semibold)).opacity(0.88)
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
            .background(LinearGradient(colors: [Color(hex: "#0F8F83"), .brandInk], startPoint: .topLeading, endPoint: .bottomTrailing),
                        in: RoundedRectangle(cornerRadius: 26, style: .continuous))
        }
        .buttonStyle(.plain)
        .padding(.top, 8)
    }
}
