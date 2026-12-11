import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

/** Progress along the multi-step invoice builder. */
export function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  const { colors, spacing, typography, radius } = useTheme();

  return (
    <View style={{ backgroundColor: colors.surface, paddingBottom: spacing.md }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.xs }}
      >
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const background = active ? colors.primary : done ? colors.primarySoft : colors.surfaceSunken;
          const foreground = active ? colors.onPrimary : done ? colors.primary : colors.textSubtle;

          return (
            <View key={step} style={styles.step}>
              <View
                accessibilityLabel={`Step ${index + 1}: ${step}${active ? ', current' : done ? ', completed' : ''}`}
                style={[
                  styles.pill,
                  { backgroundColor: background, borderRadius: radius.pill, paddingHorizontal: spacing.md },
                ]}
              >
                {done ? (
                  <MaterialCommunityIcons name="check" size={13} color={foreground} />
                ) : (
                  <Text style={[typography.micro, { color: foreground }]}>{index + 1}</Text>
                )}
                <Text style={[typography.micro, { color: foreground }]} numberOfLines={1}>
                  {step}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 28 },
});
