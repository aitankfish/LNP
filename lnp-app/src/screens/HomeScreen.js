import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated, Easing, Dimensions, PanResponder,
} from 'react-native';
import ContextMap from '../components/ContextMap';
let ExpoSpeechRecognitionModule = null;
let useSpeechRecognitionEvent = () => {};
try {
  const mod = require('expo-speech-recognition');
  ExpoSpeechRecognitionModule = mod.ExpoSpeechRecognitionModule;
  useSpeechRecognitionEvent = mod.useSpeechRecognitionEvent;
} catch (e) {}
import { chat, getGreeting, setBird } from '../utils/ai';
import { saveSession, getSessions, formatDate } from '../utils/storage';
import { initHealthKit, isAvailable, getLatestVitals, SCENARIOS } from '../utils/healthkit';
import { speakNatural, stopSpeaking, birdCallSound, setAudioPlayer } from '../utils/tts';
import Stars from '../components/Stars';
import AudioPlayer from '../components/AudioPlayer';

const COMPANIONS = [
  { emoji: '\u{1F427}', name: 'Penguin',  letter: 'P', color: '#63C5DA', sub: 'Life Navigation Penguin',  call: 'wahh wahh',     pitch: 1.1,  rate: 0.8  },
  { emoji: '\u{1F989}', name: 'Owl',      letter: 'O', color: '#C4A35A', sub: 'Life Navigation Owl',      call: 'hooo hooo',     pitch: 0.7,  rate: 0.7  },
  { emoji: '\u{1F426}', name: 'Robin',    letter: 'R', color: '#E8735A', sub: 'Life Navigation Robin',    call: 'chirp chirp',   pitch: 1.4,  rate: 0.9  },
  { emoji: '\u{1F54A}\uFE0F', name: 'Dove', letter: 'D', color: '#E0E0E0', sub: 'Life Navigation Dove',  call: 'cooo cooo',     pitch: 0.9,  rate: 0.75 },
  { emoji: '\u{1F9A9}', name: 'Flamingo', letter: 'F', color: '#FF69B4', sub: 'Life Navigation Flamingo', call: 'honk honk',     pitch: 1.0,  rate: 0.85 },
  { emoji: '\u{1F985}', name: 'Eagle',    letter: 'E', color: '#8B6914', sub: 'Life Navigation Eagle',    call: 'kreeee',        pitch: 0.8,  rate: 0.78 },
  { emoji: '\u{1F99C}', name: 'Parrot',   letter: 'P', color: '#4CAF50', sub: 'Life Navigation Parrot',   call: 'squawk squawk', pitch: 1.3,  rate: 0.9  },
  { emoji: '\u{1F9A2}', name: 'Swan',     letter: 'S', color: '#B0C4DE', sub: 'Life Navigation Swan',     call: 'whooo',         pitch: 0.85, rate: 0.72 },
  { emoji: '\u{1FAB6}', name: 'Feather',  letter: 'F', color: '#DDA0DD', sub: 'Life Navigation Spirit',   call: 'shhhh',         pitch: 1.0,  rate: 0.65 },
  { emoji: '\u{1F426}\u200D\u2B1B', name: 'Crow', letter: 'C', color: '#708090', sub: 'Life Navigation Crow', call: 'caw caw', pitch: 0.65, rate: 0.8  },
];

export default function HomeScreen() {
  const [companionIdx, setCompanionIdx] = useState(0);
  // Full vitals simulation
  const [vitals, setVitals] = useState({
    hr: 72,       // Heart Rate (BPM)
    hrv: 65,      // Heart Rate Variability (ms)
    bpSys: 120,   // Blood Pressure Systolic
    bpDia: 80,    // Blood Pressure Diastolic
    spo2: 98,     // Blood Oxygen (%)
    eda: 2.1,     // Electrodermal Activity / Skin Conductance (μS)
    temp: 36.6,   // Skin Temperature (°C)
    rr: 14,       // Respiratory Rate (breaths/min)
  });
  const [panicScore, setPanicScore] = useState(0);
  const [status, setStatus] = useState('normal');
  const [panicActive, setPanicActive] = useState(false);
  const [pinguState, setPinguState] = useState('idle');
  const [sessionMessages, setSessionMessages] = useState([]);
  const [panicHR, setPanicHR] = useState(72);
  const [sessions, setSessions] = useState([]);
  const [mode, setMode] = useState('simulate');
  const [watchConnected, setWatchConnected] = useState(false);
  const [watchStatus, setWatchStatus] = useState('Checking...');
  const [activeScenario, setActiveScenario] = useState(null);
  const [showPanel, setShowPanel] = useState(false);
  const [showMap, setShowMap] = useState(false);

  const screenW = Dimensions.get('window').width;
  const slideX = useRef(new Animated.Value(0)).current;

  const mapVisible = useRef(false);
  const panResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderRelease: (_, g) => {
      if (g.dx < -80 && !mapVisible.current) {
        mapVisible.current = true;
        setShowMap(true);
        Animated.spring(slideX, { toValue: -screenW, useNativeDriver: true }).start();
      } else if (g.dx > 80 && mapVisible.current) {
        mapVisible.current = false;
        Animated.spring(slideX, { toValue: 0, useNativeDriver: true }).start(() => setShowMap(false));
      }
    },
  })).current;

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  // Bird life animations
  const birdY = useRef(new Animated.Value(0)).current;       // idle bob
  const birdRotate = useRef(new Animated.Value(0)).current;   // tilt when talking
  const birdScale = useRef(new Animated.Value(1)).current;    // grow when active
  // Vibrational wave rings when speaking
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;
  const waveLoop = useRef(null);
  const hrRef = useRef(128);
  const runningRef = useRef(false);
  const talkAnimRef = useRef(null);
  const audioRef = useRef(null);

  const companion = COMPANIONS[companionIdx];

  // Connect audio player to TTS module
  useEffect(() => {
    setAudioPlayer(audioRef);
  }, []);

  // Sync bird personality with Gemini when companion changes
  useEffect(() => {
    setBird(companion.name);
  }, [companionIdx]);

  useEffect(() => {
    (async () => {
      try { setSessions(await getSessions()); } catch (e) {}
    })();
  }, [panicActive]);

  // ─── BIRD LIFE: idle bob ───
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(birdY, { toValue: -6, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(birdY, { toValue: 6, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ])).start();
  }, []);

  // ─── BIRD TALK: nodding tilt animation ───
  function startTalkAnim() {
    birdScale.setValue(1);
    Animated.timing(birdScale, { toValue: 1.15, duration: 400, easing: Easing.out(Easing.ease), useNativeDriver: true }).start();
    talkAnimRef.current = Animated.loop(Animated.sequence([
      Animated.timing(birdRotate, { toValue: 1, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(birdRotate, { toValue: -1, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(birdRotate, { toValue: 0, duration: 200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.delay(400),
    ]));
    talkAnimRef.current.start();
  }

  function stopTalkAnim() {
    if (talkAnimRef.current) talkAnimRef.current.stop();
    Animated.parallel([
      Animated.timing(birdRotate, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(birdScale, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }

  // ─── TRY CONNECTING APPLE WATCH ───
  useEffect(() => {
    (async () => {
      if (isAvailable()) {
        setWatchStatus('Connecting to HealthKit...');
        const ok = await initHealthKit();
        if (ok) {
          setWatchConnected(true);
          setMode('live');
          setWatchStatus('⌚ Apple Watch Connected — Live');
        } else {
          setWatchStatus('HealthKit denied — using simulation');
        }
      } else {
        setWatchStatus('No HealthKit — using simulation');
      }
    })();
  }, []);

  // ─── VITALS ENGINE: Live Watch or Scenario Simulation ───
  const scenarioStep = useRef(0);

  useEffect(() => {
    if (mode === 'live' && watchConnected) {
      const interval = setInterval(async () => {
        const real = await getLatestVitals();
        if (real) {
          setVitals(real);
          setWatchStatus(`⌚ Live — HR ${real.hr} BPM`);
        }
      }, 3000);
      return () => clearInterval(interval);
    }

    if (mode === 'simulate' && activeScenario) {
      // Play through scenario steps
      const scenario = SCENARIOS[activeScenario];
      if (!scenario) return;
      scenarioStep.current = 0;

      const interval = setInterval(() => {
        const step = scenarioStep.current;
        if (step < scenario.steps.length) {
          // Add jitter for realism
          const s = scenario.steps[step];
          const j = () => (Math.random() - 0.5) * 2;
          setVitals({
            hr: Math.round(s.hr + j() * 3),
            hrv: Math.round(s.hrv + j() * 2),
            bpSys: Math.round(s.bpSys + j() * 3),
            bpDia: Math.round(s.bpDia + j() * 2),
            spo2: Math.round((s.spo2 + j() * 0.3) * 10) / 10,
            eda: Math.round((s.eda + j() * 0.5) * 10) / 10,
            temp: Math.round((s.temp + j() * 0.1) * 10) / 10,
            rr: Math.round(s.rr + j()),
          });
          scenarioStep.current++;
        }
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [mode, watchConnected, activeScenario]);

  function startScenario(key) {
    setActiveScenario(key);
    scenarioStep.current = 0;
    setShowPanel(false);
  }

  // ─── PANIC SCORE ALGORITHM ───
  // Weighted composite score from all sensors (0-100)
  useEffect(() => {
    const v = vitals;
    let score = 0;
    // Heart Rate: 0-25 points
    if (v.hr > 100) score += Math.min(25, (v.hr - 100) * 0.65);
    // HRV drop: 0-20 points (lower = worse)
    if (v.hrv < 50) score += Math.min(20, (50 - v.hrv) * 0.5);
    // Blood Pressure: 0-15 points
    if (v.bpSys > 130) score += Math.min(15, (v.bpSys - 130) * 0.5);
    // Skin Conductance: 0-15 points
    if (v.eda > 5) score += Math.min(15, (v.eda - 5) * 1.2);
    // Respiratory Rate: 0-10 points
    if (v.rr > 20) score += Math.min(10, (v.rr - 20) * 0.7);
    // SpO2 drop: 0-10 points
    if (v.spo2 < 96) score += Math.min(10, (96 - v.spo2) * 2.5);
    // Skin temp drop: 0-5 points
    if (v.temp < 36) score += Math.min(5, (36 - v.temp) * 4);

    const rounded = Math.round(Math.min(100, score));
    setPanicScore(rounded);

    // Update status based on score
    if (rounded >= 60) {
      setStatus('panic');
      // AUTO-TRIGGER: bird starts talking on its own
      if (!panicActive && !runningRef.current) {
        activatePanic();
      }
    } else if (rounded >= 30) setStatus('warning');
    else setStatus('normal');
  }, [vitals]);

  // Heart pulse
  useEffect(() => {
    const speed = status === 'panic' ? 400 : status === 'warning' ? 600 : 900;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1.2, duration: speed / 2, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 1, duration: speed / 2, easing: Easing.in(Easing.ease), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [status]);

  function nextCompanion() { setCompanionIdx(p => (p + 1) % COMPANIONS.length); }
  function prevCompanion() { setCompanionIdx(p => (p - 1 + COMPANIONS.length) % COMPANIONS.length); }

  // ─── VIBRATIONAL WAVES (start/stop with speech) ───
  function startWaves() {
    wave1.setValue(0); wave2.setValue(0); wave3.setValue(0);
    waveLoop.current = Animated.loop(
      Animated.stagger(400, [
        Animated.sequence([
          Animated.timing(wave1, { toValue: 1, duration: 1800, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(wave1, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(wave2, { toValue: 1, duration: 1800, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(wave2, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(wave3, { toValue: 1, duration: 1800, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(wave3, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ])
    );
    waveLoop.current.start();
  }

  function stopWaves() {
    if (waveLoop.current) waveLoop.current.stop();
    wave1.setValue(0); wave2.setValue(0); wave3.setValue(0);
  }

  async function speakAndWait(text) {
    startWaves();
    startTalkAnim();
    await speakNatural(text, companion.name);
    stopWaves();
    stopTalkAnim();
  }


  // Bird speaks — voice only, no text on screen
  async function birdSay(text) {
    setPinguState('talking');
    addMsg('ai', text);
    await speakAndWait(text);
    setPinguState('idle');
  }

  async function activatePanic() {
    if (panicActive || runningRef.current) return;
    setPanicActive(true);
    runningRef.current = true;
    hrRef.current = vitals.hr;
    setPanicHR(vitals.hr);

    // World dims, bird comes alive — fast
    Animated.timing(overlayAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();

    // Bird announces its arrival — once
    await birdCallSound(companion.name);
    if (!runningRef.current) return;

    try {
      const greeting = await getGreeting(vitals.hr, companion.name);
      await birdSay(greeting);
    } catch (e) {
      await birdSay("Yo yo yo. I see those numbers. We're gonna chill.");
    }

    if (!runningRef.current) return;
    await runConversation();
  }

  // DISABLED: speech recognition was hanging. Bird talks on its own.
  function listenToUser_DISABLED() {
    if (!ExpoSpeechRecognitionModule) {
      // No speech recognition — just pause for natural timing
      return new Promise((resolve) => setTimeout(() => resolve(null), 3000));
    }

    return new Promise((resolve) => {
      try {
        const timeout = setTimeout(() => {
          try { ExpoSpeechRecognitionModule.stop(); } catch (e) {}
          resolve(null);
        }, 6000);

        listenResolveRef.current = (text) => {
          clearTimeout(timeout);
          resolve(text);
        };

        ExpoSpeechRecognitionModule.start({
          lang: 'en-US',
          interimResults: false,
        }).catch(() => resolve(null));
      } catch (e) {
        resolve(null);
      }
    });
  }

  // Handle speech recognition results
  const listenResolveRef = useRef(null);
  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results?.[0]?.transcript;
    if (text && listenResolveRef.current) {
      listenResolveRef.current(text);
      listenResolveRef.current = null;
    }
  });
  useSpeechRecognitionEvent('end', () => {
    if (listenResolveRef.current) {
      listenResolveRef.current(null);
      listenResolveRef.current = null;
    }
  });

  async function runConversation() {
    const hrDrop = [115, 102, 93, 85, 78, 73];
    let round = 0;
    let nextReply = null; // Pre-fetched next response

    while (runningRef.current && round < 12) {
      // Silently drop HR
      if (round < hrDrop.length) {
        hrRef.current = hrDrop[round];
        setPanicHR(hrDrop[round]);
      }

      const stress = hrRef.current > 105 ? 'HIGH' : hrRef.current > 85 ? 'MED' : 'LOW';
      const phase = stress === 'HIGH' ? 'GRAB' : stress === 'MED' ? 'HOOK' : 'LAND';

      const ctx = `[INTERNAL: stress=${stress}, phase=${phase}, msg=${round + 2}. ${
        phase === 'GRAB'
          ? 'Ask something random. Be chaotic and funny.'
          : phase === 'HOOK'
          ? 'Share a story or ask about food, travel, memories.'
          : 'Getting calm. One more easy warm thing.'
      }]`;

      // Use pre-fetched reply if available, otherwise fetch now
      let reply;
      if (nextReply) {
        reply = nextReply;
        nextReply = null;
      } else {
        try { reply = await chat(ctx); } catch (e) { reply = "...hmm, what was I saying?"; }
      }
      if (!runningRef.current) return;

      // Start speaking AND pre-fetch next response at the same time
      const nextCtx = `[INTERNAL: stress=${stress}, phase=${phase}, msg=${round + 3}. Continue the conversation naturally. Say something different.]`;
      const [_, prefetched] = await Promise.all([
        birdSay(reply),
        chat(nextCtx).catch(() => null),
      ]);
      nextReply = prefetched;

      // Short pause — feels natural, not robotic
      setPinguState('idle');
      await sleep(1500);

      round++;

      // When calm — fade out naturally
      if (hrRef.current <= 75 && round >= 4) {
        if (!runningRef.current) break;
        try {
          const exit = await chat(`[INTERNAL: stress=CALM. Last message. Drift off naturally like a sleepy friend.]`);
          await birdSay(exit);
        } catch (e) {}

        await sleep(1500);
        try {
          await saveSession(sessionMessages, vitals.hr, hrRef.current);
          setSessions(await getSessions());
        } catch (e) {}
        Animated.timing(overlayAnim, { toValue: 0, duration: 2000, useNativeDriver: true }).start();
        setPanicActive(false);
        setPinguState('idle');
        runningRef.current = false;
        break;
      }
    }
  }

  function addMsg(role, text) {
    setSessionMessages(prev => [...prev, { id: Date.now().toString(), role, text }]);
  }

  function endSession() {
    runningRef.current = false;
    stopSpeaking(); stopWaves();
    setPanicActive(false); setPinguState('idle'); setSessionMessages([]);
    // Fade surrounding elements back in
    Animated.timing(overlayAnim, { toValue: 0, duration: 600, useNativeDriver: true }).start();
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  const hrColor = vitals.hr > 110 ? '#ef5350' : vitals.hr > 95 ? '#ffb74d' : 'rgba(255,255,255,0.5)';

  // Wave interpolations
  function waveStyle(anim, size) {
    return {
      position: 'absolute',
      width: size, height: size, borderRadius: size / 2,
      borderWidth: 1.5,
      borderColor: 'rgba(147, 200, 220, 0.3)',
      opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
      transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }],
    };
  }

  const dim = overlayAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.12] });
  const birdRot = birdRotate.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-4deg', '0deg', '4deg'] });

  // Hidden audio player for ElevenLabs
  const AudioPlayerComponent = <AudioPlayer ref={audioRef} />;

  return (
    <View style={s.root} {...panResponder.panHandlers}>
      {/* Dot indicator */}
      <View style={s.dots}>
        <View style={[s.dot, !showMap && s.dotActive]} />
        <View style={[s.dot, showMap && s.dotActive]} />
      </View>

      <Stars />
      {AudioPlayerComponent}

      {/* ─── TOP: Title ─── */}
      <Animated.View style={[s.topBar, { opacity: dim }]}>
        <Text style={s.title}>LN<Text style={{ color: companion.color }}>{companion.letter}</Text></Text>
        <Text style={s.sub}>{companion.sub}</Text>
      </Animated.View>

      {/* ─── CENTER: The Bird — tap anywhere to talk ─── */}
      <TouchableOpacity style={s.birdZone} activeOpacity={1} onPress={activatePanic}>
        {/* Waves when talking */}
        {panicActive && pinguState === 'talking' && (
          <View style={s.wavesWrap}>
            <Animated.View style={waveStyle(wave1, 160)} />
            <Animated.View style={waveStyle(wave2, 160)} />
            <Animated.View style={waveStyle(wave3, 160)} />
          </View>
        )}

        <View style={s.birdRow}>
          {!panicActive && (
            <TouchableOpacity onPress={(e) => { e.stopPropagation(); prevCompanion(); }} hitSlop={24}>
              <Text style={s.arrow}>{'‹'}</Text>
            </TouchableOpacity>
          )}

          <Animated.View style={{
            transform: [
              { translateY: birdY },
              { rotate: birdRot },
              { scale: birdScale },
            ],
          }}>
            <Animated.View style={[s.shadow, {
              transform: [{ scaleX: birdScale }],
              opacity: birdScale.interpolate({ inputRange: [1, 1.15], outputRange: [0.12, 0.25] }),
            }]} />
            <Text style={s.bird}>{companion.emoji}</Text>
          </Animated.View>

          {!panicActive && (
            <TouchableOpacity onPress={(e) => { e.stopPropagation(); nextCompanion(); }} hitSlop={24}>
              <Text style={s.arrow}>{'›'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {panicActive && (
          <TouchableOpacity style={s.endBtn} onPress={endSession}>
            <Text style={s.endText}>done</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {/* ─── BOTTOM: Vitals ─── */}
      <Animated.View style={[s.bottomBar, { opacity: panicActive ? dim : 1 }]}>
        <View style={s.vitals}>
          <Animated.Text style={[s.hr, { transform: [{ scale: pulseAnim }] }]}>{'❤️'}</Animated.Text>
          <Text style={[s.hrVal, { color: hrColor }]}>{panicActive ? panicHR : vitals.hr}</Text>
          <Text style={s.dim}>{' · '}</Text>
          <Text style={[s.val, vitals.bpSys > 135 && s.valWarn]}>{vitals.bpSys}/{vitals.bpDia}</Text>
          <Text style={s.dim}>{' · '}</Text>
          <Text style={[s.val, vitals.spo2 < 96 && s.valWarn]}>{vitals.spo2}%</Text>
          <Text style={s.dim}>{' · '}</Text>
          <Text style={[s.val, vitals.temp < 36 && s.valWarn]}>{vitals.temp}°</Text>
        </View>
        <View style={s.vitals2}>
          <Text style={[s.val2, vitals.hrv < 30 && s.valWarn]}>HRV {vitals.hrv}ms</Text>
          <Text style={s.dim2}>{'·'}</Text>
          <Text style={[s.val2, vitals.eda > 6 && s.valWarn]}>EDA {vitals.eda}μS</Text>
          <Text style={s.dim2}>{'·'}</Text>
          <Text style={[s.val2, vitals.rr > 22 && s.valWarn]}>RR {vitals.rr}/m</Text>
        </View>
        <View style={s.scoreRow}>
          <Text style={[s.watchLine, watchConnected && s.watchLive]}>{watchStatus}</Text>
          <View style={s.scoreBar}>
            <View style={[s.scoreFill, {
              width: `${panicScore}%`,
              backgroundColor: panicScore > 60 ? '#ef5350' : panicScore > 30 ? '#ffb74d' : '#4caf50',
            }]} />
          </View>
          <Text style={[s.scoreText, {
            color: panicScore > 60 ? '#ef5350' : panicScore > 30 ? '#ffb74d' : 'rgba(255,255,255,0.3)',
          }]}>{panicScore}</Text>
        </View>

        {/* Mode + Scenario Controls */}
        {!panicActive && (
          <View style={s.controls}>
            <TouchableOpacity style={s.modeBtn} onPress={() => setShowPanel(!showPanel)}>
              <Text style={s.modeBtnText}>
                {watchConnected ? '⌚ Live' : '⚡'} {activeScenario ? SCENARIOS[activeScenario]?.name : 'Simulate'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Scenario picker panel */}
        {showPanel && !panicActive && (
          <View style={s.panel}>
            {Object.entries(SCENARIOS).map(([key, sc]) => (
              <TouchableOpacity key={key} style={[s.scenarioBtn, activeScenario === key && s.scenarioBtnActive]} onPress={() => startScenario(key)}>
                <Text style={s.scenarioName}>{sc.name}</Text>
                <Text style={s.scenarioDesc}>{sc.desc}</Text>
              </TouchableOpacity>
            ))}
            {watchConnected && (
              <TouchableOpacity style={[s.scenarioBtn, mode === 'live' && s.scenarioBtnActive]} onPress={() => { setMode('live'); setActiveScenario(null); setShowPanel(false); }}>
                <Text style={s.scenarioName}>{'⌚'} Apple Watch Live</Text>
                <Text style={s.scenarioDesc}>Real data from your watch</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {!panicActive && sessions.length > 0 && (
          <View style={s.journal}>
            {sessions.slice(0, 2).map(ses => (
              <Text key={ses.id} style={s.logLine}>
                {formatDate(ses.date)} {'·'} {ses.startingHR}{'→'}{ses.endingHR}
              </Text>
            ))}
          </View>
        )}
      </Animated.View>

      {/* Context Map — slides in from right as overlay */}
      <Animated.View style={[s.mapOverlay, { transform: [{ translateX: Animated.add(slideX, screenW) }] }]}>
        <ContextMap />
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#050510' },

  // ─── TOP ───
  topBar: { alignItems: 'center', paddingTop: 70 },
  title: {
    fontSize: 32, fontWeight: '800', color: '#4fc3f7', letterSpacing: 8,
    textShadowColor: 'rgba(79,195,247,0.3)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 15,
  },
  sub: { fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: 4 },

  // Navigation dots
  dots: {
    position: 'absolute', top: 54, alignSelf: 'center',
    flexDirection: 'row', gap: 6, zIndex: 50,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' },
  dotActive: { backgroundColor: 'rgba(79,195,247,0.5)' },
  // Context map overlay
  mapOverlay: {
    position: 'absolute', top: 0, bottom: 0,
    width: Dimensions.get('window').width,
    backgroundColor: '#050510',
    zIndex: 200,
  },

  // ─── CENTER: Bird zone ───
  birdZone: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  wavesWrap: {
    position: 'absolute',
    width: 160, height: 160,
    alignItems: 'center', justifyContent: 'center',
  },
  birdRow: { flexDirection: 'row', alignItems: 'center', gap: 36 },
  arrow: { color: 'rgba(255,255,255,0.12)', fontSize: 30, fontWeight: '200' },
  bird: { fontSize: 80 },
  shadow: {
    position: 'absolute', bottom: -6, alignSelf: 'center',
    width: 50, height: 14, borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.05)',
    left: 15,
  },
  hint: {
    color: 'rgba(200, 220, 230, 0.2)', fontSize: 11, marginTop: 14, letterSpacing: 1,
  },
  endBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 8 },
  endText: { color: 'rgba(255,255,255,0.12)', fontSize: 11 },

  // ─── BOTTOM: Vitals ───
  bottomBar: { alignItems: 'center', paddingBottom: 50, paddingHorizontal: 24 },
  vitals: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  hr: { fontSize: 12 },
  hrVal: { fontSize: 14, fontWeight: '600', marginLeft: 3 },
  val: { fontSize: 11, fontWeight: '500', color: 'rgba(255,255,255,0.25)' },
  valWarn: { color: '#ffb74d' },
  dim: { color: 'rgba(255,255,255,0.08)', fontSize: 11 },
  vitals2: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  val2: { fontSize: 8, fontWeight: '400', color: 'rgba(255,255,255,0.15)' },
  dim2: { color: 'rgba(255,255,255,0.05)', fontSize: 8 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  watchLine: { color: 'rgba(255,255,255,0.2)', fontSize: 9 },
  watchLive: { color: '#4caf50' },
  scoreBar: { width: 50, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.04)', overflow: 'hidden' },
  scoreFill: { height: 2, borderRadius: 1 },
  scoreText: { fontSize: 8, fontWeight: '600' },
  journal: { marginTop: 8 },
  logLine: { color: 'rgba(255,255,255,0.08)', fontSize: 9, textAlign: 'center', marginBottom: 2 },

  // Controls
  controls: { marginTop: 8, alignItems: 'center' },
  modeBtn: {
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  modeBtnText: { color: 'rgba(255,255,255,0.25)', fontSize: 10 },

  panel: {
    marginTop: 8, width: '100%', gap: 6,
  },
  scenarioBtn: {
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  scenarioBtnActive: {
    borderColor: 'rgba(79,195,247,0.3)', backgroundColor: 'rgba(79,195,247,0.05)',
  },
  scenarioName: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: '600' },
  scenarioDesc: { color: 'rgba(255,255,255,0.2)', fontSize: 9, marginTop: 2 },
});
