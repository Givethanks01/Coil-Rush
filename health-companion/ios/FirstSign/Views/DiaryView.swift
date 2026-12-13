import SwiftUI
import SwiftData
import Charts

/// Symptom diary: every check and note, per person, with a temperature chart and a summary to show the doctor.
struct DiaryView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Query(sort: \Person.createdAt) private var people: [Person]
    @Query(sort: \DiaryEntry.date, order: .reverse) private var entries: [DiaryEntry]
    @State private var filter: UUID?
    @State private var addingEntry = false
    @State private var reportFor: Person?

    private var shown: [DiaryEntry] { entries.filter { filter == nil || $0.person?.id == filter } }
    private var byDay: [(day: Date, items: [DiaryEntry])] {
        Dictionary(grouping: shown) { Calendar.current.startOfDay(for: $0.date) }
            .map { ($0.key, $0.value.sorted { $0.date > $1.date }) }
            .sorted { $0.day > $1.day }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ScrollView(.horizontal) {
                        GlassEffectContainer(spacing: 8) {
                            HStack(spacing: 8) {
                                Chip(title: "All", selected: filter == nil) { filter = nil }
                                ForEach(people) { p in Chip(title: app.displayName(p), selected: filter == p.id) { filter = p.id } }
                            }
                            .padding(.vertical, 2)
                        }
                    }
                    .scrollIndicators(.hidden)
                    TemperatureChart(entries: shown)
                }
                .listRowBackground(Color.clear)
                .listRowSeparator(.hidden)
                .listRowInsets(EdgeInsets(top: 6, leading: 16, bottom: 6, trailing: 16))

                if shown.isEmpty {
                    ContentUnavailableView(app.t("diary_title"), systemImage: "list.bullet.clipboard", description: Text(app.t("diary_empty")))
                        .listRowBackground(Color.clear)
                }
                ForEach(byDay, id: \.day) { group in
                    Section(group.day.formatted(.dateTime.weekday(.wide).day().month())) {
                        ForEach(group.items) { e in
                            EntryRow(entry: e)
                                .listRowBackground(Color.clear)
                                .listRowSeparator(.hidden)
                                .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 4, trailing: 16))
                                .swipeActions {
                                    Button(app.t("delete"), systemImage: "trash", role: .destructive) { context.delete(e) }
                                }
                        }
                    }
                }
            }
            .listStyle(.plain)
            .brandScreen()
            .navigationTitle(app.t("diary_title"))
            .screenToolbar()
            .toolbar {
                ToolbarItem(placement: .bottomBar) {
                    Button { addingEntry = true } label: { Label(app.t("add_entry"), systemImage: "plus") }
                }
                ToolbarSpacer(.flexible, placement: .bottomBar)
                ToolbarItem(placement: .bottomBar) {
                    Button {
                        reportFor = people.first { $0.id == (filter ?? app.activePersonID) } ?? people.first
                    } label: { Label(app.t("doctor_report"), systemImage: "doc.text.fill") }
                    .buttonStyle(.glassProminent)
                }
            }
            .sheet(isPresented: $addingEntry) { EntryEditor(defaultPerson: filter ?? app.activePersonID) }
            .sheet(item: $reportFor) { DoctorReportView(person: $0) }
        }
    }
}

/// Temperature over the last 14 days; the fever band (38 °C and above) is shaded.
struct TemperatureChart: View {
    @Environment(AppModel.self) private var app
    let entries: [DiaryEntry]

    private var points: [DiaryEntry] {
        let since = Date().addingTimeInterval(-14 * 86_400)
        return entries.filter { $0.temperature != nil && $0.date >= since }.sorted { $0.date < $1.date }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(app.t("temp_trend")).font(.headline)
            if points.isEmpty {
                Text(app.t("temp_unknown")).font(.subheadline).foregroundStyle(.secondary).frame(maxWidth: .infinity, minHeight: 120)
            } else {
                Chart {
                    RuleMark(y: .value("Fever", 38))
                        .foregroundStyle(Color.level(3).opacity(0.5))
                        .lineStyle(StrokeStyle(lineWidth: 1, dash: [4, 4]))
                    ForEach(points) { e in
                        LineMark(x: .value("Time", e.date), y: .value("°C", e.temperature ?? 0))
                            .foregroundStyle(Color.brandCoral)
                            .interpolationMethod(.monotone)
                        PointMark(x: .value("Time", e.date), y: .value("°C", e.temperature ?? 0))
                            .foregroundStyle((e.temperature ?? 0) >= 38 ? Color.level(3) : Color.brandTeal)
                    }
                }
                .chartYScale(domain: 35.5...41)
                .chartYAxis { AxisMarks(values: [36, 37, 38, 39, 40]) }
                .frame(height: 150)
                .accessibilityLabel(app.t("temp_trend"))
            }
        }
        .glassCard()
    }
}

/// Add a note: temperature, medicine given, or what you saw.
struct EntryEditor: View {
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Person.createdAt) private var people: [Person]
    var defaultPerson: UUID?
    @State private var personID: UUID?
    @State private var tempText = ""
    @State private var meds = ""
    @State private var note = ""

    var body: some View {
        NavigationStack {
            Form {
                Picker(app.t("who_is_sick"), selection: $personID) {
                    ForEach(people) { Text(app.displayName($0)).tag(Optional($0.id)) }
                }
                TextField("°C", text: $tempText).keyboardType(.decimalPad)
                TextField(app.t("entry_meds"), text: $meds)
                TextField(app.t("entry_note"), text: $note, axis: .vertical).lineLimit(3...6)
            }
            .navigationTitle(app.t("add_entry"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(app.t("cancel"), role: .cancel) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(app.t("save")) { save() }.disabled(tempValue == nil && meds.isEmpty && note.isEmpty)
                }
            }
            .onAppear { personID = defaultPerson ?? people.first?.id }
        }
        .presentationDetents([.medium, .large])
    }

    private var tempValue: Double? {
        guard let v = Double(tempText.replacingOccurrences(of: ",", with: ".")), (34...43).contains(v) else { return nil }
        return v
    }

    private func save() {
        let e = DiaryEntry(kind: .note, person: people.first { $0.id == personID })
        e.temperature = tempValue
        e.meds = String(meds.prefix(120))
        e.note = String(note.prefix(400))
        context.insert(e)
        dismiss()
    }
}

/// The summary to show the doctor: copy, share as text, or share as a PDF.
struct DoctorReportView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    let person: Person
    @State private var pdfURL: URL?

    private var report: String { app.doctorReport(for: person) }

    var body: some View {
        NavigationStack {
            ScrollView {
                Text(report)
                    .font(.system(.footnote, design: .monospaced))
                    .textSelection(.enabled)
                    .glassCard()
                    .padding()
            }
            .brandScreen()
            .navigationTitle(app.t("doctor_report"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button(role: .close) { dismiss() } }
                ToolbarItem(placement: .bottomBar) {
                    Button { UIPasteboard.general.string = report } label: { Label(app.t("copy"), systemImage: "doc.on.doc") }
                }
                ToolbarSpacer(.flexible, placement: .bottomBar)
                ToolbarItem(placement: .bottomBar) {
                    if let pdfURL {
                        ShareLink(item: pdfURL) { Label("PDF", systemImage: "doc.richtext") }
                    }
                }
                ToolbarItem(placement: .bottomBar) {
                    ShareLink(item: report) { Label(app.t("share"), systemImage: "square.and.arrow.up") }
                }
            }
            .task { pdfURL = renderPDF() }
        }
    }

    @MainActor private func renderPDF() -> URL? {
        let page = VStack(alignment: .leading, spacing: 12) {
            Text("FirstSign").font(.title.bold()).foregroundStyle(Color.brandTeal)
            Text(report).font(.system(size: 11, design: .monospaced))
            Spacer()
        }
        .padding(40)
        .frame(width: 595, height: 842, alignment: .topLeading) // A4 in points
        .background(.white)
        .foregroundStyle(.black)

        let url = FileManager.default.temporaryDirectory.appendingPathComponent("FirstSign-\(app.displayName(person)).pdf")
        let renderer = ImageRenderer(content: page)
        var ok = false
        renderer.render { size, draw in
            var box = CGRect(origin: .zero, size: size)
            guard let ctx = CGContext(url as CFURL, mediaBox: &box, nil) else { return }
            ctx.beginPDFPage(nil); draw(ctx); ctx.endPDFPage(); ctx.closePDF()
            ok = true
        }
        return ok ? url : nil
    }
}
