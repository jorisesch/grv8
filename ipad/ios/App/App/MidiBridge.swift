import UIKit
import Capacitor
import CoreMIDI

/// The web view on iPad and Mac has no Web MIDI, so this plugin hands GRV-8 the MIDI ports
/// through CoreMIDI. The web side (web/src/midi/native.js) wraps it to look like Web MIDI.
///
///   list() -> { inputs: [{ id, name }], outputs: [{ id, name }] }
///   send({ id, data: [bytes] })
///   events: "message" { id, data: [bytes] } (one complete MIDI message each), "devices"
@objc(MidiBridgePlugin)
public class MidiBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MidiBridgePlugin"
    public let jsName = "MidiBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "list", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise)
    ]

    private var client = MIDIClientRef()
    private var inPort = MIDIPortRef()
    private var outPort = MIDIPortRef()
    private var sources: [String: MIDIEndpointRef] = [:]
    private var destinations: [String: MIDIEndpointRef] = [:]
    private var refCons: [UnsafeMutableRawPointer] = []
    private var parsers: [String: MidiSplitter] = [:]
    private let lock = NSLock()

    override public func load() {
        MIDIClientCreateWithBlock("GRV-8" as CFString, &client) { [weak self] note in
            guard note.pointee.messageID == .msgSetupChanged else { return }
            DispatchQueue.main.async {
                self?.connectSources()
                self?.notifyListeners("devices", data: [:])
            }
        }
        MIDIInputPortCreateWithBlock(client, "GRV-8 in" as CFString, &inPort) { [weak self] list, refCon in
            guard let self = self, let refCon = refCon else { return }
            let id = Unmanaged<NSString>.fromOpaque(refCon).takeUnretainedValue() as String
            self.receive(list, from: id)
        }
        MIDIOutputPortCreate(client, "GRV-8 out" as CFString, &outPort)
        connectSources()
    }

    private static func endpointId(_ e: MIDIEndpointRef) -> String {
        var uid: Int32 = 0
        MIDIObjectGetIntegerProperty(e, kMIDIPropertyUniqueID, &uid)
        return String(uid)
    }

    private static func endpointName(_ e: MIDIEndpointRef) -> String {
        var name: Unmanaged<CFString>?
        if MIDIObjectGetStringProperty(e, kMIDIPropertyDisplayName, &name) == noErr, let n = name {
            return n.takeRetainedValue() as String
        }
        if MIDIObjectGetStringProperty(e, kMIDIPropertyName, &name) == noErr, let n = name {
            return n.takeRetainedValue() as String
        }
        return "MIDI"
    }

    /// Listens to every MIDI source; called at start and whenever something is plugged in or out.
    private func connectSources() {
        lock.lock()
        defer { lock.unlock() }
        for (_, src) in sources { MIDIPortDisconnectSource(inPort, src) }
        for r in refCons { Unmanaged<NSString>.fromOpaque(r).release() }
        refCons.removeAll()
        sources.removeAll()
        destinations.removeAll()
        for i in 0..<MIDIGetNumberOfSources() {
            let src = MIDIGetSource(i)
            let id = Self.endpointId(src)
            sources[id] = src
            let refCon = Unmanaged.passRetained(id as NSString).toOpaque()
            refCons.append(refCon)
            MIDIPortConnectSource(inPort, src, refCon)
        }
        for i in 0..<MIDIGetNumberOfDestinations() {
            let dst = MIDIGetDestination(i)
            destinations[Self.endpointId(dst)] = dst
        }
    }

    private func receive(_ list: UnsafePointer<MIDIPacketList>, from id: String) {
        lock.lock()
        let splitter = parsers[id] ?? MidiSplitter()
        parsers[id] = splitter
        lock.unlock()
        // Walk the packets in place: a packet copied out of the list loses the ones after it.
        var messages: [[UInt8]] = []
        let count = list.pointee.numPackets
        let lengthAt = MemoryLayout<MIDIPacket>.offset(of: \MIDIPacket.length)!
        let dataAt = MemoryLayout<MIDIPacket>.offset(of: \MIDIPacket.data)!
        let first = UnsafeRawPointer(list) + MemoryLayout<MIDIPacketList>.offset(of: \MIDIPacketList.packet)!
        var packet = first.assumingMemoryBound(to: MIDIPacket.self)
        for _ in 0..<count {
            let raw = UnsafeRawPointer(packet)
            let length = Int(raw.loadUnaligned(fromByteOffset: lengthAt, as: UInt16.self))
            let bytes = Array(UnsafeRawBufferPointer(start: raw + dataAt, count: length))
            messages.append(contentsOf: splitter.feed(bytes))
            packet = UnsafePointer(MIDIPacketNext(packet))
        }
        guard !messages.isEmpty else { return }
        DispatchQueue.main.async {
            for m in messages { self.notifyListeners("message", data: ["id": id, "data": m.map { Int($0) }]) }
        }
    }

    @objc func list(_ call: CAPPluginCall) {
        lock.lock()
        let ins = sources.map { ["id": $0.key, "name": Self.endpointName($0.value)] }
        let outs = destinations.map { ["id": $0.key, "name": Self.endpointName($0.value)] }
        lock.unlock()
        call.resolve(["inputs": ins, "outputs": outs])
    }

    @objc func send(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let raw = call.getArray("data") else {
            call.reject("send needs id and data")
            return
        }
        lock.lock()
        let dst = destinations[id]
        lock.unlock()
        guard let dest = dst else {
            call.reject("no such MIDI output")
            return
        }
        let bytes = raw.compactMap { ($0 as? NSNumber)?.uint8Value }
        let size = bytes.count + 64
        let buffer = UnsafeMutableRawPointer.allocate(byteCount: size, alignment: 8)
        defer { buffer.deallocate() }
        let list = buffer.bindMemory(to: MIDIPacketList.self, capacity: 1)
        var packet = MIDIPacketListInit(list)
        packet = MIDIPacketListAdd(list, size, packet, 0, bytes.count, bytes)
        MIDISend(outPort, dest, list)
        call.resolve()
    }
}

/// Splits a byte stream into whole MIDI messages (running status, SysEx across packets).
final class MidiSplitter {
    private var status: UInt8 = 0
    private var pending: [UInt8] = []
    private var sysex: [UInt8]?

    func feed(_ bytes: [UInt8]) -> [[UInt8]] {
        var out: [[UInt8]] = []
        for b in bytes {
            if b >= 0xF8 { out.append([b]); continue } // clock, start, stop: may arrive anywhere
            if var s = sysex {
                s.append(b)
                if b == 0xF7 { out.append(s); sysex = nil } else if b & 0x80 != 0 { sysex = nil } else { sysex = s }
                continue
            }
            if b == 0xF0 { sysex = [b]; continue }
            if b & 0x80 != 0 {
                status = b
                pending = [b]
                if b >= 0xF4 { out.append([b]); status = 0; pending = [] }
            } else if status != 0 {
                if pending.isEmpty { pending = [status] }
                pending.append(b)
            } else {
                continue
            }
            let need: Int
            switch status & 0xF0 {
            case 0xC0, 0xD0: need = 2
            case 0xF0: need = (status == 0xF1 || status == 0xF3) ? 2 : (status == 0xF2 ? 3 : 1)
            default: need = 3
            }
            if pending.count == need {
                out.append(pending)
                pending = []
                if status >= 0xF0 { status = 0 }
            }
        }
        return out
    }
}

/// The app's web view, with the MIDI bridge plugged in.
class GrooveBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(MidiBridgePlugin())
    }
}
