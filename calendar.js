// CoordiMate Calendar & Schedule Management Module

const STORAGE_SCHED_KEY = 'coordimate_schedules';
const STORAGE_NOTIF_KEY = 'coordimate_notifications';

export function getSchedules() {
    return JSON.parse(localStorage.getItem(STORAGE_SCHED_KEY)) || {};
}

export function saveSchedules(schedules) {
    localStorage.setItem(STORAGE_SCHED_KEY, JSON.stringify(schedules));
}

export function getTeamSchedules(teamCode) {
    const schedules = getSchedules();
    return schedules[teamCode] || [];
}

export function addSchedule(teamCode, title, type, date) {
    const schedules = getSchedules();
    if (!schedules[teamCode]) schedules[teamCode] = [];

    const newSched = {
        id: 'sched_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        title,
        type, // 'assignment', 'presentation', 'meeting', 'etc'
        date
    };

    schedules[teamCode].push(newSched);
    saveSchedules(schedules);
    
    // Re-check alerts when a new schedule is added
    triggerNotificationsCheck(teamCode);
    
    return newSched;
}

export function deleteSchedule(teamCode, schedId) {
    const schedules = getSchedules();
    if (schedules[teamCode]) {
        schedules[teamCode] = schedules[teamCode].filter(s => s.id !== schedId);
        saveSchedules(schedules);
        triggerNotificationsCheck(teamCode);
    }
}

// Notification Alert Logic (D-7, D-3, D-1)
export function getNotifications() {
    return JSON.parse(localStorage.getItem(STORAGE_NOTIF_KEY)) || [];
}

export function saveNotifications(notifs) {
    localStorage.setItem(STORAGE_NOTIF_KEY, JSON.stringify(notifs));
}

export function triggerNotificationsCheck(teamCode) {
    if (!teamCode) return;
    const teamScheds = getTeamSchedules(teamCode);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let notifs = [];

    teamScheds.forEach(sched => {
        const due = new Date(sched.date);
        due.setHours(0, 0, 0, 0);
        const diffTime = due - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let urgency = 'normal';
        let alertMessage = '';

        if (diffDays === 7) {
            alertMessage = `[D-7] "${sched.title}" 일정이 일주일 남았습니다.`;
        } else if (diffDays === 3) {
            alertMessage = `[D-3] "${sched.title}" 일정이 3일 남았습니다. 준비 상황을 점검하세요!`;
            urgency = 'warning';
        } else if (diffDays === 1) {
            alertMessage = `[D-1] "${sched.title}" 일정이 단 하루 남았습니다. 최종 확인이 필요합니다!`;
            urgency = 'urgent';
        } else if (diffDays === 0) {
            alertMessage = `[D-Day] 오늘은 "${sched.title}" 당일입니다.`;
            urgency = 'urgent';
        }

        if (alertMessage) {
            notifs.push({
                id: `notif_${sched.id}_${diffDays}`,
                message: alertMessage,
                date: new Date().toLocaleDateString(),
                urgency,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
        }
    });

    saveNotifications(notifs);
    updateNotificationBadge();
}

export function updateNotificationBadge() {
    const notifs = getNotifications();
    const badge = document.getElementById('notification-badge');
    const listContainer = document.getElementById('notification-list');

    if (notifs.length > 0) {
        badge.textContent = notifs.length;
        badge.style.display = 'flex';

        listContainer.innerHTML = notifs.map(n => `
            <div class="notif-item ${n.urgency === 'urgent' ? 'urgent' : (n.urgency === 'warning' ? 'warning' : '')}">
                <span>${n.message}</span>
                <span class="notif-time">${n.time}</span>
            </div>
        `).join('');
    } else {
        badge.style.display = 'none';
        listContainer.innerHTML = `<div class="notif-empty">알림이 없습니다.</div>`;
    }
}

// Global Calendar UI state
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-11

export function renderCalendarView(container, activeTeam, refreshCallback) {
    if (!activeTeam) {
        container.innerHTML = `
            <div class="glass-panel" style="padding: 40px; text-align: center; color: var(--text-muted);">
                <i data-lucide="shield-alert" style="width: 48px; height: 48px; margin-bottom: 16px;"></i>
                <p>활성화된 팀이 없습니다. 팀 관리 탭에서 팀을 선택하거나 생성해 주세요.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    const teamScheds = getTeamSchedules(activeTeam.code);

    // Calculate calendar parameters
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0: Sun, 1: Mon...
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevTotalDays = new Date(currentYear, currentMonth, 0).getDate();

    const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];
    const dayLabels = ["일", "월", "화", "수", "목", "금", "토"];

    // Calendar grid HTML generation
    let cellsHtml = '';

    // Day labels header
    const labelsHtml = dayLabels.map(day => `<div class="calendar-day-label">${day}</div>`).join('');

    // Previous month filler days
    for (let i = firstDayIndex; i > 0; i--) {
        const dateNum = prevTotalDays - i + 1;
        cellsHtml += `
            <div class="calendar-cell other-month">
                <div class="calendar-date-number">${dateNum}</div>
            </div>
        `;
    }

    // Current month days
    const today = new Date();
    for (let day = 1; day <= totalDays; day++) {
        const isToday = today.getDate() === day && today.getMonth() === currentMonth && today.getFullYear() === currentYear;
        
        // Date formatting: YYYY-MM-DD
        const formattedMonth = String(currentMonth + 1).padStart(2, '0');
        const formattedDay = String(day).padStart(2, '0');
        const dateStr = `${currentYear}-${formattedMonth}-${formattedDay}`;

        // Get schedules for this date
        const dayScheds = teamScheds.filter(s => s.date === dateStr);
        const badgesHtml = dayScheds.map(s => `
            <span class="event-badge ${s.type}" title="${s.title}">${s.title}</span>
        `).join('');

        cellsHtml += `
            <div class="calendar-cell ${isToday ? 'today' : ''}">
                <div class="calendar-date-number">${day}</div>
                <div class="calendar-event-badges">
                    ${badgesHtml}
                </div>
            </div>
        `;
    }

    // Next month filler days to complete grid (multiples of 7)
    const totalCells = firstDayIndex + totalDays;
    const nextDaysNeeded = 42 - totalCells; // 6 rows grid
    for (let i = 1; i <= nextDaysNeeded; i++) {
        cellsHtml += `
            <div class="calendar-cell other-month">
                <div class="calendar-date-number">${i}</div>
            </div>
        `;
    }

    // List of schedules rendering (right-side)
    // Sort schedules by date ascending
    const sortedScheds = [...teamScheds].sort((a, b) => new Date(a.date) - new Date(b.date));
    let schedsListHtml = sortedScheds.map(s => {
        const typeNames = {
            assignment: '과제 제출',
            presentation: '발표',
            meeting: '회의 일정',
            etc: '기타'
        };
        return `
            <div class="sched-item">
                <div class="sched-info">
                    <span class="sched-title-text">${s.title}</span>
                    <div class="sched-meta-text">
                        <span class="sched-tag ${s.type}">${typeNames[s.type]}</span>
                        <span>${s.date}</span>
                    </div>
                </div>
                <button class="btn-icon-only btn-delete-sched" data-id="${s.id}" style="width: 28px; height: 28px;">
                    <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                </button>
            </div>
        `;
    }).join('');

    if (teamScheds.length === 0) {
        schedsListHtml = `
            <div style="text-align: center; padding: 24px; color: var(--text-muted); font-size: 0.85rem;">
                등록된 일정이 없습니다.
            </div>
        `;
    }

    container.innerHTML = `
        <div class="calendar-layout">
            <div class="glass-panel calendar-grid-card">
                <div class="calendar-header-ctrls">
                    <h3 style="font-size: 1.25rem;">${currentYear}년 ${monthNames[currentMonth]}</h3>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-secondary btn-icon-only" id="btn-cal-prev" style="width: 32px; height: 32px;">
                            <i data-lucide="chevron-left" style="width: 16px; height: 16px;"></i>
                        </button>
                        <button class="btn btn-secondary btn-icon-only" id="btn-cal-next" style="width: 32px; height: 32px;">
                            <i data-lucide="chevron-right" style="width: 16px; height: 16px;"></i>
                        </button>
                    </div>
                </div>
                <div class="calendar-grid">
                    ${labelsHtml}
                    ${cellsHtml}
                </div>
            </div>

            <div class="glass-panel schedule-list-panel">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3>일정 목록</h3>
                    <button class="btn btn-primary" id="btn-trigger-create-schedule" style="padding: 6px 12px; font-size: 0.8rem;">
                        <i data-lucide="plus"></i>
                        일정 등록
                    </button>
                </div>
                <div class="schedule-list-scroller">
                    ${schedsListHtml}
                </div>
            </div>
        </div>
    `;

    lucide.createIcons();

    // Event listeners for Calendar navigations
    document.getElementById('btn-cal-prev').addEventListener('click', () => {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        renderCalendarView(container, activeTeam, refreshCallback);
    });

    document.getElementById('btn-cal-next').addEventListener('click', () => {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        renderCalendarView(container, activeTeam, refreshCallback);
    });

    // Delete schedule event
    container.querySelectorAll('.btn-delete-sched').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            if (confirm('이 일정을 삭제하시겠습니까?')) {
                deleteSchedule(activeTeam.code, id);
                renderCalendarView(container, activeTeam, refreshCallback);
            }
        });
    });

    // Modal Trigger
    document.getElementById('btn-trigger-create-schedule').addEventListener('click', () => {
        document.getElementById('form-create-schedule').reset();
        document.getElementById('modal-overlay').classList.remove('modal-hidden');
        document.getElementById('modal-create-schedule').classList.remove('modal-hidden');
    });
}
