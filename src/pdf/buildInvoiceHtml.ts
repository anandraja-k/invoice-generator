/** Template dispatcher: turns an invoice plus its context into printable HTML. */

import type { TemplateId } from '@/types/models';
import type { InvoiceRenderContext } from '@/pdf/types';
import { renderClassic } from '@/pdf/templates/classic';
import { renderModern } from '@/pdf/templates/modern';
import { renderCompact } from '@/pdf/templates/compact';

const RENDERERS: Record<TemplateId, (ctx: InvoiceRenderContext) => string> = {
  classic: renderClassic,
  modern: renderModern,
  compact: renderCompact,
};

export const TEMPLATE_OPTIONS: { id: TemplateId; name: string; description: string }[] = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'Traditional ruled layout that mirrors the printed bill book.',
  },
  {
    id: 'modern',
    name: 'Modern',
    description: 'Navy header band with striped rows and a boxed totals panel.',
  },
  {
    id: 'compact',
    name: 'Compact',
    description: 'Dense layout that fits many more hire lines on each sheet.',
  },
];

export function buildInvoiceHtml(ctx: InvoiceRenderContext): string {
  // The current setting wins, so choosing a template in Settings changes the next PDF
  // of *any* invoice -- which is what "applies to new PDFs you generate" promises.
  // `invoice.templateId` only records which template an invoice was last printed with.
  const templateId = ctx.settings.templateId ?? ctx.invoice.templateId ?? 'classic';
  const render = RENDERERS[templateId] ?? renderClassic;
  return render(ctx);
}
