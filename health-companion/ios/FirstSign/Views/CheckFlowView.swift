import SwiftUI
import SwiftData

/// The check: who → danger signs (always first) → symptoms → details → advice.
struct CheckFlowView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Person.createdAt) private var people: [Person]

    @State private var draft: CheckDraft
    @State private var step: Int
    @State private var result: TriageResult?
    @State private var entry: DiaryEntry?
    @State private var addingPerson = false
    @State private var counting = false
    @State private var tempText = ""

    private let columns = [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)]
    private struct DayOption: Identifiable { let id: Int; let key: String }
    private let dayOptions = [DayOption(id: 0, key: "d_today"), DayOption(id: 1, key: "d_1"), DayOption(id: 2, key: "d_2"),
                              DayOption(id: 3, key: "d_3"), DayOption(id: 7, key: "d_7"), DayOption(id: 14, key: "d_14")]
    private let tempOptions: [Double?] = [nil, 37.5, 38, 38.5, 39, 39.5, 40]

    init(seed: FlowSeed) {
        _draft = State(initialValue: seed.draft)
        _step = State(initialValue: seed.startStep)
        _tempText = State(initialValue: seed.draft.temperature.map { String(format: "%.1f", $0) } ?? "")
    }

    private var person: Person? { people.first { $0.id == draft.personID } ?? people.first }

    var body: some View {
        NavigationStack {
            Group {
                if let result, let entry {
                    ResultView(result: result, entry: entry, person: person) { dismiss() }
                        .transition(.blurReplace)
                } else {
                    ScrollView {
                        VStack(alignment: .leading, spacing: 12) {
                            progress
                            switch step {
                            case 0: whoStep
                            case 1: dangerStep
                            case 2: symptomStep
                            default: detailStep
                            }
                        }
                        .padding(.horizontal)
                        .padding(.bottom, 100)
                        .animation(.smooth, value: step)
                    }
                    .safeAreaInset(edge: .bottom) { nextBar }
                }
            }
            .brandScreen()
            .navigationTitle(result == nil ? "\(app.t("new_check")) · \(app.displayName(person))" : "\(app.t("result_for")) \(app.displayName(person))")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    if result == nil && step > 0 {
                        Button { withAnimation(.smooth) { step -= 1 } } label: { Image(systemName: "chevron.left") }
                            .accessibilityLabel(app.t("back"))
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button(role: .close) { dismiss() }
                }
            }
            .sheet(isPresented: $counting) { BreathCounterView(fixed: person) { _, n in draft.breaths = n } }
            .sheet(isPresented: $addingPerson) { PersonEditor(person: nil) { draft.personID = $0.id } }
        }
        .sensoryFeedback(trigger: result) { _, new in
            guard let new else { return nil }
            return new.level == 3 ? .warning : .success
        }
    }

    private var progress: some View {
        HStack(spacing: 6) {
            ForEach(0..<4) { i in
                Capsule().fill(i == step ? Color.brandTeal : Color.secondary.opacity(0.25))
                    .frame(width: i == step ? 22 : 7, height: 7)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 4)
        .accessibilityLabel("Step \(step + 1) of 4")
    }

    // MARK: Steps

    private var whoStep: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(text: app.t("who_is_sick"))
            LazyVGrid(columns: columns, spacing: 10) {
                ForEach(people) { p in
                    Button { draft.personID = p.id } label: {
                        HStack(spacing: 10) {
                            SymbolBadge(systemName: p.ageNow < 60 ? "figure.and.child.holdinghands" : "person.fill", filled: draft.personID == p.id)
                            VStack(alignment: .leading) {
                                Text(app.displayName(p)).font(.subheadline.weight(.semibold))
                                Text(app.ageText(p.ageNow)).font(.caption).foregroundStyle(.secondary)
                            }
                        }
                        .tile(selected: draft.personID == p.id)
                    }
                    .buttonStyle(.plain)
                }
            }
            Button { addingPerson = true } label: {
                Label(app.t("add_person"), systemImage: "person.badge.plus").frame(maxWidth: .infinity)
            }
            .buttonStyle(.glass).controlSize(.large)
        }
    }

    private var dangerStep: some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionTitle(text: app.t("danger_title"))
            Text(app.t("danger_sub")).font(.subheadline).foregroundStyle(.secondary)
            ForEach(app.kb.redFlags.filter { $0.applies(ageMonths: person?.ageNow ?? 360, pregnant: person?.pregnant ?? false) }) { f in
                let on = draft.flags.contains(f.id)
                Button { toggle(&draft.flags, f.id) } label: {
                    HStack(spacing: 12) {
                        SymbolBadge(systemName: f.sf, color: Color.level(3), filled: on)
                        Text(app.L(f.name)).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                    }
                    .tile(selected: on, tint: Color.level(3))
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(on ? .isSelected : [])
                .sensoryFeedback(.selection, trigger: on)
            }
        }
    }

    private var symptomStep: some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionTitle(text: app.t("symptoms_title"))
            Text(app.t("symptoms_sub")).font(.subheadline).foregroundStyle(.secondary)
            LazyVGrid(columns: columns, spacing: 10) {
                ForEach(app.kb.symptoms) { s in
                    let on = draft.symptoms.contains(s.id)
                    Button { toggle(&draft.symptoms, s.id) } label: {
                        HStack(spacing: 10) {
                            SymbolBadge(systemName: s.sf, filled: on)
                            Text(app.L(s.name)).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                        }
                        .tile(selected: on)
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(on ? .isSelected : [])
                    .sensoryFeedback(.selection, trigger: on)
                }
            }
        }
    }

    private var detailStep: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(text: app.t("details_title"))
            VStack(alignment: .leading, spacing: 10) {
                Text(app.t("days")).font(.headline)
                FlowLayout {
                    ForEach(dayOptions) { opt in
                        Chip(title: app.t(opt.key), selected: draft.days == opt.id) { draft.days = opt.id }
                    }
                }
            }
            .card()

            VStack(alignment: .leading, spacing: 10) {
                Text(app.t("severity")).font(.headline)
                HStack(spacing: 8) {
                    ForEach(1...3, id: \.self) { n in
                        Button { draft.severity = n } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(app.t("sev_\(n)")).font(.subheadline.weight(.semibold))
                                Text(app.t("sev_\(n)_sub")).font(.caption).foregroundStyle(.secondary).multilineTextAlignment(.leading)
                            }
                            .tile(selected: draft.severity == n, radius: 18)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .card()

            VStack(alignment: .leading, spacing: 10) {
                Text(app.t("temp")).font(.headline)
                FlowLayout {
                    ForEach(tempOptions, id: \.self) { v in
                        Chip(title: v.map { String(format: $0 >= 40 ? "%.1f+ °C" : "%.1f °C", $0) } ?? app.t("temp_unknown"),
                             selected: draft.temperature == v) {
                            draft.temperature = v
                            tempText = v.map { String(format: "%.1f", $0) } ?? ""
                        }
                    }
                }
                TextField("37.0 °C", text: $tempText)
                    .keyboardType(.decimalPad)
                    .padding(12)
                    .background(.background.opacity(0.5), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                    .onChange(of: tempText) { _, new in
                        let v = Double(new.replacingOccurrences(of: ",", with: "."))
                        if let v, (34...43).contains(v) { draft.temperature = v } else if new.isEmpty { draft.temperature = nil }
                    }
            }
            .card()

            // Worth the minute for a small child: fast breathing is an early sign of pneumonia.
            if (person?.ageNow ?? 360) < 60 {
                Button { counting = true } label: {
                    HStack(spacing: 12) {
                        IconSquare(systemName: "wind", color: .blue, size: 42)
                        VStack(alignment: .leading) {
                            Text(app.t("br_title")).font(.headline)
                            Text(draft.breaths.map { "\($0) \(app.t("br_rate"))" } ?? app.t("br_60")).font(.subheadline).foregroundStyle(.secondary).monospacedDigit()
                        }
                        Spacer()
                        Image(systemName: draft.breaths == nil ? "chevron.right" : "checkmark.circle.fill").foregroundStyle(draft.breaths == nil ? Color.secondary : Color.brandTeal)
                    }
                    .card()
                }
                .buttonStyle(.plain)
            }

            VStack(alignment: .leading, spacing: 10) {
                Text(app.t("notes")).font(.headline)
                TextField(app.t("entry_note"), text: $draft.note, axis: .vertical).lineLimit(2...5)
                    .padding(12)
                    .background(.background.opacity(0.5), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .card()
        }
    }

    // MARK: Navigation

    private var nextBar: some View {
        let finishNow = step == 3 || (step == 1 && !draft.flags.isEmpty)
        let label = step == 1 && draft.flags.isEmpty ? app.t("none_of_these") : finishNow ? app.t("see_result") : app.t("next")
        let disabled = step == 2 && draft.symptoms.isEmpty
        return Button {
            if finishNow { finish() } else { withAnimation(.smooth) { step += 1 } }
        } label: {
            Label(label, systemImage: finishNow ? "checkmark.seal.fill" : "chevron.right")
                .frame(maxWidth: .infinity)
        }
        .buttonStyle(.glassProminent)
        .tint(step == 1 && !draft.flags.isEmpty ? Color.levelButton(3) : .brandTeal)
        .controlSize(.extraLarge)
        .disabled(disabled)
        .padding(.horizontal)
        .padding(.bottom, 8)
    }

    private func toggle(_ list: inout [String], _ id: String) {
        if let i = list.firstIndex(of: id) { list.remove(at: i) } else { list.append(id) }
    }

    private func finish() {
        let r = app.evaluate(person: person, draft: draft)
        let e = DiaryEntry(kind: .check, person: person)
        e.symptoms = draft.symptoms
        e.flags = draft.flags
        e.days = draft.days
        e.severity = draft.severity
        e.temperature = draft.temperature
        e.breaths = draft.breaths
        e.note = draft.note
        e.level = r.level
        e.reasons = r.reasons
        context.insert(e)
        if let person { app.activePersonID = person.id }
        withAnimation(.smooth) { entry = e; result = r }
    }
}
