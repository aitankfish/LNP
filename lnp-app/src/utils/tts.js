import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

const OPENAI_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

// Each bird gets a unique OpenAI voice
const BIRD_VOICE = {
  Penguin:  'fable',    // warm, friendly
  Owl:      'onyx',     // deep, wise
  Robin:    'nova',     // bright, energetic
  Dove:     'shimmer',  // soft, gentle
  Flamingo: 'nova',     // dramatic
  Eagle:    'onyx',     // strong
  Parrot:   'fable',    // playful
  Swan:     'shimmer',  // elegant
  Feather:  'shimmer',  // ethereal
  Crow:     'echo',     // gritty
};

let audioPlayerRef = null;

export function setAudioPlayer(ref) {
  audioPlayerRef = ref;
}

export async function speakNatural(text, birdName) {
  if (!OPENAI_KEY) return;

  try {
    const voice = BIRD_VOICE[birdName] || 'fable';

    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'tts-1',
        voice,
        input: text,
        speed: 1.05,
      }),
    });

    if (!res.ok) throw new Error('OpenAI TTS ' + res.status);

    // Convert to base64
    const arrayBuffer = await res.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);

    // Play via WebView on device, native Audio on web
    if (Platform.OS === 'web') {
      return new Promise((resolve) => {
        const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
        audio.onended = resolve;
        audio.onerror = resolve;
        audio.play().catch(resolve);
      });
    }

    if (audioPlayerRef?.current) {
      await audioPlayerRef.current.playBase64(base64);
      return;
    }
  } catch (e) {
    console.log('[TTS] OpenAI error:', e.message);
  }

  // No fallback — OpenAI only
}

export function stopSpeaking() {
  Speech.stop();
  if (audioPlayerRef?.current) audioPlayerRef.current.stop();
}

// Bird call sounds
import * as Asset from 'expo-asset';
import * as FileSystem from 'expo-file-system';

const BIRD_SOUNDS = {
  Penguin:  require('../../assets/sounds/penguin.mp3'),
  Owl:      require('../../assets/sounds/owl.mp3'),
  Robin:    require('../../assets/sounds/robin.mp3'),
  Dove:     require('../../assets/sounds/dove.mp3'),
  Flamingo: require('../../assets/sounds/flamingo.mp3'),
  Eagle:    require('../../assets/sounds/eagle.mp3'),
  Parrot:   require('../../assets/sounds/parrot.mp3'),
  Swan:     require('../../assets/sounds/swan.mp3'),
  Feather:  require('../../assets/sounds/feather.mp3'),
  Crow:     require('../../assets/sounds/crow.mp3'),
};

export async function birdCallSound(birdName) {
  if (audioPlayerRef?.current) {
    try {
      const soundAsset = BIRD_SOUNDS[birdName] || BIRD_SOUNDS.Penguin;
      const [asset] = await Asset.Asset.loadAsync(soundAsset);
      const base64 = await FileSystem.readAsStringAsync(asset.localUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await audioPlayerRef.current.playBase64(base64);
      return;
    } catch (e) {}
  }

  // Fallback
  const calls = { Penguin: 'wah!', Owl: 'hoo!', Robin: 'chirp!', Dove: 'coo', Eagle: 'kree!', Crow: 'caw!' };
  return new Promise((resolve) => {
    Speech.speak(calls[birdName] || 'hey!', {
      language: 'en-US', pitch: 1.4, rate: 1.4,
      onDone: resolve, onError: resolve, onStopped: resolve,
    });
  });
}
