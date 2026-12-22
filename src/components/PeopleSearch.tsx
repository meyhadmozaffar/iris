import { Ionicons } from '@expo/vector-icons';
import { ComponentRef, useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { User } from '../data/types';
import { colors, noWebOutline, radius } from '../theme';

/** Whether a member's name or @handle contains what was typed. */
export function matchesPerson(u: User, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return u.name.toLowerCase().includes(q) || u.handle.includes(q.replace(/^@/, ''));
}

/** A search box for names and @handles. The box keeps its own text so fast typing is never overwritten. */
export function PeopleSearch({ value, onChange, placeholder = 'Search names or @handles' }: { value: string; onChange: (s: string) => void; placeholder?: string }) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <View style={styles.box}>
      <Ionicons name="search" size={18} color={colors.iris500} />
      <TextInput
        ref={input}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="search"
        style={[styles.input, noWebOutline]}
        accessibilityLabel="Search people"
      />
      {!!value && (
        <Pressable onPress={() => { input.current?.clear(); onChange(''); }} hitSlop={10} accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={18} color={colors.iris300} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.line, marginBottom: 14 },
  input: { flex: 1, paddingVertical: 11, fontSize: 15, color: colors.ink },
});
