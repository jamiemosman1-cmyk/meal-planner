import { useHousehold } from '@/src/hooks/useHousehold';
import { useRefreshOnFocus } from '@/src/hooks/useRefreshOnFocus';
import { useAuth } from '@/src/providers/AuthProvider';
import { assignmentColours } from '@/src/theme/colors';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

export default function More() {
  const t = useTheme();
  const { signOut } = useAuth();
  const { data, isLoading, isRefetching, refetch, error } = useHousehold();

  useRefreshOnFocus(refetch);

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={t.text} />
      }
    >
      <Pressable
        onPress={() => router.push('/profile')}
        style={({ pressed }) => [
          styles.navRow,
          { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Ionicons name="person-circle-outline" size={24} color={t.text} />
          <Text style={{ color: t.text, fontSize: font.size.body, fontWeight: '600' }}>
            Edit profile
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
      </Pressable>

      <Pressable
        onPress={() => router.push('/ingredients')}
        style={({ pressed }) => [
          styles.navRow,
          { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Ionicons name="nutrition-outline" size={24} color={t.text} />
          <Text style={{ color: t.text, fontSize: font.size.body, fontWeight: '600' }}>
            Manage ingredients
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
      </Pressable>

      <Text style={[styles.h1, { color: t.text }]}>Debug panel</Text>
      <Text style={[styles.muted, { color: t.textMuted }]}>
        Proves auth, household membership, RLS, theme and refetch. Pull down to refresh.
      </Text>

      {isLoading && <ActivityIndicator />}

      {error && (
        <Card>
          <Text style={{ color: t.danger }}>Error: {(error as Error).message}</Text>
        </Card>
      )}

      {data && (
        <>
          <Card>
            <Row k="Signed in" v={data.email ?? '—'} />
            <Row k="User ID" v={data.userId.slice(0, 8) + '…'} />
            <Row k="Last fetched" v={data.fetchedAt} />
          </Card>

          <Card>
            <Text style={[styles.h2, { color: t.text }]}>Household</Text>
            <Row k="Name" v={data.household?.name ?? '— (not provisioned)'} />
            <Row k="My colour" v={data.myColour ?? '—'} swatch={data.myColour ?? undefined} />
          </Card>

          <Card>
            <Text style={[styles.h2, { color: t.text }]}>Members ({data.members.length})</Text>
            {data.members.map((member) => (
              <Row
                key={member.user_id}
                k={member.display_name ?? member.user_id.slice(0, 8)}
                v={member.role}
                swatch={member.colour ?? undefined}
              />
            ))}
          </Card>

          <Card>
            <Text style={[styles.h2, { color: t.text }]}>RLS row counts</Text>
            <Row k="Recipes" v={String(data.counts.recipes)} />
            <Row k="Ingredients" v={String(data.counts.ingredients)} />
            <Row k="Tags" v={String(data.counts.tags)} />
            <Row k="Units" v={String(data.counts.units)} />
          </Card>

          <Card>
            <Text style={[styles.h2, { color: t.text }]}>Assignment colours</Text>
            <Row k="Shared" v={assignmentColours.shared} swatch={assignmentColours.shared} />
            <Row k="Household" v={assignmentColours.household} swatch={assignmentColours.household} />
          </Card>
        </>
      )}

      <Pressable
        onPress={() =>
          Alert.alert('Sign out?', 'You will need to sign in again next time.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
          ])
        }
        style={({ pressed }) => [
          styles.signOut,
          { borderColor: t.danger, opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Text style={{ color: t.danger, fontWeight: '600', fontSize: font.size.body }}>
          Sign out
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  const t = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      {children}
    </View>
  );
}

function Row({ k, v, swatch }: { k: string; v: string; swatch?: string }) {
  const t = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        {swatch && <View style={[styles.swatch, { backgroundColor: swatch }]} />}
        <Text style={[styles.key, { color: t.textMuted }]}>{k}</Text>
      </View>
      <Text style={[styles.value, { color: t.text }]}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: font.size.xl, fontWeight: '700' },
  h2: { fontSize: font.size.lg, fontWeight: '700', marginBottom: spacing.sm },
  muted: { fontSize: font.size.body, lineHeight: 22 },

  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },

  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  key: { fontSize: font.size.body },
  value: { fontSize: font.size.body, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  swatch: { width: 14, height: 14, borderRadius: 999 },
  signOut: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
});