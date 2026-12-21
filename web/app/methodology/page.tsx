import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { Placeholder } from '@/components/Placeholder';

export const metadata: Metadata = { title: 'Methodology' };

export default function Methodology() {
  return (
    <div className="space-y-6">
      <PageHeader title="Methodology" description="How the data is collected and analysed." />
      <Placeholder>The explanation will go here.</Placeholder>
    </div>
  );
}
