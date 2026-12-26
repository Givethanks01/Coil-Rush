import SwiftUI

/// The answer: one level on the gauge, why, what to do now, and when to escalate.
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
                actions
                list(app.t("why"), items: result.reasons.map { app.L(app.kb.reasons[$0] ?? [:]) }
                     + result.flags.compactMap { app.kb.redFlag($0) }.map { "⚠︎ " + app.L($0.name) }, dot: .brandTeal)
                if !entry.symptoms.isEmpty {
                    list(app.t("what_to_do"), items: app.careSteps(for: entry.symptoms), dot: .brandTeal)
                }
                list(app.t("watch_for"), items: app.L(app.kb.watchFor), dot: Color.level(3))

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
        VStack(spacing: 10) {
            TriageGauge(level: result.level)
            Text(app.levelTitle(result.level))
                .font(.largeTitle.bold()).multilineTextAlignment(.center)
                .lineLimit(3).minimumScaleFactor(0.8)
            Text(app.levelSummary(result.level)).multilineTextAlignment(.center).foregroundStyle(.secondary)
            Text([app.displayName(person), app.ageText(person?.ageNow ?? 360)].joined(separator: " · ")).font(.subheadline).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 8)
        .background {
            RadialGradient(colors: [color.opacity(0.35), .clear], center: .top, startRadius: 10, endRadius: 330)
                .frame(width: 700, height: 420).offset(y: -60).allowsHitTesting(false)
        }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
        .accessibilityValue("\(result.level + 1) / 4")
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
                    .buttonStyle(.glassProminent).tint(Color.levelButton(3)).controlSize(.extraLarge)
                }
                NavigationLink { CareMapView(category: .hospital) } label: {
                    Label(app.t("find_hospital"), systemImage: "cross.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glass).controlSize(.large)
            case 2:
                Button { showTeleconsult = true } label: {
                    Label(app.t("talk_doctor"), systemImage: "video.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent).tint(Color.levelButton(result.level)).controlSize(.extraLarge)
                NavigationLink { CareMapView(category: .clinic) } label: {
                    Label(app.t("find_clinic"), systemImage: "building.2.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glass).controlSize(.large)
            case 1:
                NavigationLink { CareMapView(category: .pharmacy) } label: {
                    Label(app.t("find_pharmacy"), systemImage: "pills.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent).tint(Color.levelButton(result.level)).controlSize(.extraLarge)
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

    private func list(_ title: String, items: [String], dot: Color) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.headline)
            ForEach(Array(items.enumerated()), id: \.offset) { _, line in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Circle().fill(dot).frame(width: 8, height: 8)
                    Text(line).font(.body)
                }
            }
        }
        .card()
    }
}
