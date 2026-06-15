import '@/styles/globals.css';
import { AppProvider } from '@/context/AppContext';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata = {
  title: 'Resume Shortlister Platform',
  description: 'Enterprise B2B AI-Powered Hiring Platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body suppressHydrationWarning>
        <AppProvider>{children}</AppProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
