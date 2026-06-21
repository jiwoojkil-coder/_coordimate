// CoordiMate Tasks (Kanban Board) Management Module

const STORAGE_TASKS_KEY = 'coordimate_tasks';

export function getTasks() {
    return JSON.parse(localStorage.getItem(STORAGE_TASKS_KEY)) || {};
}

export function saveTasks(tasks) {
    localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
}

export function getTeamTasks(teamCode) {
    const tasks = getTasks();
    return tasks[teamCode] || [];
}

export function addTask(teamCode, title, desc, assigneeId, dueDate) {
    const tasks = getTasks();
    if (!tasks[teamCode]) tasks[teamCode] = [];

    const newTask = {
        id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        title,
        desc,
        assigneeId,
        dueDate,
        status: 'todo' // 'todo', 'in_progress', 'done'
    };

    tasks[teamCode].push(newTask);
    saveTasks(tasks);
    return newTask;
}

export function moveTaskStatus(teamCode, taskId, direction) {
    const tasks = getTasks();
    const teamTasks = tasks[teamCode] || [];
    const taskIndex = teamTasks.findIndex(t => t.id === taskId);

    if (taskIndex !== -1) {
        const currentStatus = teamTasks[taskIndex].status;
        let newStatus = currentStatus;

        if (direction === 'forward') {
            if (currentStatus === 'todo') newStatus = 'in_progress';
            else if (currentStatus === 'in_progress') newStatus = 'done';
        } else if (direction === 'backward') {
            if (currentStatus === 'done') newStatus = 'in_progress';
            else if (currentStatus === 'in_progress') newStatus = 'todo';
        }

        teamTasks[taskIndex].status = newStatus;
        tasks[teamCode] = teamTasks;
        saveTasks(tasks);
    }
}

export function deleteTask(teamCode, taskId) {
    const tasks = getTasks();
    if (tasks[teamCode]) {
        tasks[teamCode] = tasks[teamCode].filter(t => t.id !== taskId);
        saveTasks(tasks);
    }
}

// Calculate Progress Metrics
export function getTeamProgressMetrics(teamCode) {
    const teamTasks = getTeamTasks(teamCode);
    const total = teamTasks.length;
    if (total === 0) return { percent: 0, completed: 0, total: 0 };

    const completed = teamTasks.filter(t => t.status === 'done').length;
    const percent = Math.round((completed / total) * 100);

    return { percent, completed, total };
}

export function getMemberProgressMetrics(teamCode, members) {
    const teamTasks = getTeamTasks(teamCode);
    const metrics = [];

    members.forEach(member => {
        const memberTasks = teamTasks.filter(t => t.assigneeId === member.studentId);
        const total = memberTasks.length;
        const completed = memberTasks.filter(t => t.status === 'done').length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

        metrics.push({
            studentId: member.studentId,
            name: member.name,
            dept: member.dept,
            total,
            completed,
            percent
        });
    });

    return metrics;
}

export function renderTasksView(container, activeTeam, refreshCallback) {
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

    const teamTasks = getTeamTasks(activeTeam.code);
    const todoTasks = teamTasks.filter(t => t.status === 'todo');
    const inProgressTasks = teamTasks.filter(t => t.status === 'in_progress');
    const doneTasks = teamTasks.filter(t => t.status === 'done');

    const renderCard = (task) => {
        const assignee = activeTeam.members.find(m => m.studentId === task.assigneeId) || { name: '알 수 없음' };
        
        // Calculate D-Day
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(task.dueDate);
        due.setHours(0, 0, 0, 0);
        const diffTime = due - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        let dDayText = `D-${diffDays}`;
        let isUrgent = false;

        if (diffDays === 0) {
            dDayText = 'D-Day';
            isUrgent = true;
        } else if (diffDays < 0) {
            dDayText = `D+${Math.abs(diffDays)} (지연)`;
            isUrgent = true;
        } else if (diffDays <= 3) {
            isUrgent = true;
        }

        return `
            <div class="task-card" data-id="${task.id}">
                <div class="task-card-header">
                    <h4 class="task-card-title">${task.title}</h4>
                    <div class="task-actions">
                        ${task.status !== 'todo' ? `
                            <button class="btn-task-action btn-move-prev" data-id="${task.id}" title="이전 단계로 이동">
                                <i data-lucide="chevron-left" style="width: 14px; height: 14px;"></i>
                            </button>
                        ` : ''}
                        ${task.status !== 'done' ? `
                            <button class="btn-task-action btn-move-next" data-id="${task.id}" title="다음 단계로 이동">
                                <i data-lucide="chevron-right" style="width: 14px; height: 14px;"></i>
                            </button>
                        ` : ''}
                        <button class="btn-task-action btn-delete-task" data-id="${task.id}" title="업무 삭제">
                            <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                        </button>
                    </div>
                </div>
                <p class="task-card-desc">${task.desc || '업무 상세 설명이 없습니다.'}</p>
                <div class="task-card-footer">
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <div class="task-assignee-avatar" title="${assignee.name}">${assignee.name.charAt(0)}</div>
                        <span style="color: var(--text-muted); font-size: 0.8rem;">${assignee.name}</span>
                    </div>
                    <div class="task-due-date ${isUrgent && task.status !== 'done' ? 'urgent' : ''}">
                        <i data-lucide="calendar-days" style="width: 12px; height: 12px;"></i>
                        <span>${dDayText}</span>
                    </div>
                </div>
            </div>
        `;
    };

    container.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
            <div>
                <h3>칸반 업무 보드</h3>
                <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">팀원들의 업무 진행 상황을 한눈에 관리하고 트래킹합니다.</p>
            </div>
            <button class="btn btn-primary" id="btn-trigger-create-task">
                <i data-lucide="plus"></i>
                업무 등록
            </button>
        </div>

        <div class="tasks-board">
            <!-- To Do Column -->
            <div class="kanban-column">
                <div class="kanban-header">
                    <span class="kanban-title">
                        <i data-lucide="circle" style="color: var(--text-muted); width: 16px; height: 16px;"></i>
                        시작 전
                    </span>
                    <span class="column-badge">${todoTasks.length}</span>
                </div>
                <div class="kanban-cards-list" id="col-todo">
                    ${todoTasks.map(renderCard).join('')}
                </div>
            </div>

            <!-- In Progress Column -->
            <div class="kanban-column">
                <div class="kanban-header">
                    <span class="kanban-title">
                        <i data-lucide="loader" style="color: var(--color-warning); width: 16px; height: 16px;"></i>
                        진행 중
                    </span>
                    <span class="column-badge">${inProgressTasks.length}</span>
                </div>
                <div class="kanban-cards-list" id="col-inprogress">
                    ${inProgressTasks.map(renderCard).join('')}
                </div>
            </div>

            <!-- Done Column -->
            <div class="kanban-column">
                <div class="kanban-header">
                    <span class="kanban-title">
                        <i data-lucide="check-circle-2" style="color: var(--color-success); width: 16px; height: 16px;"></i>
                        완료
                    </span>
                    <span class="column-badge">${doneTasks.length}</span>
                </div>
                <div class="kanban-cards-list" id="col-done">
                    ${doneTasks.map(renderCard).join('')}
                </div>
            </div>
        </div>
    `;

    lucide.createIcons();

    // Event: Move Task Next
    container.querySelectorAll('.btn-move-next').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const taskId = btn.getAttribute('data-id');
            moveTaskStatus(activeTeam.code, taskId, 'forward');
            refreshCallback();
        });
    });

    // Event: Move Task Prev
    container.querySelectorAll('.btn-move-prev').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const taskId = btn.getAttribute('data-id');
            moveTaskStatus(activeTeam.code, taskId, 'backward');
            refreshCallback();
        });
    });

    // Event: Delete Task
    container.querySelectorAll('.btn-delete-task').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const taskId = btn.getAttribute('data-id');
            if (confirm('이 업무를 삭제하시겠습니까?')) {
                deleteTask(activeTeam.code, taskId);
                refreshCallback();
            }
        });
    });

    // Modal Trigger
    const modalOverlay = document.getElementById('modal-overlay');
    const modalCreateTask = document.getElementById('modal-create-task');
    const assigneeSelect = document.getElementById('task-assignee');

    // Populate members in task assignee dropdown
    assigneeSelect.innerHTML = '<option value="">담당 팀원을 선택하세요</option>' + 
        activeTeam.members.map(m => `
            <option value="${m.studentId}">${m.name} (${m.dept})</option>
        `).join('');

    document.getElementById('btn-trigger-create-task').addEventListener('click', () => {
        // Reset and show
        document.getElementById('form-create-task').reset();
        modalOverlay.classList.remove('modal-hidden');
        modalCreateTask.classList.remove('modal-hidden');
    });
}
