import { AppShell } from '@/components/AppShell';
import { ThemeProvider } from '@/components/ui/ThemeProvider';

export default function HomePage() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}
