---
layout: post
lang: en
title: "Lint More, Guess Less"
description: "Two small experiments on what happens when a Swift linter finds violations and a generator writes the mocks."
permalink: /articles/lint-more-guess-less/
translation_key: lint-more-guess-less
---

When I ask a coding agent to write a Swift test, I want it thinking about what the test should prove. I don’t want it deciding, again, how a mock records a call or where to put the setup. I used two of my iOS projects to test which parts of that work a tool could take over.

## Hypotheses

1. **Detection.** For a precisely defined test-structure rule, a local linter can find the same violations as a fresh reviewing agent, without a model call.
2. **Generation.** For a supported Swift protocol, asking the agent to invoke a stub generator uses fewer model tokens than asking it to write the mock, with equivalent behavior under the same checks.

These hypotheses are about finding a specific violation and producing a specific mock. Neither says the tools prevent every mistake or replace code review.

## Experiments

Both pilots ran on a Mac mini with Swift 6.4.2 and Codex CLI 0.171.0, using fresh GPT‑6.2 Sol sessions at low reasoning effort. Each condition ran three times. For Codex I captured input and output tokens from the structured CLI events. Input already includes cached input, so it isn’t added twice. The figures measure usage, not the bill.

### Detection: spotting absent test markers in Gem Bastion TD

In [Gem Bastion TD](https://apps.apple.com/app/id6832470115), a test follows one poison attack through launch, impact, save and restore, and the final kill. The `Given`, `When`, and `Then` comments make those phases easy to find. The code can still compile without them.

For the detection pilot, I took two test excerpts from LogicAtelier revision `e71db2b`. One stayed clean. In the other, I replaced `Given` with `Setup` and removed `When` and `Then`. The reviewer got only the rule and both files, not a list of defects or their location. The linter saw the same files. I alternated the filename that contained the violations across repeats and checked both sets of findings against the known changes. Neither condition edited the code.

This actual diff is from a **separate repair run**. It shows what was wrong in the seeded copy, and what the fix changes. No game calls or assertions changed.

```diff
@@ -7,5 +7,6 @@
     func testPoisonTicksBetweenAttacksAndCreditsDamage() throws {
-        // Setup
+        // Given
         let engine = try createSUTAndDependencies(towers: [.basic(.emerald, .chipped)])
+        // When
         engine.tick(0.1)
@@ -24,2 +25,3 @@
+        // Then
         #expect(afterLaunch.shots.map(\.targetID) == [1])
```

The full original test below shows the difference between enforcing the structure and verifying the behavior. A linter checks where `Then` belongs. The assertions check that the restored game applies the poison damage and credits the kill to the right tower.

```swift
    @Test
    func testPoisonTicksBetweenAttacksAndCreditsDamage() throws {
        // Given
        let engine = try createSUTAndDependencies(towers: [.basic(.emerald, .chipped)])

        // When
        engine.tick(0.1)
        let afterLaunch = engine.captureState()
        advanceCombat(engine, ticks: 7)
        let afterImpact = engine.captureState()
        advanceCombat(engine, ticks: 9)
        let beforePulse = engine.captureState()

        let resumed = try GameEngine(restoring: engine.encodedSave())
        resumed.tick(0.1)
        let afterPulse = resumed.captureState()
        advanceCombat(resumed, ticks: 19)
        let beforeKill = resumed.captureState()
        resumed.tick(0.1)

        // Then
        #expect(afterLaunch.shots.map(\.targetID) == [1])
        #expect(afterLaunch.enemies.first?.health == 10)
        #expect(afterLaunch.enemies.first?.poisonRemaining == 0)

        // A002 delivers 2 spell damage each second for 3 seconds on an organic Summon Egg.
        let poisonedEnemy = try #require(afterImpact.enemies.first)
        let poison = try #require(poisonedEnemy.status.first { $0.kind == .poison })
        #expect(poison.abilityID == "A002")
        #expect(poison.owner == 1)
        #expect(abs(poison.remaining - 3) <= 0.0001)
        #expect(abs(poison.period - 1) <= 0.0001)
        #expect(poisonedEnemy.health < 6)
        #expect(poisonedEnemy.health > 4)
        #expect(beforePulse.enemies.first?.health == poisonedEnemy.health)
        let healthAfterPulse = try #require(afterPulse.enemies.first?.health)
        #expect(abs(poisonedEnemy.health - healthAfterPulse - 2) <= 0.0001)
        #expect(abs(afterPulse.stats.damage - beforePulse.stats.damage - 2) <= 0.0001)
        #expect(beforeKill.stats.kills == 0)
        #expect(beforeKill.gold == 10)

        #expect(resumed.enemies.isEmpty)
        #expect(abs(resumed.stats.damage - 10) <= 0.0001)
        #expect(resumed.stats.kills == 1)
        #expect(resumed.object(id: 1)?.kills == 1)
        #expect(resumed.gold == 11)
        // The target left weapon range after launch. Only poison could deliver the kill.
        #expect(resumed.captureState().nextShotID == 2)
    }
```

### Generation: replacing a hand-written mock in Pitagorin

For [Pitagorin](https://apps.apple.com/app/id6756659468), I took the original four-method declaration from revision `580d32c`. Both versions had to conform to it, offer typed stubs, record calls and arguments in order before dispatch, and distinguish a configured `nil` from a missing stub. One agent wrote the mock; the other invoked the pinned iOS Quality Tools generator (`bed1d7d`) without reading or rewriting its output.

```swift
protocol UserDefaultsStoring {
    func object(forKey key: String) -> Any?
    func data(forKey key: String) -> Data?
    func set(_ value: Any?, forKey key: String)
    func removeObject(forKey key: String)
}
```

I compiled each mock in Swift 6, ran the same behavioral assertions, and ran an unexpected-call probe in a separate process. I also checked whether repeated generated files were byte-identical. Here’s the generated class, shortened to show the read path. It records the key before invoking the stub. An unset stub fails explicitly; a stub configured to return `nil` succeeds normally.

```swift
final class UserDefaultsStoringMock: UserDefaultsStoring {
    enum Call {
        case object(String)
        case data(String)
        case set(Any?, String)
        case removeObject(String)
    }

    private(set) var calls: [Call] = []

    typealias ObjectHandler = (String) -> Any?
    private var configuredObject: ObjectHandler?

    func stubObject(_ handler: @escaping ObjectHandler) {
        configuredObject = handler
    }

    func object(forKey argument0: String) -> Any? {
        calls.append(.object(argument0))
        guard let handler = configuredObject else {
            fatalError("Unconfigured mock call: UserDefaultsStoring.object(forKey:)")
        }
        return handler(argument0)
    }

    // … Remaining generated methods omitted.
}
```

The test below shows the mock in use against Pitagorin’s actual `UserPreferences`. It’s a separate, runnable example, not part of the token measurement. When no difficulty is saved, the component should choose `.easy` and read that key once.

My SwiftSyntax rule checks for `createSUTAndDependencies` in `Given`, unless there’s a documented exception. A local helper goes just after `Dependencies` and before the first test. It builds fresh mocks, configures them **before** constructing the component, and returns those same instances so the test can inspect them.

```swift
struct UserPreferencesTests {
    private struct Dependencies {
        let userDefaults: UserDefaultsStoringMock = UserDefaultsStoringMock()
    }

    private func createSUTAndDependencies(
        savedDifficulty: Difficulty? = nil
    ) -> (sut: UserPreferences, dependencies: Dependencies) {
        let dependencies = Dependencies()
        dependencies.userDefaults.stubObject { key in
            switch key {
            case "division_method":
                return DivisionMethod.latin.rawValue
            case "default_difficulty":
                return savedDifficulty?.rawValue
            default:
                return nil
            }
        }
        let sut = UserPreferences(userDefaults: dependencies.userDefaults)
        return (sut, dependencies)
    }

    @Test
    func usesEasyWhenNoDifficultyWasSaved() {
        // Given
        let (sut, dependencies) = createSUTAndDependencies(savedDifficulty: nil)

        // When
        let difficulty = sut.defaultDifficulty

        // Then
        #expect(difficulty == .easy)
        let difficultyReads = dependencies.userDefaults.calls.filter { call in
            if case .object("default_difficulty") = call {
                return true
            }
            return false
        }
        #expect(difficultyReads.count == 1)
    }
}
```

## Results

<figure class="experiment-chart">
<h3>Pitagorin · write a mock</h3>
<div class="chart-row"><span>Model writes mock</span><strong>55,273</strong><meter aria-label="Model writes mock (55,273)" min="0" max="60000" value="55273"></meter></div>
<div class="chart-row"><span>Model invokes generator</span><strong>36,190</strong><meter aria-label="Model invokes generator (36,190)" min="0" max="60000" value="36190"></meter></div>
<h3>Gem Bastion TD · find violations</h3>
<div class="chart-row"><span>Agent reviewer</span><strong>54,673</strong><meter aria-label="Agent reviewer (54,673)" min="0" max="60000" value="54673"></meter></div>
<div class="chart-row"><span>Local linter</span><strong>0</strong><meter aria-label="Local linter (0)" min="0" max="60000" value="0"></meter></div>
<figcaption>Median total model tokens (input including cache + output); three runs per condition. Bars share a 0–60,000 scale. Zero means no model call.</figcaption></figure>

Both the reviewer and the linter found all three seeded violations in every run and left the clean control unflagged. The local linter made **no model call**. That does not make the tool free to run or maintain, and it does not replace a general review. If both routes hand the fixer the same findings, treating the repair as common to both is a useful assumption. I didn’t measure repair tokens in this comparison.

All six mock implementations passed the behavior checks. The generated examples were byte-identical. Their median output fell from **537 to 104 tokens (81% fewer)** and median total usage fell by **35%**. The output reduction was real, but most of the numerical drop in total usage was in aggregate input. The six mock runs and six detection runs are in the [per-run data]({{ '/assets/data/lint-more-guess-less.csv' | relative_url }}).

## What I’d do on the next change

- **Prevent.** Put a short rule and a good local example in reach of the authoring agent. Use the compiler or a generator when it can remove a choice entirely.
- **Detect.** Run the linter on changed files and send the agent only the actionable findings. I use [SwiftLint](https://github.com/realm/SwiftLint) for rules it already covers and keep project conventions in focused SwiftSyntax checks.
- **Correct.** Fix the findings, rerun the check, and spend review attention on behavior, design, and trade-offs the linter can’t judge.

Generation has limits too. The same generator rejected [LogicSweep](https://apps.apple.com/app/id6761668127)’s `LogicExplanationDelayProtocol`, which inherits `Sendable`. That refusal is better than silently changing the contract. Use a tool that supports it or write a focused double.

These are two narrow pilots, not estimates of repo-wide savings. The unanswered question is **prevention**. To test it, I’d run the same tasks with and without the targeted `AGENTS.md` guidance, save the first diff before the agent sees lint feedback, and grade both with the same independent checks. Until then, the evidence is narrower: the linter detected a specified rule violation, and the generator took one well-defined job away from the model.

The examples are Swift and iOS, but the idea is not. In any stack, give a deterministic tool the rules and boilerplate it can handle reliably, and leave the agent the decisions that need context. The same split might mean a linter and generated test doubles in TypeScript, or a compiler check and generated fixtures in another language. The approach transfers; these token numbers don’t.
