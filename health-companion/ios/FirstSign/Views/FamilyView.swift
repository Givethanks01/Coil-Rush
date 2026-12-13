import SwiftUI
import SwiftData

/// Family profiles. Age and pregnancy change the triage rules, so they're asked once here.
struct FamilyView: View {
    @Environment(AppModel.self) private var app
    @Query(sort: \Person.createdAt) private var people: [Person]
    @State private var editing: Person?
    @State private var adding = false
    @State private var showPlans = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    ForEach(people) { p in
                        Button { editing = p } label: {
                            HStack(spacing: 14) {
                                Avatar(initial: String(app.displayName(p).prefix(1)).uppercased(), selected: app.activePersonID == p.id, size: 56)
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(app.displayName(p)).font(.headline)
                                    Text([app.ageText(p.ageMonths), p.pregnant ? app.t("pregnant") : nil, "\(p.entries.count) \(app.t("tab_diary").lowercased())"]
                                        .compactMap { $0 }.joined(separator: " · "))
                                        .font(.subheadline).foregroundStyle(.secondary)
                                    if !p.conditions.isEmpty { Text(p.conditions).font(.footnote).foregroundStyle(.secondary) }
                                }
                                Spacer()
                                Image(systemName: "chevron.right").foregroundStyle(.tertiary)
                            }
                            .glassTile(selected: false, radius: 24)
                        }
                        .buttonStyle(.plain)
                    }

                    Button {
                        if people.count >= app.plan.personLimit { showPlans = true } else { adding = true }
                    } label: {
                        Label("\(app.t("add_person")) (\(people.count)/\(app.plan.personLimit))", systemImage: "person.badge.plus")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glass).controlSize(.large)

                    Label(app.t("privacy"), systemImage: "lock.shield.fill").font(.footnote).foregroundStyle(.secondary).padding(.top, 8)
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .brandScreen()
            .navigationTitle(app.t("family_title"))
            .screenToolbar()
            .sheet(item: $editing) { PersonEditor(person: $0) }
            .sheet(isPresented: $adding) { PersonEditor(person: nil) }
            .sheet(isPresented: $showPlans) { PlansView() }
        }
    }
}

struct PersonEditor: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query private var people: [Person]
    let person: Person?
    var onSave: ((Person) -> Void)? = nil

    @State private var name = ""
    @State private var years = 30
    @State private var months = 0
    @State private var pregnant = false
    @State private var conditions = ""
    @State private var confirmDelete = false

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField(app.t("name"), text: $name).textContentType(.givenName)
                    Stepper("\(app.t("age")): \(years) \(app.t("years"))", value: $years, in: 0...120)
                    if years < 2 { Stepper("+ \(months) \(app.t("months"))", value: $months, in: 0...11) }
                    if years >= 10 && years <= 55 { Toggle(app.t("pregnant"), isOn: $pregnant) }
                }
                Section(app.t("conditions")) {
                    TextField("Asthma, sickle cell, penicillin allergy…", text: $conditions, axis: .vertical)
                }
                if let person, people.count > 1 {
                    Section {
                        Button(app.t("delete"), role: .destructive) { confirmDelete = true }
                    }
                    .confirmationDialog(app.t("delete"), isPresented: $confirmDelete) {
                        Button(app.t("delete"), role: .destructive) {
                            if app.activePersonID == person.id { app.activePersonID = people.first { $0.id != person.id }?.id }
                            context.delete(person); dismiss()
                        }
                    }
                }
            }
            .scrollContentBackground(.hidden)
            .background { FirstSignBackground() }
            .navigationTitle(person == nil ? app.t("add_person") : app.displayName(person))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(app.t("cancel"), role: .cancel) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button(app.t("save")) { save() }.fontWeight(.semibold) }
            }
            .onAppear {
                guard let person else { return }
                name = person.name; years = person.ageMonths / 12; months = person.ageMonths % 12
                pregnant = person.pregnant; conditions = person.conditions
            }
        }
    }

    private func save() {
        let ageM = years * 12 + (years < 2 ? months : 0)
        let p = person ?? Person(name: "", ageMonths: ageM)
        p.name = String(name.trimmingCharacters(in: .whitespaces).prefix(40))
        p.ageMonths = ageM
        p.pregnant = pregnant && years >= 10
        p.conditions = String(conditions.prefix(120))
        if person == nil { context.insert(p); app.activePersonID = p.id }
        onSave?(p)
        dismiss()
    }
}

/// Family plan (subscription revenue). Prices are samples until the commercial launch.
struct PlansView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    plan(title: app.t("plan_free"), price: nil, features: [
                        "Unlimited triage checks in 3 languages", "Symptom diary + doctor summary",
                        "Up to 2 people", "Emergency numbers and nearby care"], current: app.plan == .free)
                    plan(title: app.t("plan_family"), price: "\(app.country.currency)1,500\(app.t("per_month"))", features: [
                        "Up to 8 people: children, parents, grandparents", "20% off every teleconsult",
                        "Share the diary with your doctor or HMO", "Medicine and check-up reminders"], current: app.plan == .family)
                    Button {
                        withAnimation(.smooth) { app.plan = .family }
                    } label: {
                        Text(app.plan == .family ? app.t("current_plan") : app.t("upgrade")).frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glassProminent).controlSize(.large).disabled(app.plan == .family)
                    Text("\(app.t("demo_note")) No payment is taken in this build; StoreKit subscriptions plug in here.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
                .padding()
            }
            .brandScreen()
            .navigationTitle(app.t("plans_title"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } } }
        }
    }

    private func plan(title: String, price: String?, features: [String], current: Bool) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(title).font(.title3.bold())
                Spacer()
                if let price { Text(price).font(.headline).monospacedDigit() }
                if current { Text(app.t("current_plan")).font(.caption.bold()).foregroundStyle(Color.brandCoral) }
            }
            ForEach(features, id: \.self) { f in Label(f, systemImage: "checkmark.circle.fill").symbolRenderingMode(.hierarchical) }
        }
        .glassCard(tint: price != nil ? Color.brandCoral.opacity(0.12) : nil)
    }
}
