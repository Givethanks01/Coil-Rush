import SwiftUI

// FirstSign design language on iOS 26.
// Glass is for controls that float over content: the tab bar, toolbars and buttons.
// Content sits on solid cards, so text always has full contrast.
// Teal is the app. Coral means one thing: "tell me what's wrong", the voice button and the dot in the logo.
// Green, blue, amber and red belong to the four answers and are never used as decoration.

extension Color {
    init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&v)
        self.init(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
    }
    static let brandCoral = Color(hex: "#FF6B4A")
    static let brandTeal = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.235, green: 0.812, blue: 0.757, alpha: 1) : UIColor(red: 0.039, green: 0.498, blue: 0.467, alpha: 1) })
    static let brandInk = Color(hex: "#053B38")
    /// Level colours dark enough for white button text.
    static func levelButton(_ l: Int) -> Color {
        [Color(hex: "#1B7F3B"), Color(hex: "#0A66E0"), Color(hex: "#B85600"), Color(hex: "#D3261A")][max(0, min(3, l))]
    }
    static func level(_ l: Int) -> Color {
        [Color(hex: "#1F9D55"), Color(hex: "#0A84FF"), Color(hex: "#F28C00"), Color(hex: "#FF3B30")][max(0, min(3, l))]
    }
}

/// Grouped background with a soft wash of teal and coral at the top edge.
struct FirstSignBackground: View {
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        ZStack(alignment: .top) {
            Color(uiColor: .systemGroupedBackground)
            LinearGradient(colors: [Color.brandTeal.opacity(scheme == .dark ? 0.35 : 0.28), Color.brandCoral.opacity(scheme == .dark ? 0.22 : 0.18)],
                           startPoint: .leading, endPoint: .trailing)
                .frame(height: 300)
                .mask(LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom))
        }
        .ignoresSafeArea()
    }
}

/// The pulse that draws a "1", with the first sign glowing above it. Drawn in a 120-point box.
struct PulseShape: Shape {
    func path(in r: CGRect) -> Path {
        let k = min(r.width, r.height) / 120
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.midX + (x - 60) * k, y: r.midY + (y - 60) * k) }
        var path = Path()
        path.move(to: p(14, 80))
        for (x, y) in [(40, 80), (63, 35), (63, 90), (74, 72), (106, 72)] as [(CGFloat, CGFloat)] { path.addLine(to: p(x, y)) }
        return path
    }
}

struct BrandMark: View {
    var size: CGFloat = 84

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: size * 0.235, style: .continuous)
                .fill(LinearGradient(colors: [Color(hex: "#15B3A4"), Color(hex: "#05413D")], startPoint: .top, endPoint: UnitPoint(x: 0.35, y: 1)))
            PulseShape().stroke(.white, style: StrokeStyle(lineWidth: size * 0.071, lineCap: .round, lineJoin: .round))
            Circle()
                .fill(RadialGradient(colors: [Color(hex: "#FFD9C9"), Color(hex: "#FF8A66"), Color(hex: "#F0502E")], center: UnitPoint(x: 0.34, y: 0.28), startRadius: 0, endRadius: size * 0.15))
                .frame(width: size * 0.19, height: size * 0.19)
                .shadow(color: Color(hex: "#FF8A66").opacity(0.7), radius: size * 0.12)
                .offset(x: size * 0.025, y: -size * 0.25)
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

extension View {
    /// A solid content card.
    func card(tint: Color? = nil, radius: CGFloat = 26, padding: CGFloat = 18) -> some View {
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        return self
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background { shape.fill(Color(uiColor: .secondarySystemGroupedBackground)).overlay(shape.fill(tint ?? .clear)) }
    }

    /// A tappable tile. Selection is a ring and a tint, not colour alone.
    func tile(selected: Bool, tint: Color = .brandTeal, radius: CGFloat = 20) -> some View {
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        return self
            .padding(14)
            .frame(maxWidth: .infinity, minHeight: 64, alignment: .leading)
            .background { shape.fill(Color(uiColor: .secondarySystemGroupedBackground)).overlay(shape.fill(selected ? tint.opacity(0.14) : .clear)) }
            .overlay(shape.strokeBorder(selected ? tint : .clear, lineWidth: 2))
            .contentShape(shape)
    }

    /// Standard screen chrome: the brand background behind scrolling content.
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

/// The answer as a gauge: four arcs, one marker. The app's signature picture.
struct TriageGauge: View {
    let level: Int
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shown = false

    /// Arc `i` in degrees, from the left end of the half circle to the right.
    private func arc(_ i: Int) -> (from: Double, to: Double) { (180 + Double(i) * 45 + 4, 180 + Double(i + 1) * 45 - 4) }

    var body: some View {
        let target = 180 + (Double(level) + 0.5) * 45
        ZStack {
            ForEach(0..<4) { i in
                ArcShape(from: arc(i).from, to: arc(i).to)
                    .stroke(Color.level(i).opacity(i == level ? 1 : 0.3), style: StrokeStyle(lineWidth: 16, lineCap: .round))
            }
            GaugeMarker(angle: shown || reduceMotion ? target : 184).fill(.white)
                .shadow(color: .black.opacity(0.25), radius: 5, y: 2)
            GaugeMarker(angle: shown || reduceMotion ? target : 184, radius: 8).fill(Color.level(level))
        }
        .frame(width: 236, height: 130)
        .onAppear { withAnimation(.spring(duration: 0.9, bounce: 0.25).delay(0.15)) { shown = true } }
        .accessibilityHidden(true)
    }
}

struct ArcShape: Shape {
    let from: Double, to: Double
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.addArc(center: CGPoint(x: r.midX, y: r.maxY - 10), radius: r.width / 2 - 12, startAngle: .degrees(from), endAngle: .degrees(to), clockwise: false)
        return p
    }
}

struct GaugeMarker: Shape {
    var angle: Double
    var radius: CGFloat = 15
    var animatableData: Double { get { angle } set { angle = newValue } }
    func path(in r: CGRect) -> Path {
        let a = angle * .pi / 180, R = r.width / 2 - 12
        let c = CGPoint(x: r.midX + cos(a) * R, y: r.maxY - 10 + sin(a) * R)
        return Path(ellipseIn: CGRect(x: c.x - radius, y: c.y - radius, width: radius * 2, height: radius * 2))
    }
}

/// A coloured icon square, as in Settings.
struct IconSquare: View {
    let systemName: String
    var color: Color = .brandTeal
    var size: CGFloat = 32
    var body: some View {
        Image(systemName: systemName)
            .font(.system(size: size * 0.5, weight: .semibold)).foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(color.gradient, in: RoundedRectangle(cornerRadius: size * 0.3, style: .continuous))
            .accessibilityHidden(true)
    }
}

/// Avatar circle in glass.
struct Avatar: View {
    let initial: String
    var selected = false
    var size: CGFloat = 60
    private static let tints: [[Color]] = [[Color(hex: "#6FB4F5"), Color(hex: "#2F86E8")], [Color(hex: "#FF9F70"), Color(hex: "#F0643C")], [Color(hex: "#7EDC8F"), Color(hex: "#34B35A")],
                                           [Color(hex: "#B99BFA"), Color(hex: "#8458E8")], [Color(hex: "#FF8FB1"), Color(hex: "#E8467C")]]

    var body: some View {
        Text(initial)
            .font(.system(size: size * 0.38, weight: .bold, design: .rounded))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(LinearGradient(colors: Self.tints[abs(initial.unicodeScalars.reduce(0) { $0 + Int($1.value) }) % Self.tints.count], startPoint: .topLeading, endPoint: .bottomTrailing), in: Circle())
            .overlay(Circle().strokeBorder(selected ? Color.brandTeal : .white.opacity(0.6), lineWidth: selected ? 3 : 1))
    }
}
