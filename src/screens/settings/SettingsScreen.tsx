import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '@/components/common/AppHeader';
import { Card } from '@/components/common/Card';
import { Screen, SectionTitle } from '@/components/common/Layout';
import { SelectInput } from '@/components/common/SelectInput';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useToast } from '@/components/common/Toast';
import { useTheme } from '@/theme/ThemeProvider';
import { useSettingsStore } from '@/store/settingsStore';
import { useBusinessStore } from '@/store/businessStore';
import { useBootstrapStore } from '@/store/bootstrapStore';
import { TEMPLATE_OPTIONS } from '@/pdf/buildInvoiceHtml';
import {
  canDownloadToFolder,
  describeFolder,
  requestDownloadFolder,
} from '@/services/pdfService';
import type { ThemeMode } from '@/types/models';
import type { TabScreenProps } from '@/types/navigation';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const THEME_OPTIONS: { value: ThemeMode; label: string; description: string }[] = [
  { value: 'system', label: 'Match device', description: 'Follow your phone’s light or dark setting' },
  { value: 'light', label: 'Light', description: 'Always light' },
  { value: 'dark', label: 'Dark', description: 'Always dark' },
];

export function SettingsScreen({ navigation }: TabScreenProps<'Settings'>) {
  const { colors, spacing, typography, radius } = useTheme();
  const toast = useToast();

  const settings = useSettingsStore((state) => state.settings);
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);
  const updateSettings = useSettingsStore((state) => state.updateSettings);

  const profile = useBusinessStore((state) => state.profile);

  // Both of these clear or replace every store and then re-read from disk, which is
  // exactly what startup does, so they are shared with the bootstrap store.
  const reseed = useBootstrapStore((state) => state.reseed);
  const resetAll = useBootstrapStore((state) => state.resetAll);

  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSeed, setConfirmSeed] = useState(false);

  const chooseDownloadFolder = useCallback(async () => {
    try {
      const folderUri = await requestDownloadFolder();
      if (!folderUri) return;
      await updateSettings({ downloadFolderUri: folderUri });
      toast.show(`Invoices will be saved to ${describeFolder(folderUri)}`, 'success');
    } catch (error) {
      toast.showError(error, 'That folder could not be used.');
    }
  }, [toast, updateSettings]);

  const handleReset = useCallback(async () => {
    setConfirmReset(false);
    try {
      await resetAll();
      toast.show('All data cleared', 'success');
    } catch (error) {
      toast.showError(error, 'The data could not be cleared.');
    }
  }, [resetAll, toast]);

  const handleReseed = useCallback(async () => {
    setConfirmSeed(false);
    try {
      await reseed();
      toast.show('Sample data restored', 'success');
    } catch (error) {
      toast.showError(error, 'The sample data could not be restored.');
    }
  }, [reseed, toast]);

  const links: { icon: IconName; title: string; subtitle: string; onPress: () => void }[] = [
    {
      icon: 'store-outline',
      title: 'Business Profile',
      subtitle: profile?.businessName ?? 'Not set up yet',
      onPress: () => navigation.navigate('BusinessProfile'),
    },
    {
      icon: 'file-cog-outline',
      title: 'Invoice Settings',
      // A blank prefix is a valid choice (the bill book numbers plainly), so say so
      // rather than printing a dangling "Prefix ·".
      subtitle: `${
        settings.invoicePrefix ? `Prefix ${settings.invoicePrefix}` : 'No prefix'
      } · GST ${settings.defaultGstRate}%`,
      onPress: () => navigation.navigate('InvoiceSettings'),
    },
    {
      icon: 'palette-outline',
      title: 'Invoice Template',
      subtitle: TEMPLATE_OPTIONS.find((option) => option.id === settings.templateId)?.name ?? 'Classic',
      onPress: () => navigation.navigate('Templates'),
    },
  ];

  return (
    <Screen>
      <AppHeader title="Settings" variant="large" />

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
        <SectionTitle title="Your business" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card padded={false}>
            {links.map((link, index) => (
              <Pressable
                key={link.title}
                onPress={link.onPress}
                accessibilityRole="button"
                accessibilityLabel={link.title}
                style={({ pressed }) => [
                  styles.link,
                  {
                    padding: spacing.lg,
                    borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                  pressed && { backgroundColor: colors.surfaceSunken },
                ]}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: radius.sm,
                    backgroundColor: colors.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialCommunityIcons name={link.icon} size={19} color={colors.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[typography.body, { color: colors.text }]}>{link.title}</Text>
                  <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>
                    {link.subtitle}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSubtle} />
              </Pressable>
            ))}
          </Card>
        </View>

        <SectionTitle title="Appearance" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SelectInput
            label="Theme"
            value={themeMode}
            options={THEME_OPTIONS}
            onChange={(value) => void setThemeMode(value)}
          />
        </View>

        <SectionTitle title="Printed invoice" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card padded={false}>
            <ToggleRow
              label="Show logo"
              description="Print your logo in the invoice header"
              value={settings.showLogo}
              onToggle={() => void updateSettings({ showLogo: !settings.showLogo })}
              first
            />
            <ToggleRow
              label="Show bank details"
              description="Print your account number and IFSC"
              value={settings.showBankDetails}
              onToggle={() => void updateSettings({ showBankDetails: !settings.showBankDetails })}
            />
            <ToggleRow
              label="Show amount in words"
              description="Print the grand total spelled out"
              value={settings.showAmountInWords}
              onToggle={() => void updateSettings({ showAmountInWords: !settings.showAmountInWords })}
            />
            <ToggleRow
              label="Show signature"
              description="Print the authorised signatory block"
              value={settings.showSignature}
              onToggle={() => void updateSettings({ showSignature: !settings.showSignature })}
            />
            <ToggleRow
              label="Round off to nearest rupee"
              description="Adjust the grand total to a whole rupee"
              value={settings.roundOffEnabled}
              onToggle={() => void updateSettings({ roundOffEnabled: !settings.roundOffEnabled })}
            />
          </Card>
        </View>

        {canDownloadToFolder() ? (
          <>
            <SectionTitle title="Downloads" />
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Card padded={false}>
                <Pressable
                  onPress={chooseDownloadFolder}
                  accessibilityRole="button"
                  accessibilityLabel="Choose download folder"
                  style={({ pressed }) => [
                    styles.link,
                    { padding: spacing.lg },
                    pressed && { backgroundColor: colors.surfaceSunken },
                  ]}
                >
                  <MaterialCommunityIcons name="folder-download-outline" size={20} color={colors.primary} />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={[typography.body, { color: colors.text }]}>Download folder</Text>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {settings.downloadFolderUri
                        ? `Saving to ${describeFolder(settings.downloadFolderUri)}`
                        : 'Not chosen yet. Android does not allow the Downloads folder itself, so pick Documents or make a new folder.'}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSubtle} />
                </Pressable>
              </Card>
            </View>
          </>
        ) : null}

        <SectionTitle title="Data" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card padded={false}>
            <Pressable
              onPress={() => setConfirmSeed(true)}
              accessibilityRole="button"
              accessibilityLabel="Restore sample data"
              style={({ pressed }) => [
                styles.link,
                { padding: spacing.lg },
                pressed && { backgroundColor: colors.surfaceSunken },
              ]}
            >
              <MaterialCommunityIcons name="restore" size={20} color={colors.primary} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={[typography.body, { color: colors.text }]}>Restore sample data</Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Reload the MAGAMU VADAGAI NILAYAM example records
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setConfirmReset(true)}
              accessibilityRole="button"
              accessibilityLabel="Clear all data"
              style={({ pressed }) => [
                styles.link,
                {
                  padding: spacing.lg,
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
                pressed && { backgroundColor: colors.surfaceSunken },
              ]}
            >
              <MaterialCommunityIcons name="delete-sweep-outline" size={20} color={colors.danger} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={[typography.body, { color: colors.danger }]}>Clear all data</Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Delete every invoice, customer and item on this device
                </Text>
              </View>
            </Pressable>
          </Card>
        </View>

        <Text
          style={[
            typography.caption,
            { color: colors.textSubtle, textAlign: 'center', marginTop: spacing.xl },
          ]}
        >
          Invoice Generator · works fully offline
        </Text>
      </ScrollView>

      <ConfirmDialog
        visible={confirmReset}
        title="Clear all data"
        message="This deletes every invoice, customer, item and your business profile from this device. It cannot be undone."
        confirmLabel="Clear everything"
        destructive
        onConfirm={handleReset}
        onDismiss={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        visible={confirmSeed}
        title="Restore sample data"
        message="This replaces your business profile, customers, items and invoices with the sample MAGAMU VADAGAI NILAYAM records."
        confirmLabel="Restore"
        destructive
        onConfirm={handleReseed}
        onDismiss={() => setConfirmSeed(false)}
      />
    </Screen>
  );
}

function ToggleRow({
  label,
  description,
  value,
  onToggle,
  first,
}: {
  label: string;
  description: string;
  value: boolean;
  onToggle: () => void;
  first?: boolean;
}) {
  const { colors, spacing, typography, radius } = useTheme();

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [
        styles.link,
        {
          padding: spacing.lg,
          borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        },
        pressed && { backgroundColor: colors.surfaceSunken },
      ]}
    >
      <View style={{ flex: 1, marginRight: spacing.md }}>
        <Text style={[typography.body, { color: colors.text }]}>{label}</Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>{description}</Text>
      </View>
      <View
        style={{
          width: 46,
          height: 27,
          borderRadius: radius.pill,
          backgroundColor: value ? colors.primary : colors.borderStrong,
          padding: 3,
          justifyContent: 'center',
          alignItems: value ? 'flex-end' : 'flex-start',
        }}
      >
        <View style={{ width: 21, height: 21, borderRadius: radius.pill, backgroundColor: '#fff' }} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center' },
});
