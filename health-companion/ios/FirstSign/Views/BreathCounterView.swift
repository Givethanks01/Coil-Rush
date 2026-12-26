import SwiftUI
import SwiftData

/// Counts breaths for one full minute and compares the number with the WHO IMCI cut-off for the child's age.
struct BreathCounterView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Person.createdAt) private var people: [Person]
    /// Set inside a check. Otherwise the youngest person is picked first, and the user can change it.
    var fixed: Person?
    var onUse: (Person?, Int) -> Void

    @State private var personID: UUID?
    @State private var count = 0
    @State private var startedAt: Date?
    @State private var done = false

    private var person: Person? { fixed ?? people.first { $0.id == personID } ?? people.min { $0.ageNow < $1.ageNow } }
    private var limit: Int? { app.breathing(person, nil).cutoff }
    private var fast: Bool { app.breathing(person, count).fast }

    private var ageLine: String {
        let age = app.ageText(person?.ageNow ?? 360)
        return limit.map { "\(age) · \(app.t("br_limit")) \($0) \(app.t("br_rate"))" } ?? age
    }

    var body: some View {
        NavigationStack {
            Group { if done { resultView } else { counter } }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background { FirstSignBackground() }
                .navigationTitle(app.t("br_title")).navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .cancellationAction) { Button(app.t("cancel"), role: .cancel) { dismiss() } } }
        }
        .interactiveDismissDisabled(startedAt != nil && !done)
        .sensoryFeedback(.impact(weight: .light), trigger: count)
        .sensoryFeedback(.success, trigger: done)
        // One full minute from the first tap. Shorter counts are not reliable in small children.
        .task(id: startedAt) {
            guard startedAt != nil else { return }
            try? await Task.sleep(for: .seconds(60))
            if !Task.isCancelled { withAnimation(.smooth) { done = true } }
        }
    }

    private var counter: some View {
        TimelineView(.periodic(from: .now, by: 0.1)) { ctx in
            let used = startedAt.map { min(60, ctx.date.timeIntervalSince($0)) } ?? 0
            VStack(spacing: 24) {
                if fixed == nil && startedAt == nil && people.count > 1 {
                    Picker(app.t("who_is_sick"), selection: Binding(get: { person?.id }, set: { personID = $0 })) {
                        ForEach(people.sorted { $0.ageNow < $1.ageNow }.prefix(4)) { Text(app.displayName($0)).tag(Optional($0.id)) }
                    }
                    .pickerStyle(.segmented).padding(.horizontal)
                }
                Spacer(minLength: 0)
                dial(used)
                Text(Duration.seconds(60 - used.rounded(.down)), format: .time(pattern: .minuteSecond)).font(.title.bold()).monospacedDigit()
                Text(app.t("br_how")).multilineTextAlignment(.center).foregroundStyle(.secondary).padding(.horizontal, 30)
                Text(ageLine)
                    .font(.footnote).foregroundStyle(.secondary)
                Spacer()
            }
            .padding(.top, 12)
        }
    }

    private func dial(_ used: Double) -> some View {
        Button {
            if startedAt == nil { startedAt = .now }
            count += 1
        } label: {
            ZStack {
                Circle().stroke(Color.primary.opacity(0.08), lineWidth: 12)
                Circle().trim(from: 0, to: used / 60)
                    .stroke(Color.brandCoral, style: StrokeStyle(lineWidth: 12, lineCap: .round)).rotationEffect(.degrees(-90))
                Circle()
                    .fill(RadialGradient(colors: [Color(hex: "#4FE0D0"), Color(hex: "#12A294"), Color(hex: "#0A6F68")],
                                         center: UnitPoint(x: 0.35, y: 0.25), startRadius: 6, endRadius: 190))
                    .padding(22)
                VStack(spacing: 6) {
                    if startedAt == nil {
                        Image(systemName: "hand.tap.fill").font(.system(size: 54))
                    } else {
                        Text("\(count)").font(.system(size: 78, weight: .bold)).monospacedDigit().contentTransition(.numericText())
                    }
                    Text(app.t("br_tap")).font(.headline)
                }
                .foregroundStyle(.white)
            }
            .frame(width: 270, height: 270)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(app.t("br_tap")). \(count)")
    }

    private var resultView: some View {
        ScrollView {
            VStack(spacing: 10) {
                Text("\(count)").font(.system(size: 104, weight: .bold)).monospacedDigit().padding(.top, 20)
                Text("\(app.t("br_rate")) · \(app.displayName(person)), \(app.ageText(person?.ageNow ?? 360))").foregroundStyle(.secondary)
                if let limit {
                    Text(app.t(fast ? "br_fast" : "br_ok")).font(.title.bold()).multilineTextAlignment(.center).padding(.top, 14)
                    if fast { Text(app.t("br_sub")).multilineTextAlignment(.center).foregroundStyle(.secondary) }
                    BreathScale(count: count, limit: limit, label: "\(app.t("br_limit")) \(limit)").padding(.top, 30)
                } else {
                    Text(app.t("br_none")).multilineTextAlignment(.center).foregroundStyle(.secondary).padding(.top, 14)
                }
                Button { count = 0; startedAt = nil; withAnimation(.smooth) { done = false } } label: { Label(app.t("br_again"), systemImage: "arrow.counterclockwise").frame(maxWidth: .infinity) }
                    .buttonStyle(.glass).controlSize(.large).padding(.top, 20)
                Text("\(app.t("source")): WHO IMCI. \(app.t("disclaimer"))").font(.footnote).foregroundStyle(.secondary).padding(.top, 8)
            }
            .padding(.horizontal, 22)
        }
        .safeAreaInset(edge: .bottom) {
            Button { let p = person, n = count; dismiss(); onUse(p, n) } label: { Text(app.t("br_use")).frame(maxWidth: .infinity) }
                .buttonStyle(.glassProminent).tint(fast ? Color.levelButton(2) : .brandTeal).controlSize(.extraLarge).padding(.horizontal)
        }
    }
}

/// Where the count falls against the cut-off.
struct BreathScale: View {
    let count: Int, limit: Int, label: String
    var body: some View {
        GeometryReader { g in
            let top = Double(limit) * 1.7, cut = g.size.width * Double(limit) / top, at = g.size.width * min(0.96, Double(count) / top)
            ZStack(alignment: .topLeading) {
                Text(label).font(.caption.weight(.semibold)).foregroundStyle(.secondary).fixedSize().position(x: cut, y: -14)
                HStack(spacing: 0) { Color.level(0).frame(width: cut); Color.level(2) }.frame(height: 12).clipShape(Capsule())
                Rectangle().fill(.primary).frame(width: 3, height: 22).offset(x: cut - 1.5, y: -5)
                Circle().fill(.white).overlay(Circle().strokeBorder(Color.level(count >= limit ? 2 : 0), lineWidth: 6)).frame(width: 26, height: 26).offset(x: at - 13, y: -7)
            }
        }
        .frame(height: 24)
        .accessibilityHidden(true)
    }
}
