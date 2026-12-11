import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { Card } from '@/components/common/Card';
import { DetailRow, Divider, Screen, SectionTitle } from '@/components/common/Layout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { InvoiceItemCard } from '@/components/invoice/InvoiceItemCard';
import { InvoiceSummary } from '@/components/invoice/InvoiceSummary';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/common/Buttons';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { SelectInput } from '@/components/common/SelectInput';
import { EmptyState } from '@/components/common/EmptyState';
import { useToast } from '@/components/common/Toast';
import { useTheme } from '@/theme/ThemeProvider';
import { useInvoiceStore } from '@/store/invoiceStore';
import { useBusinessStore } from '@/store/businessStore';
import { useSettingsStore } from '@/store/settingsStore';
import {
  buildPdfFileName,
  downloadInvoicePdf,
  ensureInvoicePdf,
  generateInvoicePdf,
  pdfExists,
} from '@/services/pdfService';
import { sharePdf } from '@/services/sharingService';
import { printInvoice } from '@/services/printService';
import { formatDisplayDate } from '@/utils/date';
import { formatCustomerAddressLines } from '@/services/customerService';
import { INVOICE_STATUS_LABELS } from '@/constants/defaults';
import type { InvoiceStatus, InvoiceTotals } from '@/types/models';
import type { RootStackScreenProps } from '@/types/navigation';

const STATUS_OPTIONS = (Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[]).map((value) => ({
  value,
  label: INVOICE_STATUS_LABELS[value],
}));

export function InvoiceDetailScreen({ navigation, route }: RootStackScreenProps<'InvoiceDetail'>) {
  const { colors, spacing, typography } = useTheme();
  const toast = useToast();

  const { invoiceId } = route.params;
  const invoice = useInvoiceStore((state) => state.invoices.find((item) => item.id === invoiceId));
  const removeInvoice = useInvoiceStore((state) => state.removeInvoice);
  const duplicate = useInvoiceStore((state) => state.duplicate);
  const setStatus = useInvoiceStore((state) => state.setStatus);
  const attachPdf = useInvoiceStore((state) => state.attachPdf);

  const business = useBusinessStore((state) => state.profile);
  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);

  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totals: InvoiceTotals | null = useMemo(
    () =>
      invoice
        ? {
            subtotal: invoice.subtotal,
            discount: invoice.discount,
            taxableAmount: invoice.taxableAmount,
            cgstRate: invoice.cgstRate,
            cgstAmount: invoice.cgstAmount,
            sgstRate: invoice.sgstRate,
            sgstAmount: invoice.sgstAmount,
            igstRate: invoice.igstRate,
            igstAmount: invoice.igstAmount,
            totalTax: invoice.cgstAmount + invoice.sgstAmount + invoice.igstAmount,
            roundOff: invoice.roundOff,
            grandTotal: invoice.grandTotal,
          }
        : null,
    [invoice],
  );

  // `pdfExists` touches the filesystem synchronously, so it is memoised rather than
  // re-run on every render of this screen.
  const hasPdf = useMemo(
    () => Boolean(invoice?.pdfUri) && pdfExists(invoice?.pdfUri),
    [invoice?.pdfUri],
  );

  const handleGenerate = useCallback(async () => {
    if (!invoice) return;
    setBusy('pdf');
    try {
      const pdf = await generateInvoicePdf(invoice, business, settings);
      await attachPdf(invoice.id, pdf.uri);
      toast.show(`PDF saved as ${pdf.fileName}`, 'success');
    } catch (error) {
      toast.showError(error, 'The PDF could not be created.');
    } finally {
      setBusy(null);
    }
  }, [attachPdf, business, invoice, settings, toast]);

  const handleShare = useCallback(async () => {
    if (!invoice) return;
    setBusy('share');
    try {
      const pdf = await ensureInvoicePdf(invoice, business, settings);
      if (pdf.uri !== invoice.pdfUri) await attachPdf(invoice.id, pdf.uri);
      await sharePdf(pdf.uri, `Invoice ${invoice.invoiceNumber}`);
    } catch (error) {
      toast.showError(error, 'The invoice could not be shared.');
    } finally {
      setBusy(null);
    }
  }, [attachPdf, business, invoice, settings, toast]);

  const handleDownload = useCallback(async () => {
    if (!invoice) return;
    setBusy('download');
    try {
      const pdf = await ensureInvoicePdf(invoice, business, settings);
      if (pdf.uri !== invoice.pdfUri) await attachPdf(invoice.id, pdf.uri);

      const outcome = await downloadInvoicePdf(
        pdf.uri,
        buildPdfFileName(invoice),
        settings.downloadFolderUri,
      );

      if (outcome.status === 'saved') {
        // Remember the folder so every later download is a single tap.
        if (outcome.folderUri !== settings.downloadFolderUri) {
          await updateSettings({ downloadFolderUri: outcome.folderUri });
        }
        toast.show(`Saved to ${outcome.location}`, 'success');
      } else if (outcome.status === 'unsupported') {
        // iOS has no folder picker; its share sheet offers "Save to Files" instead.
        await sharePdf(pdf.uri, `Invoice ${invoice.invoiceNumber}`);
      }
    } catch (error) {
      toast.showError(error, 'The PDF could not be saved.');
    } finally {
      setBusy(null);
    }
  }, [attachPdf, business, invoice, settings, toast, updateSettings]);

  const handlePrint = useCallback(async () => {
    if (!invoice) return;
    setBusy('print');
    try {
      await printInvoice(invoice, business, settings);
    } catch (error) {
      toast.showError(error, 'Printing is not available right now.');
    } finally {
      setBusy(null);
    }
  }, [business, invoice, settings, toast]);

  const handleDuplicate = useCallback(async () => {
    if (!invoice) return;
    const copy = await duplicate(invoice.id);
    if (!copy) {
      toast.show('The invoice could not be duplicated', 'error');
      return;
    }
    toast.show(`Created ${copy.invoiceNumber}`, 'success');
    navigation.replace('InvoiceDetail', { invoiceId: copy.id });
  }, [duplicate, invoice, navigation, toast]);

  const handleDelete = useCallback(async () => {
    if (!invoice) return;
    setConfirmDelete(false);
    await removeInvoice(invoice.id);
    toast.show(`${invoice.invoiceNumber} deleted`, 'success');
    navigation.goBack();
  }, [invoice, navigation, removeInvoice, toast]);

  if (!invoice || !totals) {
    return (
      <Screen>
        <AppHeader title="Invoice" onBack={() => navigation.goBack()} />
        <EmptyState
          icon="file-remove-outline"
          title="Invoice not found"
          message="It may have been deleted."
        />
      </Screen>
    );
  }

  const customer = invoice.customerSnapshot;

  return (
    <Screen>
      <AppHeader
        title={invoice.invoiceNumber}
        subtitle={customer.name}
        onBack={() => navigation.goBack()}
        actions={[
          {
            icon: 'eye-outline',
            label: 'Preview invoice',
            onPress: () => navigation.navigate('InvoicePreview', { invoiceId: invoice.id }),
          },
          {
            icon: 'pencil-outline',
            label: 'Edit invoice',
            onPress: () => navigation.navigate('CreateInvoice', { invoiceId: invoice.id }),
          },
        ]}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
        <View style={{ padding: spacing.lg, paddingBottom: 0 }}>
          <Card>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>Invoice</Text>
                <Text style={[typography.title, { color: colors.text }]}>{invoice.invoiceNumber}</Text>
              </View>
              <StatusBadge status={invoice.status} />
            </View>

            <Divider spacingY={spacing.md} />

            <DetailRow label="Invoice date" value={formatDisplayDate(invoice.invoiceDate)} />
            {invoice.dueDate ? (
              <DetailRow label="Due date" value={formatDisplayDate(invoice.dueDate)} />
            ) : null}
            {invoice.placeOfSupply ? (
              <DetailRow label="Place of supply" value={invoice.placeOfSupply} />
            ) : null}
            <DetailRow label="Items" value={String(invoice.items.length)} />
          </Card>
        </View>

        <SectionTitle title="Customer" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card>
            <Text style={[typography.subheading, { color: colors.text }]}>{customer.name}</Text>
            {formatCustomerAddressLines(customer).map((line) => (
              <Text key={line} style={[typography.body, { color: colors.textMuted }]}>
                {line}
              </Text>
            ))}
            {customer.gstin ? (
              <Text style={[typography.caption, { color: colors.textSubtle, marginTop: spacing.xs }]}>
                GSTIN: {customer.gstin}
              </Text>
            ) : null}
            {customer.phone ? (
              <Text style={[typography.caption, { color: colors.textSubtle }]}>
                Phone: {customer.phone}
              </Text>
            ) : null}
          </Card>
        </View>

        <SectionTitle title={`Items (${invoice.items.length})`} />
        <View style={{ paddingHorizontal: spacing.lg }}>
          {invoice.items.map((item, index) => (
            <InvoiceItemCard key={item.id} item={item} index={index} />
          ))}
        </View>

        <SectionTitle title="Totals" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <InvoiceSummary totals={totals} />
        </View>

        <SectionTitle title="Status" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SelectInput
            value={invoice.status}
            options={STATUS_OPTIONS}
            onChange={(value) => {
              void setStatus(invoice.id, value);
              toast.show(`Marked as ${INVOICE_STATUS_LABELS[value]}`, 'success');
            }}
          />
        </View>

        <SectionTitle title="Document" />
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <PrimaryButton
            label={hasPdf ? 'Regenerate PDF' : 'Generate PDF'}
            icon="file-pdf-box"
            onPress={handleGenerate}
            loading={busy === 'pdf'}
            disabled={busy !== null}
            fullWidth
          />

          <SecondaryButton
            label="Download PDF"
            icon="download-outline"
            onPress={handleDownload}
            loading={busy === 'download'}
            disabled={busy !== null}
            fullWidth
            accessibilityHint="Saves a copy to a folder you choose, such as Downloads"
          />

          <View style={[styles.actionRow, { gap: spacing.md }]}>
            <SecondaryButton
              label="Share"
              icon="share-variant-outline"
              onPress={handleShare}
              loading={busy === 'share'}
              disabled={busy !== null}
              style={{ flex: 1 }}
            />
            <SecondaryButton
              label="Print"
              icon="printer-outline"
              onPress={handlePrint}
              loading={busy === 'print'}
              disabled={busy !== null}
              style={{ flex: 1 }}
            />
          </View>

          <View style={[styles.actionRow, { gap: spacing.md }]}>
            <SecondaryButton
              label="Duplicate"
              icon="content-copy"
              onPress={handleDuplicate}
              disabled={busy !== null}
              style={{ flex: 1 }}
            />
            <SecondaryButton
              label="Edit"
              icon="pencil-outline"
              onPress={() => navigation.navigate('CreateInvoice', { invoiceId: invoice.id })}
              disabled={busy !== null}
              style={{ flex: 1 }}
            />
          </View>

          {hasPdf ? (
            <Text style={[typography.caption, { color: colors.textSubtle, textAlign: 'center' }]}>
              A PDF is saved on this device for this invoice.
            </Text>
          ) : null}

          <View style={{ alignItems: 'center', marginTop: spacing.sm }}>
            <TextButton
              label="Delete Invoice"
              icon="trash-can-outline"
              tone="danger"
              onPress={() => setConfirmDelete(true)}
            />
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete invoice"
        message={`Delete ${invoice.invoiceNumber}? The saved PDF will be removed too. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onDismiss={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  actionRow: { flexDirection: 'row' },
});
