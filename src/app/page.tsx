export default function Home() {
  return (
    <div className="space-y-10">
      <section className="text-center py-12">
        <h1 className="text-4xl font-bold text-[var(--foreground)] mb-4">
          Plastic Cafe
        </h1>
        <p className="text-lg text-[var(--foreground)]/70 max-w-xl mx-auto">
          플라스틱 기술 노하우를 서로 나누고,<br />
          좋은 이야기를 주고받는 따뜻한 공간입니다.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">최근 이야기</h2>
        <div className="grid gap-4">
          {/* 나중에 실제 데이터로 교체 */}
          <div className="card p-5">
            <div className="text-sm text-[var(--accent)] mb-1">질문&답변</div>
            <h3 className="font-medium text-lg">사출 시 웰드라인 줄이는 방법 있을까요?</h3>
            <p className="text-sm text-[var(--foreground)]/60 mt-2">조회 128 · 댓글 7</p>
          </div>
          <div className="card p-5">
            <div className="text-sm text-[var(--accent)] mb-1">노하우·팁</div>
            <h3 className="font-medium text-lg">재생 PP 사용할 때 주의할 점</h3>
            <p className="text-sm text-[var(--foreground)]/60 mt-2">조회 89 · 댓글 4</p>
          </div>
        </div>
      </section>
    </div>
  );
}
