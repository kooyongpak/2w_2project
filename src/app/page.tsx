'use client';

import { useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, MessageCircle, Users, Zap, Heart, Shield } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';

const features = [
  {
    icon: <MessageCircle className="w-6 h-6" />,
    title: '실시간 채팅',
    description: '텍스트와 이모티콘으로 실시간 대화를 나눠보세요.',
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: '다중 채팅방',
    description: '여러 채팅방을 만들고 친구들과 함께 대화하세요.',
  },
  {
    icon: <Heart className="w-6 h-6" />,
    title: '메시지 반응',
    description: '좋아요와 답장으로 메시지에 반응해보세요.',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: '빠른 응답',
    description: '최적화된 성능으로 지연 없이 소통하세요.',
  },
  {
    icon: <Shield className="w-6 h-6" />,
    title: '안전한 인증',
    description: 'JWT 기반 보안 인증으로 안전하게 이용하세요.',
  },
];

export default function Home() {
  const { user, isAuthenticated, isLoading, refresh } = useCurrentUser();
  const router = useRouter();

  const handleSignOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    await refresh();
    router.replace('/');
  }, [refresh, router]);

  const authActions = useMemo(() => {
    if (isLoading) {
      return <span className="text-sm text-slate-300">로딩 중...</span>;
    }

    if (isAuthenticated && user) {
      return (
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-200 hidden sm:inline">
            {user.email || '사용자'}님 환영합니다
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/chat-rooms"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              채팅 시작
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1 rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-200 transition hover:border-slate-400 hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">로그아웃</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-3">
        <Link
          href="/login"
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-400 hover:bg-slate-800"
        >
          로그인
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          회원가입
        </Link>
      </div>
    );
  }, [handleSignOut, isAuthenticated, isLoading, user]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white">
      {/* Navigation */}
      <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-blue-500" />
            <span className="text-lg font-bold">실시간 채팅</span>
          </div>
          {authActions}
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6">
        {/* Hero Section */}
        <section className="flex flex-col items-center justify-center py-20 text-center">
          <div className="mb-6 inline-flex rounded-full bg-blue-500/10 px-4 py-1.5 text-sm font-medium text-blue-400">
            실시간 소통의 새로운 방법
          </div>
          <h1 className="mb-6 text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
            더 빠르고 간편한
            <br />
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              실시간 채팅 서비스
            </span>
          </h1>
          <p className="mb-10 max-w-2xl text-lg text-slate-300">
            친구들과 실시간으로 대화하고, 이모티콘으로 반응하며, 답장으로 소통하세요.
            <br />
            빠르고 안전한 채팅 경험을 제공합니다.
          </p>

          {!isAuthenticated && (
            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                href="/signup"
                className="rounded-lg bg-blue-600 px-8 py-3 text-base font-medium text-white transition hover:bg-blue-700"
              >
                무료로 시작하기
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-slate-600 px-8 py-3 text-base font-medium text-slate-200 transition hover:border-slate-400 hover:bg-slate-800"
              >
                로그인
              </Link>
            </div>
          )}

          {isAuthenticated && (
            <Link
              href="/chat-rooms"
              className="rounded-lg bg-blue-600 px-8 py-3 text-base font-medium text-white transition hover:bg-blue-700"
            >
              채팅방 입장하기
            </Link>
          )}
        </section>

        {/* Features Section */}
        <section className="py-20">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold">주요 기능</h2>
            <p className="text-lg text-slate-300">
              실시간 채팅에 필요한 모든 기능을 제공합니다
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-700 bg-slate-900/60 p-6 transition hover:border-slate-600 hover:bg-slate-900/80"
              >
                <div className="mb-4 inline-flex rounded-lg bg-blue-500/10 p-3 text-blue-400">
                  {feature.icon}
                </div>
                <h3 className="mb-2 text-xl font-semibold">{feature.title}</h3>
                <p className="text-sm text-slate-300">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold">사용 방법</h2>
            <p className="text-lg text-slate-300">간단한 3단계로 시작하세요</p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <div className="text-center">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-xl font-bold text-blue-400">
                1
              </div>
              <h3 className="mb-2 text-lg font-semibold">회원가입</h3>
              <p className="text-sm text-slate-300">
                이메일과 닉네임으로 간편하게 가입하세요
              </p>
            </div>

            <div className="text-center">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-xl font-bold text-blue-400">
                2
              </div>
              <h3 className="mb-2 text-lg font-semibold">채팅방 생성</h3>
              <p className="text-sm text-slate-300">
                새로운 채팅방을 만들거나 기존 채팅방에 참여하세요
              </p>
            </div>

            <div className="text-center">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-xl font-bold text-blue-400">
                3
              </div>
              <h3 className="mb-2 text-lg font-semibold">대화 시작</h3>
              <p className="text-sm text-slate-300">
                친구들과 실시간으로 메시지를 주고받으세요
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        {!isAuthenticated && (
          <section className="py-20">
            <div className="rounded-2xl border border-slate-700 bg-gradient-to-r from-blue-900/20 to-purple-900/20 p-12 text-center">
              <h2 className="mb-4 text-3xl font-bold">지금 바로 시작하세요</h2>
              <p className="mb-8 text-lg text-slate-300">
                무료로 가입하고 친구들과 실시간으로 소통해보세요
              </p>
              <Link
                href="/signup"
                className="inline-block rounded-lg bg-blue-600 px-8 py-3 text-base font-medium text-white transition hover:bg-blue-700"
              >
                무료 회원가입
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="mx-auto max-w-6xl px-6 text-center text-sm text-slate-400">
          <p>© 2025 실시간 채팅. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
