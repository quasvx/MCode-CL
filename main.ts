enum CLedMode {
    //% block="breath"
    Breath = 1,
    //% block="corrosion (damaged light)"
    Corrosion = 2,
    //% block="heartbeat"
    Heartbeat = 3,
    //% block="candle flicker"
    Candle = 4,
    //% block="strobe flash"
    Strobe = 5,
    //% block="short circuit"
    ShortCircuit = 6,
    //% block="SOS signal"
    SOS = 7
}

//% color="#ff6600" weight=100 icon="\uf0eb" block="CLed"
//% groups=['Setup', 'Basic Control', 'Voltage & Power', 'Light Modes & Effects', 'Sequence Composer', 'Universal Sensors', 'V2.x Exclusives']
namespace CLed {

    let pinsMap: { [id: number]: AnalogPin } = {}
    let stateMap: { [id: number]: boolean } = {}
    let pwmMap: { [id: number]: number } = {}
    let configuredIds: number[] = []

    function exists(id: number): boolean {
        return pinsMap[id] !== undefined
    }

    function addConfiguredId(id: number): void {
        if (configuredIds.indexOf(id) < 0) {
            configuredIds.push(id)
        }
    }

    function removeConfiguredId(id: number): void {
        let idx = configuredIds.indexOf(id)
        if (idx >= 0) {
            configuredIds.removeAt(idx)
        }
    }

    function sortedIds(): number[] {
        let list: number[] = []
        for (let i = 0; i < configuredIds.length; i++) {
            let id = configuredIds[i]
            if (exists(id)) {
                list.push(id)
            }
        }
        list.sort((a, b) => a - b)
        return list
    }

    function applyPwm(id: number, value: number): void {
        if (!exists(id)) return
        let clean = Math.constrain(Math.round(value), 0, 1023)
        pwmMap[id] = clean
        stateMap[id] = clean > 0
        pins.analogWritePin(pinsMap[id], clean)
    }

    // ----------------- SETUP -----------------

    //% group="Setup"
    //% blockId=cled_set_pin
    //% block="set light %id on pin %pin"
    //% id.min=1 id.defl=1
    //% pin.defl=AnalogPin.P0
    export function setLightPin(id: number, pin: AnalogPin): void {
        if (id < 1) return
        pinsMap[id] = pin
        addConfiguredId(id)
        if (pwmMap[id] === undefined) {
            pwmMap[id] = 0
            stateMap[id] = false
        }
        applyPwm(id, pwmMap[id])
    }

    //% group="Setup"
    //% blockId=cled_set_two
    //% block="set 2 lights: light %id1 on %pin1 and light %id2 on %pin2"
    //% id1.min=1 id1.defl=1
    //% pin1.defl=AnalogPin.P0
    //% id2.min=1 id2.defl=2
    //% pin2.defl=AnalogPin.P1
    export function setTwoLights(id1: number, pin1: AnalogPin, id2: number, pin2: AnalogPin): void {
        setLightPin(id1, pin1)
        setLightPin(id2, pin2)
    }

    //% group="Setup"
    //% blockId=cled_remove
    //% block="remove light %id"
    //% id.min=1 id.defl=1
    export function removeLight(id: number): void {
        if (!exists(id)) return
        applyPwm(id, 0)
        delete pinsMap[id]
        delete stateMap[id]
        delete pwmMap[id]
        removeConfiguredId(id)
    }

    //% group="Setup"
    //% blockId=cled_has_light
    //% block="is light %id configured?"
    //% id.min=1 id.defl=1
    export function isLightConfigured(id: number): boolean {
        return exists(id)
    }

    //% group="Setup"
    //% blockId=cled_total_lights
    //% block="number of configured lights"
    export function configuredLightsCount(): number {
        return sortedIds().length
    }

    // ----------------- BASIC CONTROL -----------------

    //% group="Basic Control"
    //% blockId=cled_on
    //% block="turn on light %id"
    //% id.min=1 id.defl=1
    export function turnOn(id: number): void {
        if (!exists(id)) return
        applyPwm(id, 1023)
    }

    //% group="Basic Control"
    //% blockId=cled_off
    //% block="turn off light %id"
    //% id.min=1 id.defl=1
    export function turnOff(id: number): void {
        if (!exists(id)) return
        applyPwm(id, 0)
    }

    //% group="Basic Control"
    //% blockId=cled_toggle
    //% block="toggle light %id"
    //% id.min=1 id.defl=1
    export function toggle(id: number): void {
        if (!exists(id)) return
        if (stateMap[id]) turnOff(id)
        else turnOn(id)
    }

    //% group="Basic Control"
    //% blockId=cled_blink
    //% block="blink light %id %times times every %ms ms"
    //% id.min=1 id.defl=1
    //% times.min=1 times.defl=3
    //% ms.defl=200
    export function blinkTimes(id: number, times: number, ms: number): void {
    if (!exists(id)) return
    let prevPwm = pwmMap[id] || 0
    let targetPwm = prevPwm > 0 ? prevPwm : 1023
    for (let i = 0; i < times; i++) {
        applyPwm(id, targetPwm)
        basic.pause(ms)
        applyPwm(id, 0)
        basic.pause(ms)
    }
    applyPwm(id, prevPwm)
}
    //% group="Basic Control"
    //% blockId=cled_all_on
    //% block="turn on all lights"
    export function turnOnAll(): void {
        for (let id of sortedIds()) turnOn(id)
    }

    //% group="Basic Control"
    //% blockId=cled_all_off
    //% block="turn off all lights"
    export function turnOffAll(): void {
        for (let id of sortedIds()) turnOff(id)
    }

    // ----------------- VOLTAGE & POWER -----------------

    //% group="Voltage & Power"
    //% blockId=cled_voltage_set
    //% block="set voltage of light %id to %volts V"
    //% id.min=1 id.defl=1
    //% volts.min=0 volts.max=3.3 volts.defl=1.5
    export function setVoltage(id: number, volts: number): void {
        if (!exists(id)) return
        let clamped = Math.constrain(volts, 0, 3.3)
        applyPwm(id, (clamped / 3.3) * 1023)
    }

    //% group="Voltage & Power"
    //% blockId=cled_voltage_get
    //% block="current voltage of light %id (V)"
    //% id.min=1 id.defl=1
    export function getVoltage(id: number): number {
        if (!exists(id)) return 0
        let pwm = pwmMap[id] || 0
        return Math.round(((pwm / 1023) * 3.3) * 100) / 100
    }

    //% group="Voltage & Power"
    //% blockId=cled_brightness_set
    //% block="set brightness of light %id to %percent %"
    //% id.min=1 id.defl=1
    //% percent.min=0 percent.max=100 percent.defl=50
    export function setBrightness(id: number, percent: number): void {
        if (!exists(id)) return
        let clamped = Math.constrain(percent, 0, 100)
        applyPwm(id, (clamped / 100) * 1023)
    }

    //% group="Voltage & Power"
    //% blockId=cled_brightness_change
    //% block="change brightness of light %id by %delta %"
    //% id.min=1 id.defl=1
    //% delta.min=-100 delta.max=100 delta.defl=10
    export function changeBrightness(id: number, delta: number): void {
        if (!exists(id)) return
        let cur = ((pwmMap[id] || 0) / 1023) * 100
        setBrightness(id, cur + delta)
    }

    //% group="Voltage & Power"
    //% blockId=cled_voltage_ramp
    //% block="ramp light %id to %targetVolts V over %durationMs ms"
    //% id.min=1 id.defl=1
    //% targetVolts.min=0 targetVolts.max=3.3 targetVolts.defl=3.3
    //% durationMs.defl=1000
    export function rampVoltage(id: number, targetVolts: number, durationMs: number): void {
        if (!exists(id)) return
        let startPwm = pwmMap[id] || 0
        let clampedVolts = Math.constrain(targetVolts, 0, 3.3)
        let targetPwm = Math.round((clampedVolts / 3.3) * 1023)
        let steps = 25
        let delay = Math.max(10, Math.round(durationMs / steps))
        for (let s = 1; s <= steps; s++) {
            applyPwm(id, startPwm + ((targetPwm - startPwm) * s) / steps)
            basic.pause(delay)
        }
    }

    //% group="Voltage & Power"
    //% blockId=cled_pulse
    //% block="power pulse on light %id for %ms ms"
    //% id.min=1 id.defl=1
    //% ms.defl=100
    export function pulsePower(id: number, ms: number): void {
        if (!exists(id)) return
        turnOn(id)
        basic.pause(ms)
        turnOff(id)
    }

    // ----------------- LIGHT MODES & EFFECTS -----------------

    //% group="Light Modes & Effects"
    //% blockId=cled_mode_single
    //% block="run mode %mode on light %id"
    //% id.min=1 id.defl=1
    export function runLightMode(mode: CLedMode, id: number): void {
        if (!exists(id)) return
        if (mode == CLedMode.Breath) breathe(id, 15)
        else if (mode == CLedMode.Corrosion) corrosionEffect(id, 800)
        else if (mode == CLedMode.Heartbeat) heartbeatEffect(id)
        else if (mode == CLedMode.Candle) candleEffect(id, 600)
        else if (mode == CLedMode.Strobe) blinkTimes(id, 6, 45)
        else if (mode == CLedMode.ShortCircuit) shortCircuitEffect(id)
        else if (mode == CLedMode.SOS) transmitMorse("SOS", id, 130)
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_mode_all
    //% block="run mode %mode on all lights"
    export function runModeAllLights(mode: CLedMode): void {
        let ids = sortedIds()
        if (ids.length == 0) return
        if (mode == CLedMode.Breath) {
            for (let i = 0; i <= 1023; i += 32) {
                for (let id of ids) applyPwm(id, i)
                basic.pause(15)
            }
            for (let i = 1023; i >= 0; i -= 32) {
                for (let id of ids) applyPwm(id, i)
                basic.pause(15)
            }
            turnOffAll()
        } else if (mode == CLedMode.Corrosion) {
            let elapsed = 0
            while (elapsed < 800) {
                let step = Math.randomRange(25, 90)
                for (let id of ids) {
                    applyPwm(id, Math.randomRange(0, 10) > 3 ? Math.randomRange(100, 1023) : 0)
                }
                basic.pause(step)
                elapsed += step
            }
            turnOffAll()
        } else if (mode == CLedMode.Heartbeat) {
            turnOnAll()
            basic.pause(90)
            turnOffAll()
            basic.pause(90)
            for (let id of ids) setBrightness(id, 75)
            basic.pause(110)
            turnOffAll()
            basic.pause(550)
        } else if (mode == CLedMode.Candle) {
            for (let s = 0; s < 10; s++) {
                for (let id of ids) applyPwm(id, Math.randomRange(350, 1023))
                basic.pause(60)
            }
        } else if (mode == CLedMode.Strobe) {
            for (let s = 0; s < 6; s++) {
                turnOnAll()
                basic.pause(45)
                turnOffAll()
                basic.pause(45)
            }
        } else if (mode == CLedMode.ShortCircuit) {
            turnOnAll()
            basic.pause(35)
            turnOffAll()
            basic.pause(120)
            for (let id of ids) setBrightness(id, 40)
            basic.pause(25)
            turnOffAll()
            basic.pause(450)
        } else if (mode == CLedMode.SOS) {
            for (let id of ids) transmitMorse("SOS", id, 120)
        }
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_breathe
    //% block="smooth breathe on light %id speed %ms ms"
    //% id.min=1 id.defl=1
    //% ms.defl=15
    export function breathe(id: number, ms: number): void {
        if (!exists(id)) return
        for (let i = 0; i <= 1023; i += 32) {
            applyPwm(id, i)
            basic.pause(ms)
        }
        for (let i = 1023; i >= 0; i -= 32) {
            applyPwm(id, i)
            basic.pause(ms)
        }
        turnOff(id)
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_corrosion
    //% block="corrosion flicker on light %id duration %durationMs ms"
    //% id.min=1 id.defl=1
    //% durationMs.defl=800
    export function corrosionEffect(id: number, durationMs: number): void {
        if (!exists(id)) return
        let elapsed = 0
        while (elapsed < durationMs) {
            let step = Math.randomRange(20, 85)
            let state = Math.randomRange(0, 10)
            if (state < 3) turnOff(id)
            else if (state < 6) applyPwm(id, Math.randomRange(150, 450))
            else applyPwm(id, Math.randomRange(800, 1023))
            basic.pause(step)
            elapsed += step
        }
        turnOff(id)
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_heartbeat
    //% block="heartbeat pulse on light %id"
    //% id.min=1 id.defl=1
    export function heartbeatEffect(id: number): void {
        if (!exists(id)) return
        turnOn(id)
        basic.pause(90)
        turnOff(id)
        basic.pause(90)
        setBrightness(id, 75)
        basic.pause(110)
        turnOff(id)
        basic.pause(550)
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_candle
    //% block="candle flicker on light %id duration %durationMs ms"
    //% id.min=1 id.defl=1
    //% durationMs.defl=600
    export function candleEffect(id: number, durationMs: number): void {
        if (!exists(id)) return
        let elapsed = 0
        while (elapsed < durationMs) {
            applyPwm(id, Math.randomRange(350, 1023))
            basic.pause(60)
            elapsed += 60
        }
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_short_circuit
    //% block="short circuit spark on light %id"
    //% id.min=1 id.defl=1
    export function shortCircuitEffect(id: number): void {
        if (!exists(id)) return
        turnOn(id)
        basic.pause(30)
        turnOff(id)
        basic.pause(100)
        setBrightness(id, 45)
        basic.pause(25)
        turnOff(id)
        basic.pause(450)
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_crossfade
    //% block="crossfade between light %idA and light %idB speed %ms ms"
    //% idA.min=1 idA.defl=1
    //% idB.min=1 idB.defl=2
    //% ms.defl=15
    export function crossfade(idA: number, idB: number, ms: number): void {
        if (!exists(idA) || !exists(idB)) return
        for (let i = 0; i <= 1023; i += 32) {
            applyPwm(idA, i)
            applyPwm(idB, 1023 - i)
            basic.pause(ms)
        }
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_police
    //% block="police flash between light %idA and light %idB %times times"
    //% idA.min=1 idA.defl=1
    //% idB.min=1 idB.defl=2
    //% times.min=1 times.defl=4
    export function policeFlash(idA: number, idB: number, times: number): void {
        if (!exists(idA) || !exists(idB)) return
        for (let i = 0; i < times; i++) {
            turnOn(idA)
            turnOff(idB)
            basic.pause(110)
            turnOff(idA)
            turnOn(idB)
            basic.pause(110)
        }
        turnOff(idB)
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_wave
    //% block="wave effect across all lights delay %ms ms"
    //% ms.defl=150
    export function waveAllLights(ms: number): void {
        for (let id of sortedIds()) {
            turnOn(id)
            basic.pause(ms)
            turnOff(id)
        }
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_bounce
    //% block="bounce effect across all lights delay %ms ms"
    //% ms.defl=150
    export function bounceAllLights(ms: number): void {
        let ids = sortedIds()
        if (ids.length == 0) return
        for (let i = 0; i < ids.length; i++) {
            turnOn(ids[i])
            basic.pause(ms)
            turnOff(ids[i])
        }
        for (let i = ids.length - 2; i > 0; i--) {
            turnOn(ids[i])
            basic.pause(ms)
            turnOff(ids[i])
        }
    }

    //% group="Light Modes & Effects"
    //% blockId=cled_sparkle
    //% block="random sparkle across all lights delay %ms ms"
    //% ms.defl=120
    export function randomSparkle(ms: number): void {
        let ids = sortedIds()
        if (ids.length == 0) return
        let chosen = ids[Math.randomRange(0, ids.length - 1)]
        turnOn(chosen)
        basic.pause(ms)
        turnOff(chosen)
    }

    // ----------------- SEQUENCE COMPOSER -----------------

    //% group="Sequence Composer"
    //% blockId=cled_sequence
    //% block="play light sequence %pattern on light %id step %ms ms"
    //% pattern.defl="F M S A F F A"
    //% id.min=1 id.defl=1
    //% ms.defl=200
    export function playSequence(pattern: string, id: number, ms: number): void {
        if (!exists(id)) return
        let text = pattern.toUpperCase()
        for (let i = 0; i < text.length; i++) {
            let step = text.charAt(i)
            if (step == " ") continue
            if (step == "F" || step == "1") setBrightness(id, 100)
            else if (step == "M") setBrightness(id, 50)
            else if (step == "S") setBrightness(id, 20)
            else if (step == "A" || step == "0" || step == "-") turnOff(id)
            basic.pause(ms)
        }
        turnOff(id)
    }

    //% group="Sequence Composer"
    //% blockId=cled_morse
    //% block="transmit Morse %message on light %id speed %ms ms"
    //% message.defl="HELLO"
    //% id.min=1 id.defl=1
    //% ms.defl=150
    export function transmitMorse(message: string, id: number, ms: number): void {
        if (!exists(id)) return
        runMorse(message, id, ms, false)
    }

    // ----------------- UNIVERSAL SENSORS -----------------

    //% group="Universal Sensors"
    //% blockId=cled_night
    //% block="auto night light on light %id"
    //% id.min=1 id.defl=1
    export function nightLight(id: number): void {
        if (!exists(id)) return
        applyPwm(id, Math.map(input.lightLevel(), 0, 255, 1023, 0))
    }

    //% group="Universal Sensors"
    //% blockId=cled_temp
    //% block="temperature brightness on light %id (min %minC C max %maxC C)"
    //% id.min=1 id.defl=1
    //% minC.defl=20 maxC.defl=35
    export function tempBrightness(id: number, minC: number, maxC: number): void {
        if (!exists(id)) return
        let clamped = Math.constrain(input.temperature(), minC, maxC)
        applyPwm(id, Math.map(clamped, minC, maxC, 0, 1023))
    }

    //% group="Universal Sensors"
    //% blockId=cled_is_on
    //% block="is light %id on?"
    //% id.min=1 id.defl=1
    export function isLightOn(id: number): boolean {
        if (!exists(id)) return false
        return stateMap[id] ? true : false
    }

    // ----------------- V2.x EXCLUSIVES -----------------

    //% group="V2.x Exclusives"
    //% parts="v2"
    //% blockId=cled_morse_v2
    //% block="[V2] transmit Morse %message on light %id speed %ms ms with sound %withSound"
    //% message.defl="HELLO"
    //% id.min=1 id.defl=1
    //% ms.defl=150
    //% withSound.shadow="toggleYesNo"
    //% withSound.defl=true
    export function transmitMorseV2(message: string, id: number, ms: number, withSound: boolean): void {
        if (!exists(id)) return
        runMorse(message, id, ms, withSound)
    }

    //% group="V2.x Exclusives"
    //% parts="v2"
    //% blockId=cled_v2_logo_toggle
    //% block="[V2] on logo touched toggle light %id"
    //% id.min=1 id.defl=1
    export function onLogoToggle(id: number): void {
        input.onLogoEvent(TouchButtonEvent.Pressed, function () {
            if (exists(id)) toggle(id)
        })
    }

    //% group="V2.x Exclusives"
    //% parts="v2"
    //% blockId=cled_v2_logo_dimmer
    //% block="[V2] hold logo to increase voltage on light %id"
    //% id.min=1 id.defl=1
    export function holdLogoDimmer(id: number): void {
        if (!exists(id)) return
        if (input.logoIsPressed()) {
            changeBrightness(id, 5)
            basic.pause(60)
        }
    }

    function runMorse(message: string, id: number, ms: number, withSound: boolean): void {
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        const morse = [
            ".-", "-...", "-.-.", "-..", ".", "..-.", "--.", "....", "..", ".---",
            "-.-", ".-..", "--", "-.", "---", ".--.", "--.-", ".-.", "...", "-",
            "..-", "...-", ".--", "-..-", "-.--", "--..",
            "-----", ".----", "..---", "...--", "....-", ".....", "-....", "--...", "---..", "----."
        ]
        let text = message.toUpperCase()
        for (let i = 0; i < text.length; i++) {
            let char = text.charAt(i)
            if (char == " ") {
                basic.pause(ms * 4)
                continue
            }
            let idx = alphabet.indexOf(char)
            if (idx >= 0) {
                let code = morse[idx]
                for (let j = 0; j < code.length; j++) {
                    let duration = code.charAt(j) == "." ? ms : ms * 3
                    turnOn(id)
                    if (withSound) music.playTone(700, duration)
                    else basic.pause(duration)
                    turnOff(id)
                    basic.pause(ms)
                }
                basic.pause(ms * 2)
            }
        }
    }
}
