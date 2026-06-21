// CoordiMate Dashboard Module

import { getTeamTasks, getTeamProgressMetrics, getMemberProgressMetrics } from './tasks.js';
import { getTeamSchedules } from './calendar.js';
import { getTeamMeetings } from './meetings.js';

let dashboardChart = null;

export function renderDashboardView(container, activeTeam, refreshCallback) {
    if (!activeTeam) {
        container.innerHTML = `
            <div class="glass-panel" style="padding: 40px; text-align: center; color: var(--text-muted);">
                <i data-lucide="shield-alert" style="width: 48px; height: 48px; margin-bottom: 16px;"></i>
                <p>소속된 팀이 없습니다. 팀 관리 탭에서 새로운 팀을 만들거나 초대 코드를 활용하여 참여해보세요!</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    const teamCode = activeTeam.code;
    const tasks = getTeamTasks(teamCode);
    const schedules = getTeamSchedules(teamCode);
    const meetings = getTeamMeetings(teamCode);

    // Calc metrics
    const progress = getTeamProgressMetrics(teamCode);
    const memberProgress = getMemberProgressMetrics(teamCode, activeTeam.members);

    // Summary Stat counts
    const totalTasksCount = tasks.length;
    const completedTasksCount = tasks.filter(t => t.status === 'done').length;
    const schedulesCount = schedules.length;
    const meetingsCount = meetings.length;

    // Upcoming deadlines with D-Day (sorted)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadlines = schedules.map(s => {
        const due = new Date(s.date);
        due.setHours(0, 0, 0, 0);
        const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
        return { ...s, diff };
    })
    .filter(s => s.diff >= 0) // only active/upcoming
    .sort((a, b) => a.diff - b.diff)
    .slice(0, 4); // top 4

    let deadlinesHtml = deadlines.map(d => {
        let badgeClass = 'info';
        let dDayText = `D-${d.diff}`;
        
        if (d.diff === 0) {
            dDayText = 'D-Day';
            badgeClass = 'urgent';
        } else if (d.diff <= 3) {
            badgeClass = 'warning';
        }

        return `
            <div class="deadline-item">
                <span class="d-day-badge ${badgeClass}">${dDayText}</span>
                <div class="deadline-info">
                    <span class="deadline-title">${d.title}</span>
                    <span class="deadline-date">${d.date}</span>
                </div>
            </div>
        `;
    }).join('');

    if (deadlines.length === 0) {
        deadlinesHtml = `
            <div style="text-align: center; padding: 20px; color: var(--text-muted); font-size: 0.8rem;">
                다가오는 일정이 없습니다.
            </div>
        `;
    }

    // Individual progress list
    const memberProgressHtml = memberProgress.map(m => `
        <div class="member-progress-item">
            <div class="member-progress-meta">
                <span>${m.name} (${m.completed}/${m.total} 완료)</span>
                <span style="font-weight: 700; color: var(--color-primary);">${m.percent}%</span>
            </div>
            <div class="member-progress-bar">
                <div class="member-progress-fill" style="width: ${m.percent}%; background-color: ${m.percent === 100 ? 'var(--color-success)' : 'var(--color-primary)'};"></div>
            </div>
        </div>
    `).join('');

    container.innerHTML = `
        <div class="dashboard-grid">
            <div class="dashboard-main">
                <!-- Summary cards -->
                <div class="stats-cards">
                    <div class="glass-panel stat-card">
                        <span class="stat-label">담당 전체 업무</span>
                        <span class="stat-value">${totalTasksCount}</span>
                        <span class="stat-desc">팀원에게 지정된 총 할 일</span>
                    </div>
                    <div class="glass-panel stat-card success">
                        <span class="stat-label">완료된 업무</span>
                        <span class="stat-value">${completedTasksCount}</span>
                        <span class="stat-desc">진행률: ${progress.percent}% 완료됨</span>
                    </div>
                    <div class="glass-panel stat-card warning">
                        <span class="stat-label">등록된 일정</span>
                        <span class="stat-value">${schedulesCount}</span>
                        <span class="stat-desc">기한 및 회의 약속</span>
                    </div>
                    <div class="glass-panel stat-card" style="position: relative;">
                        <span class="stat-label">회의록 개수</span>
                        <span class="stat-value">${meetingsCount}</span>
                        <span class="stat-desc">기록 및 AI 요약본</span>
                    </div>
                </div>

                <!-- Progress Meters -->
                <div class="glass-panel progress-panel">
                    <div class="progress-header">
                        <h3>조별과제 전체 진행도</h3>
                        <span class="progress-percentage">${progress.percent}%</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill team-progress-bar" style="width: ${progress.percent}%"></div>
                    </div>
                    <span style="font-size: 0.78rem; color: var(--text-muted);">
                        전체 업무 ${totalTasksCount}개 중 ${completedTasksCount}개 완료
                    </span>

                    <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 24px 0 16px 0;">

                    <h4>팀원별 개별 업무 진행 현황</h4>
                    <div class="member-progress-list">
                        ${memberProgressHtml}
                    </div>
                </div>
            </div>

            <div class="dashboard-side">
                <!-- Contribution donut chart -->
                <div class="glass-panel chart-panel">
                    <h3>팀 기여도 분석</h3>
                    <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 8px;">완료한 업무 배정 비율 기준 기여도 자동 시각화</p>
                    <div class="chart-container">
                        <canvas id="canvas-contribution"></canvas>
                        <div id="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); text-align: center; gap: 8px;">
                            <i data-lucide="pie-chart" style="width: 36px; height: 36px;"></i>
                            <span style="font-size: 0.8rem; padding: 0 16px;">완료한 업무가 존재할 때 기여도 차트가 자동 렌더링됩니다.</span>
                        </div>
                    </div>
                </div>

                <!-- Upcoming deadlines widget -->
                <div class="glass-panel upcoming-deadlines-panel">
                    <h3>다가오는 일정 (D-Day)</h3>
                    <div class="deadline-list">
                        ${deadlinesHtml}
                    </div>
                </div>
            </div>
        </div>
    `;

    lucide.createIcons();

    // Render Contribution chart.js
    const ctx = document.getElementById('canvas-contribution').getContext('2d');
    
    if (dashboardChart) {
        dashboardChart.destroy();
    }

    const chartPlaceholder = document.getElementById('chart-placeholder');
    const canvasEl = document.getElementById('canvas-contribution');

    // Filter members with at least 1 completed task
    const activeContributors = memberProgress.filter(m => m.completed > 0);

    if (activeContributors.length === 0) {
        canvasEl.style.display = 'none';
        chartPlaceholder.style.display = 'flex';
    } else {
        canvasEl.style.display = 'block';
        chartPlaceholder.style.display = 'none';

        const labels = activeContributors.map(m => m.name);
        const data = activeContributors.map(m => m.completed);
        const colors = [
            '#6366f1', // Indigo
            '#10b981', // Aqua-mint
            '#f59e0b', // Warning orange
            '#3b82f6', // Info Blue
            '#ec4899', // Pink Accent
            '#a855f7'  // Purple
        ];

        dashboardChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors.slice(0, labels.length),
                    borderColor: '#111726',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#f3f4f6',
                            font: {
                                family: 'Inter',
                                size: 10
                            },
                            padding: 10
                        }
                    }
                }
            }
        });
    }
}
