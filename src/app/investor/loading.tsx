import { LoadingShell } from '@/components/shell/loading-shell';

export default function InvestorLoading() {
  return <LoadingShell workspace="lp" breadcrumbs={['investor', '불러오는 중']} />;
}
