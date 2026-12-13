import SwiftUI
import SwiftData

@main
struct FirstSignApp: App {
    @State private var app = AppModel()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(app)
                .tint(.brandCoral)
        }
        .modelContainer(for: [Person.self, DiaryEntry.self])
    }
}

enum AppTab: Hashable { case check, diary, conditions, care, discover }

struct RootView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Query(sort: \Person.createdAt) private var people: [Person]
    @State private var tab: AppTab = .check
    @State private var showEmergency = false

    var body: some View {
        TabView(selection: $tab) {
            Tab(app.t("tab_check"), systemImage: "stethoscope", value: AppTab.check) { CheckHomeView() }
            Tab(app.t("tab_diary"), systemImage: "list.bullet.clipboard", value: AppTab.diary) { DiaryView() }
            Tab(app.t("tab_conditions"), systemImage: "book.pages", value: AppTab.conditions) { ConditionsView() }
            Tab(app.t("tab_care"), systemImage: "cross.case", value: AppTab.care) { CareView() }
            Tab(app.t("tab_discover"), systemImage: "safari", value: AppTab.discover) { DiscoverView() }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .tabViewBottomAccessory {
            // Emergency is one tap away on every screen, riding on the glass tab bar.
            Button { showEmergency = true } label: {
                HStack(spacing: 10) {
                    Image(systemName: "light.beacon.max.fill").foregroundStyle(Color.level(3)).symbolEffect(.pulse)
                    Text(app.t("emergency")).fontWeight(.semibold)
                    Spacer()
                    Text(app.country.numbers.first?.n ?? "112").monospacedDigit().fontWeight(.bold)
                }
                .padding(.horizontal, 16)
            }
            .accessibilityLabel("\(app.t("emergency")) \(app.country.numbers.first?.n ?? "112")")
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
