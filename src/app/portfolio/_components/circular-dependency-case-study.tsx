"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageModal } from "@/components/devlog/image-modal";

const graphUrl =
  "https://nullisdefined.s3.ap-northeast-2.amazonaws.com//images/0ad7eeaf0a6359abc8616a4b5e709c29.png";
const graphLabel = "순환 의존성 제거 전후의 NestJS 모듈 의존 관계";

const results = [
  ["운영 코드의 forwardRef()", "19개", "0개"],
  ["NestJS 모듈 간 순환", "12개", "0개"],
  ["모듈 간 imports 연결", "47개", "33개"],
  ["빌드된 JS 파일 간 순환 (Madge)", "8개", "0개"],
  ["단위 테스트", "74건 통과", "74건 통과"],
  ["AppModule 통합 테스트", "4건 통과", "4건 통과"],
];

export default function CircularDependencyCaseStudy() {
  const [isGraphOpen, setIsGraphOpen] = useState(false);

  return (
    <article className="space-y-6 text-sm leading-relaxed break-words text-foreground [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-zinc-100 [&_:not(pre)>code]:ring-1 [&_:not(pre)>code]:ring-inset [&_:not(pre)>code]:ring-zinc-300 dark:[&_:not(pre)>code]:bg-muted/50 dark:[&_:not(pre)>code]:ring-0 [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_code]:text-[0.9em] [&_code]:[overflow-wrap:anywhere] [&>section+section]:border-t [&>section+section]:border-border/60 [&>section+section]:pt-6">
      <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-4">
        <p className="font-semibold text-muted-foreground">핵심 개선</p>
        <p className="text-[15px] font-medium leading-relaxed">
          19개 모듈의 의존 관계를 점검해 사용하지 않는 참조를 제거하고,
          좋아요 알림에 필요한 <code>Post</code> 레포지토리를 <code>LikesModule</code>에
          직접 등록했습니다. 이 과정에서 모듈 간 순환 12개와 운영 코드의{" "}
          <code>forwardRef()</code> 19개를 모두 제거했습니다.
        </p>
        <p className="text-[15px] font-medium leading-relaxed">
          실제 PostgreSQL에 연결하는 통합 테스트로 단계마다 앱 초기화와 주요
          기능을 검증하고, PR마다 순환 import를 검사하도록 했습니다.
        </p>
      </div>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">배경</h4>
        <p>
          기능을 추가하면서 모듈끼리 서로 참조해 초기화 오류가 발생할 때마다{" "}
          <code>forwardRef()</code>로 참조 해석을 미뤘습니다. 앱은 정상적으로
          실행됐지만, 모듈 간 순환은 직접 순환 6개와 간접 순환 6개로 늘어났습니다.
        </p>
        <p>
          특히 <code>PostsModule</code>과 <code>UsersModule</code>이 여러 순환
          경로에 걸쳐 있었습니다. <code>forwardRef()</code>는 모듈의{" "}
          <code>imports</code>에서 16번, 생성자 주입에서 3번 사용했습니다.
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">문제와 고민</h4>
        <h5 className="text-[15px] font-semibold">
          사용하지 않던 참조가 새 기능의 의존 경로가 되었음
        </h5>
        <p>
          원래 <code>LikesModule</code>은 <code>PostsModule</code>을 import만
          해두고 실제로는 쓰지 않던 상태였습니다. 그런데 좋아요 알림 기능을
          붙이면서 이 경로를 통해 게시글 작성자를 조회하게 됐고, 뒤늦게 참조를
          끊으려니 알림 기능에 필요한 Repository 주입이 깨지는 상황이 벌어졌습니다.
        </p>
        <p>
          다른 모듈에도 비슷한 케이스가 존재하는지 확인하기 위해 순환 경로에
          포함된 모듈 간 참조 14개를 따라가며 실제 호출 지점을 확인했습니다.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>단순 import (7개):</strong> 모듈만 가져왔을 뿐 실제 사용처가
            없었습니다. 예를 들어 <code>Users</code>와 <code>Comments</code>는
            필요한 Repository를 이미 자체 등록해서 쓰고 있었습니다.
          </li>
          <li>
            <strong>미사용 생성자 주입 (5개):</strong> 생성자로 주입받아 놓고
            코드에서 쓰지 않는 경우였습니다. <code>PostsService</code>에 주입된{" "}
            <code>CommentsService</code>, <code>ChallengeService</code>,{" "}
            <code>UsersService</code>가 여기에 해당했습니다.
          </li>
          <li>
            <strong>실제 사용 (2개):</strong> <code>Posts</code>가{" "}
            <code>Likes</code>에서 좋아요 수를 조회하는 경로와,{" "}
            <code>Likes</code>가 <code>Posts</code>의 Repository로 알림 대상
            작성자를 조회하는 경로뿐이었습니다.
          </li>
        </ul>
        <h5 className="text-[15px] font-semibold">
          단위 테스트만으로는 모듈 연결 오류를 잡기 어려움
        </h5>
        <p>
          기존 단위 테스트 74건은 서비스와 Repository를 모두 모킹(Mocking)하는
          구조였습니다. 이 때문에 모듈의 <code>imports</code>나{" "}
          <code>exports</code>를 잘못 건드려 앱 초기화 시점에 의존성 주입이
          실패하더라도 단위 테스트는 그대로 통과해 버리는 한계가 있었습니다.
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">해결</h4>
        <h5 className="text-[15px] font-semibold">
          <code>AppModule</code> 전체를 초기화하는 통합 테스트 작성
        </h5>
        <p>
          리팩터링에 들어가기 전, <code>AppModule</code>을 통째로 불러와{" "}
          <code>app.init()</code>까지 실행하는 통합 테스트를 먼저 작성했습니다.
          DB 접속 설정만 테스트 환경으로 교체해 실제 PostgreSQL과 TypeORM
          Repository를 붙였고, 헬스 체크·로그인·좋아요 알림·챌린지 채팅방
          동기화 등 주요 흐름을 HTTP 요청으로 검증했습니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          좋아요 알림용 <code>Post</code> 레포지토리 직접 등록
        </h5>
        <p>
          좋아요 알림에서 필요한 정보는 게시글 작성자 하나뿐이었습니다. 별도
          조회 전용 모듈을 분리하거나 이벤트 기반으로 푸는 방법도 고민했지만,
          단순 조회 한 번을 위해 구조를 과하게 키우기보다는{" "}
          <code>LikesModule</code>에 <code>Post</code> 레포지토리를 직접
          등록하는 편이 낫다고 판단했습니다.
        </p>
        <pre className="overflow-x-auto rounded-lg border border-border/60 bg-zinc-100 p-4 dark:bg-muted/50">
          <code>{`// likes.module.ts
- TypeOrmModule.forFeature([Like, User]),
- forwardRef(() => PostsModule),
+ TypeOrmModule.forFeature([Like, User, Post]),`}</code>
        </pre>
        <p>
          변경 후 다른 사람 게시글에 좋아요를 누르면 알림이 생성되고, 본인
          게시글에는 생성되지 않는 동작을 확인했습니다. 덕분에{" "}
          <code>PostsModule</code>은 <code>LikesModule</code>을 일반 import로
          유지하면서 좋아요 수 조회 기능을 그대로 쓸 수 있었습니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          영향 범위에 따라 5단계로 나눠 검증 적용
        </h5>
        <p>
          한 번에 수정하지 않고 영향도가 적은 미사용 참조부터 정리했으며,
          서비스 전반에 걸친 인증 모듈은 마지막에 손댔습니다. 매 단계마다 빌드,
          단위 테스트, 통합 테스트를 모두 통과한 뒤에야 다음 단계로 넘어갔습니다.
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>미사용 모듈 import를 제거해 순환을 12개에서 2개로 축소</li>
          <li>미사용 생성자 주입과 관련 import, 테스트용 mock 정리</li>
          <li>
            단방향으로 정리된 <code>Challenge → Chat</code> 참조를 일반 import로 전환
          </li>
          <li>
            <code>LikesModule</code>에 <code>Post</code> Repository를 직접
            등록해 <code>PostsModule</code>과의 순환 해소
          </li>
          <li>
            <code>AuthModule</code>과 <code>UsersModule</code>이 서로를
            불필요하게 가져오던 <code>imports</code> 항목 제거
          </li>
        </ol>
        <h5 className="text-[15px] font-semibold">PR마다 순환 import 검사</h5>
        <p>
          GitHub Actions에서 PR이 올라올 때마다 빌드 후 Madge로{" "}
          <code>dist/</code> 내 JS 파일 간 순환 참조를 검사하도록 파이프라인을
          추가했습니다. 리팩터링 전 코드에서는 순환 8개가 잡히며 실패했지만,
          작업 후에는 통과하는 것을 확인했습니다.
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">결과</h4>
        <div className="overflow-x-auto rounded-lg border border-border/60">
          <table className="w-full text-left text-[13px] leading-relaxed [&_th]:p-3 [&_td]:whitespace-nowrap [&_td]:p-3">
            <caption className="p-3 text-left font-medium">모듈 의존 관계와 테스트 결과 비교</caption>
            <thead className="bg-muted/30 text-muted-foreground">
              <tr>
                <th scope="col">항목</th>
                <th scope="col">변경 전</th>
                <th scope="col">변경 후</th>
              </tr>
            </thead>
            <tbody>
              {results.map(([label, before, after]) => (
                <tr key={label} className="border-t border-border">
                  <th scope="row" className="font-normal">{label}</th>
                  <td>{before}</td>
                  <td className="font-semibold">{after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <figure className="space-y-3">
          <button
            type="button"
            onClick={() => setIsGraphOpen(true)}
            aria-label={`${graphLabel} 이미지 확대`}
            className="block w-full cursor-zoom-in overflow-hidden rounded-lg border border-border/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--project-accent)]"
          >
            <Image
              src={graphUrl}
              alt={graphLabel}
              width={1774}
              height={887}
              sizes="(max-width: 768px) 100vw, 1100px"
              className="w-full h-auto"
            />
          </button>
          <figcaption className="text-xs text-muted-foreground">
            {graphLabel}
          </figcaption>
        </figure>
      </section>
      {isGraphOpen && (
        <ImageModal
          src={graphUrl}
          alt={graphLabel}
          isOpen={isGraphOpen}
          onClose={() => setIsGraphOpen(false)}
        />
      )}
    </article>
  );
}
