import Testing
@testable import FirstSign

/// Same cases as tests/engine.test.mjs. The two engines must agree.
@MainActor
struct TriageEngineTests {
    let kb = KnowledgeBase.load(from: .main)
    let adult = 360, child3 = 36, baby2m = 2, baby8m = 8, elder = 840

    func level(_ x: TriageInput) -> Int { TriageEngine.evaluate(kb, x).level }

    @Test func dangerSignsAlwaysWin() {
        #expect(level(.init(ageMonths: adult, redFlags: ["rf_breath"], symptoms: ["cold"])) == 3)
        #expect(level(.init(ageMonths: adult, redFlags: ["rf_convulsion"])) == 3)
        #expect(level(.init(ageMonths: adult, symptoms: ["chest"])) == 3)
        #expect(level(.init(ageMonths: child3, symptoms: ["breathing"])) == 3)
    }

    @Test func fever() {
        #expect(level(.init(ageMonths: adult, symptoms: ["fever"], days: 1)) == 1)
        #expect(level(.init(ageMonths: baby2m, symptoms: ["fever"])) == 3)
        #expect(level(.init(ageMonths: baby2m, symptoms: ["cold"], temperature: 38)) == 3)
        #expect(level(.init(ageMonths: child3, symptoms: ["fever"], days: 2)) == 2)
        #expect(level(.init(ageMonths: adult, symptoms: ["fever"], days: 3)) == 2)
        #expect(level(.init(ageMonths: adult, symptoms: ["fever"], temperature: 40)) == 3)
        #expect(level(.init(ageMonths: adult, symptoms: ["fever"], temperature: 39.6)) == 2)
        #expect(level(.init(ageMonths: elder, symptoms: ["fever"])) == 2)
        #expect(level(.init(ageMonths: adult, pregnant: true, symptoms: ["fever"])) == 2)
    }

    @Test func homeCareAndEscalation() {
        #expect(level(.init(ageMonths: adult, symptoms: ["cold"], days: 1)) == 0)
        #expect(level(.init(ageMonths: adult, symptoms: ["cough"], days: 2)) == 0)
        #expect(level(.init(ageMonths: adult, symptoms: ["cough"], days: 14)) == 2)
        #expect(level(.init(ageMonths: 4, symptoms: ["diarrhoea"])) == 2)
        #expect(level(.init(ageMonths: baby8m, symptoms: ["vomiting"])) == 2)
        #expect(level(.init(ageMonths: adult, symptoms: ["rash", "fever"])) == 2)
        #expect(level(.init(ageMonths: adult, symptoms: ["injury"], severity: 3)) == 3)
        #expect(level(.init(ageMonths: adult, symptoms: ["bite"])) == 2)
        #expect(level(.init(ageMonths: adult, symptoms: ["cold", "cough", "headache", "throat"])) == 2)
        #expect(level(.init(ageMonths: elder, symptoms: ["cold"], severity: 3)) == 2)
    }

    @Test func parsesThreeLanguages() {
        let en = TriageEngine.parse(kb, "My son has had a fever and cough for 2 days")
        #expect(en.symptoms.contains("fever") && en.symptoms.contains("cough"))
        #expect(en.days == 2 && en.hint == .child)
        #expect(TriageEngine.parse(kb, "my pikin body dey hot and e dey purge").symptoms.contains("diarrhoea"))
        #expect(TriageEngine.parse(kb, "Ara mi gbóná, orí ń fọ́ mi").symptoms == ["fever", "headache"])
        let yo = TriageEngine.parse(kb, "Ọmọ mi ní ikọ́ àti ibà fún ọjọ́ 3")
        #expect(yo.days == 3 && yo.symptoms.contains("cough"))
        #expect(TriageEngine.parse(kb, "temperature 39.5 and vomiting").temperature == 39.5)
        #expect(TriageEngine.parse(kb, "Emi ati aya mi wa nile").symptoms.isEmpty)
    }
}
