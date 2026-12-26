import SwiftUI
import SwiftData
import Speech
import AVFoundation

/// Turns speech into text with the phone's own recogniser. Nothing is recorded or stored by FirstSign.
@MainActor
@Observable
final class SpeechListener {
    enum Status { case idle, listening, unavailable }
    private(set) var status: Status = .idle
    private(set) var text = ""

    private let engine = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?

    /// Apple's recogniser covers some languages only. When it has none for this one, the screen says so and offers typing.
    private func recognizer(_ lang: Lang) -> SFSpeechRecognizer? {
        let wanted: [String] = switch lang {
        case .en, .pcm: ["en-NG", "en-GB", "en-US"]
        case .yo: ["yo-NG"]
        case .ha: ["ha-NG"]
        case .ig: ["ig-NG"]
        }
        let have = Set(SFSpeechRecognizer.supportedLocales().map { $0.identifier(.bcp47) })
        guard let id = wanted.first(where: have.contains) else { return nil }
        return SFSpeechRecognizer(locale: Locale(identifier: id))
    }

    func set(_ t: String) { stop(); text = t }

    func start(_ lang: Lang) async {
        stop()
        text = ""
        guard let r = recognizer(lang), r.isAvailable, await Self.allowed() else { status = .unavailable; return }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)
            let req = SFSpeechAudioBufferRecognitionRequest()
            req.shouldReportPartialResults = true
            req.requiresOnDeviceRecognition = r.supportsOnDeviceRecognition
            Self.feed(engine.inputNode, into: req)
            engine.prepare()
            try engine.start()
            request = req
            status = .listening
            task = r.recognitionTask(with: req) { [weak self] result, error in
                let heard = result?.bestTranscription.formattedString, final = result?.isFinal ?? false, failed = error != nil
                Task { @MainActor in
                    guard let self, self.status == .listening else { return }
                    if let heard { self.text = heard }
                    if final || failed { self.stop() }
                }
            }
        } catch {
            stop()
            status = .unavailable
        }
    }

    func stop() {
        if engine.isRunning { engine.stop(); engine.inputNode.removeTap(onBus: 0) }
        request?.endAudio()
        task?.cancel()
        request = nil
        task = nil
        status = .idle
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    /// The tap runs on an audio thread, so it is set up outside the main actor.
    private nonisolated static func feed(_ input: AVAudioInputNode, into req: SFSpeechAudioBufferRecognitionRequest) {
        input.installTap(onBus: 0, bufferSize: 1024, format: input.outputFormat(forBus: 0)) { buffer, _ in req.append(buffer) }
    }

    private nonisolated static func allowed() async -> Bool {
        let speech = await withCheckedContinuation { c in SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0 == .authorized) } }
        guard speech else { return false }
        return await AVAudioApplication.requestRecordPermission()
    }
}

/// "Tell me what's wrong": speak, see what was picked up, continue into a check.
struct VoiceView: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var ear = SpeechListener()
    var onUse: (String) -> Void

    private static let examples: [Lang: [String]] = [
        .en: ["My son has had a fever and cough for 2 days", "My mum has chest pain"],
        .pcm: ["My pikin body dey hot and e dey cough since 2 days", "Belle dey pain me"],
        .yo: ["Ọmọ mi ní ibà àti ikọ́ fún ọjọ́ 2", "Orí ń fọ́ mi láti àná"],
        .ha: ["Ɗana yana da zazzaɓi da tari tsawon kwana 2", "Ina ciwon kai da amai tun jiya"],
        .ig: ["Nwa m nwere ahụ ọkụ na ụkwara ụbọchị 2", "Isi na-awa m kemgbe ụnyaahụ"]
    ]
    private var found: [Symptom] { TriageEngine.parse(app.kb, ear.text).symptoms.compactMap { app.kb.symptom($0) } }

    var body: some View {
        @Bindable var app = app
        NavigationStack {
            ScrollView {
                VStack(spacing: 22) {
                    Picker(app.t("language"), selection: $app.lang) { ForEach(Lang.allCases) { Text($0.label).tag($0) } }
                        .pickerStyle(.segmented)
                    button.padding(.top, 26)
                    Text(ear.text.isEmpty ? app.t(ear.status == .listening ? "vc_listening" : ear.status == .unavailable ? "vc_off" : "vc_tap") : ear.text)
                        .font(.title2.weight(.semibold)).multilineTextAlignment(.center)
                        .foregroundStyle(ear.text.isEmpty ? .secondary : .primary)
                        .contentTransition(.opacity)
                    if !found.isEmpty {
                        FlowLayout {
                            ForEach(found) { s in
                                Label(app.L(s.name), systemImage: s.sf).font(.subheadline.weight(.semibold)).foregroundStyle(Color.brandTeal)
                                    .padding(.horizontal, 14).padding(.vertical, 10).background(Color.brandTeal.opacity(0.14), in: Capsule())
                            }
                        }
                    }
                    if ear.text.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            Text(app.t("vc_try")).font(.subheadline.weight(.semibold)).foregroundStyle(.secondary)
                            ForEach(Self.examples[app.lang] ?? [], id: \.self) { x in
                                Button { ear.set(x) } label: { Text("“\(x)”").multilineTextAlignment(.leading).tile(selected: false) }.buttonStyle(.plain)
                            }
                        }
                    }
                    Text(app.t("vc_priv")).font(.footnote).foregroundStyle(.secondary)
                }
                .padding(.horizontal).padding(.bottom, 30)
                .animation(.smooth, value: ear.text)
            }
            .brandScreen()
            .navigationTitle(app.t("vc_title")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button(app.t("cancel"), role: .cancel) { dismiss() } } }
            .safeAreaInset(edge: .bottom) {
                if ear.text.isEmpty {
                    Button { dismiss() } label: { Label(app.t("vc_type"), systemImage: "keyboard").frame(maxWidth: .infinity) }
                        .buttonStyle(.glass).controlSize(.extraLarge).padding(.horizontal)
                } else {
                    Button { let x = ear.text; ear.stop(); dismiss(); onUse(x) } label: { Text(app.t("continue")).frame(maxWidth: .infinity) }
                        .buttonStyle(.glassProminent).controlSize(.extraLarge).padding(.horizontal)
                }
            }
        }
        .task { await ear.start(app.lang) }
        .onChange(of: app.lang) { Task { await ear.start(app.lang) } }
        .onDisappear { ear.stop() }
        .sensoryFeedback(.impact, trigger: ear.status == .listening)
    }

    private var button: some View {
        let on = ear.status == .listening
        return Button { if on { ear.stop() } else { Task { await ear.start(app.lang) } } } label: {
            Image(systemName: "mic.fill").font(.system(size: 42, weight: .medium)).foregroundStyle(.white)
                .symbolEffect(.variableColor.iterative, isActive: on && !reduceMotion)
                .frame(width: 130, height: 130)
                .background(RadialGradient(colors: [Color(hex: "#FFB59E"), .brandCoral, Color(hex: "#E2482A")], center: UnitPoint(x: 0.35, y: 0.25), startRadius: 4, endRadius: 110), in: Circle())
                .shadow(color: .brandCoral.opacity(0.45), radius: 24, y: 10)
        }
        .buttonStyle(.plain)
        .background {
            if on && !reduceMotion {
                PhaseAnimator([false, true]) { out in
                    Circle().stroke(Color.brandCoral.opacity(out ? 0 : 0.7), lineWidth: 2).scaleEffect(out ? 1.8 : 1)
                } animation: { _ in .easeOut(duration: 1.6) }
            }
        }
        .accessibilityLabel(app.t(on ? "vc_listening" : "vc_tap"))
    }
}
