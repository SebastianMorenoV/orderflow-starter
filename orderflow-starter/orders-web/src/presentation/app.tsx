import { Toaster } from 'sonner';
import { AppShell } from './layouts/app-shell';
import { OrdersDashboardPage } from './pages/orders-dashboard-page';

export function App() {
  return (
    <>
      <AppShell>
        <OrdersDashboardPage />
      </AppShell>
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: '!rounded-[3px] !border-ink !bg-ink !text-paper !font-sans',
            description: '!text-paper/70 !font-mono !text-[12px]',
            actionButton: '!bg-paper !text-ink !rounded-[2px]',
          },
        }}
      />
    </>
  );
}
