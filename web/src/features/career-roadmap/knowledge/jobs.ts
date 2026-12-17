import type { RoadmapStage, TraitId } from '../model/analysis';

/**
 * 내장 직무 지식 베이스.
 * - API 키가 없을 때(규칙 기반 분석·로드맵)와, AI 분석이 고를 직무 후보 목록으로 쓴다.
 * - 웹 조사(크롤링)를 쓰면 직무별 로드맵은 웹에서 새로 모은 내용으로 바뀌고, 이 값은 예비로만 남는다.
 * need: 이 직무에서 중요한 특성과 필요한 수준(1~5)
 */
export interface JobInfo {
  job: string; family: string;
  keywords: string[];
  need: Partial<Record<TraitId, number>>;
  overview: string;
  skills: string[]; certs: string[]; projects: string[];
  projectTitles?: string[];   // 학기별 로드맵 칸에 넣을 짧은 이름 (projects 와 같은 순서)
  hiring: string;
}

export const FAMILIES = ['개발', '데이터·AI', '기획·PM', '디자인', '마케팅', '영업·사업개발', '경영지원', '공공·행정'] as const;

export const JOBS: JobInfo[] = [
  {
    job: '백엔드 개발자', family: '개발',
    keywords: ['서버', '백엔드', 'api', 'spring', 'django', 'node', 'db', '데이터베이스', 'sql', '배포', 'aws', 'docker'],
    need: { technical: 5, problem: 5, analysis: 4, detail: 4, collaboration: 3, execution: 3 },
    overview: '서비스의 서버·API·데이터베이스를 설계하고 만들어, 많은 요청을 안정적으로 처리하게 한다.',
    skills: ['자료구조·알고리즘', 'Java/Spring 또는 Python/Node 백엔드 프레임워크', 'SQL·데이터 모델링', 'REST API 설계', 'Git·리눅스', '클라우드(AWS)·Docker 배포'],
    certs: ['정보처리기사', 'SQLD', 'AWS Certified Cloud Practitioner'],
    projects: ['로그인·게시판·결제 흐름이 있는 API 서버를 배포까지', '부하 테스트로 병목을 찾아 응답 시간 개선', '오픈소스 이슈 1건 기여'],
    projectTitles: ['API 서버 구축·배포', '부하 테스트·성능 개선', '오픈소스 기여'],
    hiring: 'IT 기업은 수시 채용 중심이며 코딩 테스트 → 기술 면접 순서가 많다. 인턴 전환과 개발 동아리·부트캠프 경력이 자주 쓰인다.',
  },
  {
    job: '프론트엔드 개발자', family: '개발',
    keywords: ['프론트', 'react', 'next', 'vue', 'javascript', 'typescript', 'html', 'css', '웹', '화면', 'ui 구현'],
    need: { technical: 5, empathy: 4, detail: 4, problem: 4, collaboration: 3, creative: 3 },
    overview: '사용자가 보는 웹 화면을 만들고, 빠르고 쓰기 쉬운 인터페이스로 다듬는다.',
    skills: ['HTML·CSS·JavaScript', 'TypeScript', 'React/Next.js', '상태 관리·API 연동', '웹 접근성·성능 최적화', '테스트(Jest·Playwright)'],
    certs: ['정보처리기사(선택)', '웹디자인개발기능사(선택)'],
    projects: ['디자인 시안을 반응형 웹으로 구현해 배포', 'Lighthouse 점수 개선 기록', '팀 프로젝트에서 디자이너·백엔드와 협업한 서비스'],
    projectTitles: ['반응형 웹 구현·배포', '웹 성능 개선 기록', '협업 서비스 프로젝트'],
    hiring: '포트폴리오(배포 링크·GitHub)를 중시하고, 과제 전형이 많다. 수시 채용이 대부분이다.',
  },
  {
    job: '데이터 분석가', family: '데이터·AI',
    keywords: ['데이터', '분석', 'sql', 'python', 'pandas', '엑셀', '통계', '대시보드', 'tableau', '지표', 'a/b', '시각화'],
    need: { analysis: 5, communication: 4, problem: 4, detail: 4, technical: 3, empathy: 3 },
    overview: '서비스·사업 데이터를 분석해 지표를 만들고, 의사 결정에 쓸 인사이트를 전달한다.',
    skills: ['SQL(조인·윈도우 함수)', 'Python(pandas·시각화)', '통계·A/B 테스트', 'BI 도구(Tableau·Power BI)', '지표 설계와 비즈니스 해석', '분석 결과 보고서·발표'],
    certs: ['SQLD', 'ADsP', '빅데이터분석기사'],
    projects: ['공공·캐글 데이터로 문제 정의 → 분석 → 제안 보고서', '퍼널·리텐션 분석 대시보드', 'A/B 테스트 설계·해석 사례'],
    projectTitles: ['공공 데이터 분석 보고서', '퍼널·리텐션 대시보드', 'A/B 테스트 사례 정리'],
    hiring: 'SQL 테스트나 분석 과제 전형이 많다. 비즈니스 문제를 숫자로 풀어 낸 포트폴리오가 핵심이다.',
  },
  {
    job: '데이터 엔지니어', family: '데이터·AI',
    keywords: ['파이프라인', 'etl', 'airflow', 'spark', '데이터 엔지니어', '수집', '크롤링', '적재', 'kafka', '빅쿼리'],
    need: { technical: 5, detail: 5, problem: 4, analysis: 3, execution: 4 },
    overview: '데이터를 모으고 정리해 분석·AI가 쓸 수 있게 파이프라인과 저장소를 만든다.',
    skills: ['SQL 심화·데이터 모델링', 'Python·리눅스', 'Airflow 등 워크플로 도구', 'Spark 배치·스트리밍', '클라우드 데이터 웨어하우스', '데이터 품질 검증'],
    certs: ['SQLD', '정보처리기사', 'AWS Solutions Architect Associate'],
    projects: ['수집 → 적재 → 마트까지 ETL 파이프라인 구축', '대용량 데이터 처리 성능 개선', '데이터 품질 검사 자동화'],
    projectTitles: ['ETL 파이프라인 구축', '대용량 처리 성능 개선', '데이터 품질 자동화'],
    hiring: '백엔드 경험을 함께 보는 경우가 많고, 신입은 데이터 플랫폼 팀 인턴이나 백엔드에서 전환하는 길이 흔하다.',
  },
  {
    job: 'ML/AI 엔지니어', family: '데이터·AI',
    keywords: ['머신러닝', '딥러닝', 'ai', '모델', 'pytorch', 'tensorflow', 'llm', '학습', '논문', 'nlp', '비전', '캐글'],
    need: { technical: 5, analysis: 5, problem: 5, execution: 3, detail: 3 },
    overview: '머신러닝·LLM 모델을 학습·평가하고 서비스에 붙여 실제 문제를 푼다.',
    skills: ['Python·PyTorch', '선형대수·확률통계', '모델 학습·평가·오류 분석', 'LLM·RAG 활용과 평가', 'MLOps 기초(실험 관리·서빙)'],
    certs: ['빅데이터분석기사', '정보처리기사'],
    projects: ['논문·대회 재현 후 개선 실험', '모델을 API로 서빙한 엔드투엔드 서비스', 'Kaggle·데이콘 수상 또는 오픈소스 기여'],
    projectTitles: ['논문·대회 재현 실험', '모델 API 서빙', 'Kaggle·데이콘 참가'],
    hiring: '연구 성과·대회·석사 학위를 보는 곳이 많다. 학부생은 AI 서비스 개발 경험으로 응용 직무를 노리는 편이 현실적이다.',
  },
  {
    job: '서비스 기획자(PM)', family: '기획·PM',
    keywords: ['기획', 'pm', '서비스', '요구사항', '와이어프레임', '피그마', '기능 정의', '로드맵', '회의', '일정', '우선순위', '사용자 조사'],
    need: { collaboration: 5, communication: 5, empathy: 4, analysis: 4, initiative: 4, creative: 3 },
    overview: '사용자 문제를 정의하고 기능을 기획해, 개발·디자인과 함께 서비스를 출시·개선한다.',
    skills: ['문제 정의·사용자 조사', '기획서·화면 설계(와이어프레임)', '데이터 기반 지표 설정', '일정·우선순위 관리', 'Figma·Notion·Jira'],
    certs: ['SQLD(가산점)', 'GA4 자격(선택)'],
    projects: ['실제 서비스 개선 기획서(문제 → 가설 → 지표)', '팀 프로젝트 PM으로 출시까지', '사용자 인터뷰 5건 이상 정리'],
    projectTitles: ['서비스 개선 기획서', '팀 프로젝트 PM', '사용자 인터뷰 5건'],
    hiring: '직무 경험(인턴·프로젝트 PM)을 중요하게 보며, 과제(서비스 개선안) 전형이 흔하다.',
  },
  {
    job: 'UX/UI 디자이너', family: '디자인',
    keywords: ['디자인', 'ux', 'ui', '피그마', 'figma', '시안', '프로토타입', '사용성', '포토샵', '일러스트', '브랜딩'],
    need: { creative: 5, empathy: 5, detail: 4, communication: 3, collaboration: 3 },
    overview: '사용자 조사를 바탕으로 화면 흐름과 시각 디자인을 설계해 쓰기 쉬운 제품을 만든다.',
    skills: ['Figma·프로토타이핑', 'UX 리서치·사용성 테스트', '디자인 시스템', '정보 구조(IA)', '시각 디자인(타이포·컬러·레이아웃)'],
    certs: ['컬러리스트기사(선택)', '웹디자인개발기능사(선택)'],
    projects: ['기존 앱 UX 개선 케이스 스터디', '사용성 테스트 → 수정 전후 비교', '개발자와 함께 출시한 서비스 디자인'],
    projectTitles: ['UX 개선 케이스 스터디', '사용성 테스트 전후 비교', '출시 서비스 디자인'],
    hiring: '포트폴리오가 사실상 전부다. 과정(문제 → 리서치 → 해결)을 보여 주는 케이스 스터디가 중요하다.',
  },
  {
    job: '브랜드 마케터', family: '마케팅',
    keywords: ['브랜드', '마케팅', '캠페인', '굿즈', '브랜딩', '서포터즈', '홍보', '팝업', '기획전'],
    need: { creative: 5, communication: 4, empathy: 4, initiative: 3, analysis: 3, collaboration: 3 },
    overview: '브랜드의 메시지와 이미지를 설계하고 캠페인으로 고객에게 알린다.',
    skills: ['브랜드·시장 분석', '캠페인 기획', '카피라이팅', '콘텐츠·디자인 협업', '성과 측정 기초'],
    certs: ['GA4 자격(선택)', '컴퓨터활용능력'],
    projects: ['브랜드 리뉴얼 캠페인 기획서', '대외활동·서포터즈 캠페인 성과 정리', '공모전 수상작'],
    projectTitles: ['브랜드 캠페인 기획서', '서포터즈 캠페인 성과', '브랜드 공모전'],
    hiring: '대기업은 공채, 브랜드사는 수시가 많다. 대외활동·공모전과 결과를 숫자로 보여 주는 것이 유리하다.',
  },
  {
    job: '콘텐츠 마케터', family: '마케팅',
    keywords: ['콘텐츠', '인스타', '유튜브', 'sns', '블로그', '카드뉴스', '영상', '편집', '팔로워', '조회수', '글쓰기'],
    need: { creative: 5, communication: 5, execution: 4, empathy: 4, analysis: 3 },
    overview: 'SNS·블로그·영상 콘텐츠를 기획·제작해 고객을 모으고 브랜드와 이어 준다.',
    skills: ['콘텐츠 기획·글쓰기', '영상·이미지 편집(프리미어·캔바)', 'SNS 채널 운영', '성과 지표 분석(도달·참여)', '트렌드 리서치'],
    certs: ['GA4 자격(선택)', 'SNS마케팅 관련 민간 자격(선택)'],
    projects: ['개인·동아리 채널 3개월 운영 성장 기록', '시리즈 콘텐츠 기획·제작', '콘텐츠별 성과 비교 분석'],
    projectTitles: ['채널 3개월 운영', '시리즈 콘텐츠 제작', '콘텐츠 성과 분석'],
    hiring: '직접 운영한 채널과 성과 숫자가 강력한 포트폴리오다. 수시 채용이 많다.',
  },
  {
    job: '퍼포먼스 마케터', family: '마케팅',
    keywords: ['광고', '퍼포먼스', 'roas', 'ctr', 'ga', '메타 광고', '구글 애즈', '전환', '예산', 'a/b'],
    need: { analysis: 5, execution: 4, detail: 4, problem: 4, creative: 3 },
    overview: '디지털 광고를 집행하고 데이터로 효율을 높여 매출·가입 같은 전환을 늘린다.',
    skills: ['광고 매체 운영(메타·구글·네이버)', 'GA4·태그 관리', '엑셀·SQL 기초', 'A/B 테스트', '예산·성과 보고'],
    certs: ['Google Ads 인증', 'GA4 자격', '검색광고마케터'],
    projects: ['소액 광고 직접 집행·성과 리포트', '랜딩 페이지 A/B 테스트', '광고 데이터 대시보드'],
    projectTitles: ['소액 광고 집행', '랜딩 A/B 테스트', '광고 성과 대시보드'],
    hiring: '대행사 인턴으로 시작해 인하우스로 옮기는 경로가 흔하다. 집행 경험과 숫자가 핵심이다.',
  },
  {
    job: 'CRM 마케터', family: '마케팅',
    keywords: ['crm', '고객', '재구매', '리텐션', '푸시', '이메일', '세그먼트', '회원', '쿠폰'],
    need: { analysis: 5, empathy: 4, detail: 4, creative: 3, execution: 3 },
    overview: '고객 데이터를 나눠 보고 메시지·혜택을 보내 재방문·재구매를 늘린다.',
    skills: ['고객 세그먼트 분석', 'SQL·엑셀', 'CRM 도구(브레이즈 등)', '메시지 카피·실험 설계', '리텐션 지표'],
    certs: ['SQLD', 'ADsP', 'GA4 자격'],
    projects: ['코호트·리텐션 분석 보고서', '세그먼트별 메시지 실험 기획', '이커머스 데이터로 이탈 고객 분석'],
    projectTitles: ['리텐션 분석 보고서', '세그먼트 메시지 실험', '이탈 고객 분석'],
    hiring: '데이터 역량을 보는 곳이 늘었다. 이커머스·플랫폼 기업 수시 채용이 많다.',
  },
  {
    job: 'B2B 영업', family: '영업·사업개발',
    keywords: ['영업', '고객사', '제안', '미팅', '협상', '계약', '매출', '세일즈', '발표'],
    need: { communication: 5, initiative: 5, execution: 4, empathy: 4, collaboration: 3 },
    overview: '기업 고객을 찾아 제품·서비스를 제안하고 계약과 관계를 관리한다.',
    skills: ['제안서·발표', '협상·관계 관리', '산업·고객사 분석', 'CRM·영업 파이프라인 관리', '엑셀'],
    certs: ['컴퓨터활용능력', '어학 점수(해외 영업)', '유통관리사(선택)'],
    projects: ['기업 대상 제안·협찬 유치 경험 정리', '모의 제안서 + 발표 영상', '고객 인터뷰로 니즈 정리'],
    projectTitles: ['제안·협찬 유치 정리', '모의 제안서·발표', '고객 니즈 인터뷰'],
    hiring: '대기업 공채·수시 모두 있으며 인성·PT 면접 비중이 크다. 숫자로 된 성과(유치 금액 등)가 유리하다.',
  },
  {
    job: '제휴·파트너십', family: '영업·사업개발',
    keywords: ['제휴', '협찬', '파트너', '협업', '스폰서', '연계', '공동', '네트워킹', '섭외'],
    need: { communication: 5, collaboration: 5, initiative: 4, analysis: 3, execution: 3 },
    overview: '다른 회사·기관과 손잡을 기회를 찾아 조건을 조율하고 공동 사업을 만든다.',
    skills: ['사업 제안·협상', '시장·파트너 리서치', '계약 조건 이해', '프로젝트 관리', '문서·커뮤니케이션'],
    certs: ['컴퓨터활용능력', '어학 점수'],
    projects: ['학회·동아리 협찬 유치 사례', '제휴 제안서와 결과', '공동 행사 기획·운영'],
    projectTitles: ['협찬 유치 사례', '제휴 제안서', '공동 행사 운영'],
    hiring: '경력 채용 비중이 높아 신입은 사업개발 인턴·영업으로 시작하는 경우가 많다.',
  },
  {
    job: 'PR·홍보', family: '마케팅',
    keywords: ['보도자료', '언론', '홍보', '기자', 'pr', '위기', '대외', '뉴스레터', '인터뷰'],
    need: { communication: 5, creative: 4, detail: 4, collaboration: 3, empathy: 3 },
    overview: '언론·대중과의 관계를 관리하고 보도자료·콘텐츠로 회사의 이야기를 알린다.',
    skills: ['보도자료·기사형 글쓰기', '미디어 리스트 관리', '위기 대응', '사내외 커뮤니케이션', '이슈 모니터링'],
    certs: ['한국실용글쓰기검정(선택)', '컴퓨터활용능력'],
    projects: ['교내·동아리 보도자료 작성·배포', '학보사·기자단 기사 포트폴리오', '이슈 대응 시나리오'],
    projectTitles: ['보도자료 작성·배포', '기사 포트폴리오', '이슈 대응 시나리오'],
    hiring: 'PR 대행사 인턴을 거쳐 인하우스로 가는 경우가 많다. 글쓰기 포트폴리오를 본다.',
  },
  {
    job: '인사(HR)', family: '경영지원',
    keywords: ['인사', '채용', '교육', '조직', '면접', '복지', '노무', '평가', '온보딩', '구성원'],
    need: { empathy: 5, communication: 4, detail: 4, collaboration: 4, analysis: 3 },
    overview: '사람을 뽑고 키우고 평가·보상하며, 일하기 좋은 조직을 만든다.',
    skills: ['채용·면접 운영', '교육 기획', '노동법 기초', 'HR 데이터·엑셀', '조직 문화·커뮤니케이션'],
    certs: ['공인노무사(심화)', '컴퓨터활용능력', '직업상담사'],
    projects: ['동아리 리크루팅 운영 개선', '신입 온보딩 프로그램 기획', '설문으로 만족도 분석'],
    projectTitles: ['리크루팅 운영 개선', '온보딩 프로그램 기획', '만족도 설문 분석'],
    hiring: '대기업·공기업 공채 중심이며 인턴·채용 운영 경험이 유리하다.',
  },
  {
    job: '재무·회계', family: '경영지원',
    keywords: ['회계', '재무', '세무', '결산', '예산', '정산', '엑셀', '전표', '원가', '총무'],
    need: { detail: 5, analysis: 5, execution: 4, communication: 3 },
    overview: '돈의 흐름을 기록·결산하고 예산·자금을 관리해 의사 결정을 돕는다.',
    skills: ['회계원리·재무제표', '세무 기초', 'ERP·엑셀', '예산 관리', '재무 분석'],
    certs: ['전산회계·세무', '재경관리사', 'FAT/TAT', 'CPA·세무사(심화)'],
    projects: ['학생회·동아리 예산 관리·결산', '기업 재무제표 분석 보고서', '원가 분석 과제'],
    projectTitles: ['예산 관리·결산', '재무제표 분석 보고서', '원가 분석 과제'],
    hiring: '자격증 가산점이 크고 공채·수시 모두 있다. 정확성과 성실함을 증명하는 경험이 중요하다.',
  },
  {
    job: 'QA(품질 관리)', family: '개발',
    keywords: ['테스트', 'qa', '품질', '버그', '검수', '검증', '오류', '체크리스트', '재현'],
    need: { detail: 5, analysis: 4, problem: 4, communication: 3, technical: 3 },
    overview: '제품을 테스트해 결함을 찾고 재현·보고해 출시 품질을 지킨다.',
    skills: ['테스트 설계(케이스·시나리오)', '버그 리포트 작성', '자동화 테스트 기초', 'Jira 등 이슈 관리', '도메인 이해'],
    certs: ['ISTQB CTFL', '정보처리기사'],
    projects: ['앱 테스트 케이스 설계·결함 리포트', '자동화 테스트 스크립트', '베타 테스터 활동 정리'],
    projectTitles: ['테스트 케이스·결함 리포트', '테스트 자동화 스크립트', '베타 테스터 활동'],
    hiring: '게임·IT 기업 수시 채용이 많고, 꼼꼼함을 보여 주는 과제가 나온다.',
  },
  {
    job: '공공기관 행정', family: '공공·행정',
    keywords: ['행정', '공공', '정책', '민원', '공기업', 'ncs', '봉사', '지역', '제도', '문서'],
    need: { detail: 5, execution: 4, communication: 4, collaboration: 4, empathy: 3 },
    overview: '공공기관에서 사업·예산·민원·문서를 관리하며 정책을 현장에서 실행한다.',
    skills: ['NCS 직업기초능력', '전공(경영·경제·행정·법)', '공문서 작성', '엑셀', '정책·기관 이해'],
    certs: ['한국사능력검정', '컴퓨터활용능력', '토익(기관별 기준)'],
    projects: ['청년인턴·행정 실습 경험', '정책 제안 공모전', '지역 사회 봉사·사업 운영'],
    projectTitles: ['청년인턴·행정 실습', '정책 제안 공모전', '지역 봉사·사업 운영'],
    hiring: 'NCS 필기 → 면접 구조의 상·하반기 공채가 중심이다. 기관별 가산 자격을 확인해야 한다.',
  },
];

/** 다른 화면·예전 데이터에서 쓰던 이름 → 내장 직무 이름 */
const ALIAS: Record<string, string> = {
  서비스기획자: '서비스 기획자(PM)', 상품기획pm: '서비스 기획자(PM)', pm: '서비스 기획자(PM)', 기획자: '서비스 기획자(PM)',
  uxui디자이너: 'UX/UI 디자이너', ux디자이너: 'UX/UI 디자이너', ui디자이너: 'UX/UI 디자이너',
  ai머신러닝엔지니어: 'ML/AI 엔지니어', 머신러닝엔지니어: 'ML/AI 엔지니어', ai엔지니어: 'ML/AI 엔지니어', mlai엔지니어: 'ML/AI 엔지니어',
  qa엔지니어: 'QA(품질 관리)', qa: 'QA(품질 관리)', 품질관리: 'QA(품질 관리)',
  회계: '재무·회계', 재무: '재무·회계', 공기업사무: '공공기관 행정', 공무원: '공공기관 행정',
  hr: '인사(HR)', 인사: '인사(HR)', 채용담당: '인사(HR)', pr: 'PR·홍보', 홍보: 'PR·홍보', 제휴: '제휴·파트너십',
  sns마케터: '콘텐츠 마케터', 그로스마케터: '퍼포먼스 마케터',
};
/** 비교용 이름: 공백·가운뎃점·괄호·슬래시를 지우고 소문자로 */
export const normJobName = (x: string) => x.replace(/[\s·・()\/]/g, '').toLowerCase();

/** 이름(표기가 조금 달라도)으로 내장 직무를 찾는다 */
export const findJob = (name: string): JobInfo | undefined => {
  const n = normJobName(name);
  if (!n) return undefined;
  const alias = ALIAS[n];
  return JOBS.find((j) => normJobName(j.job) === n)
    ?? (alias ? JOBS.find((j) => j.job === alias) : undefined)
    ?? JOBS.find((j) => { const m = normJobName(j.job.replace(/\(.*\)/, '')); return m.length >= 3 && (n.includes(m) || m.includes(n)); });
};
/** 내장 직무 이름으로 맞춘다 (없으면 그대로) */
export const canonicalJob = (name: string) => findJob(name)?.job ?? name.trim();

/** 내장 지식으로 4단계 로드맵을 만든다 (웹 조사를 못 할 때) */
export function baseStages(j: JobInfo): RoadmapStage[] {
  return [
    { stage: '1단계 직무 이해·기초', period: '1~2개월', goal: `${j.job}이(가) 하는 일을 알고 기초 역량을 익힌다`,
      actions: [`현직자 인터뷰·직무 소개 글로 하는 일 정리`, ...j.skills.slice(0, 2).map((s) => `${s} 기초 학습`)], output: '직무 분석 노트' },
    { stage: '2단계 핵심 역량 쌓기', period: '2~4개월', goal: '채용 공고에 자주 나오는 역량을 갖춘다',
      actions: [...j.skills.slice(2, 5).map((s) => `${s} 익히기`), ...(j.certs[0] ? [`${j.certs[0]} 준비`] : [])], output: j.certs[0] ? `${j.certs[0]} 취득` : '학습 기록' },
    { stage: '3단계 실전 경험', period: '3~6개월', goal: '직무와 닮은 일을 직접 해 본다',
      actions: j.projects.slice(0, 3), output: '포트폴리오 1~2건' },
    { stage: '4단계 지원 준비', period: '지원 3개월 전', goal: '경험을 직무 언어로 정리해 지원한다',
      actions: ['경험을 STAR(상황·과제·행동·결과)로 정리', '지원 기업 공고의 우대 사항과 내 경험 맞춰 보기', '인턴·현장실습 지원'], output: '이력서·포트폴리오·자기소개서' },
  ];
}
