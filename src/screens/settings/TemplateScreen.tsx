import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '@/components/common/AppHeader';
import { Card } from '@/components/common/Card';
import { Screen } from '@/components/common/Layout';
import { useToast } from '@/components/common/Toast';
import { useTheme } from '@/theme/ThemeProvider';
import { useSettingsStore } from '@/store/settingsStore';
import { TEMPLATE_OPTIONS } from '@/pdf/buildInvoiceHtml';
import type { RootStackScreenProps } from '@/types/navigation';

/** A miniature of each layout, so the choice is visual rather than a word. */
function TemplateThumb({ templateId }: { templateId: string }) {
  const navy = '#0F2B5B';

  if (templateId === 'modern') {
    return (
      <View style={thumb.page}>
        <View style={[thumb.band, { backgroundColor: navy }]} />
        <View style={thumb.body}>
          <View style={[thumb.line, { width: '55%' }]} />
          <View style={[thumb.line, { width: '35%' }]} />
          <View style={[thumb.rowStripe, { backgroundColor: '#eef2f8' }]} />
          <View style={thumb.row} />
          <View style={[thumb.rowStripe, { backgroundColor: '#eef2f8' }]} />
          <View style={[thumb.total, { backgroundColor: navy }]} />
        </View>
      </View>
    );
  }

  if (templateId === 'compact') {
    return (
      <View style={thumb.page}>
        <View style={thumb.body}>
          <View style={[thumb.line, { width: '60%', height: 4 }]} />
          <View style={[thumb.rule, { marginVertical: 2 }]} />
          {Array.from({ length: 7 }).map((_, index) => (
            <View key={index} style={[thumb.row, { height: 3, marginBottom: 1.5 }]} />
          ))}
          <View style={[thumb.rule, { marginVertical: 2 }]} />
          <View style={[thumb.line, { width: '40%', alignSelf: 'flex-end', height: 4 }]} />
        </View>
      </View>
    );
  }

  return (
    <View style={[thumb.page, { borderWidth: 1.2, borderColor: '#333' }]}>
      <View style={thumb.classicHead}>
        <View style={[thumb.line, { width: '70%', alignSelf: 'center', height: 5 }]} />
        <View style={[thumb.line, { width: '50%', alignSelf: 'center' }]} />
      </View>
      <View style={[thumb.rule, { backgroundColor: '#333', height: 1.2 }]} />
      <View style={[thumb.classicTitle]}>
        <View style={[thumb.line, { width: '30%', alignSelf: 'center' }]} />
      </View>
      <View style={[thumb.rule, { backgroundColor: '#333', height: 1.2 }]} />
      <View style={thumb.body}>
        {Array.from({ length: 4 }).map((_, index) => (
          <View key={index} style={[thumb.row, { marginBottom: 2 }]} />
        ))}
        <View style={[thumb.rule, { backgroundColor: '#333', height: 1.2, marginVertical: 3 }]} />
        <View style={[thumb.line, { width: '45%', alignSelf: 'flex-end' }]} />
      </View>
    </View>
  );
}

export function TemplateScreen({ navigation }: RootStackScreenProps<'Templates'>) {
  const { colors, spacing, typography, radius } = useTheme();
  const toast = useToast();

  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);

  return (
    <Screen>
      <AppHeader
        title="Invoice Template"
        subtitle="Applies to new PDFs you generate"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}>
        {TEMPLATE_OPTIONS.map((option) => {
          const active = option.id === settings.templateId;
          return (
            <Pressable
              key={option.id}
              onPress={() => {
                void updateSettings({ templateId: option.id });
                toast.show(`${option.name} template selected`, 'success');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${option.name} template. ${option.description}`}
            >
              <Card
                style={[
                  { marginBottom: spacing.md },
                  active && { borderWidth: 2, borderColor: colors.primary },
                ]}
              >
                <View style={styles.row}>
                  <View
                    style={{
                      width: 64,
                      height: 90,
                      borderRadius: radius.sm,
                      overflow: 'hidden',
                      backgroundColor: '#ffffff',
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.borderStrong,
                    }}
                  >
                    <TemplateThumb templateId={option.id} />
                  </View>

                  <View style={{ flex: 1, marginLeft: spacing.lg }}>
                    <Text style={[typography.subheading, { color: colors.text }]}>{option.name}</Text>
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: 3 }]}>
                      {option.description}
                    </Text>
                    {active ? (
                      <View style={[styles.activeRow, { marginTop: spacing.sm }]}>
                        <MaterialCommunityIcons name="check-circle" size={16} color={colors.primary} />
                        <Text style={[typography.label, { color: colors.primary }]}>In use</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  activeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

const thumb = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  band: { height: 16 },
  classicHead: { paddingVertical: 4, gap: 2 },
  classicTitle: { paddingVertical: 2, backgroundColor: '#f0f0f0' },
  body: { padding: 4, gap: 2 },
  line: { height: 3, backgroundColor: '#bbb', borderRadius: 1 },
  rule: { height: 1, backgroundColor: '#ccc' },
  row: { height: 4, backgroundColor: '#e2e2e2', borderRadius: 1 },
  rowStripe: { height: 4, borderRadius: 1 },
  total: { height: 6, borderRadius: 1, marginTop: 2 },
});
