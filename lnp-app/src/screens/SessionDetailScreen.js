import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { getSession, formatDuration } from '../utils/storage';

export default function SessionDetailScreen({ route, navigation }) {
  const { sessionId } = route.params;
  const [session, setSession] = useState(null);

  useEffect(() => {
    (async () => setSession(await getSession(sessionId)))();
  }, []);

  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={styles.loading}>Loading...</Text>
      </View>
    );
  }

  const hrImproved = session.startingHR - session.endingHR;
  const d = new Date(session.date);
  const dateStr = d.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
  const timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  function renderMessage({ item }) {
    const isAI = item.role === 'ai';
    return (
      <View style={[styles.bubble, isAI ? styles.bubbleAI : styles.bubbleUser]}>
        {isAI && <Text style={styles.avatar}>🐧</Text>}
        <View style={[styles.bubbleContent, isAI ? styles.contentAI : styles.contentUser]}>
          <Text style={[styles.bubbleText, isAI ? styles.textAI : styles.textUser]}>{item.text}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Session Log</Text>
        <View style={{ width: 50 }} />
      </View>

      {/* Session info */}
      <View style={styles.infoBar}>
        <Text style={styles.infoDate}>{dateStr} at {timeStr}</Text>
        <View style={styles.infoStats}>
          <Text style={styles.infoStat}>❤️ {session.startingHR} → {session.endingHR} BPM</Text>
          <Text style={styles.infoStat}>⏱️ {formatDuration(session.duration)}</Text>
          <Text style={[styles.infoStat, { color: hrImproved > 0 ? '#66bb6a' : '#ef5350' }]}>
            {hrImproved > 0 ? `↓ ${hrImproved} BPM improvement` : 'No improvement'}
          </Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        data={session.messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
      />

      {/* Privacy footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>🔒 Stored only on this device</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  loading: {
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginTop: 100,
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
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  infoBar: {
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  infoDate: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    marginBottom: 8,
  },
  infoStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoStat: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
  },
  messagesList: {
    padding: 16,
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
  avatar: {
    fontSize: 24,
    marginRight: 8,
    marginBottom: 2,
  },
  bubbleContent: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 18,
  },
  contentAI: {
    backgroundColor: 'rgba(79,195,247,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(79,195,247,0.15)',
    borderBottomLeftRadius: 4,
  },
  contentUser: {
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
  footer: {
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingBottom: 36,
  },
  footerText: {
    color: 'rgba(255,255,255,0.25)',
    fontSize: 11,
  },
});
