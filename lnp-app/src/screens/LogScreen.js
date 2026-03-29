import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getSessions, deleteSession, clearAllSessions, formatDuration, formatDate } from '../utils/storage';

export default function LogScreen({ navigation }) {
  const [sessions, setSessions] = useState([]);

  useFocusEffect(
    useCallback(() => {
      (async () => setSessions(await getSessions()))();
    }, [])
  );

  function confirmDelete(id) {
    Alert.alert('Delete Session', 'Remove this conversation log?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await deleteSession(id);
          setSessions(await getSessions());
        },
      },
    ]);
  }

  function confirmClearAll() {
    Alert.alert('Clear All Logs', 'This will permanently delete all your conversation history from this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All', style: 'destructive',
        onPress: async () => {
          await clearAllSessions();
          setSessions([]);
        },
      },
    ]);
  }

  function renderSession({ item }) {
    const hrImproved = item.startingHR - item.endingHR;
    const hrColor = hrImproved > 20 ? '#66bb6a' : hrImproved > 0 ? '#ffb74d' : '#ef5350';

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('SessionDetail', { sessionId: item.id })}
        onLongPress={() => confirmDelete(item.id)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardDate}>{formatDate(item.date)}</Text>
          <View style={[styles.hrChange, { borderColor: hrColor }]}>
            <Text style={[styles.hrChangeText, { color: hrColor }]}>
              {item.startingHR} → {item.endingHR} BPM
            </Text>
          </View>
        </View>

        <View style={styles.cardStats}>
          <View style={styles.stat}>
            <Text style={styles.statIcon}>💬</Text>
            <Text style={styles.statValue}>{item.messageCount}</Text>
            <Text style={styles.statLabel}>messages</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statIcon}>⏱️</Text>
            <Text style={styles.statValue}>{formatDuration(item.duration)}</Text>
            <Text style={styles.statLabel}>duration</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statIcon}>❤️‍🩹</Text>
            <Text style={[styles.statValue, { color: hrColor }]}>
              {hrImproved > 0 ? `−${hrImproved}` : `+${Math.abs(hrImproved)}`}
            </Text>
            <Text style={styles.statLabel}>BPM</Text>
          </View>
        </View>

        {/* Preview first AI message */}
        {item.messages?.length > 0 && (
          <Text style={styles.preview} numberOfLines={2}>
            🐧 {item.messages.find(m => m.role === 'ai')?.text || ''}
          </Text>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Journal</Text>
        {sessions.length > 0 ? (
          <TouchableOpacity onPress={confirmClearAll}>
            <Text style={styles.clearBtn}>Clear</Text>
          </TouchableOpacity>
        ) : <View style={{ width: 50 }} />}
      </View>

      {/* Privacy badge */}
      <View style={styles.privacyBadge}>
        <Text style={styles.privacyIcon}>🔒</Text>
        <Text style={styles.privacyText}>All data stored locally on your device. Nothing leaves your phone.</Text>
      </View>

      {sessions.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyPenguin}>🐧</Text>
          <Text style={styles.emptyTitle}>No sessions yet</Text>
          <Text style={styles.emptyDesc}>Your conversation logs with Pingu will appear here. Everything stays private on your device.</Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          renderItem={renderSession}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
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
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  clearBtn: {
    color: '#ef5350',
    fontSize: 14,
  },
  privacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 16,
    padding: 12,
    backgroundColor: 'rgba(76,175,80,0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(76,175,80,0.15)',
  },
  privacyIcon: {
    fontSize: 16,
  },
  privacyText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  list: {
    padding: 16,
    paddingTop: 0,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardDate: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    fontWeight: '500',
  },
  hrChange: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  hrChangeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  stat: {
    alignItems: 'center',
    gap: 2,
  },
  statIcon: {
    fontSize: 16,
  },
  statValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  statLabel: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 10,
  },
  preview: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 12,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyPenguin: {
    fontSize: 60,
    marginBottom: 16,
    opacity: 0.4,
  },
  emptyTitle: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyDesc: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
});
