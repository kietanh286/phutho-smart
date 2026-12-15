import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import './globals.css';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
});

export const metadata: Metadata = {
  title: 'PHÚ THỌ SMART - Trung tâm Thông tin Điều hành KTXH 2026',
  description:
    'Hệ thống theo dõi, đánh giá thực hiện 30 chỉ tiêu phát triển Kinh tế - Xã hội năm 2026 - UBND Phường Phú Thọ',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-100 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
