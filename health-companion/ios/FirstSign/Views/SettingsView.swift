import SwiftUI
import SwiftData

struct SettingsView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @State private var confirmWipe = false
    @State private var showArea = false
    @State private var showFamily = false

    var body: some View {
        @Bindable var app = app
        NavigationStack {
            Form {
                Section(app.t("language")) {
                    Picker(app.t("language"), selection: $app.lang) {
                        ForEach(Lang.allCases) { Text($0.label).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    Text(app.t("translation_note")).font(.footnote).foregroundStyle(.secondary)
                }
                Section(app.t("country")) {
                    Picker(app.t("country"), selection: $app.countryCode) {
                        ForEach(app.kb.emergencyNumbers) { Text($0.name).tag($0.country) }
                    }
                    if app.inNigeria {
                        Button { showArea = true } label: {
                            LabeledContent(app.t("your_area"), value: app.hasArea ? app.areaText : app.t("set_area"))
                        }
                        .foregroundStyle(.primary)
                    }
                }
                Section {
                    Button { showFamily = true } label: {
                        Label(app.t("family_title"), systemImage: "person.2.fill")
                    }
                    .foregroundStyle(.primary)
                }
                Section {
                    Text(app.t("disclaimer"))
                    Label(app.t("privacy"), systemImage: "lock.shield.fill")
                }
                Section {
                    Button(app.t("clear_data"), role: .destructive) { confirmWipe = true }
                }
                Section {
                    LabeledContent("Triage rules", value: "v\(app.kb.version)")
                }
            }
            .scrollContentBackground(.hidden)
            .background { FirstSignBackground() }
            .navigationTitle(app.t("settings"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
            .sheet(isPresented: $showArea) { AreaPickerView() }
            .sheet(isPresented: $showFamily) { FamilyView() }
            .confirmationDialog(app.t("clear_data"), isPresented: $confirmWipe, titleVisibility: .visible) {
                Button(app.t("delete"), role: .destructive) {
                    try? context.delete(model: DiaryEntry.self)
                    try? context.delete(model: Person.self)
                    let me = Person(name: "", ageMonths: 360)
                    context.insert(me)
                    app.activePersonID = me.id
                    app.plan = .free
                    app.setArea(state: "", lga: "")
                    dismiss()
                }
            }
        }
    }
}

/// First run: what FirstSign is and is not, language choice, and the emergency number.
struct ConsentView: View {
    @Environment(AppModel.self) private var app

    var body: some View {
        @Bindable var app = app
        ScrollView {
            VStack(spacing: 18) {
                Image(systemName: "heart.text.square.fill")
                    .font(.system(size: 44, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 84, height: 84)
                    .background(LinearGradient(colors: [.brandCoral, Color(hex: "#FFB199")], startPoint: .topLeading, endPoint: .bottomTrailing),
                                in: RoundedRectangle(cornerRadius: 26, style: .continuous))
                    .padding(.top, 40)
                Text(app.t("app_name")).font(.system(size: 40, weight: .heavy, design: .rounded))
                Text(app.t("tagline")).font(.title3).multilineTextAlignment(.center).foregroundStyle(.secondary)

                Picker(app.t("language"), selection: $app.lang) {
                    ForEach(Lang.allCases) { Text($0.label).tag($0) }
                }
                .pickerStyle(.segmented)

                VStack(alignment: .leading, spacing: 10) {
                    Text(app.t("consent_title")).font(.headline)
                    Text(app.t("disclaimer"))
                    Label(app.t("privacy"), systemImage: "lock.shield.fill").font(.footnote).foregroundStyle(.secondary)
                }
                .glassCard()

                HStack {
                    Image(systemName: "phone.fill").foregroundStyle(Color.level(3))
                    Text("\(app.t("emergency")): " + app.country.numbers.map { "\($0.label) \($0.n)" }.joined(separator: " · "))
                        .font(.subheadline.weight(.semibold))
                }
                .glassCard(tint: Color.level(3).opacity(0.15))

                Button { app.consented = true } label: {
                    Text(app.t("consent_ok")).frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent).controlSize(.extraLarge)
            }
            .padding(.horizontal, 22)
            .padding(.bottom, 30)
        }
        .background { FirstSignBackground() }
        .interactiveDismissDisabled()
    }
}
