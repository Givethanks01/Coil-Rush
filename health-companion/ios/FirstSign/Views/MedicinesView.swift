import SwiftUI
import SwiftData
import UserNotifications

/// Local reminders for medicine courses. Everything stays on the phone.
@MainActor
enum MedicineReminders {
    /// iOS keeps 64 pending notifications per app, so only the next doses are scheduled and the list is refreshed on every change.
    static func refresh(_ meds: [Medicine], title: String, name: (Person?) -> String) async {
        let center = UNUserNotificationCenter.current()
        let next = meds.flatMap { m in m.state.all.filter { !$0.taken && $0.at > .now }.map { (m, $0) } }.sorted { $0.1.at < $1.1.at }.prefix(40)
        let items = next.map { m, d in (id: "med-\(m.id)-\(d.key)", body: "\(name(m.person)): \(m.name), \(m.dose)", at: d.at) }
        if !items.isEmpty {
            let allowed = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
            if !allowed { return }
        }
        let old = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix("med-") }
        center.removePendingNotificationRequests(withIdentifiers: old)
        for i in items {
            let c = UNMutableNotificationContent()
            c.title = title
            c.body = i.body
            c.sound = .default
            let parts = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: i.at)
            try? await center.add(UNNotificationRequest(identifier: i.id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)))
        }
    }
}

struct MedicinesView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Medicine.createdAt) private var meds: [Medicine]
    @State private var adding = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    if meds.isEmpty { ContentUnavailableView(app.t("md_none"), systemImage: "pills.fill").padding(.top, 40) }
                    ForEach(meds) { MedicineCard(med: $0) { m in context.delete(m); refresh() } onTick: { refresh() } }
                    Text(app.t("md_rule")).font(.footnote).foregroundStyle(.secondary)
                }
                .padding()
            }
            .brandScreen()
            .navigationTitle(app.t("md_title")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button(app.t("done")) { dismiss() } } }
            .safeAreaInset(edge: .bottom) {
                Button { adding = true } label: { Label(app.t("md_add"), systemImage: "plus").frame(maxWidth: .infinity) }
                    .buttonStyle(.glassProminent).controlSize(.extraLarge).padding(.horizontal)
            }
            .sheet(isPresented: $adding) { MedicineEditor { refresh() } }
        }
    }

    private func refresh() {
        let title = app.t("md_title")
        Task { await MedicineReminders.refresh(meds, title: title) { app.displayName($0) } }
    }
}

struct MedicineCard: View {
    @Environment(AppModel.self) private var app
    let med: Medicine
    var onDelete: (Medicine) -> Void
    var onTick: () -> Void
    @State private var confirm = false

    var body: some View {
        let s = med.state
        // Long courses show yesterday onward; short ones show every dose.
        let shown = s.total > 20 ? Array(s.all.dropFirst(max(0, min(s.total - 8, (s.day - 2) * med.times.count))).prefix(8)) : s.all
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                IconSquare(systemName: "pills.fill", color: .purple)
                VStack(alignment: .leading) {
                    Text(med.name).font(.headline)
                    Text([app.displayName(med.person), med.dose].filter { !$0.isEmpty }.joined(separator: " · ")).font(.subheadline).foregroundStyle(.secondary)
                }
                Spacer()
                Button(app.t("delete"), systemImage: "trash", role: .destructive) { confirm = true }.labelStyle(.iconOnly).foregroundStyle(.secondary)
                    .confirmationDialog(med.name, isPresented: $confirm, titleVisibility: .visible) { Button(app.t("delete"), role: .destructive) { onDelete(med) } }
            }
            Text(s.complete ? app.t("md_complete") : "\(app.t("md_day")) \(s.day)/\(med.days) · \(s.taken)/\(s.total) \(app.t("md_doses"))").font(.subheadline).foregroundStyle(.secondary).monospacedDigit()
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 4), spacing: 8) {
                ForEach(shown) { d in
                    Button { med.toggle(d.key); onTick() } label: {
                        VStack(spacing: 1) {
                            Text(d.time).font(.footnote.weight(.semibold)).monospacedDigit()
                            Text("\(app.t("md_day")) \(d.day)").font(.caption2)
                        }
                        .frame(maxWidth: .infinity, minHeight: 46)
                        .foregroundStyle(d.taken ? .white : .primary)
                        .background(d.taken ? Color.level(0) : Color.primary.opacity(0.06), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(d.key == s.next?.key ? Color.brandTeal : .clear, lineWidth: 2))
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("\(app.t("md_day")) \(d.day), \(d.time)\(d.taken ? ", " + app.t("md_taken") : "")")
                }
            }
        }
        .card()
        .sensoryFeedback(.success, trigger: med.taken.count)
    }
}

struct MedicineEditor: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Person.createdAt) private var people: [Person]
    @State private var personID: UUID?
    @State private var name = ""
    @State private var dose = ""
    @State private var perDay = 2
    @State private var days = 3
    var onSave: () -> Void

    var body: some View {
        NavigationStack {
            Form {
                Picker(app.t("c_for"), selection: $personID) { ForEach(people) { Text(app.displayName($0)).tag(Optional($0.id)) } }
                Section {
                    TextField(app.t("md_name"), text: $name)
                    TextField(app.t("md_dose"), text: $dose)
                } footer: { Text(app.t("md_rule")) }
                Section {
                    Picker(app.t("md_times"), selection: $perDay) { ForEach(1...4, id: \.self) { Text("\($0)").tag($0) } }.pickerStyle(.segmented)
                    Stepper("\(app.t("md_days")): \(days)", value: $days, in: 1...90)
                } header: { Text(app.t("md_times")) } footer: { Text((Tracker.times[perDay] ?? []).joined(separator: " · ")) }
            }
            .navigationTitle(app.t("md_add")).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(app.t("cancel"), role: .cancel) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button(app.t("save")) { save() }.disabled(name.trimmingCharacters(in: .whitespaces).isEmpty) }
            }
            .onAppear { personID = personID ?? app.activePersonID ?? people.first?.id }
        }
    }

    private func save() {
        context.insert(Medicine(name: String(name.trimmingCharacters(in: .whitespaces).prefix(60)), dose: String(dose.prefix(60)), days: days,
                                times: Tracker.times[perDay] ?? [], person: people.first { $0.id == personID }))
        try? context.save()
        dismiss()
        onSave()
    }
}
