---
layout: post
lang: es
title: "Más lint, menos conjeturas"
description: "Dos experimentos pequeños para medir qué pasa cuando un linter de Swift detecta infracciones y un generador escribe los mocks."
permalink: /es/articulos/mas-lint-menos-conjeturas/
translation_key: lint-more-guess-less
---

Cuando le pido a un agente que escriba un test en Swift, quiero que piense en qué debe demostrar. No quiero que vuelva a decidir cómo registra llamadas un mock ni dónde va la preparación del test. Usé dos de mis proyectos de iOS para comprobar qué parte de ese trabajo podía asumir una herramienta.

## Hipótesis

1. **Detección.** Para una regla de estructura de tests bien definida, un linter local puede encontrar los mismos fallos que un agente revisor, sin llamar al modelo.
2. **Generación.** Para un protocolo Swift compatible, pedirle al agente que ejecute un generador de mocks consume menos tokens que pedirle que escriba el mock, con un comportamiento equivalente bajo las mismas comprobaciones.

Son hipótesis sobre detectar un fallo concreto y producir un mock concreto. No dicen que las herramientas prevengan todos los errores ni que sustituyan una revisión de código.

## Experimentos

Ejecuté ambos pilotos en un Mac mini con Swift 6.4.2 y Codex CLI 0.171.0, en sesiones nuevas de GPT‑6.2 Sol con esfuerzo de razonamiento bajo. Repetí cada condición tres veces. Para Codex tomé los tokens de entrada y salida de los eventos estructurados de la CLI. La entrada ya incluye la caché, así que no la sumé dos veces. Las cifras miden uso, no facturación.

### Detección: encontrar marcadores ausentes en Gem Bastion TD

En [Gem Bastion TD](https://apps.apple.com/app/id6832470115), un test sigue un ataque con veneno desde el disparo hasta la baja, pasando por el impacto y por guardar y restaurar la partida. Los comentarios `Given`, `When` y `Then` ayudan a localizar esas fases. Sin ellos, el código puede seguir compilando.

Para el piloto de detección tomé dos fragmentos de tests de la revisión `e71db2b` de LogicAtelier. Dejé uno intacto. En el otro cambié `Given` por `Setup` y quité `When` y `Then`. El revisor recibió la regla y ambos archivos, pero no la lista de fallos ni su ubicación. El linter recibió los mismos archivos. Alterné el nombre del archivo con fallos entre repeticiones y verifiqué los hallazgos de ambos contra los cambios conocidos. En ninguna de las dos condiciones se editó el código.

Este diff real viene de una **prueba de reparación aparte**. Muestra los fallos introducidos en la copia y cómo se corrigieron. No cambió ninguna llamada al juego ni ninguna aserción.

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

El test original completo muestra la diferencia entre comprobar la estructura y verificar el comportamiento. El linter comprueba dónde va `Then`. Las aserciones verifican que, tras restaurar la partida, el veneno haga daño y la baja se le atribuya a la torre correcta.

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

### Generación: sustituir un mock escrito a mano en Pitagorin

Para [Pitagorin](https://apps.apple.com/app/id6756659468), tomé la declaración original de cuatro métodos de la revisión `580d32c`. Ambos mocks debían respetar el protocolo, permitir stubs tipados, registrar las llamadas y los argumentos en orden antes de ejecutar el stub y distinguir un `nil` configurado de un stub ausente. En una condición el agente escribió el mock. En la otra ejecutó el generador de iOS Quality Tools (`bed1d7d`) sin leer ni reescribir lo que produjo.

```swift
protocol UserDefaultsStoring {
    func object(forKey key: String) -> Any?
    func data(forKey key: String) -> Data?
    func set(_ value: Any?, forKey key: String)
    func removeObject(forKey key: String)
}
```

Compilé cada mock con Swift 6, pasé las mismas comprobaciones de comportamiento y probé una llamada sin configurar en un proceso aparte. También comprobé si los archivos generados eran idénticos entre ejecuciones. Esta es la clase generada, abreviada para mostrar la lectura. Registra la clave antes de ejecutar el stub. Si falta el stub, falla de forma explícita; si está configurado para devolver `nil`, la llamada funciona normalmente.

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

El siguiente test usa el mock con el componente real `UserPreferences` de Pitagorin. Es un ejemplo ejecutable aparte, no forma parte de la medición de tokens. Si no hay dificultad guardada, el componente debe elegir `.easy` y leer esa clave una sola vez.

Mi regla de SwiftSyntax comprueba que `Given` llame a `createSUTAndDependencies`, salvo que se indique la excepción documentada. Si el helper está en la propia suite, va justo después de `Dependencies` y antes del primer test. Crea mocks nuevos, los configura **antes** de construir el componente y devuelve las mismas instancias para que el test pueda inspeccionarlas.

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

## Resultados

<figure class="experiment-chart">
<h3>Pitagorin · escribir un mock</h3>
<div class="chart-row"><span>Mock escrito por el modelo</span><strong>55.273</strong><meter aria-label="Mock escrito por el modelo (55.273)" min="0" max="60000" value="55273"></meter></div>
<div class="chart-row"><span>Generador ejecutado por el modelo</span><strong>36.190</strong><meter aria-label="Generador ejecutado por el modelo (36.190)" min="0" max="60000" value="36190"></meter></div>
<h3>Gem Bastion TD · detectar infracciones</h3>
<div class="chart-row"><span>Agente revisor</span><strong>54.673</strong><meter aria-label="Agente revisor (54.673)" min="0" max="60000" value="54673"></meter></div>
<div class="chart-row"><span>Linter local</span><strong>0</strong><meter aria-label="Linter local (0)" min="0" max="60000" value="0"></meter></div>
<figcaption>Mediana de tokens totales del modelo (entrada con caché + salida); tres ejecuciones por condición. Las barras comparten una escala de 0 a 60.000. Cero significa que no hubo llamada al modelo.</figcaption></figure>

El revisor y el linter encontraron las tres infracciones sembradas en todas las repeticiones y dejaron el control limpio sin marcar. El linter local **no llamó al modelo**. Eso no significa que ejecutarlo o mantenerlo sea gratis ni que sustituya una revisión general. Si ambos entregan los mismos hallazgos a quien corrige, es razonable tratar la reparación como común a ambas vías. No medí sus tokens en esta comparación.

Los seis mocks pasaron las comprobaciones de comportamiento. Los generados fueron idénticos byte a byte. La mediana de tokens de salida bajó **de 537 a 104 (un 81 % menos)** y la del total bajó **un 35 %**. La reducción de salida fue real, pero la mayor parte de la caída total vino de la entrada acumulada. Los seis ensayos de mocks y las seis comprobaciones de detección están en los [datos por ejecución]({{ '/assets/data/lint-more-guess-less.csv' | relative_url }}).

## Qué haría en el siguiente cambio

- **Prevenir.** Deja al alcance del agente una regla breve y un buen ejemplo cercano. Si el compilador o un generador pueden eliminar una decisión, mejor.
- **Detectar.** Ejecuta el linter sobre los archivos modificados y pásale al agente solo los hallazgos que pueda resolver. Uso [SwiftLint](https://github.com/realm/SwiftLint) para lo que ya cubre y reservo SwiftSyntax para las convenciones del proyecto.
- **Corregir.** Arregla los hallazgos, vuelve a ejecutar el check y dedica la revisión al comportamiento, el diseño y las decisiones que el linter no puede juzgar.

La generación también tiene límites. El mismo generador rechazó `LogicExplanationDelayProtocol` de [LogicSweep](https://apps.apple.com/app/id6761668127), que hereda de `Sendable`. Es mejor rechazarlo que cambiar el contrato sin avisar. En ese caso, usa una herramienta que lo soporte o escribe un doble específico.

Son dos pilotos acotados, no una estimación del ahorro en todo el repositorio. La pregunta pendiente es la **prevención**. Para medirla, repetiría las mismas tareas con y sin la regla de `AGENTS.md`, guardaría el primer diff antes de mostrar al agente los avisos del linter y evaluaría ambos con las mismas comprobaciones independientes. Por ahora la evidencia dice algo más concreto: el linter detectó las infracciones de una regla específica y el generador le quitó al modelo una tarea bien definida.

Los ejemplos son de Swift e iOS, pero la idea vale para cualquier tecnología: deja a una herramienta determinista las reglas y el código repetitivo que pueda resolver de forma fiable, y al agente las decisiones que requieran contexto. En TypeScript podrían ser un linter y dobles de prueba generados; en otro lenguaje, una comprobación del compilador y datos de prueba generados. El enfoque se puede trasladar; las cifras de tokens, no.
