import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSIONS_KEY = 'lnp_sessions';

export async function saveSession(messages, startingHR, endingHR) {
  const session = {
    id: Date.now().toString(),
    date: new Date().toISOString(),
    startingHR,
    endingHR,
    duration: messages.length > 1
      ? Math.round((parseInt(messages[messages.length - 1].id) - parseInt(messages[0].id)) / 1000)
      : 0,
    messageCount: messages.length,
    messages,
  };

  const existing = await getSessions();
  existing.unshift(session); // newest first
  // Keep last 50 sessions
  const trimmed = existing.slice(0, 50);
  await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
  return session;
}

export async function getSessions() {
  const data = await AsyncStorage.getItem(SESSIONS_KEY);
  return data ? JSON.parse(data) : [];
}

export async function getSession(id) {
  const sessions = await getSessions();
  return sessions.find(s => s.id === id);
}

export async function deleteSession(id) {
  const sessions = await getSessions();
  const filtered = sessions.filter(s => s.id !== id);
  await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(filtered));
}

export async function clearAllSessions() {
  await AsyncStorage.removeItem(SESSIONS_KEY);
}

export function formatDuration(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

export function formatDate(isoString) {
  const d = new Date(isoString);
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
