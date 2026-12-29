export type DiagramOwner = "me" | "with" | "other";

export type DiagramNode = {
  id: string;
  /** 위에서부터 0. lanes 의 차례와 같다. */
  lane: number;
  /** 왼쪽에서부터 0. stages 의 차례와 같다. */
  stage: number;
  title: string;
  note?: string;
  by: DiagramOwner;
  /** 걸려 있는 질문 번호. 1부터. */
  q?: number[];
};

export type DiagramEdge = {
  from: string;
  to: string;
  both?: boolean;
  /** 조건이 맞을 때만 가는 길 */
  optional?: boolean;
  /** 기본은 가로로 나간 뒤 세로. over 는 사이에 있는 카드를 위로 넘어간다. */
  route?: "down-first" | "over";
  /** 화살표가 겹칠 때 옆으로 비키는 px */
  shift?: number;
};

export type Diagram = {
  id: string;
  summary: string;
  stages: string[];
  lanes: string[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  shared: { title: string; note: string; q?: number[] }[];
  questions: { ask: string; answer: string }[];
};

const all: Diagram[] = [
  {
    id: "ai-ad-studio",
    summary: "상품 주소 하나로 광고를 만들어 올리기까지의 흐름입니다.",
    stages: ["상품 읽기", "가격 확인", "대기열", "만들기", "올리기"],
    lanes: ["회원", "앱 서버", "외부"],
    nodes: [
      {
        id: "web",
        lane: 0,
        stage: 0,
        title: "웹 제작 화면",
        note: "상품 주소 입력",
        by: "me",
      },
      {
        id: "mcp",
        lane: 0,
        stage: 1,
        title: "회원의 AI 앱",
        note: "MCP 도구 23개, OAuth 로그인",
        by: "me",
        q: [1],
      },
      {
        id: "sns",
        lane: 0,
        stage: 4,
        title: "SNS 예약",
        note: "만든 영상의 채널과 시간",
        by: "me",
      },
      {
        id: "read",
        lane: 1,
        stage: 0,
        title: "상품 페이지 분석",
        note: "글과 상세 이미지",
        by: "me",
        q: [5],
      },
      {
        id: "point",
        lane: 1,
        stage: 1,
        title: "포인트 차감",
        note: "작업과 함께 저장",
        by: "me",
        q: [1, 2, 3],
      },
      {
        id: "queue",
        lane: 1,
        stage: 2,
        title: "작업 대기열",
        note: "1분마다 워커 실행",
        by: "me",
      },
      {
        id: "worker",
        lane: 1,
        stage: 3,
        title: "생성 워커",
        note: "만들고 검사한 뒤 저장",
        by: "me",
        q: [4],
      },
      {
        id: "upload",
        lane: 1,
        stage: 4,
        title: "업로드 워커",
        note: "예약 시간에 전송",
        by: "me",
      },
      { id: "shop", lane: 2, stage: 0, title: "쇼핑몰 페이지", by: "other" },
      {
        id: "pay",
        lane: 2,
        stage: 1,
        title: "카드 결제사",
        note: "포인트 충전",
        by: "other",
        q: [2],
      },
      {
        id: "ai",
        lane: 2,
        stage: 3,
        title: "AI 모델",
        note: "글, 이미지, 음성, 영상",
        by: "other",
      },
      {
        id: "result",
        lane: 0,
        stage: 3,
        title: "내 작업",
        note: "결과 확인, 문구 검수",
        by: "me",
      },
      {
        id: "channel",
        lane: 2,
        stage: 4,
        title: "SNS",
        note: "유튜브, 틱톡, 인스타그램",
        by: "other",
      },
    ],
    edges: [
      { from: "web", to: "read" },
      { from: "read", to: "shop", both: true },
      { from: "read", to: "point" },
      { from: "mcp", to: "point" },
      { from: "point", to: "pay", both: true },
      { from: "point", to: "queue" },
      { from: "queue", to: "worker" },
      { from: "worker", to: "ai", both: true },
      { from: "worker", to: "result" },
      { from: "result", to: "sns" },
      { from: "sns", to: "upload" },
      { from: "upload", to: "channel" },
    ],
    shared: [
      { title: "PostgreSQL", note: "작업, 포인트 장부, 결제 주문", q: [2, 3] },
      { title: "비공개 저장소", note: "만든 이미지와 영상", q: [4] },
      { title: "1분 간격 실행", note: "생성, 업로드, 결제 확인" },
      { title: "비용·실패 기록", note: "모델별 비용과 실패 이유" },
    ],
    questions: [
      {
        ask: "AI가 같은 요청을 두 번 보내면?",
        answer:
          "요청 번호가 같으면 한 번만 처리합니다. 회원이 동의한 가격과 다르면 시작하지 않습니다.",
      },
      {
        ask: "결제 도중에 창이 닫히면?",
        answer:
          "결제사 기록에 맞추는 함수를 하나만 두고, 1분마다 다시 확인해 포인트를 한 번만 줍니다.",
      },
      {
        ask: "만들다 실패하면 포인트는?",
        answer:
          "차감과 작업 저장을 한 트랜잭션으로 묶고, 실패하면 DB가 한 번만 돌려줍니다.",
      },
      {
        ask: "일부만 실패하면?",
        answer:
          "쓸 수 있는 결과는 버리지 않고, 화면에 응답하기 전에 서버에 먼저 저장합니다.",
      },
      {
        ask: "그림뿐인 상품 페이지는?",
        answer:
          "일반 요청으로 먼저 읽고, 이미지를 찾지 못하면 헤드리스 크롬으로 다시 엽니다.",
      },
    ],
  },
  {
    id: "linkinbio-commerce",
    summary: "주문 대금이 셀러 계좌로 나가기까지의 정산과 지급 흐름입니다.",
    stages: ["주문", "매출 확정", "대상 고르기", "송금", "결과 반영"],
    lanes: ["구매자 · 셀러", "블록스 서버", "결제사"],
    nodes: [
      { id: "buyer", lane: 0, stage: 0, title: "결제 · 환불", by: "with" },
      {
        id: "order",
        lane: 1,
        stage: 0,
        title: "주문 처리",
        note: "항목별 금액과 상태",
        by: "with",
      },
      {
        id: "confirm",
        lane: 1,
        stage: 1,
        title: "매출 확정",
        note: "매일 04:00, 항목별 원장 생성",
        by: "me",
      },
      {
        id: "select",
        lane: 1,
        stage: 2,
        title: "지급 대상 검사",
        note: "매주 수요일 09:00",
        by: "me",
        q: [1, 4],
      },
      {
        id: "send",
        lane: 1,
        stage: 3,
        title: "선점 뒤 송금",
        note: "셀러별로 합쳐 요청",
        by: "me",
        q: [2, 3],
      },
      {
        id: "settled",
        lane: 2,
        stage: 2,
        title: "정산 조회",
        note: "대금 입금일",
        by: "other",
        q: [1],
      },
      {
        id: "payout",
        lane: 2,
        stage: 3,
        title: "지급대행",
        note: "셀러 계좌로 송금",
        by: "other",
      },
      {
        id: "event",
        lane: 2,
        stage: 4,
        title: "지급 결과 알림",
        note: "웹훅",
        by: "other",
      },
      {
        id: "hook",
        lane: 1,
        stage: 4,
        title: "결과 알림 처리",
        note: "원장 상태 갱신",
        by: "me",
        q: [5],
      },
      {
        id: "screen",
        lane: 0,
        stage: 4,
        title: "셀러 정산 화면",
        note: "지급 예정과 완료",
        by: "with",
      },
    ],
    edges: [
      { from: "buyer", to: "order" },
      { from: "order", to: "confirm" },
      { from: "confirm", to: "select" },
      { from: "select", to: "settled", both: true },
      { from: "select", to: "send" },
      { from: "send", to: "payout" },
      { from: "payout", to: "event" },
      { from: "event", to: "hook" },
      { from: "hook", to: "screen" },
    ],
    shared: [
      { title: "정산 원장", note: "DynamoDB, 항목별 금액과 요율", q: [2, 3] },
      { title: "주문 원본", note: "지급 직전에 다시 읽음", q: [4] },
      { title: "실패 보관함", note: "SQS, 배치 실행 실패" },
      { title: "오류 알림", note: "Sentry" },
    ],
    questions: [
      {
        ask: "아직 들어오지 않은 대금은?",
        answer:
          "결제사의 입금일이 지난 주문만 보내고, 나머지는 다음 주로 넘깁니다.",
      },
      {
        ask: "배치를 다시 돌려도 두 번 보내지 않으려면?",
        answer:
          "송금 전에 원장을 먼저 선점합니다. 지급 번호는 셀러와 회차로 만들어 재사용을 막습니다.",
      },
      {
        ask: "보냈는지 알 수 없는 실패는?",
        answer:
          "되돌리지 않고 남겨 직접 확인합니다. 확실히 거절된 요청만 되돌립니다.",
      },
      {
        ask: "지급 직전에 환불되면?",
        answer: "주문을 다시 읽어 금액이 달라졌으면 이번 지급에서 뺍니다.",
      },
      {
        ask: "가짜 결과 알림이 오면?",
        answer: "알림에서는 번호만 쓰고, 상태는 결제사에 다시 조회합니다.",
      },
    ],
  },
  {
    id: "tempick",
    summary: "인스타그램 댓글이 자동 DM으로 나가기까지의 흐름입니다.",
    stages: ["댓글 발생", "받아서 저장", "계정별 줄", "발송 예약", "보내기"],
    lanes: ["인스타그램", "Tempick 서버", "복구 작업"],
    nodes: [
      {
        id: "comment",
        lane: 0,
        stage: 0,
        title: "댓글 · DM",
        note: "스토리 답장 포함",
        by: "other",
      },
      {
        id: "receive",
        lane: 1,
        stage: 1,
        title: "웹훅 수신",
        note: "서명 확인 뒤 저장",
        by: "with",
      },
      {
        id: "lane",
        lane: 1,
        stage: 2,
        title: "계정별 처리",
        note: "다른 계정끼리는 동시에",
        by: "me",
        q: [1],
      },
      {
        id: "rule",
        lane: 1,
        stage: 3,
        title: "규칙 맞추기",
        note: "계정별 속도로 예약",
        by: "with",
      },
      {
        id: "send",
        lane: 1,
        stage: 4,
        title: "발송 작업",
        note: "계정마다 하나씩",
        by: "with",
        q: [2, 5],
      },
      {
        id: "api",
        lane: 0,
        stage: 4,
        title: "Instagram API",
        note: "공개 답글과 DM",
        by: "other",
      },
      {
        id: "recover",
        lane: 2,
        stage: 2,
        title: "놓친 알림 복구",
        note: "1분마다 확인",
        by: "with",
        q: [3],
      },
      {
        id: "unknown",
        lane: 2,
        stage: 4,
        title: "멈춘 발송 정리",
        note: "15분 뒤 결과 모름으로 표시",
        by: "other",
      },
    ],
    edges: [
      { from: "comment", to: "receive", route: "down-first" },
      { from: "receive", to: "lane" },
      { from: "lane", to: "rule" },
      { from: "rule", to: "send" },
      { from: "send", to: "api" },
      { from: "recover", to: "lane", optional: true },
      { from: "send", to: "unknown", optional: true },
    ],
    shared: [
      { title: "PostgreSQL", note: "받은 알림, 발송 예약", q: [4] },
      { title: "Solid Queue", note: "DB 기반 작업 대기열", q: [1, 4] },
      { title: "발송 기록", note: "성공과 실패 이유", q: [5] },
      { title: "오류 알림", note: "Sentry" },
    ],
    questions: [
      {
        ask: "한 계정에 댓글이 몰리면?",
        answer:
          "같은 계정은 순서대로, 다른 계정끼리는 동시에 처리해 서로 기다리지 않게 합니다.",
      },
      {
        ask: "맨 앞 발송이 막히면?",
        answer:
          "뒤 작업이 앞 건을 대신 보냅니다. 발송 전에 선점해 두 번 나가지 않습니다.",
      },
      {
        ask: "복구 작업이 줄을 더 늘리면?",
        answer: "처리 중인 계정은 건너뛰고, 정말 놓친 알림만 다시 넣습니다.",
      },
      {
        ask: "DB 연결이 조용히 끊기면?",
        answer:
          "연결은 5초, 응답 없는 전송은 30초에서 끊어 작업이 오래 멈추지 않게 합니다.",
      },
      {
        ask: "실패한 까닭을 고객이 알려면?",
        answer:
          "실패 이유를 화면에 보여 주고, 잠깐의 오류는 버리지 않고 다시 보냅니다.",
      },
    ],
  },
  {
    id: "lecture-streaming",
    summary: "강의 영상을 올려 수강생이 재생하기까지의 흐름입니다.",
    stages: ["올리기", "검사", "나눠 변환", "암호화", "재생"],
    lanes: ["이용자", "강의 사이트", "처리 서버"],
    nodes: [
      {
        id: "admin",
        lane: 0,
        stage: 0,
        title: "관리자 업로드",
        note: "끊기면 이어 올리기",
        by: "me",
      },
      {
        id: "ask",
        lane: 1,
        stage: 0,
        title: "업로드 요청",
        note: "서명해서 전달",
        by: "me",
      },
      {
        id: "gate",
        lane: 1,
        stage: 4,
        title: "재생 허가",
        note: "수강 권한 확인",
        by: "me",
        q: [3, 4],
      },
      {
        id: "player",
        lane: 0,
        stage: 4,
        title: "플레이어",
        note: "HLS · DASH, 진도 기록",
        by: "me",
      },
      {
        id: "url",
        lane: 2,
        stage: 0,
        title: "업로드 주소 발급",
        note: "저장소로 바로 올림",
        by: "me",
      },
      {
        id: "inspect",
        lane: 2,
        stage: 1,
        title: "영상 검사",
        note: "화질과 압축 방식",
        by: "me",
        q: [1],
      },
      {
        id: "transcode",
        lane: 2,
        stage: 2,
        title: "나눠 변환",
        note: "작업기 최대 100개",
        by: "me",
        q: [2],
      },
      {
        id: "pack",
        lane: 2,
        stage: 3,
        title: "조각 암호화",
        note: "10초 조각, 자동 검증",
        by: "me",
        q: [3],
      },
      {
        id: "status",
        lane: 1,
        stage: 3,
        title: "처리 알림 받기",
        note: "상태와 열쇠 저장",
        by: "me",
        q: [5],
      },
    ],
    edges: [
      { from: "admin", to: "ask" },
      { from: "ask", to: "url" },
      { from: "url", to: "inspect" },
      { from: "inspect", to: "transcode", optional: true },
      { from: "transcode", to: "pack", optional: true },
      { from: "inspect", to: "pack", route: "over", shift: 14 },
      { from: "pack", to: "status", shift: 14 },
      { from: "status", to: "gate" },
      { from: "gate", to: "player", both: true },
    ],
    shared: [
      { title: "S3", note: "원본과 작업 파일" },
      { title: "Cloudflare R2", note: "암호화된 재생 조각", q: [3] },
      { title: "MySQL", note: "영상 상태, 시청 기록, 진도" },
      { title: "DynamoDB · SQS", note: "처리 상태와 변환 대기열", q: [2] },
    ],
    questions: [
      {
        ask: "모든 영상을 다시 압축해야 하나?",
        answer: "규격에 맞으면 그대로 두고, 맞지 않는 영상만 변환합니다.",
      },
      {
        ask: "긴 영상을 빨리 변환하려면?",
        answer:
          "약 10초 조각으로 나눠 동시에 처리하고, 세 번 실패한 조각은 따로 보관합니다.",
      },
      {
        ask: "영상을 내려받기 어렵게 하려면?",
        answer: "조각을 암호화하고, 30초만 쓸 수 있는 주소로 내줍니다.",
      },
      {
        ask: "보는 도중에 수강 기한이 끝나면?",
        answer: "재생 중에도 15분마다 권한을 다시 확인합니다.",
      },
      {
        ask: "가짜 처리 알림이 오면?",
        answer: "HMAC 서명과 시각을 확인해 5분이 지난 요청은 거절합니다.",
      },
    ],
  },
  {
    id: "ai-video-maker",
    summary: "참고 영상과 주제로 세로 영상 한 편을 만드는 흐름입니다.",
    stages: ["참고 영상 분석", "대본", "이미지 · 음성", "장면 영상", "합치기"],
    lanes: ["사람", "내 프로그램", "외부 AI"],
    nodes: [
      { id: "input", lane: 0, stage: 0, title: "링크와 주제", by: "other" },
      {
        id: "split",
        lane: 1,
        stage: 0,
        title: "컷 · 대사 추출",
        note: "FFmpeg, Whisper",
        by: "me",
      },
      {
        id: "check",
        lane: 1,
        stage: 1,
        title: "대본 검사",
        note: "규칙, 사실, 동작",
        by: "me",
        q: [4],
      },
      {
        id: "assets",
        lane: 1,
        stage: 2,
        title: "재료 만들기",
        note: "이미지와 음성을 동시에",
        by: "me",
        q: [5],
      },
      {
        id: "clips",
        lane: 1,
        stage: 3,
        title: "장면 제작 순서",
        note: "받기, 만들기, 준비를 겹침",
        by: "me",
        q: [1, 3],
      },
      {
        id: "merge",
        lane: 1,
        stage: 4,
        title: "합치기와 검사",
        note: "자막, 길이, 소리, 순서",
        by: "me",
      },
      { id: "done", lane: 0, stage: 4, title: "완성본 확인", by: "other" },
      {
        id: "vision",
        lane: 2,
        stage: 0,
        title: "Gemini · Claude",
        note: "구성과 화풍 분석",
        by: "other",
      },
      {
        id: "writer",
        lane: 2,
        stage: 1,
        title: "Gemini · Claude",
        note: "대본 쓰기와 검수",
        by: "other",
      },
      {
        id: "approve",
        lane: 0,
        stage: 1,
        title: "대본 승인",
        note: "확인은 한 번만",
        by: "other",
        q: [2],
      },
      {
        id: "maker",
        lane: 2,
        stage: 2,
        title: "이미지 · 음성 AI",
        note: "이미지와 목소리",
        by: "other",
        q: [5],
      },
      {
        id: "video",
        lane: 2,
        stage: 3,
        title: "외부 영상 생성 서비스",
        note: "이미지를 영상으로",
        by: "other",
      },
    ],
    edges: [
      { from: "input", to: "split" },
      { from: "split", to: "vision", both: true },
      { from: "split", to: "check" },
      { from: "check", to: "writer", both: true },
      { from: "check", to: "approve", both: true },
      { from: "approve", to: "assets" },
      { from: "assets", to: "maker", both: true },
      { from: "assets", to: "clips" },
      { from: "clips", to: "video", both: true },
      { from: "clips", to: "merge" },
      { from: "merge", to: "done" },
    ],
    shared: [
      { title: "작업 기록", note: "승인, 요청한 장면, 쓴 비용", q: [1, 2] },
      { title: "장면 파일", note: "번호별 이미지와 영상", q: [4] },
      { title: "분석 보관함", note: "같은 참고 영상은 다시 분석하지 않음" },
      { title: "진행 기록", note: "단계별 시각과 멈춘 이유" },
    ],
    questions: [
      {
        ask: "중간에 꺼져도 비용을 두 번 쓰지 않으려면?",
        answer:
          "생성을 요청하기 전에 기록합니다. 다시 켜면 이미 만든 영상부터 찾습니다.",
      },
      {
        ask: "사람은 언제 확인해야 하나?",
        answer:
          "비용이 들기 전에 대본만 확인합니다. 대본이 바뀌면 승인도 무효가 됩니다.",
      },
      {
        ask: "장면 사이의 기다림을 줄이려면?",
        answer: "한 장면을 만드는 동안 앞 장면을 받고 다음 장면을 준비합니다.",
      },
      {
        ask: "한 장면만 고치고 싶다면?",
        answer:
          "그림과 움직임이 같은 장면은 번호를 이어받아 다시 만들지 않습니다.",
      },
      {
        ask: "AI 하나가 막히면?",
        answer:
          "같은 역할의 다른 AI가 이어받습니다. 안전 정책으로 거절되면 넘기지 않고 멈춥니다.",
      },
    ],
  },
];

export const diagrams = Object.fromEntries(all.map(d => [d.id, d]));
