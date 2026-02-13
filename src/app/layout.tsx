import type { Metadata } from 'next';
import './globals.css';
import { BlueprintProvider } from '@/context/BlueprintContext';
import Sidebar from '@/components/layout/Sidebar';

export const metadata: Metadata = {
  title: 'Blueprint — Migration Master Plan',
  description:
    'Strategic dashboard for planning the Veeva CRM to Salesforce Life Sciences Cloud migration.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-200 antialiased">
        <BlueprintProvider>
          <Sidebar />

          {/* Main content — offset by sidebar width */}
          <main className="ml-[72px] min-h-screen lg:ml-64">
            <div className="mx-auto max-w-7xl px-6 py-8">{children}</div>
          </main>
        </BlueprintProvider>
      </body>
    </html>
  );
}
