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
                                    Text([app.ageText(p.ageNow), p.pregnant ? app.t("pregnant") : nil, "\(p.entries.count) \(app.t("tab_diary").lowercased())"]
                                        .compactMap { $0 }.joined(separator: " · "))
                                        .font(.subheadline).foregroundStyle(.secondary)
                                    if !p.conditions.isEmpty { Text(p.conditions).font(.footnote).foregroundStyle(.secondary) }
                                }
                                Spacer()
                                Image(systemName: "chevron.right").foregroundStyle(.tertiary)
                            }
                            .tile(selected: false, radius: 24)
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
    @State private var knowsBirthday = false
    @State private var birthday = Date()
    @State private var sex = ""
    @State private var pregnant = false
    @State private var conditions = ""
    @State private var genotype = ""
    @State private var blood = ""
    @State private var allergies = ""
    @State private var contact = ""
    @State private var confirmDelete = false

    private static let genotypes = ["AA", "AS", "SS", "SC", "AC"]
    private static let bloodGroups = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"]
    private var age: Int { knowsBirthday ? Tracker.ageMonths(birth: birthday) : years * 12 + (years < 2 ? months : 0) }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField(app.t("name"), text: $name).textContentType(.givenName)
                    // A birthday keeps the age right as the child grows, and gives the vaccine dates.
                    Toggle(app.t("vx_dob"), isOn: $knowsBirthday)
                    if knowsBirthday {
                        DatePicker(app.t("vx_dob"), selection: $birthday, in: ...Date(), displayedComponents: .date)
                    } else {
                        Stepper("\(app.t("age")): \(years) \(app.t("years"))", value: $years, in: 0...120)
                        if years < 2 { Stepper("+ \(months) \(app.t("months"))", value: $months, in: 0...11) }
                    }
                    Picker(app.t("sx"), selection: $sex) {
                        Text(app.t("hc_unset")).tag("")
                        ForEach(["f", "m"], id: \.self) { Text(app.t("sx_\($0)")).tag($0) }
                    }
                    if sex != "m" && age >= 120 && age <= 660 { Toggle(app.t("pregnant"), isOn: $pregnant) }
                }
                Section(app.t("hc_title")) {
                    Picker(app.t("hc_geno"), selection: $genotype) { Text(app.t("hc_unset")).tag(""); ForEach(Self.genotypes, id: \.self) { Text($0).tag($0) } }
                    Picker(app.t("hc_blood"), selection: $blood) { Text(app.t("hc_unset")).tag(""); ForEach(Self.bloodGroups, id: \.self) { Text($0).tag($0) } }
                    TextField(app.t("hc_allergy"), text: $allergies)
                    TextField(app.t("hc_contact"), text: $contact)
                }
                Section(app.t("conditions")) {
                    TextField("Asthma, diabetes, high blood pressure…", text: $conditions, axis: .vertical)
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
                knowsBirthday = person.birthDate != nil; birthday = person.birthDate ?? .now; sex = person.sex
                genotype = person.genotype; blood = person.bloodGroup; allergies = person.allergies; contact = person.contact
            }
        }
    }

    private func save() {
        let p = person ?? Person(name: "", ageMonths: age)
        p.name = String(name.trimmingCharacters(in: .whitespaces).prefix(40))
        p.ageMonths = age
        p.birthDate = knowsBirthday ? birthday : nil
        p.sex = sex
        p.pregnant = pregnant && sex != "m" && age >= 120
        p.genotype = genotype
        p.bloodGroup = blood
        p.allergies = String(allergies.prefix(120))
        p.contact = String(contact.prefix(80))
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
                        "Unlimited triage checks in 5 languages", "Symptom diary + doctor summary",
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
                if current { Text(app.t("current_plan")).font(.caption.bold()).foregroundStyle(Color.brandTeal) }
            }
            ForEach(features, id: \.self) { f in Label(f, systemImage: "checkmark.circle.fill").symbolRenderingMode(.hierarchical) }
        }
        .card(tint: price != nil ? Color.brandTeal.opacity(0.12) : nil)
    }
}
