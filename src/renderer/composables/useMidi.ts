import { ref, onUnmounted } from 'vue';

export function useMidi() {
  const midiConnected = ref(false);
  const midiDevice = ref<MIDIInput | null>(null);
  const midiAccess = ref<MIDIAccess | null>(null);
  const listeners = new Map<string, (event: MIDIMessageEvent) => void>();

  const initializeMidi = async (): Promise<boolean> => {
    try {
      // Check if Web MIDI API is available
      if (!navigator.requestMIDIAccess) {
        console.warn('Web MIDI API not supported');
        return false;
      }

      // Request MIDI access
      const access = await navigator.requestMIDIAccess();
      midiAccess.value = access;

      // Listen for device changes
      access.onstatechange = handleMidiStateChange;

      // Connect to first available input
      const inputs = Array.from(access.inputs.values());
      if (inputs.length > 0) {
        connectToDevice(inputs[0]);
        return true;
      }

      console.log('No MIDI devices found');
      return false;
    } catch (error) {
      console.error('Failed to initialize MIDI:', error);
      return false;
    }
  };

  const handleMidiStateChange = (event: MIDIConnectionEvent) => {
    const device = event.port as MIDIInput;
    
    if (device.type === 'input') {
      if (device.state === 'connected') {
        console.log('MIDI device connected:', device.name);
        if (!midiDevice.value) {
          connectToDevice(device);
        }
      } else if (device.state === 'disconnected') {
        console.log('MIDI device disconnected:', device.name);
        if (midiDevice.value?.id === device.id) {
          disconnectDevice();
        }
      }
    }
  };

  const connectToDevice = (device: MIDIInput) => {
    midiDevice.value = device;
    midiConnected.value = true;
    
    // Set up message handler
    device.onmidimessage = handleMidiMessage;
    
    console.log('Connected to MIDI device:', device.name);
  };

  const disconnectDevice = () => {
    if (midiDevice.value) {
      midiDevice.value.onmidimessage = null;
      midiDevice.value = null;
    }
    midiConnected.value = false;
  };

  const handleMidiMessage = (event: MIDIMessageEvent) => {
    const data = event.data;
    if (!data || data.length < 3) return;

    const [status, note, velocity] = data;
    const command = status >> 4;
    const channel = status & 0xf;

    // Note on
    if (command === 9 && velocity > 0) {
      notifyListeners('noteOn', { note, velocity, channel });
    }
    // Note off (or note on with velocity 0)
    else if (command === 8 || (command === 9 && velocity === 0)) {
      notifyListeners('noteOff', { note, velocity, channel });
    }
    // Control change
    else if (command === 11) {
      notifyListeners('controlChange', { control: note, value: velocity, channel });
    }
  };

  const notifyListeners = (event: string, data: any) => {
    listeners.forEach((callback, key) => {
      if (key.startsWith(event)) {
        callback({ data } as any);
      }
    });
  };

  const onNoteOn = (callback: (data: { note: number; velocity: number; channel: number }) => void) => {
    const key = `noteOn_${Date.now()}`;
    listeners.set(key, (event: any) => callback(event.data));
    
    // Return cleanup function
    return () => listeners.delete(key);
  };

  const onNoteOff = (callback: (data: { note: number; velocity: number; channel: number }) => void) => {
    const key = `noteOff_${Date.now()}`;
    listeners.set(key, (event: any) => callback(event.data));
    
    // Return cleanup function
    return () => listeners.delete(key);
  };

  const getAvailableDevices = (): MIDIInput[] => {
    if (!midiAccess.value) return [];
    return Array.from(midiAccess.value.inputs.values());
  };

  const selectDevice = (deviceId: string) => {
    if (!midiAccess.value) return;
    
    const device = midiAccess.value.inputs.get(deviceId);
    if (device) {
      disconnectDevice();
      connectToDevice(device);
    }
  };

  // Cleanup
  onUnmounted(() => {
    disconnectDevice();
    listeners.clear();
  });

  return {
    midiConnected,
    midiDevice,
    initializeMidi,
    onNoteOn,
    onNoteOff,
    getAvailableDevices,
    selectDevice
  };
}
