import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList,
  KeyboardAvoidingView, Platform, Animated, Easing,
} from 'react-native';
import * as Speech from 'expo-speech';
import { chatWithPingu, getPinguGreeting, resetConversation } from '../utils/gemini';

export default function ChatScreen({ route, navigation }) {
  const { heartRate: initialHR } = route.params;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [heartRate, setHeartRate] = useState(initialHR);
  const [showBreathing, setShowBreathing] = useState(false);
  const flatListRef = useRef(null);
  const breatheAnim = useRef(new Animated.Value(0.6)).current;
  const penguinBounce = useRef(new Animated.Value(0)).current;

  // Penguin bounce animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(penguinBounce, { toValue: -12, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(penguinBounce, { toValue: 0, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // Breathing animation
  useEffect(() => {
    if (showBreathing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(breatheAnim, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(breatheAnim, { toValue: 0.6, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    }
  }, [showBreathing]);

  // Gradually decrease heart rate as conversation progresses
  useEffect(() => {
    if (messages.length > 0 && messages.length % 3 === 0) {
      setHeartRate(prev => Math.max(72, prev - Math.floor(Math.random() * 8 + 3)));
    }
  }, [messages.length]);

  // Initial greeting
  useEffect(() => {
    (async () => {
      setIsTyping(true);
      const greeting = await getPinguGreeting(initialHR);
      setIsTyping(false);
      addMessage('ai', greeting);
      speakText(greeting);
    })();

    return () => {
      Speech.stop();
      resetConversation();
    };
  }, []);

  function addMessage(role, text) {
    setMessages(prev => [...prev, { id: Date.now().toString(), role, text }]);
  }

  function speakText(text) {
    Speech.speak(text, {
      language: 'en-US',
      pitch: 1.05,
      rate: 0.85,
    });
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text) return;

    setInput('');
    addMessage('user', text);

    setIsTyping(true);
    const reply = await chatWithPingu(text);
    setIsTyping(false);

    addMessage('ai', reply);
    speakText(reply);

    // Show breathing exercise after a few exchanges
    if (messages.length >= 6 && !showBreathing) {
      setTimeout(() => setShowBreathing(true), 2000);
    }
  }

  function triggerBreathing() {
    setShowBreathing(true);
    const breatheMsg = "Let's breathe together. Breathe in slowly... hold... and breathe out. You're doing great.";
    addMessage('ai', breatheMsg);
    speakText(breatheMsg);
  }

  const hrColor = heartRate > 110 ? '#ef5350' : heartRate > 90 ? '#ffb74d' : '#66bb6a';

  function renderMessage({ item }) {
    const isAI = item.role === 'ai';
    return (
      <View style={[styles.bubble, isAI ? styles.bubbleAI : styles.bubbleUser]}>
        {isAI && <Text style={styles.bubbleAvatar}>🐧</Text>}
        <View style={[styles.bubbleContent, isAI ? styles.bubbleContentAI : styles.bubbleContentUser]}>
          <Text style={[styles.bubbleText, isAI ? styles.textAI : styles.textUser]}>{item.text}</Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { Speech.stop(); navigation.goBack(); }}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Animated.Text style={[styles.headerPenguin, { transform: [{ translateY: penguinBounce }] }]}>
            🐧
          </Animated.Text>
          <View>
            <Text style={styles.headerName}>Pingu</Text>
            <Text style={styles.headerStatus}>🟢 Here for you</Text>
          </View>
        </View>
        <View style={styles.hrBadge}>
          <Text style={[styles.hrText, { color: hrColor }]}>❤️ {heartRate}</Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {/* Typing indicator */}
      {isTyping && (
        <View style={styles.typingRow}>
          <Text style={styles.typingText}>🐧 Pingu is typing...</Text>
        </View>
      )}

      {/* Breathing exercise */}
      {showBreathing && (
        <View style={styles.breatheContainer}>
          <Animated.View style={[styles.breatheCircle, { transform: [{ scale: breatheAnim }] }]}>
            <Text style={styles.breatheText}>Breathe</Text>
          </Animated.View>
        </View>
      )}

      {/* Quick actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity style={styles.quickBtn} onPress={() => { setInput("I'm feeling scared"); sendMessage(); }}>
          <Text style={styles.quickBtnText}>😰 I'm scared</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickBtn} onPress={triggerBreathing}>
          <Text style={styles.quickBtnText}>🌬️ Breathe</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickBtn} onPress={() => { setInput("Tell me something nice"); sendMessage(); }}>
          <Text style={styles.quickBtnText}>💬 Distract me</Text>
        </TouchableOpacity>
      </View>

      {/* Input */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Talk to Pingu..."
          placeholderTextColor="rgba(255,255,255,0.3)"
          value={input}
          onChangeText={setInput}
          onSubmitEditing={sendMessage}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 55,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: {
    color: '#4fc3f7',
    fontSize: 16,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerPenguin: {
    fontSize: 32,
  },
  headerName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  headerStatus: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
  },
  hrBadge: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  hrText: {
    fontSize: 13,
    fontWeight: '600',
  },
  messagesList: {
    padding: 16,
    paddingBottom: 8,
  },
  bubble: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  bubbleAI: {
    justifyContent: 'flex-start',
  },
  bubbleUser: {
    justifyContent: 'flex-end',
  },
  bubbleAvatar: {
    fontSize: 24,
    marginRight: 8,
    marginBottom: 2,
  },
  bubbleContent: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 18,
  },
  bubbleContentAI: {
    backgroundColor: 'rgba(79,195,247,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(79,195,247,0.15)',
    borderBottomLeftRadius: 4,
  },
  bubbleContentUser: {
    backgroundColor: 'rgba(171,71,188,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(171,71,188,0.2)',
    borderBottomRightRadius: 4,
    marginLeft: 'auto',
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  textAI: {
    color: '#b3e5fc',
  },
  textUser: {
    color: '#e1bee7',
  },
  typingRow: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  typingText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontStyle: 'italic',
  },
  breatheContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  breatheCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: 'rgba(79,195,247,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  breatheText: {
    color: 'rgba(79,195,247,0.7)',
    fontSize: 12,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  quickBtn: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  quickBtnText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 36,
    paddingTop: 8,
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#4fc3f7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnText: {
    color: '#0a0a1a',
    fontSize: 20,
    fontWeight: '700',
  },
});
