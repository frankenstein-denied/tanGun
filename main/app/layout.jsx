import './globals.css';

export const metadata = {
  title: 'tanGun',
  manifest: '/manifest.webmanifest',
};

export const viewport = { themeColor: '#10130f' };

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}

