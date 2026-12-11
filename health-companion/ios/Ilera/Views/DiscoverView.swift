import SwiftUI

/// Discover: home remedy of the week, seasonal outbreak watch for the user's state, a daily health fact,
/// a medicine breakthrough and an outbreak hero each week, plus browsable archives.
struct DiscoverView: View {
    @Environment(AppModel.self) private var app
    @State private var factOffset = 0
    @State private var showArea = false

    private var content: DiscoverContent { app.discover }
    private var month: Int { Calendar.current.component(.month, from: .now) }

    var body: some View {
        let remedy = content.weekly(content.remedies)
        let invention = content.weekly(content.inventions)
        let hero = content.weekly(content.heroes)
        let fact = content.fact(offset: factOffset)
        let state = app.currentState
        let seasons = content.seasons(month: month, region: state?.region)

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    RemedyHero(remedy: remedy)

                    SectionTitle(text: app.t("season_watch") + (state.map { " · \($0.label)" } ?? ""))
                    if app.inNigeria && state == nil { AreaCard { showArea = true } }
                    if seasons.isEmpty {
                        Text(app.t("season_none")).glassCard()
                    }
                    ForEach(seasons) { s in SeasonCard(season: s, stateName: state?.name) }
                    HStack(spacing: 4) {
                        Text(app.t("season_note"))
                        Link("ncdc.gov.ng", destination: URL(string: "https://ncdc.gov.ng")!)
                    }
                    .font(.footnote).foregroundStyle(.secondary)

                    VStack(alignment: .leading, spacing: 10) {
                        Text(app.t("fact_day")).font(.caption).foregroundStyle(.secondary)
                        Text(fact.text).font(.title3.weight(.semibold)).contentTransition(.opacity)
                        HStack {
                            Text("\(app.t("source")): \(fact.source)").font(.caption).foregroundStyle(.secondary)
                            Spacer()
                            Button { withAnimation(.smooth) { factOffset += 1 } } label: {
                                Label(app.t("next"), systemImage: "arrow.clockwise")
                            }
                            .buttonStyle(.glass)
                        }
                    }
                    .glassCard()

                    VStack(alignment: .leading, spacing: 8) {
                        Text(app.t("invention_week")).font(.caption).foregroundStyle(.secondary)
                        HStack(alignment: .firstTextBaseline, spacing: 14) {
                            Text(String(invention.year))
                                .font(.system(size: 44, weight: .heavy, design: .rounded)).foregroundStyle(Color.ileraCoral)
                            VStack(alignment: .leading) {
                                Text(invention.title).font(.headline)
                                Text(invention.by).font(.subheadline).foregroundStyle(.secondary)
                            }
                        }
                        Text(invention.story)
                    }
                    .glassCard()

                    HeroCard(hero: hero)

                    SectionTitle(text: app.t("all_remedies"))
                    ForEach(content.remedies) { r in
                        DisclosureGroup {
                            RemedyDetail(remedy: r).padding(.top, 8)
                        } label: {
                            HStack(spacing: 10) {
                                SymbolBadge(systemName: r.sf)
                                VStack(alignment: .leading) {
                                    Text(app.L(r.title)).font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                                    Text(r.for).font(.caption).foregroundStyle(.secondary)
                                }
                            }
                        }
                        .tint(.primary)
                        .glassCard(radius: 22, padding: 14)
                    }

                    SectionTitle(text: app.t("all_inventions"))
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(content.inventions) { i in
                            HStack(alignment: .top, spacing: 14) {
                                Text(String(i.year)).font(.headline).monospacedDigit().foregroundStyle(Color.ileraCoral).frame(width: 48, alignment: .leading)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(i.title).font(.subheadline.weight(.semibold))
                                    Text(i.by).font(.caption).foregroundStyle(.secondary)
                                }
                            }
                            .padding(.vertical, 8)
                            Divider().opacity(i.id == content.inventions.last?.id ? 0 : 1)
                        }
                    }
                    .glassCard()

                    SectionTitle(text: app.t("all_heroes"))
                    ForEach(content.heroes) { h in
                        DisclosureGroup {
                            Text(h.story).padding(.top, 6)
                        } label: {
                            VStack(alignment: .leading) {
                                Text(h.name).font(.subheadline.weight(.semibold))
                                Text("\(h.country) · \(h.outbreak)").font(.caption).foregroundStyle(.secondary)
                            }
                        }
                        .tint(.primary)
                        .glassCard(radius: 22, padding: 14)
                    }

                    Text(app.t("disclaimer")).font(.footnote).foregroundStyle(.secondary).padding(.top, 8)
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .ileraScreen()
            .navigationTitle(app.t("discover_title"))
            .screenToolbar()
            .sheet(isPresented: $showArea) { AreaPickerView() }
        }
    }
}

/// The week's remedy as a deep-teal hero with frosted inner glass.
struct RemedyHero: View {
    @Environment(AppModel.self) private var app
    let remedy: DiscoverContent.Remedy

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("\(app.t("remedy_week")) · \(app.t("week_n")) \(DiscoverContent.isoWeek())").font(.caption.weight(.semibold)).opacity(0.85)
                Spacer()
                Image(systemName: remedy.sf).font(.title2)
                    .frame(width: 48, height: 48)
                    .background(.white.opacity(0.2), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            Text(app.L(remedy.title)).font(.system(size: 28, weight: .heavy, design: .rounded))
            Text("\(app.t("good_for")): \(remedy.for)").opacity(0.9)
            RemedyDetail(remedy: remedy, onDark: true)
                .padding(14)
                .glassEffect(.clear, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        }
        .foregroundStyle(.white)
        .padding(20)
        .background(LinearGradient(colors: [Color.ileraTeal, Color(hex: "#0A4F49")], startPoint: .topLeading, endPoint: .bottomTrailing),
                    in: RoundedRectangle(cornerRadius: 30, style: .continuous))
        .accessibilityElement(children: .contain)
    }
}

struct RemedyDetail: View {
    @Environment(AppModel.self) private var app
    let remedy: DiscoverContent.Remedy
    var onDark = false

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(Array(remedy.steps.enumerated()), id: \.offset) { i, step in
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text("\(i + 1).").fontWeight(.bold).monospacedDigit()
                    Text(step)
                }
            }
            (Text("\(app.t("when_not")): ").bold().foregroundStyle(onDark ? Color(hex: "#FFD0C4") : Color.level(3)) + Text(remedy.avoid))
                .font(.subheadline).padding(.top, 4)
            (Text("\(app.t("get_help")): ").bold() + Text(remedy.seek)).font(.subheadline)
            Text("\(app.t("source")): \(remedy.source)").font(.caption).opacity(0.75)
        }
    }
}

struct SeasonCard: View {
    @Environment(AppModel.self) private var app
    let season: DiscoverContent.Season
    let stateName: String?

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Capsule().fill(Color.level(season.level)).frame(width: 6)
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(season.title).font(.headline)
                    Spacer()
                    if let stateName, season.focus.contains(stateName) {
                        Text("Higher risk in \(stateName)").font(.caption.bold()).foregroundStyle(Color.level(3))
                            .padding(.horizontal, 8).padding(.vertical, 3)
                            .background(Color.level(3).opacity(0.14), in: Capsule())
                    }
                }
                (Text("\(app.t("signs")): ").bold() + Text(season.signs)).font(.subheadline)
                (Text("\(app.t("prevent")): ").bold() + Text(season.prevent)).font(.subheadline)
            }
        }
        .glassCard()
    }
}

struct HeroCard: View {
    @Environment(AppModel.self) private var app
    let hero: DiscoverContent.Hero

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(app.t("hero_week")).font(.caption).foregroundStyle(.secondary)
            HStack(spacing: 12) {
                Text(hero.initial)
                    .font(.system(size: 24, weight: .bold, design: .rounded)).foregroundStyle(.white)
                    .frame(width: 56, height: 56)
                    .background(LinearGradient(colors: [.ileraCoral, Color(hex: "#C2410C")], startPoint: .topLeading, endPoint: .bottomTrailing), in: Circle())
                VStack(alignment: .leading) {
                    Text(hero.name).font(.headline)
                    Text("\(hero.country) · \(hero.outbreak)").font(.subheadline).foregroundStyle(.secondary)
                }
            }
            Text(hero.story)
        }
        .glassCard()
    }
}
