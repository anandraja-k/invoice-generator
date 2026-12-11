import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppHeader } from '@/components/common/AppHeader';
import { StepIndicator } from '@/components/common/StepIndicator';
import { Screen, StickyActionBar } from '@/components/common/Layout';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LoadingView } from '@/components/common/LoadingView';
import { InvoicePreview } from '@/components/invoice/InvoicePreview';
import { StepCustomer } from '@/screens/invoice/steps/StepCustomer';
import { StepDetails } from '@/screens/invoice/steps/StepDetails';
import { StepItems } from '@/screens/invoice/steps/StepItems';
import { StepGst } from '@/screens/invoice/steps/StepGst';
import { useToast } from '@/components/common/Toast';
import { useTheme } from '@/theme/ThemeProvider';
import { EMPTY_TOTALS, useInvoiceDraftStore } from '@/store/invoiceDraftStore';
import { useInvoiceStore } from '@/store/invoiceStore';
import { useBusinessStore } from '@/store/businessStore';
import { useSettingsStore } from '@/store/settingsStore';
import { createEmptyInvoice, duplicateInvoice } from '@/models/factories';
import { invoiceDetailsSchema } from '@/models/schemas';
import { isInvoiceNumberAvailable } from '@/services/invoiceNumberService';
import {
  calculateInvoiceTotals,
  suggestGstType,
} from '@/services/invoiceCalculationService';
import { generateInvoicePdf } from '@/services/pdfService';
import type { Customer, Invoice } from '@/types/models';
import type { RootStackScreenProps } from '@/types/navigation';

const STEPS = ['Customer', 'Details', 'Items', 'GST', 'Preview'];

export function CreateInvoiceScreen({ navigation, route }: RootStackScreenProps<'CreateInvoice'>) {
  const { spacing } = useTheme();
  const toast = useToast();

  const draft = useInvoiceDraftStore((state) => state.draft);
  const step = useInvoiceDraftStore((state) => state.step);
  const dirty = useInvoiceDraftStore((state) => state.dirty);
  const start = useInvoiceDraftStore((state) => state.start);
  const clear = useInvoiceDraftStore((state) => state.clear);
  const patch = useInvoiceDraftStore((state) => state.patch);
  const setStep = useInvoiceDraftStore((state) => state.setStep);
  const removeItem = useInvoiceDraftStore((state) => state.removeItem);
  const beginEditItem = useInvoiceDraftStore((state) => state.beginEditItem);

  const invoices = useInvoiceStore((state) => state.invoices);
  const saveInvoice = useInvoiceStore((state) => state.saveInvoice);
  const attachPdf = useInvoiceStore((state) => state.attachPdf);
  const nextInvoiceNumber = useInvoiceStore((state) => state.nextInvoiceNumber);

  const business = useBusinessStore((state) => state.profile);
  const settings = useSettingsStore((state) => state.settings);

  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const editingId = route.params?.invoiceId;
  const duplicateOf = route.params?.duplicateOf;

  // Build the draft once per entry into the screen.
  useEffect(() => {
    const existing = editingId ? invoices.find((invoice) => invoice.id === editingId) : undefined;
    if (existing) {
      start(existing);
      return;
    }

    const source = duplicateOf ? invoices.find((invoice) => invoice.id === duplicateOf) : undefined;
    if (source) {
      start(duplicateInvoice(source, nextInvoiceNumber()));
      return;
    }

    start(
      createEmptyInvoice({
        invoiceNumber: nextInvoiceNumber(),
        // A placeholder customer until step 1 picks a real one.
        customer: { id: '', name: '', address: '' },
        settings,
      }),
    );
    // Only re-run when the screen is entered with different params.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingId, duplicateOf]);

  // Derived straight from the draft so the dependency list says exactly what the
  // figures depend on, and every screen below shows the engine's current answer.
  const totals = useMemo(
    () =>
      draft
        ? calculateInvoiceTotals(draft.items, {
            gstRate: draft.gstRate,
            gstType: draft.gstType,
            roundOffEnabled: settings.roundOffEnabled,
          })
        : EMPTY_TOTALS,
    [draft, settings.roundOffEnabled],
  );

  const attemptExit = useCallback(() => {
    if (dirty) {
      setConfirmDiscard(true);
      return true;
    }
    clear();
    navigation.goBack();
    return true;
  }, [clear, dirty, navigation]);

  // Android hardware back should behave like the header's back arrow.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (step > 0) {
          setStep(step - 1);
          return true;
        }
        return attemptExit();
      });
      return () => subscription.remove();
    }, [attemptExit, setStep, step]),
  );

  const selectCustomer = useCallback(
    (customer: Customer) => {
      const gstType = suggestGstType(
        business?.gstin,
        customer.gstin,
        business?.state,
        customer.placeOfSupply,
      );

      patch({
        customerId: customer.id,
        customerSnapshot: { ...customer },
        placeOfSupply: customer.placeOfSupply ?? settings.defaultPlaceOfSupply,
        gstType,
      });
      setStep(1);
    },
    [
      business?.gstin,
      business?.state,
      patch,
      setStep,
      settings.defaultPlaceOfSupply,
    ],
  );

  /** Gate each step so the user cannot advance past a problem. */
  const validateStep = useCallback(
    (target: number): boolean => {
      if (!draft) return false;

      if (target > 0 && !draft.customerId) {
        toast.show('Choose a customer first', 'error');
        return false;
      }

      if (target > 1) {
        const result = invoiceDetailsSchema.safeParse({
          invoiceNumber: draft.invoiceNumber,
          invoiceDate: draft.invoiceDate,
          dueDate: draft.dueDate ?? '',
          placeOfSupply: draft.placeOfSupply ?? '',
          notes: draft.notes ?? '',
        });

        const nextErrors: Partial<Record<string, string>> = {};
        if (!result.success) {
          for (const issue of result.error.issues) {
            const key = String(issue.path[0] ?? '');
            if (key && !nextErrors[key]) nextErrors[key] = issue.message;
          }
        }
        if (!isInvoiceNumberAvailable(draft.invoiceNumber, invoices, draft.id)) {
          nextErrors.invoiceNumber = 'Another invoice already uses this number';
        }
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return false;
      }

      if (target > 2 && draft.items.length === 0) {
        toast.show('Add at least one item', 'error');
        return false;
      }

      return true;
    },
    [draft, invoices, toast],
  );

  const goNext = useCallback(() => {
    const target = step + 1;
    if (!validateStep(target)) return;
    setStep(Math.min(STEPS.length - 1, target));
  }, [setStep, step, validateStep]);

  const goBack = useCallback(() => {
    if (step === 0) {
      attemptExit();
      return;
    }
    setStep(step - 1);
  }, [attemptExit, setStep, step]);

  const persist = useCallback(async (): Promise<Invoice | null> => {
    if (!draft) return null;
    try {
      return await saveInvoice(draft);
    } catch (error) {
      toast.showError(error, 'The invoice could not be saved.');
      return null;
    }
  }, [draft, saveInvoice, toast]);

  const saveDraft = useCallback(async () => {
    if (!validateStep(2)) return;
    setBusy(true);
    const saved = await persist();
    setBusy(false);
    if (!saved) return;
    toast.show('Saved', 'success');
    clear();
    navigation.goBack();
  }, [clear, navigation, persist, toast, validateStep]);

  const generatePdf = useCallback(async () => {
    if (!validateStep(3)) return;
    if (!business) {
      toast.show('Add your business profile before generating a PDF', 'error');
      navigation.navigate('BusinessProfile');
      return;
    }

    setBusy(true);
    try {
      const saved = await persist();
      if (!saved) return;

      const pdf = await generateInvoicePdf(saved, business, settings);
      await attachPdf(saved.id, pdf.uri);

      clear();
      navigation.replace('InvoiceDetail', { invoiceId: saved.id });
      toast.show(`PDF ready: ${pdf.fileName}`, 'success');
    } catch (error) {
      toast.showError(error, 'The PDF could not be created.');
    } finally {
      setBusy(false);
    }
  }, [attachPdf, business, clear, navigation, persist, settings, toast, validateStep]);

  if (!draft) return <LoadingView message="Preparing invoice" />;

  const isLastStep = step === STEPS.length - 1;

  return (
    <Screen>
      <AppHeader
        title={editingId ? 'Edit Invoice' : 'New Invoice'}
        subtitle={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`}
        onBack={goBack}
      />
      <StepIndicator steps={STEPS} current={step} />

      <View style={{ flex: 1 }}>
        {step === 0 ? (
          <StepCustomer
            selectedId={draft.customerId}
            onSelect={selectCustomer}
            onCreateNew={() => navigation.navigate('CustomerForm')}
          />
        ) : null}

        {step === 1 ? <StepDetails draft={draft} errors={errors} onPatch={patch} /> : null}

        {step === 2 ? (
          <StepItems
            draft={draft}
            totals={totals}
            onAddItem={() => {
              beginEditItem(null);
              navigation.navigate('InvoiceItemEditor');
            }}
            onEditItem={(itemId) => {
              beginEditItem(itemId);
              navigation.navigate('InvoiceItemEditor');
            }}
            onDeleteItem={removeItem}
          />
        ) : null}

        {step === 3 ? (
          <StepGst draft={draft} totals={totals} business={business} onPatch={patch} />
        ) : null}

        {step === 4 && business ? (
          <InvoicePreview invoice={draft} business={business} settings={settings} />
        ) : null}

        {step === 4 && !business ? (
          <View style={{ flex: 1, padding: spacing.lg }}>
            <SecondaryButton
              label="Set up business profile"
              icon="store-outline"
              onPress={() => navigation.navigate('BusinessProfile')}
              fullWidth
            />
          </View>
        ) : null}
      </View>

      <StickyActionBar>
        {isLastStep ? (
          <>
            <SecondaryButton
              // Saving an already-issued invoice is not "saving a draft", and
              // the invoice keeps whatever status it already had.
              label={editingId ? 'Save' : 'Save Draft'}
              icon="content-save-outline"
              onPress={saveDraft}
              disabled={busy}
              style={{ flex: 1 }}
            />
            <PrimaryButton
              label="Generate PDF"
              icon="file-pdf-box"
              onPress={generatePdf}
              loading={busy}
              style={{ flex: 1.3 }}
            />
          </>
        ) : (
          <>
            <SecondaryButton label="Back" onPress={goBack} disabled={busy} style={{ flex: 1 }} />
            <PrimaryButton label="Next" icon="arrow-right" onPress={goNext} disabled={busy} style={{ flex: 1.6 }} />
          </>
        )}
      </StickyActionBar>

      <ConfirmDialog
        visible={confirmDiscard}
        title="Discard invoice?"
        message="This invoice has unsaved changes. Leaving now will lose them."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onConfirm={() => {
          setConfirmDiscard(false);
          clear();
          navigation.goBack();
        }}
        onDismiss={() => setConfirmDiscard(false)}
      />
    </Screen>
  );
}
