// CoordiMate App Core Controller & Router

import { initAuth, checkAuthState, getCurrentUser } from './auth.js';
import { getActiveTeamDetails, getMyTeams, setActiveTeamCode, renderTeamsView, createTeam, joinTeam } from './teams.js';
import { renderRolesView } from './roles.js';
import { renderTasksView, addTask } from './tasks.js';
import { renderCalendarView, addSchedule, triggerNotificationsCheck, getNotifications, saveNotifications } from './calendar.js';
import { renderMeetingsView, saveMeeting } from './meetings.js';
import { renderDashboardView } from './dashboard.js';

// ==========================================
// 1. Initialize Mock Data for Quick Start
// ==========================================
function initializeMockData() {
    // 1. Users
    if (!localStorage.getItem('coordimate_users')) {
        const mockUsers = {
            "202112345": { studentId: "202112345", name: "김지우", dept: "컴퓨터공학과", password: "123" },
            "202123456": { studentId: "202123456", name: "이민수", dept: "컴퓨터공학과", password: "123" },
            "202134567": { studentId: "202134567", name: "박서연", dept: "디자인융합학과", password: "123" },
            "202145678": { studentId: "202145678", name: "최유진", dept: "소프트웨어학과", password: "123" }
        };
        localStorage.setItem('coordimate_users', JSON.stringify(mockUsers));
    }
    
    // 2. Teams
    if (!localStorage.getItem('coordimate_teams')) {
        const mockTeams = {
            "CM-994A": {
                code: "CM-994A",
                name: "종합설계프로젝트 3조",
                subject: "컴퓨터종합설계",
                desc: "2026학년도 1학기 졸업 작품 설계 3조 협업 공간입니다. 웹 서비스 개발 및 배포를 목표로 합니다.",
                creatorId: "202112345",
                members: [
                    { studentId: "202112345", name: "김지우", dept: "컴퓨터공학과" },
                    { studentId: "202123456", name: "이민수", dept: "컴퓨터공학과" },
                    { studentId: "202134567", name: "박서연", dept: "디자인융합학과" },
                    { studentId: "202145678", name: "최유진", dept: "소프트웨어학과" }
                ]
            }
        };
        localStorage.setItem('coordimate_teams', JSON.stringify(mockTeams));
        localStorage.setItem('coordimate_active_team', "CM-994A");
    }

    // 3. Roles
    if (!localStorage.getItem('coordimate_roles')) {
        const mockRoles = {
            "CM-994A": [
                { id: "role_1", name: "발표", studentId: "202123456" },
                { id: "role_2", name: "자료조사", studentId: "202145678" },
                { id: "role_3", name: "PPT 제작", studentId: "202134567" },
                { id: "role_4", name: "보고서 작성", studentId: "202112345" }
            ]
        };
        localStorage.setItem('coordimate_roles', JSON.stringify(mockRoles));
    }

    // 4. Tasks
    if (!localStorage.getItem('coordimate_tasks')) {
        const getFutureDate = (days) => {
            const d = new Date();
            d.setDate(d.getDate() + days);
            return d.toISOString().split('T')[0];
        };

        const mockTasks = {
            "CM-994A": [
                { id: "task_1", title: "최종 발표 대본 초안 작성", desc: "중간 보고서 내용을 기반으로 한 15분 분량 발표 스크립트 작성", assigneeId: "202123456", dueDate: getFutureDate(5), status: "todo" },
                { id: "task_2", title: "발표 PPT 템플릿 선정 및 목차 구성", desc: "피치덱 스타일의 다크 테마 템플릿 구성 및 목차 배치", assigneeId: "202134567", dueDate: getFutureDate(3), status: "todo" },
                { id: "task_3", title: "중간 보고서 통합 및 교정", desc: "각 팀원이 작성한 문서들을 통합하여 양식에 맞춰 하나의 PDF 파일로 교정", assigneeId: "202112345", dueDate: getFutureDate(1), status: "in_progress" },
                { id: "task_4", title: "기술 스택 조사 및 아키텍처 다이어그램 설계", desc: "React 및 Express 환경에서의 시스템 구성도 작성", assigneeId: "202145678", dueDate: getFutureDate(-2), status: "done" },
                { id: "task_5", title: "기능 요구사항 정의서 작성", desc: "로그인, 대시보드, 칸반보드 기능의 명세 작성 및 팀원 검수 완료", assigneeId: "202112345", dueDate: getFutureDate(-4), status: "done" }
            ]
        };
        localStorage.setItem('coordimate_tasks', JSON.stringify(mockTasks));
    }

    // 5. Schedules
    if (!localStorage.getItem('coordimate_schedules')) {
        const getFutureDate = (days) => {
            const d = new Date();
            d.setDate(d.getDate() + days);
            return d.toISOString().split('T')[0];
        };

        const mockSchedules = {
            "CM-994A": [
                { id: "sched_1", title: "중간 보고서 제출 마감", type: "assignment", date: getFutureDate(1) },
                { id: "sched_2", title: "최종 프로젝트 발표일", type: "presentation", date: getFutureDate(7) },
                { id: "sched_3", title: "중간 성과 공유 및 피드백 회의", type: "meeting", date: getFutureDate(3) }
            ]
        };
        localStorage.setItem('coordimate_schedules', JSON.stringify(mockSchedules));
    }

    // 6. Meetings
    if (!localStorage.getItem('coordimate_meetings')) {
        const getPastDate = (days) => {
            const d = new Date();
            d.setDate(d.getDate() - days);
            return d.toISOString().split('T')[0];
        };

        const mockMeetings = {
            "CM-994A": [
                {
                    id: "meet_1",
                    title: "프로젝트 킥오프 및 기획 브레인스토밍 회의",
                    date: getPastDate(3),
                    attendees: ["202112345", "202123456", "202134567", "202145678"],
                    content: `주요 안건: 종합설계프로젝트 주제 결정 및 역할 분배\n\n회의 내용:\n1. 프로젝트 주제 선정: 대학생들의 조별과제를 효율적으로 서포트할 수 있는 협업 플랫폼인 'CoordiMate'를 기획하기로 합의함.\n2. 기술 스택 논의: 빠르고 간결하게 결과물을 보여주기 위해 HTML5, CSS3, ES Module JavaScript를 메인 스택으로 결정.\n3. 역할 분배(R&R):\n   - 보고서 작성: 김지우 팀원\n   - 발표 및 커뮤니케이션: 이민수 팀원\n   - UI/UX PPT 디자인: 박서연 팀원\n   - 자료조사 및 정보 분석: 최유진 팀원\n4. 향후 할 일:\n   - 김지우: 기능 요구사항 정의서 문서 초안 잡기 (~6/20)\n   - 최유진: 기존 협업 툴(Trello, Slack)의 장단점 및 차별성 분석 조사 (~6/22)\n   - 박서연: 서비스 로고 및 대시보드 화면 시안 기획 (~6/23)\n   - 이민수: 중간 발표 피치 구성 설계 (~6/24)`,
                    aiSummary: {
                        highlights: [
                            "대학생 조별과제 서포트 플랫폼 'CoordiMate'로 졸업 프로젝트 주제 확정",
                            "빠르고 직관적인 로컬 실행을 위해 HTML/CSS/JS 기반 SPA 개발 아키텍처 도입",
                            "각 팀원별 전공과 적성에 맞춘 4대 핵심 역할 배정 완료"
                        ],
                        decisions: [
                            "프로젝트 명칭을 'CoordiMate'로 정하고 대학생 맞춤형 5W1H 기능 기획에 동의함",
                            "Vanilla JS + localStorage 기반의 무서버 싱글페이지 웹앱 구조로 설계 타협 완료"
                        ],
                        todoList: [
                            { text: "김지우: 기능 요구사항 정의서 문서 초안 잡기", converted: true },
                            { text: "최유진: 기존 협업 툴의 장단점 및 차별성 분석 조사", converted: false },
                            { text: "박서연: 서비스 로고 및 대시보드 화면 시안 기획", converted: false },
                            { text: "이민수: 중간 발표 피치 구성 설계", converted: false }
                        ]
                    }
                }
            ]
        };
        localStorage.setItem('coordimate_meetings', JSON.stringify(mockMeetings));
    }
}

// ==========================================
// 2. Global State & Routing
// ==========================================
const views = {
    dashboard: renderDashboardView,
    teams: renderTeamsView,
    roles: renderRolesView,
    tasks: renderTasksView,
    calendar: renderCalendarView,
    meetings: renderMeetingsView
};

function handleRouting() {
    const hash = window.location.hash.substring(1) || 'dashboard';
    const appView = document.getElementById('app-view');
    const viewTitle = document.getElementById('view-title');
    
    const currentUser = getCurrentUser();
    if (!currentUser) return; // auth handles redirect

    const activeTeam = getActiveTeamDetails();
    const renderFunc = views[hash];

    // Remove active from all nav items
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

    // Highlight current nav item
    const currentNav = document.getElementById(`nav-${hash}`);
    if (currentNav) currentNav.classList.add('active');

    // Update Header title
    const titleMap = {
        dashboard: '대시보드',
        teams: '팀 관리',
        roles: '역할 분배',
        tasks: '업무 관리 (Kanban)',
        calendar: '일정 관리',
        meetings: '회의록 & AI 요약'
    };
    viewTitle.textContent = titleMap[hash] || 'CoordiMate';

    // Render current view
    if (renderFunc) {
        renderFunc(appView, activeTeam, handleRouting);
    }
}

// ==========================================
// 3. Team Selector Management
// ==========================================
function populateTeamSelector() {
    const select = document.getElementById('sidebar-team-select');
    const currentUser = getCurrentUser();
    
    if (!currentUser) return;
    
    const myTeams = getMyTeams(currentUser.studentId);
    const activeCode = localStorage.getItem('coordimate_active_team');

    select.innerHTML = '<option value="">팀을 선택하세요</option>' + 
        myTeams.map(t => `<option value="${t.code}" ${t.code === activeCode ? 'selected' : ''}>${t.name}</option>`).join('');
}

// ==========================================
// 4. Modal Dialogs Management
// ==========================================
function initModals() {
    const overlay = document.getElementById('modal-overlay');
    const closeBtns = document.querySelectorAll('.btn-close-modal');

    const closeModal = () => {
        overlay.classList.add('modal-hidden');
        document.querySelectorAll('.modal-card').forEach(el => el.classList.add('modal-hidden'));
    };

    // Close on X click
    closeBtns.forEach(btn => btn.addEventListener('click', closeModal));

    // Close on overlay background click
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
    });

    // 1. Create Team Form Submission
    document.getElementById('form-create-team').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('team-name').value.trim();
        const subject = document.getElementById('team-subject').value.trim();
        const desc = document.getElementById('team-desc').value.trim();
        const currentUser = getCurrentUser();

        createTeam(name, subject, desc, currentUser);
        closeModal();
        
        populateTeamSelector();
        triggerNotificationsCheck(localStorage.getItem('coordimate_active_team'));
        handleRouting();
    });

    // 2. Join Team Form Submission
    const formJoin = document.getElementById('form-join-team');
    const joinError = document.getElementById('join-team-error');
    
    formJoin.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('invite-code').value.trim();
        const currentUser = getCurrentUser();

        try {
            joinTeam(code, currentUser);
            joinError.textContent = '';
            closeModal();
            
            populateTeamSelector();
            triggerNotificationsCheck(localStorage.getItem('coordimate_active_team'));
            handleRouting();
        } catch (err) {
            joinError.textContent = err.message;
        }
    });

    // 3. Create Task Form Submission
    document.getElementById('form-create-task').addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('task-title').value.trim();
        const desc = document.getElementById('task-desc').value.trim();
        const assignee = document.getElementById('task-assignee').value;
        const due = document.getElementById('task-due').value;
        const activeTeam = getActiveTeamDetails();

        addTask(activeTeam.code, title, desc, assignee, due);
        closeModal();
        handleRouting();
    });

    // 4. Create Schedule Form Submission
    document.getElementById('form-create-schedule').addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('sched-title').value.trim();
        const type = document.getElementById('sched-type').value;
        const date = document.getElementById('sched-date').value;
        const activeTeam = getActiveTeamDetails();

        addSchedule(activeTeam.code, title, type, date);
        closeModal();
        handleRouting();
    });

    // 5. Create/Edit Meeting Form Submission
    document.getElementById('form-create-meeting').addEventListener('submit', (e) => {
        e.preventDefault();
        const activeTeam = getActiveTeamDetails();
        const id = document.getElementById('meeting-edit-id').value;
        const title = document.getElementById('meeting-title').value.trim();
        const date = document.getElementById('meeting-date').value;
        const content = document.getElementById('meeting-content').value;

        // Collect checked attendees
        const checkedBoxes = document.querySelectorAll('input[name="meeting-attendees"]:checked');
        const attendees = Array.from(checkedBoxes).map(cb => cb.value);

        const saved = saveMeeting(activeTeam.code, {
            id: id || null,
            title,
            date,
            attendees,
            content
        });

        closeModal();
        handleRouting();
    });
}

// ==========================================
// 5. Notification Bell Dropdown Toggle
// ==========================================
function initNotifications() {
    const trigger = document.getElementById('notification-trigger');
    const dropdown = document.getElementById('notification-dropdown');
    const clearBtn = document.getElementById('btn-clear-notif');

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('active');
    });

    // Hide dropdown when clicking anywhere else
    document.addEventListener('click', () => {
        dropdown.classList.remove('active');
    });

    dropdown.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    clearBtn.addEventListener('click', () => {
        saveNotifications([]);
        updateNotificationBadge();
    });
}

// ==========================================
// 6. Application Bootstrapper
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Inject Mock Data on startup
    initializeMockData();

    // 2. Setup team selector events
    const teamSelect = document.getElementById('sidebar-team-select');
    teamSelect.addEventListener('change', (e) => {
        setActiveTeamCode(e.target.value);
        triggerNotificationsCheck(e.target.value);
        handleRouting();
    });

    // 3. Initialize routing and callback hooks
    const onLogin = (user) => {
        populateTeamSelector();
        const activeCode = localStorage.getItem('coordimate_active_team');
        if (activeCode) {
            triggerNotificationsCheck(activeCode);
        }
        handleRouting();
    };

    const onLogout = () => {
        // Cleanup active state
        setActiveTeamCode('');
        // Auth overlay auto-handles state UI via auth.js
    };

    initAuth(onLogin, onLogout);
    initModals();
    initNotifications();

    // Check routing on hash changes
    window.addEventListener('hashchange', handleRouting);

    // Initial routing bootstrap
    checkAuthState(onLogin, onLogout);
});
