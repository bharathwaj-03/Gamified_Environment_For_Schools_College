import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { ToastContainer } from '@/components/ui/Toast';
const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'LearnForge - AI Learning Platform',
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning is required on <html> when using a theme provider
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider>
          {children}
          <ToastContainer />
        </ThemeProvider>
      </body>
    </html>
  );
}