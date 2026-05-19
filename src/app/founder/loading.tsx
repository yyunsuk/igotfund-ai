import { LoadingShell } from '@/components/shell/loading-shell';

export default function FounderLoading() {
  return <LoadingShell workspace="founder" breadcrumbs={['founder', '불러오는 중']} />;
}
