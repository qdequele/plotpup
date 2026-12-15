import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, T } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { languages, tr, type Language } from '@/lib/i18n';
import { chooseLanguage, useLanguagePreference } from '@/lib/language';

const choices = ['auto', ...Object.keys(languages) as Language[]] as const;

export function LanguagePicker() {
  const [open, setOpen] = useState(false);
  const preference = useLanguagePreference();
  const label = (code: typeof choices[number]) => code === 'auto' ? tr('Device language') : languages[code];

  return (
    <View style={styles.box}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)} style={styles.row}>
        <Icon name="globe" size={20} color={Colors.accent} />
        <View style={{ flex: 1 }}>
          <T variant="label">{tr('Language')}</T>
          <T variant="caption">{label(preference)}</T>
        </View>
        <Icon name="chevronDown" size={16} color={Colors.textSecondary} />
      </Pressable>
      {open && choices.map(code => (
        <Pressable key={code} style={styles.row} accessibilityRole="radio"
          accessibilityState={{ checked: preference === code }}
          onPress={() => { setOpen(false); chooseLanguage(code); }}>
          <T style={{ flex: 1 }}>{label(code)}</T>
          {preference === code && <Icon name="check" size={20} color={Colors.accent} />}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 46, paddingHorizontal: Spacing.sm },
});
