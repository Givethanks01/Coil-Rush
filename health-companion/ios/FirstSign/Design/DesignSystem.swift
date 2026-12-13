import SwiftUI

// FirstSign design language on iOS 26 Liquid Glass.
// Content sits on a living mesh of warm coral and deep teal; every control is real glass,
// so the system's lensing, specular highlights and adaptive tint do the work.
// Colour is never decoration: the four triage levels own green, blue, amber and red.

extension Color {
    init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&v)
        self.init(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
    }
    static let brandCoral = Color(hex: "#FF6A3D")
    static let brandTeal = Color(hex: "#0F8F83")
    static func level(_ l: Int) -> Color {
        [Color(hex: "#1F9D55"), Color(hex: "#0A84FF"), Color(hex: "#F28C00"), Color(hex: "#FF3B30")][max(0, min(3, l))]
    }
}

/// Slowly breathing mesh gradient behind every screen.
struct FirstSignBackground: View {
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 15, paused: reduceMotion)) { ctx in
            let t = reduceMotion ? 0 : Float(ctx.date.timeIntervalSinceReferenceDate)
            let d = Float(sin(Double(t) * 0.25)) * 0.08
            let points: [SIMD2<Float>] = [
                SIMD2(0, 0), SIMD2(0.5 + d, 0), SIMD2(1, 0),
                SIMD2(0, 0.5 - d), SIMD2(0.5 - d, 0.5 + d), SIMD2(1, 0.5),
                SIMD2(0, 1), SIMD2(0.5 + d, 1), SIMD2(1, 1)
            ]
            MeshGradient(
                width: 3, height: 3,
                points: points,
                colors: scheme == .dark ? [
                    Color(hex: "#0B1F24"), Color(hex: "#0F3D3A"), Color(hex: "#08161F"),
                    Color(hex: "#3A1F2B"), Color(hex: "#0B2A2E"), Color(hex: "#0F3D3A"),
                    Color(hex: "#08161F"), Color(hex: "#3A1F2B"), Color(hex: "#0B1F24")
                ] : [
                    Color(hex: "#FFD9C7"), Color(hex: "#FFF1EA"), Color(hex: "#9FE3D6"),
                    Color(hex: "#FFE6DA"), Color(hex: "#F4FBFA"), Color(hex: "#C9F0E8"),
                    Color(hex: "#FFB4A1"), Color(hex: "#FFE9E1"), Color(hex: "#9FE3D6")
                ])
        }
        .ignoresSafeArea()
    }
}

extension View {
    /// A content card made of Liquid Glass.
    func glassCard(tint: Color? = nil, radius: CGFloat = 26, padding: CGFloat = 18) -> some View {
        self
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassEffect(.regular.tint(tint ?? .clear), in: RoundedRectangle(cornerRadius: radius, style: .continuous))
    }

    /// A tappable glass tile that reacts to touch (iOS 26 interactive glass).
    func glassTile(selected: Bool, tint: Color = .brandCoral, radius: CGFloat = 20) -> some View {
        self
            .padding(14)
            .frame(maxWidth: .infinity, minHeight: 64, alignment: .leading)
            .glassEffect(.regular.tint(selected ? tint.opacity(0.35) : .clear).interactive(),
                         in: RoundedRectangle(cornerRadius: radius, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: radius, style: .continuous)
                .strokeBorder(selected ? tint : .clear, lineWidth: 2))
    }

    /// Standard screen chrome: the mesh background behind scrolling content.
    func brandScreen() -> some View {
        self.scrollContentBackground(.hidden).background { FirstSignBackground() }
    }
}

/// Round symbol badge used for symptoms and list rows.
struct SymbolBadge: View {
    let systemName: String
    var color: Color = .brandTeal
    var filled = false
    var size: CGFloat = 38

    var body: some View {
        Image(systemName: systemName)
            .font(.system(size: size * 0.45, weight: .semibold))
            .foregroundStyle(filled ? .white : color)
            .frame(width: size, height: size)
            .background(filled ? color : color.opacity(0.14), in: RoundedRectangle(cornerRadius: size * 0.32, style: .continuous))
    }
}

/// Coloured capsule naming a triage level.
struct LevelPill: View {
    @Environment(AppModel.self) private var app
    let level: Int

    var body: some View {
        Label(app.levelTitle(level), systemImage: app.kb.level(level).sf)
            .font(.caption.weight(.semibold))
            .foregroundStyle(.white)
            .padding(.horizontal, 10).padding(.vertical, 4)
            .background(Color.level(level), in: Capsule())
    }
}

/// The four-step triage ladder: the app's signature picture.
struct TriageLadder: View {
    @Environment(AppModel.self) private var app
    let level: Int

    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 6) {
                ForEach(0..<4) { i in
                    Capsule()
                        .fill(.white.opacity(i == level ? 1 : 0.3))
                        .frame(height: i == level ? 14 : 10)
                        .shadow(color: .white.opacity(i == level ? 0.8 : 0), radius: 6)
                }
            }
            .accessibilityHidden(true)
        }
    }
}

/// Avatar circle in glass.
struct Avatar: View {
    let initial: String
    var selected = false
    var size: CGFloat = 60

    var body: some View {
        Text(initial)
            .font(.system(size: size * 0.38, weight: .bold, design: .rounded))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(LinearGradient(colors: [.brandTeal, Color(hex: "#13B3A2")], startPoint: .topLeading, endPoint: .bottomTrailing), in: Circle())
            .overlay(Circle().strokeBorder(selected ? Color.brandCoral : .white.opacity(0.6), lineWidth: selected ? 3 : 1))
    }
}
