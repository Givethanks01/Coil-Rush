import SwiftUI
import SwiftData

/// Language menu and settings, in the glass toolbar of every tab.
struct ScreenToolbar: ViewModifier {
    @Environment(AppModel.self) private var app
    @State private var showSettings = false

    func body(content: Content) -> some View {
        @Bindable var app = app
        content
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Picker(app.t("language"), selection: $app.lang) {
                            ForEach(Lang.allCases) { Text($0.label).tag($0) }
                        }
                    } label: {
                        Label(app.lang.label, systemImage: "character.bubble")
                    }
                    .accessibilityLabel(app.t("language"))
                }
                ToolbarSpacer(.fixed, placement: .topBarTrailing)
                ToolbarItem(placement: .topBarTrailing) {
                    Button { showSettings = true } label: { Image(systemName: "gearshape") }
                        .accessibilityLabel(app.t("settings"))
                }
            }
            .sheet(isPresented: $showSettings) { SettingsView() }
    }
}

extension View {
    func screenToolbar() -> some View { modifier(ScreenToolbar()) }
}

/// One diary line: a check or a note.
struct EntryRow: View {
    @Environment(AppModel.self) private var app
    let entry: DiaryEntry

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .trailing, spacing: 2) {
                Text(entry.date, format: .dateTime.hour().minute())
                Text(entry.date, format: .dateTime.weekday(.abbreviated))
            }
            .font(.caption).foregroundStyle(.secondary).monospacedDigit().frame(width: 54, alignment: .trailing)

            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 6) {
                    Text(app.displayName(entry.person)).font(.headline)
                    if let l = entry.level { LevelPill(level: l) }
                }
                let flags = entry.flags.compactMap { app.kb.redFlag($0) }.map { app.L($0.name) }
                if !flags.isEmpty { Text(flags.joined(separator: ", ")).font(.subheadline).foregroundStyle(Color.level(3)) }
                let syms = entry.symptoms.compactMap { app.kb.symptom($0) }.map { app.L($0.name) }
                if !syms.isEmpty { Text(syms.joined(separator: ", ")).font(.subheadline) }
                let extra = [
                    entry.temperature.map { String(format: "%.1f °C", $0) },
                    entry.breaths.map { "\($0) \(app.t("br_rate"))" },
                    entry.meds.isEmpty ? nil : "\(app.t("entry_meds")): \(entry.meds)",
                    entry.note.isEmpty ? nil : entry.note
                ].compactMap { $0 }
                if !extra.isEmpty { Text(extra.joined(separator: " · ")).font(.footnote).foregroundStyle(.secondary) }
            }
            Spacer(minLength: 0)
        }
        .card(radius: 22, padding: 14)
        .accessibilityElement(children: .combine)
    }
}

/// Simple wrapping layout for chips.
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, rowH: CGFloat = 0, maxX: CGFloat = 0
        for v in subviews {
            let s = v.sizeThatFits(.unspecified)
            if x + s.width > width, x > 0 { x = 0; y += rowH + spacing; rowH = 0 }
            x += s.width + spacing; rowH = max(rowH, s.height); maxX = max(maxX, x)
        }
        return CGSize(width: min(maxX, width), height: y + rowH)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, rowH: CGFloat = 0
        for v in subviews {
            let s = v.sizeThatFits(.unspecified)
            if x + s.width > bounds.maxX, x > bounds.minX { x = bounds.minX; y += rowH + spacing; rowH = 0 }
            v.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(s))
            x += s.width + spacing; rowH = max(rowH, s.height)
        }
    }
}

/// A selectable glass chip.
struct Chip: View {
    let title: String
    let selected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title).font(.subheadline.weight(.medium)).monospacedDigit()
                .padding(.horizontal, 14).padding(.vertical, 10)
                .frame(minHeight: 44)
        }
        .buttonStyle(.plain)
        .foregroundStyle(selected ? Color.white : Color.primary)
        .glassEffect(selected ? Glass.regular.tint(.brandTeal).interactive() : Glass.regular.interactive(), in: Capsule())
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

/// Section heading in the app's voice.
struct SectionTitle: View {
    let text: String
    var body: some View {
        Text(text).font(.title2.weight(.bold)).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 10)
    }
}
