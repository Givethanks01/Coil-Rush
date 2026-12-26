import SwiftUI
import SwiftData
import CoreImage.CIFilterBuiltins

/// The card a family shows at a clinic: genotype, blood group, allergies, and a QR code that works without internet.
struct HealthCardView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Person.createdAt) private var people: [Person]
    @State private var personID: UUID?
    @State private var editing: Person?

    private var person: Person? { people.first { $0.id == (personID ?? app.activePersonID) } ?? people.first }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    if people.count > 1 { PersonStrip(people: people, selected: person?.id) { personID = $0.id } }
                    if let p = person {
                        pass(p)
                        if p.hasSCD {
                            Label { VStack(alignment: .leading) { Text("\(app.t("hc_geno")) \(p.genotype)").font(.headline); Text(app.t("hc_scd")) } } icon: { Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(Color.level(3)) }
                                .card(tint: Color.level(3).opacity(0.12))
                        }
                    }
                    Label(app.t("privacy"), systemImage: "lock.shield.fill").font(.footnote).foregroundStyle(.secondary)
                }
                .padding()
            }
            .brandScreen()
            .navigationTitle(app.t("hc_title")).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(app.t("hc_edit")) { editing = person } }
                ToolbarItem(placement: .confirmationAction) { Button(app.t("done")) { dismiss() } }
            }
            .sheet(item: $editing) { PersonEditor(person: $0) }
        }
    }

    private func pass(_ p: Person) -> some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack { BrandMark(size: 30); Text("FirstSign").font(.headline) }
            VStack(alignment: .leading, spacing: 2) {
                Text(app.displayName(p)).font(.system(size: 32, weight: .bold))
                Text([app.ageText(p.ageNow), p.sex.isEmpty ? nil : app.t("sx_\(p.sex)"), p.pregnant ? app.t("pregnant") : nil].compactMap { $0 }.joined(separator: " · ")).opacity(0.85)
            }
            HStack(alignment: .top) { field("hc_geno", p.genotype); field("hc_blood", p.bloodGroup) }
            field("hc_allergy", p.allergies)
            field("hc_contact", p.contact)
            HStack(spacing: 14) {
                if let qr = Self.qr(app.cardText(p)) {
                    Image(uiImage: qr).interpolation(.none).resizable().scaledToFit().frame(width: 128, height: 128)
                        .accessibilityLabel(app.t("hc_scan"))
                }
                Text(app.t("hc_scan")).font(.footnote).foregroundStyle(Color.brandInk)
            }
            .padding(14).frame(maxWidth: .infinity, alignment: .leading)
            .background(.white, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        }
        .foregroundStyle(.white)
        .padding(18)
        .background {
            RoundedRectangle(cornerRadius: 32, style: .continuous)
                .fill(LinearGradient(colors: [Color(hex: "#12A294"), Color(hex: "#0A6F68"), .brandInk], startPoint: .topLeading, endPoint: .bottom))
                .overlay(RadialGradient(colors: [.brandCoral.opacity(0.8), .clear], center: .topTrailing, startRadius: 0, endRadius: 220).clipShape(RoundedRectangle(cornerRadius: 32, style: .continuous)))
                .shadow(color: .brandInk.opacity(0.35), radius: 22, y: 12)
        }
    }

    private func field(_ key: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(app.t(key)).font(.subheadline).opacity(0.8)
            Text(value.isEmpty ? app.t("hc_unset") : value).font(.title3.weight(.semibold)).opacity(value.isEmpty ? 0.55 : 1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }

    static func qr(_ text: String) -> UIImage? {
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(text.utf8)
        f.correctionLevel = "M"
        guard let out = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 8, y: 8)), let cg = CIContext().createCGImage(out, from: out.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}

/// The family as a row of pills. The chosen person decides what the rest of the screen shows.
struct PersonStrip: View {
    @Environment(AppModel.self) private var app
    let people: [Person]
    let selected: UUID?
    var onAdd: (() -> Void)? = nil
    var onPick: (Person) -> Void

    init(people: [Person], selected: UUID?, onAdd: (() -> Void)? = nil, onPick: @escaping (Person) -> Void) {
        self.people = people; self.selected = selected; self.onAdd = onAdd; self.onPick = onPick
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal) {
                HStack(spacing: 8) {
                    ForEach(people) { p in
                        let on = p.id == selected
                        Button { onPick(p) } label: {
                            HStack(spacing: 8) {
                                Avatar(initial: String(app.displayName(p).prefix(1)).uppercased(), size: 36)
                                Text(app.displayName(p)).fontWeight(on ? .semibold : .regular).foregroundStyle(on ? .primary : .secondary)
                            }
                            .padding(5).padding(.trailing, 10)
                            .background(Color(uiColor: .secondarySystemGroupedBackground), in: Capsule())
                            .overlay(Capsule().strokeBorder(on ? Color.brandTeal : .clear, lineWidth: 2))
                        }
                        .buttonStyle(.plain).id(p.id)
                        .accessibilityAddTraits(on ? .isSelected : [])
                    }
                    if let onAdd {
                        Button(action: onAdd) { Image(systemName: "plus").font(.headline).frame(width: 46, height: 46).background(Color(uiColor: .secondarySystemGroupedBackground), in: Circle()) }
                            .buttonStyle(.plain).accessibilityLabel(app.t("add_person"))
                    }
                }
                .padding(.vertical, 2)
            }
            .scrollIndicators(.hidden).scrollClipDisabled()
            .onChange(of: selected, initial: true) { _, id in if let id { withAnimation(.smooth) { proxy.scrollTo(id, anchor: .center) } } }
        }
    }
}
