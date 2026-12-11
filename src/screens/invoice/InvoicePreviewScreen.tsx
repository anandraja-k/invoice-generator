import React, { useCallback, useState } from 'react';
import { AppHeader } from '@/components/common/AppHeader';
import { Screen, StickyActionBar } from '@/components/common/Layout';
import { InvoicePreview } from '@/components/invoice/InvoicePreview';
import { EmptyState } from '@/components/common/EmptyState';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { useToast } from '@/components/common/Toast';
import { useInvoiceStore } from '@/store/invoiceStore';
import { useBusinessStore } from '@/store/businessStore';
import { useSettingsStore } from '@/store/settingsStore';
import { ensureInvoicePdf } from '@/services/pdfService';
import { sharePdf } from '@/services/sharingService';
import { printInvoice } from '@/services/printService';
import type { RootStackScreenProps } from '@/types/navigation';

export function InvoicePreviewScreen({ navigation, route }: RootStackScreenProps<'InvoicePreview'>) {
  const toast = useToast();
  const { invoiceId } = route.params;

  const invoice = useInvoiceStore((state) => state.invoices.find((item) => item.id === invoiceId));
  const attachPdf = useInvoiceStore((state) => state.attachPdf);
  const business = useBusinessStore((state) => state.profile);
  const settings = useSettingsStore((state) => state.settings);

  const [busy, setBusy] = useState<string | null>(null);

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

  if (!invoice) {
    return (
      <Screen>
        <AppHeader title="Preview" onBack={() => navigation.goBack()} />
        <EmptyState icon="file-remove-outline" title="Invoice not found" />
      </Screen>
    );
  }

  if (!business) {
    return (
      <Screen>
        <AppHeader title="Preview" onBack={() => navigation.goBack()} />
        <EmptyState
          icon="store-alert-outline"
          title="Business profile needed"
          message="Your business name and address appear at the top of every invoice. Add them to see the preview."
          actionLabel="Set up profile"
          onAction={() => navigation.navigate('BusinessProfile')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader
        title="Preview"
        subtitle={`${invoice.invoiceNumber} · ${settings.templateId} template`}
        onBack={() => navigation.goBack()}
        actions={[
          {
            icon: 'palette-outline',
            label: 'Change template',
            onPress: () => navigation.navigate('Templates'),
          },
        ]}
      />

      <InvoicePreview invoice={invoice} business={business} settings={settings} />

      <StickyActionBar>
        <SecondaryButton
          label="Print"
          icon="printer-outline"
          onPress={handlePrint}
          loading={busy === 'print'}
          disabled={busy !== null}
          style={{ flex: 1 }}
        />
        <PrimaryButton
          label="Share PDF"
          icon="share-variant-outline"
          onPress={handleShare}
          loading={busy === 'share'}
          disabled={busy !== null}
          style={{ flex: 1.3 }}
        />
      </StickyActionBar>
    </Screen>
  );
}
