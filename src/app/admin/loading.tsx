import { LoadingShell } from '@/components/shell/loading-shell';

export default function AdminLoading() {
  return <LoadingShell workspace="gp" breadcrumbs={['admin', '불러오는 중']} />;
}
