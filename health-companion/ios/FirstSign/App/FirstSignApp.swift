import SwiftUI
import SwiftData

@main
struct FirstSignApp: App {
    @State private var app = AppModel()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(app)
                .tint(.brandTeal)
        }
        .modelContainer(for: [Person.self, DiaryEntry.self, Medicine.self])
    }
}

enum AppTab: Hashable { case check, diary, conditions, care, discover }

struct RootView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Query(sort: \Person.createdAt) private var people: [Person]
    @State private var tab: AppTab = .check
    @State private var showEmergency = false
    @State private var voice = false

    var body: some View {
        TabView(selection: $tab) {
            Tab(app.t("tab_check"), systemImage: "stethoscope", value: AppTab.check) { CheckHomeView(voice: $voice) }
            Tab(app.t("tab_diary"), systemImage: "list.bullet.clipboard", value: AppTab.diary) { DiaryView() }
            Tab(app.t("tab_conditions"), systemImage: "book.pages", value: AppTab.conditions) { ConditionsView() }
            Tab(app.t("tab_care"), systemImage: "cross.case", value: AppTab.care) { CareView() }
            Tab(app.t("tab_discover"), systemImage: "safari", value: AppTab.discover) { DiscoverView() }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .tabViewBottomAccessory {
            // Two things are one tap away on every screen, riding on the glass tab bar: say what's wrong, or call for help.
            HStack(spacing: 0) {
                Button { tab = .check; voice = true } label: {
                    Label { Text(app.t("vc_title")).fontWeight(.semibold).lineLimit(1) } icon: { Image(systemName: "mic.fill").foregroundStyle(Color.brandCoral) }
                        .frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
                }
                Divider().padding(.vertical, 10)
                Button { showEmergency = true } label: {
                    Label { Text(app.country.numbers.first?.n ?? "112").monospacedDigit().fontWeight(.bold) } icon: { Image(systemName: "phone.fill") }
                        .foregroundStyle(Color.level(3)).padding(.leading, 14).contentShape(.rect)
                }
                .accessibilityLabel("\(app.t("emergency")) \(app.country.numbers.first?.n ?? "112")")
            }
            .buttonStyle(.plain)
            .padding(.horizontal, 16)
        }
        .sheet(isPresented: $showEmergency) { EmergencySheet() }
        .fullScreenCover(isPresented: .constant(!app.consented)) { ConsentView() }
        .task { ensureDefaultPerson() }
    }

    private func ensureDefaultPerson() {
        if people.isEmpty {
            let me = Person(name: "", ageMonths: 360)
            context.insert(me)
            app.activePersonID = me.id
        } else if app.activePersonID == nil {
            app.activePersonID = people.first?.id
        }
    }
}
