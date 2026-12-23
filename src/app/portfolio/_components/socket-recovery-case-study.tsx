import CaseStudyTable from "./case-study-table";

export default function SocketRecoveryCaseStudy() {
  return (
    <article className="space-y-6 text-sm leading-relaxed break-words text-foreground [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-zinc-100 [&_:not(pre)>code]:ring-1 [&_:not(pre)>code]:ring-inset [&_:not(pre)>code]:ring-zinc-300 dark:[&_:not(pre)>code]:bg-muted/50 dark:[&_:not(pre)>code]:ring-0 [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_code]:text-[0.9em] [&_code]:[overflow-wrap:anywhere] [&>section+section]:border-t [&>section+section]:border-border/60 [&>section+section]:pt-6">
      <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-4">
        <p className="font-semibold text-muted-foreground">핵심 개선</p>
        <p className="text-[15px] font-medium leading-relaxed">
          iOS 채팅 앱에서 네트워크 오류로 WebSocket 연결이 끊기면 자동으로
          재접속하도록 구현했습니다. 연결에 연속으로 실패하면 지수 백오프를
          적용해 재시도 간격을 최대 10초까지 늘렸습니다.
        </p>
        <p className="text-[15px] font-medium leading-relaxed">
          서버는 새 소켓이 연결되면 JWT를 검증하고 사용자가 참여 중인
          채팅방에 소켓을 등록합니다. 덕분에 클라이언트는 채팅방마다 입장
          요청을 다시 보내지 않고도 새 메시지를 실시간으로 받을 수 있습니다.
        </p>
      </div>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">배경</h4>
        <p>
          iOS 앱에서 채팅방에 처음 들어가면 REST API로 최근 메시지 15개를
          불러옵니다. 이후에는 Socket.IO를 통해 새 메시지를 실시간으로 받아
          화면에 표시합니다.
        </p>
        <p>
          사용자가 메시지를 보내면 서버는 PostgreSQL에 메시지를 저장한 뒤
          해당 채팅방에 연결된 다른 참여자에게 <code>newMessage</code> 이벤트를
          전송합니다.
        </p>
        <CaseStudyTable
          caption="채팅 메시지 조회와 전달에 사용하는 기술"
          headers={["구성 요소", "역할"]}
          rows={[
            ["REST API", "저장된 채팅 내역 조회"],
            ["Socket.IO", "새 메시지 실시간 전달"],
            ["PostgreSQL", "채팅 메시지 영구 저장"],
          ]}
        />
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">문제와 고민</h4>
        <h5 className="text-[15px] font-semibold">
          네트워크가 바뀌면 실시간 메시지 수신이 멈출 수 있었다
        </h5>
        <p>
          Wi-Fi에서 셀룰러 네트워크로 전환하거나 일시적인 통신 장애가 발생하면
          WebSocket 연결이 끊길 수 있습니다. 이때 서버에는 새 메시지가 계속
          저장되지만, 연결이 끊긴 기기에는 이벤트가 전달되지 않습니다.
        </p>
        <p>
          네트워크가 복구되기 전에 짧고 일정한 간격으로 재접속을 시도하면
          실패할 요청이 반복됩니다. 일시적인 오류에는 빠르게 대응하되 장애가
          길어질수록 요청 빈도를 낮출 방법이 필요했습니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          새 소켓에는 기존 채팅방 참여 상태가 이어지지 않았다
        </h5>
        <p>
          Socket.IO는 소켓별로 채팅방 참여 상태를 관리합니다. 연결이 종료되면
          기존 소켓은 채팅방에서 제거됩니다. 같은 사용자가 다시 연결해도
          새 소켓을 채팅방에 등록해야 그 방의 이벤트를 받을 수 있었습니다.
        </p>
        <p>
          클라이언트가 채팅방 목록을 보관하고 재접속할 때마다 방별로 입장
          요청을 보내는 방법도 검토했습니다. 서버에 이미 사용자의 참여 정보가
          있어 인증 후 서버가 직접 채팅방 목록을 조회하는 방식을 선택했습니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          재접속만으로는 놓친 메시지를 복구할 수 없었다
        </h5>
        <p>
          Socket.IO는 기본 설정에서 연결이 끊긴 동안 놓친 서버
          이벤트를 자동으로 다시 보내지 않습니다. 채팅방에 재입장해도 대화
          중간에 공백이 생길 수 있어 복구 대상을 세 가지로 나눴습니다.
        </p>
        <CaseStudyTable
          caption="복구 대상별 처리 방법"
          headers={["복구 대상", "필요한 처리"]}
          rows={[
            ["네트워크 연결", "WebSocket 재접속"],
            ["채팅방 참여 상태", "새 소켓을 기존 채팅방에 등록"],
            ["누락된 메시지", "REST API로 단절 중 저장된 메시지 조회"],
          ]}
        />
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">해결</h4>
        <h5 className="text-[15px] font-semibold">
          지수 백오프를 적용한 WebSocket 자동 재접속
        </h5>
        <p>
          iOS의 <code>ChatWebSocket</code>에서 메시지 수신 오류가 발생하거나
          연결이 예기치 않게 종료되면 재접속을 예약하도록 했습니다. 재접속에
          실패할 때마다 대기 시간을 두 배로 늘리되 최대 10초로 제한했습니다.
        </p>
        <CaseStudyTable
          caption="연속 실패 시 재접속 대기 시간"
          headers={["재접속 시도", "대기 시간"]}
          rows={[
            ["1회", "2초"],
            ["2회", "4초"],
            ["3회", "8초"],
            ["4회부터", "10초"],
          ]}
        />
        <p>
          사용자가 직접 연결을 종료하면 재접속을 예약하지 않습니다. 이미
          예약된 작업이 있더라도 실행 직전에 종료 상태를 다시 확인해 사용자가
          끊은 연결이 다시 열리지 않도록 했습니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          JWT 인증 후 기존 채팅방에 자동 재입장
        </h5>
        <p>
          서버는 새 소켓이 연결될 때마다 JWT를 검증합니다. 토큰에서 확인한
          사용자 ID로 참여 중인 활성 채팅방을 조회한 뒤 각 방에 대해{" "}
          <code>join</code>을 호출해 새 소켓을 등록합니다.
        </p>
        <CaseStudyTable
          caption="재접속 후 실시간 메시지 수신을 재개하는 과정"
          headers={["처리 단계", "역할"]}
          rows={[
            ["소켓 연결", "새 WebSocket 연결 생성"],
            ["JWT 검증", "사용자 신원 확인"],
            ["채팅방 조회", "사용자가 참여 중인 활성 채팅방 확인"],
            ["Socket.IO join", "각 채팅방에 새 소켓 등록"],
            ["메시지 수신", "재입장 이후 발생하는 이벤트 수신"],
          ]}
        />
        <p>
          현재 서버는 채팅방 목록의 첫 페이지만 조회하므로 자동 재입장은{" "}
          <strong>최대 100개 채팅방</strong>까지 지원합니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          후속 설계 — REST API를 활용한 누락 메시지 동기화
        </h5>
        <p>
          연결이 끊긴 동안 놓친 메시지를 자동으로 불러오는 기능은 아직
          구현하지 않았습니다. 기존 메시지 조회 API는 사용자의 채팅방 참여
          권한을 확인한 뒤 저장된 채팅 내역을 반환합니다.
        </p>
        <pre className="overflow-x-auto rounded-lg border border-border/60 bg-zinc-100 p-4 dark:bg-muted/50">
          <code>GET /api/chat/room/:roomUuid/messages</code>
        </pre>
        <p>
          현재 <code>lastMessageId</code>는{" "}
          <code>message.id &lt; lastMessageId</code> 조건으로 이전 메시지를
          조회하는 커서입니다. 누락된 메시지를 가져오려면 마지막으로 동기화한
          메시지 이후의 내역을 조회하는 조건이 필요합니다.
        </p>
        <p>
          후속 개선안은 채팅방별로 마지막 동기화 커서를 저장하고, 재접속과
          인증이 끝나면 해당 커서 이후의 메시지를 REST API로 조회하는 방식입니다.
          조회 중에도 실시간 메시지가 도착할 수 있으므로 두 경로로 받은 메시지를
          서버 메시지 ID 기준으로 중복 제거하고 정렬한 뒤 화면에 표시하도록
          설계했습니다.
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">결과</h4>
        <CaseStudyTable
          caption="연결 복구 및 메시지 수신 구조 개선 결과"
          headers={["항목", "개선 결과"]}
          rows={[
            ["예기치 않은 연결 종료", "자동 재접속"],
            ["반복되는 연결 실패", "지수 백오프로 요청 빈도 조절"],
            ["재접속 대기 시간", "시도당 최대 10초"],
            ["사용자가 직접 연결 종료", "예약된 작업을 포함해 재접속 방지"],
            ["사용자 인증", "새 소켓 연결 시 JWT 검증"],
            ["채팅방 재입장", "서버에서 활성 채팅방 최대 100개에 자동 등록"],
            ["저장된 메시지 조회", "기존 REST API로 조회 가능"],
            ["누락 메시지 자동 동기화", "후속 설계 단계"],
          ]}
        />
        <p>
          일시적인 네트워크 장애가 해소되면 iOS 앱이 자동으로 재접속하고
          서버가 인증과 채팅방 재입장을 처리합니다. 사용자는 채팅방을 다시
          열지 않아도 재입장 이후 전송되는 메시지를 실시간으로 받을 수 있습니다.
        </p>
      </section>
    </article>
  );
}
