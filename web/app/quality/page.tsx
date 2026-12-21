import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { Placeholder } from '@/components/Placeholder';

export const metadata: Metadata = { title: 'Quality' };

export default function Quality() {
  return (
    <div className="space-y-6">
      <PageHeader title="Quality" description="How fresh and complete the data is." />
      <Placeholder>Data quality for each source will go here.</Placeholder>
    </div>
  );
}
