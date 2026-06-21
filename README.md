# CoordiMate - 깃허브 배포용 저장소 🚀

대학생 조별과제 지원 서비스 **CoordiMate**의 GitHub Pages 배포 전용 저장소 템플릿입니다. 

이 저장소는 GitHub Pages 환경에 맞추어 설계되었으며, 코드를 GitHub에 업로드(Push)하는 즉시 **GitHub Actions**를 통해 정적 웹 서버 없이 전 세계 어디서나 접속할 수 있는 실 배포 링크가 자동으로 제공됩니다.

* **데모 사이트 링크 예시**: `https://<사용자이름>.github.io/<저장소이름>/`

---

## 🛠️ GitHub Pages 자동 배포 적용 방법

이 프로젝트에는 `.github/workflows/deploy.yml` 파일이 포함되어 있어 깃허브 원격 저장소에 푸시하면 자동으로 배포 파이프라인이 구동됩니다. 정상적인 배포를 위해 GitHub 저장소 페이지에서 아래 설정을 1회 진행해 주셔야 합니다.

### 1단계: GitHub Pages 소스 설정 변경
1. 본인의 **GitHub 저장소(Repository) 페이지**로 접속합니다.
2. 상단 탭에서 **Settings (설정)** ➔ 좌측 사이드바에서 **Pages**를 클릭합니다.
3. **Build and deployment** 항목의 **Source** 옵션을 찾습니다.
4. 기본값인 `Deploy from a branch`에서 **`GitHub Actions`**로 옵션을 변경해 줍니다. 
   *(이 설정을 통해 저장소에 내장된 `.github/workflows/deploy.yml` 파일이 배포 역할을 대신하게 됩니다.)*

### 2단계: 코드 푸시 및 배포 확인
1. 로컬 배포 폴더(`coordimate-deploy`)의 소스 코드를 깃허브 `main` 브랜치에 푸시합니다.
2. 깃허브 저장소 페이지의 **Actions** 탭으로 이동하면 `Deploy to GitHub Pages` 워크플로우가 자동으로 실행 중인 것을 확인할 수 있습니다.
3. 빌드 및 배포가 완료(초록색 체크 아이콘 표시)되면 Pages 설정 화면 또는 Actions 요약창에 활성화된 실 서버 데모 링크가 노출됩니다.

---

## 📂 배포 프로젝트 구조

```text
coordimate-deploy/
├── index.html          # 메인 SPA 뷰 레이아웃 및 모달 마크업
├── package.json        # 실행 스크립트 정의 설정 파일
├── .gitignore          # 깃 업로드 제외 설정 파일
├── README.md           # [배포용] GitHub Pages 자동 배포 가이드 문서
├── .github/
│   └── workflows/
│       └── deploy.yml  # [배포용] GitHub Actions 자동 배포 파이프라인 설정 파일
├── css/
│   └── styles.css      # Glassmorphic 디자인 시스템 및 글로벌 스타일시트
└── js/
    ├── app.js          # 라우터, 모달 및 알림 초기화 등 앱의 코어 컨트롤러
    ├── auth.js         # 회원가입, 로그인 등 사용자 인증 로듈
    ├── calendar.js     # 캘린더 드로잉 및 D-Day 알림 트리거 모듈
    ├── dashboard.js    # 기여도 차트 및 진행률 요약 대시보드 모듈
    ├── meetings.js     # 회의록 저장 및 AI 요약, 칸반 업무 자동 이관 모듈
    ├── roles.js        # R&R 역할 분배 및 배정 카드 모듈
    ├── tasks.js        # 칸반 보드 업무 등록 및 상태 트래킹 모듈
    └── teams.js        # 팀 생성, 참여 및 멤버 리스트 렌더링 모듈
```

---

## 🎨 기술 스택 및 서비스 상세 안내
이 앱은 순수 프론트엔드 기술인 HTML5, CSS3, Vanilla JS(ES Modules) 및 LocalStorage를 사용하여 설계되었습니다. 자세한 기능별 명세 및 설명은 데스크톱 전용 프로젝트의 설명서 또는 [http://localhost:3000](http://localhost:3000) 로컬 실행을 참조해 주세요.
