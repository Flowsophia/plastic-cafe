import type { Metadata } from "next";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Plastic Cafe | 플라스틱 노하우 공유",
  description: "플라스틱 기술 노하우를 서로 나누고 질문하는 따뜻한 카페",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen">
        <header className="border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
            <a href="/" className="text-xl font-bold text-[var(--accent)]">
              Plastic Cafe
            </a>
            <nav className="flex gap-5 text-sm">
              <a href="/posts" className="hover:text-[var(--accent)]">게시판</a>
              <a href="/posts/new" className="hover:text-[var(--accent)]">글쓰기</a>
              <a href="/notifications" className="hover:text-[var(--accent)]">알림</a>
              <a href="/profile" className="hover:text-[var(--accent)]">프로필</a>
              <a href="/login" className="hover:text-[var(--accent)]">로그인</a>
            </nav>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-[var(--border)] mt-16 py-8 text-center text-sm text-[var(--foreground)]/60">
          Plastic Cafe · 플라스틱을 사랑하는 사람들이 모이는 곳
        </footer>
      </body>
    </html>
  );
}
