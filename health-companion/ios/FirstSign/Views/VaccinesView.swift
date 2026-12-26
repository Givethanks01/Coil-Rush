import SwiftUI
import SwiftData

/// Routine vaccines by visit, worked out from the child's birthday. The clinic's health card always comes first.
struct VaccinesView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Person.createdAt) private var people: [Person]
    @State private var personID: UUID?
    @State private var editing: Person?

    /// Children under 10: the schedule ends with HPV at 9.
    private var kids: [Person] { people.filter { $0.ageNow < 120 } }
    private var child: Person? { kids.first { $0.id == (personID ?? app.activePersonID) } ?? kids.first }

    var body: some View {
        NavigationStack {
            List {
                if kids.count > 1 {
                    Picker(app.t("who_is_sick"), selection: Binding(get: { child?.id }, set: { personID = $0 })) {
                        ForEach(kids) { Text(app.displayName($0)).tag(Optional($0.id)) }
                    }
                    .pickerStyle(.segmented).listRowBackground(Color.clear).listRowInsets(EdgeInsets())
                }
                if let child, child.birthDate != nil {
                    schedule(child)
                } else {
                    ContentUnavailableView {
                        Label(app.t("vx_title"), systemImage: "syringe.fill")
                    } description: { Text(app.t("vx_need")) } actions: {
                        if let child { Button(app.t("vx_dob")) { editing = child }.buttonStyle(.glassProminent) }
                    }
                    .listRowBackground(Color.clear)
                }
                Section { } footer: { Text("\(app.t("vx_late"))\n\n\(app.t("vx_note"))\n\n\(app.t("source")): \(app.vaccines.source).") }
            }
            .brandScreen()
            .navigationTitle(app.t("vx_title")).navigationSubtitle(app.t("vx_sub")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button(app.t("done")) { dismiss() } } }
            .sheet(item: $editing) { PersonEditor(person: $0) }
        }
        .sensoryFeedback(.success, trigger: child?.vaccines.count ?? 0)
    }

    @ViewBuilder private func schedule(_ c: Person) -> some View {
        let plan = app.vaccinePlan(c), sum = Tracker.summary(plan)
        HStack(spacing: 18) {
            Gauge(value: Double(sum.given), in: 0...Double(max(1, sum.total))) { } currentValueLabel: { Text("\(sum.given)/\(sum.total)").font(.headline).monospacedDigit() }
                .gaugeStyle(.accessoryCircularCapacity).tint(.cyan).scaleEffect(1.3).frame(width: 80, height: 80)
            VStack(alignment: .leading, spacing: 3) {
                Text(app.displayName(c)).font(.title2.bold())
                Text(app.ageText(c.ageNow)).foregroundStyle(.secondary)
                if sum.due > 0 { Text("\(sum.due) · \(app.t("vx_due"))").font(.subheadline.weight(.semibold)) }
            }
        }
        .listRowBackground(Color.clear)
        .accessibilityElement(children: .combine)

        ForEach(plan) { v in
            Section {
                ForEach(v.doses) { d in
                    Button { toggle(c, d) } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(d.dose.name)
                                Text(line(d)).font(.subheadline).foregroundStyle(d.state == .due ? Color.levelButton(2) : .secondary)
                            }
                            Spacer()
                            Image(systemName: d.state == .given ? "checkmark.circle.fill" : "circle").font(.title2)
                                .foregroundStyle(d.state == .given ? AnyShapeStyle(Color.level(0)) : AnyShapeStyle(.tertiary))
                                .contentTransition(.symbolEffect(.replace))
                        }
                    }
                    .foregroundStyle(.primary)
                    .accessibilityAddTraits(d.state == .given ? .isSelected : [])
                }
            } header: {
                HStack { Text(title(v.visit)); Spacer(); Text(v.due, format: .dateTime.day().month(.abbreviated).year()).fontWeight(.regular) }
            }
        }
    }

    private func title(_ v: VaccineSchedule.Visit) -> String {
        if let y = v.years { return "\(y) \(app.t("years"))\(v.sex == "f" ? " · " + app.t("vx_girls") : "")" }
        if let m = v.months { return "\(m) \(app.t("months"))" }
        return v.days == 0 ? app.t("vx_birth") : "\((v.days ?? 0) / 7) \(app.t("vx_weeks"))"
    }

    private func line(_ d: Tracker.PlannedDose) -> String {
        let what = app.L(app.vaccines.diseases[d.dose.for] ?? [:])
        switch d.state {
        case .due: return "\(what) · \(app.t("vx_due"))"
        case .ask: return "\(what) · \(app.t("vx_ask"))"
        default: return what
        }
    }

    private func toggle(_ c: Person, _ d: Tracker.PlannedDose) {
        if d.state == .given { c.vaccines[d.id] = nil } else { c.vaccines[d.id] = Tracker.iso(.now) }
    }
}
