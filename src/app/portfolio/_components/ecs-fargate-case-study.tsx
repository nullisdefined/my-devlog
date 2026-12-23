import CaseStudyTable from "./case-study-table";

export default function EcsFargateCaseStudy() {
  return (
    <article className="space-y-6 text-sm leading-relaxed break-words text-foreground [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-zinc-100 [&_:not(pre)>code]:ring-1 [&_:not(pre)>code]:ring-inset [&_:not(pre)>code]:ring-zinc-300 dark:[&_:not(pre)>code]:bg-muted/50 dark:[&_:not(pre)>code]:ring-0 [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_code]:text-[0.9em] [&_code]:[overflow-wrap:anywhere] [&>section+section]:border-t [&>section+section]:border-border/60 [&>section+section]:pt-6">
      <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-4">
        <p className="font-semibold text-muted-foreground">핵심 개선</p>
        <p className="text-[15px] font-medium leading-relaxed">
          프리티어 EC2 기반의 ECS 개발 환경에서 롤링 배포 중 신규 태스크를
          배치할 용량이 부족해 배포가 막혔습니다. 실행 환경을 Fargate로 전환해
          배포 때마다 EC2 호스트의 여유 용량을 직접 확보해야 하는 문제를 해결했습니다.
        </p>
        <p className="text-[15px] font-medium leading-relaxed">
          태스크마다 0.25 vCPU와 메모리 512 MiB를 할당하고, ALB가 각 태스크의
          사설 IP로 요청을 전달하도록 네트워크 모드와 대상 그룹을 변경했습니다.
        </p>
      </div>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">배경</h4>
        <p>
          개발 환경의 인프라 비용을 줄이기 위해 프리티어 EC2 인스턴스에서
          ECS를 운영했습니다. 평상시에는 NestJS 태스크 1개를 유지하고, 새
          버전을 배포할 때는 ECS의 롤링 업데이트로 기존 태스크를 교체했습니다.
        </p>
        <CaseStudyTable
          caption="개발 환경의 ECS 롤링 배포 설정"
          headers={["설정", "값"]}
          rows={[
            ["Desired Count", "1"],
            ["Minimum Healthy Percent", "50%"],
            ["Maximum Percent", "200%"],
          ]}
        />
        <p>
          기존 태스크가 요청을 처리하는 동안 신규 태스크를 실행하고, 신규
          태스크가 정상 상태에 도달하면 기존 태스크를 종료하는 구성이었습니다.
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">문제와 고민</h4>
        <h5 className="text-[15px] font-semibold">
          평상시에는 충분했던 EC2 용량이 롤링 배포 시에는 부족했다
        </h5>
        <p>
          프리티어 EC2 인스턴스에서 태스크 1개를 운영하는 데는 문제가 없었습니다.
          하지만 배포 중에는 두 태스크가 동시에 실행될 수 있어야 했습니다.
          당시 배포 설정을 태스크 수로 환산하면 그 이유를 알 수 있습니다.
        </p>
        <pre className="overflow-x-auto rounded-lg border border-border/60 bg-zinc-100 p-4 dark:bg-muted/50">
          <code>{`최소 정상 태스크 수 = ceil(1 × 50%) = 1
최대 실행 태스크 수 = floor(1 × 200%) = 2`}</code>
        </pre>
        <p>
          ECS는 최소 정상 태스크 수를 올림 처리합니다. 목표 태스크 수가 1개라면
          최소 정상 비율을 50%로 설정해도 배포 내내 정상 태스크가 1개 이상
          필요합니다. 따라서 신규 태스크가 정상 상태에 도달하기 전에 기존
          태스크를 종료할 수 없었습니다.
        </p>
        <p>
          최대 비율 200%는 태스크 2개의 동시 실행을 허용하지만, 실제 EC2
          호스트에는 두 번째 태스크를 배치할 여유 용량이 부족했습니다.
          결국 신규 태스크를 시작하지 못해 배포가 지연되거나 실패했습니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          배포할 때만 필요한 자원을 위해 EC2 용량을 늘려야 할까?
        </h5>
        <CaseStudyTable
          caption="태스크 배치 용량 부족을 해결하기 위해 검토한 대안"
          headers={["해결 방법", "한계 및 고려 사항"]}
          rows={[
            ["EC2 인스턴스 사양 증가", "배포 시점에만 필요한 자원을 상시 확보해야 함"],
            ["EC2 인스턴스 추가 및 Auto Scaling", "호스트 용량과 확장 정책 관리 필요"],
            ["Minimum Healthy Percent를 0%로 변경", "기존 태스크를 먼저 종료할 수 있으나 서비스 중단 가능"],
            ["Fargate 전환", "호스트 관리 부담은 줄지만 태스크 실행 비용 발생"],
          ]}
        />
        <p>
          개발 환경은 평상시에 태스크 1개만 실행하므로 배포를 위해 여유 용량을
          상시 확보하는 것은 비효율적이라고 판단했습니다. 기존 롤링 배포 정책을
          유지하면서 애플리케이션에 필요한 자원만 지정할 수 있도록 Fargate를
          선택했습니다.
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">해결</h4>
        <h5 className="text-[15px] font-semibold">
          ECS 서비스의 태스크 실행 환경을 Fargate로 전환
        </h5>
        <p>
          기존 Terraform ECS 모듈이 EC2와 Fargate를 모두 지원해 개발 환경의{" "}
          <code>use_ec2</code> 값만 변경해 실행 환경을 전환할 수 있었습니다.
        </p>
        <pre className="overflow-x-auto rounded-lg border border-border/60 bg-zinc-100 p-4 dark:bg-muted/50">
          <code>{`# environments/dev/terraform.tfvars

- use_ec2 = true
+ use_ec2 = false`}</code>
        </pre>
        <p>
          태스크 정의에 CPU와 메모리를 지정하고 개발 환경의 실행 비용을 고려해
          서비스의 용량 공급자로 <code>FARGATE_SPOT</code>을 선택했습니다.
        </p>
        <CaseStudyTable
          caption="Fargate 태스크 정의와 ECS 서비스 설정"
          headers={["설정", "값"]}
          rows={[
            ["CPU", "256 units (0.25 vCPU)"],
            ["Memory", "512 MiB"],
            ["실행 호환성", "FARGATE"],
            ["용량 공급자", "FARGATE_SPOT"],
          ]}
        />
        <p>
          Fargate Spot은 일반 Fargate보다 실행 비용을 줄일 수 있지만, AWS의
          가용 용량에 따라 신규 태스크 배치가 지연되거나 실행 중인 태스크가
          중단될 수 있습니다.
        </p>
        <h5 className="text-[15px] font-semibold">
          네트워크와 ALB 대상을 태스크 단위로 변경
        </h5>
        <p>
          Fargate는 <code>awsvpc</code> 네트워크 모드만 지원하므로 네트워크
          구성과 ALB 대상 그룹도 함께 변경했습니다.
        </p>
        <p>
          기존 <code>bridge</code> 모드에서는 ALB가 EC2 인스턴스의 IP와
          호스트 포트로 요청을 보내면 포트 매핑을 통해 컨테이너로 전달됐습니다.
        </p>
        <p>
          <code>awsvpc</code> 모드에서는 각 태스크에 독립적인 네트워크
          인터페이스(ENI)와 사설 IP가 할당됩니다. 이에 따라 ALB 대상 유형을{" "}
          <code>instance</code>에서 <code>ip</code>로 변경해 태스크의 사설
          IP와 컨테이너 포트로 요청을 직접 전달하도록 구성했습니다.
        </p>
        <CaseStudyTable
          caption="네트워크와 ALB 대상 그룹 변경 사항"
          headers={["변경 대상", "변경 전", "변경 후"]}
          rows={[
            ["실행 호환성", "EC2", "FARGATE"],
            ["네트워크 모드", "bridge", "awsvpc"],
            ["VPC 네트워크 인터페이스", "EC2 호스트 단위", "태스크 단위"],
            ["ALB 대상 유형", "instance", "ip"],
            ["ALB 연결 대상", "EC2 IP 및 호스트 포트", "태스크 사설 IP 및 컨테이너 포트"],
          ]}
        />
        <p>
          태스크는 프라이빗 서브넷에 공인 IP 없이 배치했습니다. 인터넷에 직접
          노출하지 않고 ALB를 통해 외부 요청을 처리하도록 구성했습니다.
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="text-base font-semibold">결과</h4>
        <h5 className="text-[15px] font-semibold">태스크 실행 환경 및 배포 구조 비교</h5>
        <CaseStudyTable
          caption="Fargate 전환 전후의 태스크 실행 환경 및 배포 구조"
          headers={["항목", "변경 전", "변경 후"]}
          rows={[
            ["ECS 실행 환경", "프리티어 EC2", "Fargate Spot"],
            ["호스트 용량 관리", "직접 관리", "AWS에 위임"],
            ["배포 시 추가 자원", "EC2 호스트의 잔여 용량에 의존", "AWS 관리 인프라에서 확보"],
            ["태스크 자원 관리", "EC2 호스트 용량까지 고려", "태스크별 0.25 vCPU / 512 MiB 지정"],
            ["네트워크 모드", "bridge", "awsvpc"],
            ["ALB 대상 유형", "instance", "ip"],
            ["트래픽 전달 대상", "EC2 인스턴스", "태스크 사설 IP"],
          ]}
        />
        <p>
          기존 롤링 배포 전략을 유지하면서 두 태스크를 동시에 실행하기 위한
          EC2 호스트의 여유 용량을 직접 확보할 필요가 없어졌습니다.
          인스턴스 사양이나 대수를 조절하지 않고 ECS 서비스의 태스크 수를
          기준으로 확장할 수 있게 됐습니다.
        </p>
        <p>
          전환 후 NestJS 애플리케이션이 정상적으로 기동하는 것을 확인하고
          CloudWatch 로그를 점검했습니다. 배포 중 요청 실패율과 배포 소요
          시간은 별도로 측정하지 않았습니다.
        </p>
      </section>
    </article>
  );
}
