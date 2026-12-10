import SwiftUI

/// The answer: one level on the ladder, why, what to do now, and when to escalate.
struct ResultView: View {
    @Environment(AppModel.self) private var app
    let result: TriageResult
    let entry: DiaryEntry
    let person: Person?
    var onDone: () -> Void

    @State private var showTeleconsult = false
    @State private var showReferral = false

    private var color: Color { Color.level(result.level) }
    private var shareText: String { app.resultText(result, person: person, symptoms: entry.symptoms) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                hero
                ladderLabels
                actions
                card(app.t("why"), items: result.reasons.map { app.L(app.kb.reasons[$0] ?? [:]) }
                     + result.flags.compactMap { app.kb.redFlag($0) }.map { "⚠︎ " + app.L($0.name) }, dot: .ileraTeal)
                if !entry.symptoms.isEmpty {
                    card(app.t("what_to_do"), items: app.careSteps(for: entry.symptoms), dot: .ileraTeal)
                }
                card(app.t("watch_for"), items: app.L(app.kb.watchFor), dot: Color.level(3))

                GlassEffectContainer(spacing: 10) {
                    HStack(spacing: 10) {
                        Button { app.speak(shareText) } label: {
                            Label(app.t("read_aloud"), systemImage: "speaker.wave.2.fill").frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.glass).controlSize(.large)
                        ShareLink(item: shareText) {
                            Label(app.t("share"), systemImage: "square.and.arrow.up").frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.glass).controlSize(.large)
                    }
                }
                Label(app.t("saved_diary"), systemImage: "checkmark.circle.fill")
                    .font(.footnote).foregroundStyle(.secondary)
                Text(app.t("disclaimer")).font(.footnote).foregroundStyle(.secondary)
                Button(app.t("done"), action: onDone).buttonStyle(.glassProminent).controlSize(.large).frame(maxWidth: .infinity)
            }
            .padding(.horizontal)
            .padding(.bottom, 30)
        }
        .sheet(isPresented: $showTeleconsult) { TeleconsultView(person: person, level: result.level) }
        .sheet(isPresented: $showReferral) { ReferralView(entry: entry) }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 10) {
            Image(systemName: app.kb.level(result.level).sf)
                .font(.system(size: 28, weight: .semibold))
                .frame(width: 56, height: 56)
                .background(.white.opacity(0.22), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .symbolEffect(.bounce, value: result.level)
            Text(app.levelTitle(result.level))
                .font(.system(size: 34, weight: .heavy, design: .rounded))
                .lineLimit(3).minimumScaleFactor(0.8)
            Text(app.levelSummary(result.level)).font(.body)
            TriageLadder(level: result.level).padding(.top, 6)
        }
        .foregroundStyle(.white)
        .padding(22)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background {
            RoundedRectangle(cornerRadius: 32, style: .continuous)
                .fill(LinearGradient(colors: [color, color.mix(with: .black, by: 0.3)], startPoint: .topLeading, endPoint: .bottomTrailing))
        }
        .glassEffect(.clear, in: RoundedRectangle(cornerRadius: 32, style: .continuous))
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }

    private var ladderLabels: some View {
        HStack(spacing: 6) {
            ForEach(app.kb.levels) { l in
                Text(app.levelTitle(l.id))
                    .font(.caption2.weight(l.id == result.level ? .bold : .regular))
                    .foregroundStyle(l.id == result.level ? .primary : .secondary)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
            }
        }
        .accessibilityHidden(true)
    }

    @ViewBuilder private var actions: some View {
        let c = app.country
        VStack(spacing: 10) {
            switch result.level {
            case 3:
                if let n = c.numbers.first, let url = URL(string: "tel:\(n.n)") {
                    Link(destination: url) {
                        Label("\(app.t("call_emergency")) \(n.n)", systemImage: "phone.fill").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glassProminent).tint(Color.level(3)).controlSize(.large)
                }
                NavigationLink { CareMapView(category: .hospital) } label: {
                    Label(app.t("find_hospital"), systemImage: "cross.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glass).controlSize(.large)
            case 2:
                Button { showTeleconsult = true } label: {
                    Label(app.t("talk_doctor"), systemImage: "video.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent).controlSize(.large)
                NavigationLink { CareMapView(category: .clinic) } label: {
                    Label(app.t("find_clinic"), systemImage: "building.2.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glass).controlSize(.large)
            case 1:
                NavigationLink { CareMapView(category: .pharmacy) } label: {
                    Label(app.t("find_pharmacy"), systemImage: "pills.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent).controlSize(.large)
                Button { showReferral = true } label: {
                    Label(app.t("pharmacy_ref"), systemImage: "ticket.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glass).controlSize(.large)
            default:
                Button { showTeleconsult = true } label: {
                    Label(app.t("talk_doctor"), systemImage: "video").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glass).controlSize(.large)
            }
        }
    }

    private func card(_ title: String, items: [String], dot: Color) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.headline)
            ForEach(Array(items.enumerated()), id: \.offset) { _, line in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Circle().fill(dot).frame(width: 8, height: 8)
                    Text(line).font(.body)
                }
            }
        }
        .glassCard()
    }
}
