import SwiftUI
import SwiftData

/// Conditions: common illnesses for women, men, kids and adults, explained in plain words.
/// One condition is in the spotlight each day; the rest are a tap away by group or search.
struct ConditionsView: View {
    @Environment(AppModel.self) private var app
    @State private var group = "women"
    @State private var query = ""
    @State private var open: ConditionsContent.Condition?

    private var content: ConditionsContent { app.conditions }

    private var results: [ConditionsContent.Condition] {
        let q = query.trimmingCharacters(in: .whitespaces)
        guard !q.isEmpty else { return content.inGroup(group) }
        let key = TriageEngine.normalize(q)
        return content.conditions.filter { c in
            TriageEngine.normalize(c.name.values.joined(separator: " ") + " " + c.about).contains(key)
        }
    }

    var body: some View {
        let today = content.spotlight()
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text(app.t("cond_sub")).font(.subheadline).foregroundStyle(.secondary)

                    Button { open = today } label: { SpotlightCard(condition: today) }
                        .buttonStyle(.plain)

                    if query.isEmpty {
                        Picker(app.t("cond_title"), selection: $group.animation(.smooth)) {
                            ForEach(ConditionsContent.groupOrder, id: \.self) { Text(app.t("grp_" + $0)).tag($0) }
                        }
                        .pickerStyle(.segmented)
                        .padding(.top, 6)
                    }

                    VStack(spacing: 0) {
                        ForEach(results) { c in
                            Button { open = c } label: { ConditionRow(condition: c) }
                                .buttonStyle(.plain)
                            if c.id != results.last?.id { Divider().padding(.leading, 58) }
                        }
                        if results.isEmpty {
                            Text(app.t("c_none")).foregroundStyle(.secondary).padding(.vertical, 12)
                        }
                    }
                    .glassCard(radius: 24, padding: 12)

                    Text(app.t("c_note")).font(.footnote).foregroundStyle(.secondary)
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .brandScreen()
            .navigationTitle(app.t("cond_title"))
            .searchable(text: $query, prompt: app.t("c_search"))
            .screenToolbar()
            .sheet(item: $open) { ConditionDetail(condition: $0) }
        }
    }
}

extension ConditionsContent {
    static func gradient(_ group: String) -> [Color] {
        switch group {
        case "women": [Color(hex: "#FF7AA2"), Color(hex: "#C2185B"), Color(hex: "#6E0F36")]
        case "men": [Color(hex: "#4D9BFF"), Color(hex: "#1D5FD1"), Color(hex: "#0E2F6E")]
        case "kids": [Color(hex: "#FFAE5C"), Color(hex: "#E2661F"), Color(hex: "#7A2E08")]
        default: [Color(hex: "#18B3A4"), Color(hex: "#0B6F68"), Color(hex: "#083F3B")]
        }
    }
    static func tint(_ name: String) -> Color {
        switch name {
        case "red": .red
        case "orange": .orange
        case "yellow": .yellow
        case "green": .green
        case "teal": .teal
        case "blue": .blue
        case "indigo": .indigo
        case "purple": .purple
        case "pink": .pink
        case "brown": .brown
        default: .brandTeal
        }
    }
}

struct SpotlightCard: View {
    @Environment(AppModel.self) private var app
    let condition: ConditionsContent.Condition

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                Text("\(app.t("cond_today")) · \(condition.groups.map { app.t("grp_" + $0) }.joined(separator: " · "))")
                    .font(.caption.weight(.semibold)).textCase(.uppercase).opacity(0.85)
                Spacer()
                Image(systemName: condition.sf).font(.title2)
                    .frame(width: 48, height: 48)
                    .background(.white.opacity(0.2), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            Text(app.L(condition.name)).font(.system(size: 28, weight: .heavy, design: .rounded))
            Text(Self.firstSentence(condition.about))
                .opacity(0.92).lineLimit(3)
            Label(app.t("new_tomorrow"), systemImage: "calendar").font(.footnote.weight(.semibold)).opacity(0.8)
        }
        .foregroundStyle(.white)
        .padding(20)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(LinearGradient(colors: ConditionsContent.gradient(condition.groups[0]), startPoint: .topLeading, endPoint: .bottomTrailing),
                    in: RoundedRectangle(cornerRadius: 30, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

extension SpotlightCard {
    /// First sentence, without splitting abbreviations like "H. pylori" (a sentence ends at ". " before a capital).
    static func firstSentence(_ text: String) -> String {
        if let r = text.range(of: #"\.\s+(?=[A-Z])"#, options: .regularExpression) { return String(text[..<r.lowerBound]) + "." }
        return text
    }
}

struct ConditionRow: View {
    @Environment(AppModel.self) private var app
    let condition: ConditionsContent.Condition

    var body: some View {
        HStack(spacing: 14) {
            SymbolBadge(systemName: condition.sf, color: ConditionsContent.tint(condition.c), filled: true, size: 40)
            VStack(alignment: .leading, spacing: 2) {
                Text(app.L(condition.name)).font(.body.weight(.semibold)).multilineTextAlignment(.leading)
                HStack(spacing: 6) {
                    Circle().fill(Color.level(condition.level)).frame(width: 8, height: 8)
                    Text(app.levelTitle(condition.level)).font(.subheadline).foregroundStyle(.secondary)
                }
            }
            Spacer()
            Image(systemName: "chevron.right").foregroundStyle(.tertiary)
        }
        .padding(.vertical, 8)
        .contentShape(Rectangle())
    }
}

struct ConditionDetail: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Person.createdAt) private var people: [Person]
    let condition: ConditionsContent.Condition
    @State private var flow: FlowSeed?

    var body: some View {
        let c = condition
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(c.groups.map { app.t("grp_" + $0) }.joined(separator: " · "))
                            .font(.caption.weight(.semibold)).textCase(.uppercase).opacity(0.85)
                        Text(app.L(c.name)).font(.system(size: 30, weight: .heavy, design: .rounded))
                        if app.lang != .en, app.L(c.name) != c.name["en"] { Text(c.name["en"] ?? "").opacity(0.85) }
                        HStack(spacing: 6) {
                            Circle().fill(Color.level(c.level)).frame(width: 9, height: 9).overlay(Circle().stroke(.white, lineWidth: 2))
                            Text("\(app.t("c_usually")): ").font(.subheadline) + Text(app.levelTitle(c.level)).font(.subheadline.bold())
                        }
                        .padding(.horizontal, 12).padding(.vertical, 7)
                        .glassEffect(.clear, in: Capsule())
                    }
                    .foregroundStyle(.white)
                    .padding(20)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(LinearGradient(colors: ConditionsContent.gradient(c.groups[0]), startPoint: .topLeading, endPoint: .bottomTrailing),
                                in: RoundedRectangle(cornerRadius: 30, style: .continuous))

                    block(app.t("c_about")) { Text(c.about) }
                    block(app.t("c_signs")) { bullets(c.signs) }
                    block(app.t("c_care")) {
                        VStack(alignment: .leading, spacing: 8) {
                            ForEach(Array(c.care.enumerated()), id: \.offset) { i, s in
                                HStack(alignment: .firstTextBaseline, spacing: 8) { Text("\(i + 1).").bold().monospacedDigit(); Text(s) }
                            }
                        }
                    }
                    block(app.t("c_doctor")) { bullets(c.doctor) }

                    callout(icon: "light.beacon.max.fill", color: .level(3), title: app.levelTitle(3), text: c.urgent)
                    block(app.t("prevent")) { bullets(c.prevent) }
                    callout(icon: "lightbulb.fill", color: .purple, title: app.t("c_know"), text: c.know)

                    Text("\(app.t("source")): \(c.source)").font(.caption).foregroundStyle(.secondary)

                    Button {
                        flow = FlowSeed(draft: CheckDraft(personID: app.activePersonID, symptoms: c.sym), startStep: people.count > 1 ? 0 : 1)
                    } label: {
                        Text(app.t("c_check")).font(.headline).frame(maxWidth: .infinity).padding(.vertical, 6)
                    }
                    .buttonStyle(.glassProminent)

                    Text(app.t("c_note")).font(.footnote).foregroundStyle(.secondary)
                }
                .padding()
            }
            .brandScreen()
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
            .sheet(item: $flow) { CheckFlowView(seed: $0) }
        }
    }

    @ViewBuilder private func block<V: View>(_ title: String, @ViewBuilder _ content: () -> V) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.title3.weight(.bold))
            content()
        }
    }

    private func bullets(_ items: [String]) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            ForEach(items, id: \.self) { s in
                HStack(alignment: .firstTextBaseline, spacing: 8) { Text("•").bold(); Text(s) }
            }
        }
    }

    private func callout(icon: String, color: Color, title: String, text: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: icon).font(.title3).foregroundStyle(color)
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.headline).foregroundStyle(color)
                Text(text)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .glassCard(tint: color.opacity(0.12), radius: 22, padding: 16)
    }
}
