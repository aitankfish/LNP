import { View, Text, StyleSheet, ScrollView } from 'react-native';

const SAMPLE_EVENTS = [
  { date: 'Mar 28', time: '11:42 PM', hr: 132, trigger: 'Night', duration: '4m', resolved: true,
    context: 'Sudden spike during sleep. Owl talked about stars and constellations. Calmed in 4 rounds.' },
  { date: 'Mar 27', time: '2:15 PM', hr: 118, trigger: 'Work', duration: '6m', resolved: true,
    context: 'Stress after meeting. Penguin asked about momo spots in Thamel. Distracted successfully.' },
  { date: 'Mar 25', time: '9:30 AM', hr: 125, trigger: 'Crowd', duration: '3m', resolved: true,
    context: 'Bus was crowded. Eagle grounded with mountain stories. Fast recovery.' },
  { date: 'Mar 22', time: '6:45 PM', hr: 110, trigger: 'Social', duration: '5m', resolved: true,
    context: 'Pre-event anxiety. Flamingo used humor about fashion. Gradual calm.' },
  { date: 'Mar 20', time: '3:20 AM', hr: 138, trigger: 'Night', duration: '8m', resolved: true,
    context: 'Night terror. Dove painted Pokhara lakeside imagery. Longest session but fully resolved.' },
];

const PATTERNS = [
  { label: 'Most common trigger', value: 'Night episodes (40%)' },
  { label: 'Best companion', value: 'Owl (fastest recovery)' },
  { label: 'Avg recovery time', value: '5.2 minutes' },
  { label: 'Episodes this week', value: '3 (down from 5)' },
  { label: 'Peak hours', value: '11 PM - 3 AM' },
];

export default function ContextMap() {
  return (
    <ScrollView style={s.container} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Context Map</Text>
      <Text style={s.subtitle}>Your patterns, your progress</Text>

      {/* Pattern insights */}
      <View style={s.patterns}>
        {PATTERNS.map((p, i) => (
          <View key={i} style={s.patternRow}>
            <Text style={s.patternLabel}>{p.label}</Text>
            <Text style={s.patternValue}>{p.value}</Text>
          </View>
        ))}
      </View>

      {/* Timeline */}
      <Text style={s.sectionTitle}>Recent Events</Text>
      {SAMPLE_EVENTS.map((e, i) => (
        <View key={i} style={s.eventCard}>
          <View style={s.eventHeader}>
            <Text style={s.eventDate}>{e.date} {e.time}</Text>
            <View style={s.eventBadge}>
              <Text style={s.eventTrigger}>{e.trigger}</Text>
            </View>
          </View>
          <View style={s.eventStats}>
            <Text style={s.eventStat}>{'❤️'} {e.hr} BPM</Text>
            <Text style={s.eventStat}>{'⏱'} {e.duration}</Text>
            <Text style={[s.eventStat, { color: '#4caf50' }]}>{'✓'} Resolved</Text>
          </View>
          <Text style={s.eventContext}>{e.context}</Text>
        </View>
      ))}

      <View style={s.footer}>
        <Text style={s.footerText}>{'🔒'} All data stored locally on this device</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050510', paddingHorizontal: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: '800', color: '#4fc3f7', marginBottom: 4 },
  subtitle: { fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 24 },

  patterns: {
    backgroundColor: 'rgba(79,195,247,0.04)', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: 'rgba(79,195,247,0.08)', marginBottom: 24,
  },
  patternRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8,
    borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  patternLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 12 },
  patternValue: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '600' },

  sectionTitle: { color: 'rgba(255,255,255,0.4)', fontSize: 13, fontWeight: '600', marginBottom: 12 },

  eventCard: {
    backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', marginBottom: 10,
  },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  eventDate: { color: 'rgba(255,255,255,0.4)', fontSize: 11 },
  eventBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  eventTrigger: { color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: '600' },
  eventStats: { flexDirection: 'row', gap: 14, marginBottom: 8 },
  eventStat: { color: 'rgba(255,255,255,0.3)', fontSize: 10 },
  eventContext: { color: 'rgba(255,255,255,0.2)', fontSize: 10, lineHeight: 16, fontStyle: 'italic' },

  footer: { alignItems: 'center', paddingVertical: 30 },
  footerText: { color: 'rgba(255,255,255,0.1)', fontSize: 9 },
});
