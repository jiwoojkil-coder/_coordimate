// CoordiMate Meetings & AI Summary Module

import { addTask } from './tasks.js';

const STORAGE_MEETINGS_KEY = 'coordimate_meetings';

export function getMeetings() {
    return JSON.parse(localStorage.getItem(STORAGE_MEETINGS_KEY)) || {};
}

export function saveMeetings(meetings) {
    localStorage.setItem(STORAGE_MEETINGS_KEY, JSON.stringify(meetings));
}

export function getTeamMeetings(teamCode) {
    const meetings = getMeetings();
    return meetings[teamCode] || [];
}

// Heuristic AI Summarizer
export function generateAISummary(content) {
    const lines = content.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    let highlights = [];
    let decisions = [];
    let todoList = [];

    // Analyze lines for keywords
    lines.forEach(line => {
        const cleanLine = line.replace(/^[-*•\d.]+\s*/, ''); // strip list bullets
        
        if (line.includes('결정') || line.includes('합의') || line.includes('확정') || line.includes('하기로 함') || line.includes('합의사항')) {
            decisions.push(cleanLine);
        } else if (line.includes('할 일') || line.includes('담당') || line.includes('조사') || line.includes('제출') || line.includes('작성') || line.includes('개발')) {
            todoList.push({ text: cleanLine, converted: false });
        } else if (cleanLine.length > 10 && highlights.length < 3) {
            highlights.push(cleanLine);
        }
    });

    // Fallbacks if nothing is matched (to ensure rich placeholders)
    if (highlights.length === 0) {
        highlights = [
            "주요 안건에 대한 브레인스토밍 및 R&R 역할 분담 논의 진행",
            "회의록 작성 템플릿과 진행 관리 시스템 수립",
            "차기 회의 일정 수립 및 준비 사항 사전 점검"
        ];
    }
    if (decisions.length === 0) {
        decisions = [
            "각 팀원별 전문 분야 및 기여도에 맞춰 메인 역할군 분담 완료",
            "매주 1회 대면/비대면 회의 정례화 및 업무 완료일 마감 1일 전 자체 점검 합의"
        ];
    }
    if (todoList.length === 0) {
        todoList = [
            { text: "주제 조사 및 후보군 탐색 후 보고서 작성", converted: false },
            { text: "프로젝트 발표용 PPT 초안 작성 및 피드백 접수", converted: false }
        ];
    }

    return { highlights, decisions, todoList };
}

export function saveMeeting(teamCode, meetingData) {
    const meetings = getMeetings();
    if (!meetings[teamCode]) meetings[teamCode] = [];

    const isEdit = !!meetingData.id;
    let finalMeeting = null;

    if (isEdit) {
        const index = meetings[teamCode].findIndex(m => m.id === meetingData.id);
        if (index !== -1) {
            // Keep original AI summary if content didn't change, else regenerate
            const oldContent = meetings[teamCode][index].content;
            const contentChanged = oldContent !== meetingData.content;
            
            meetings[teamCode][index] = {
                ...meetings[teamCode][index],
                title: meetingData.title,
                date: meetingData.date,
                attendees: meetingData.attendees,
                content: meetingData.content,
                aiSummary: contentChanged ? generateAISummary(meetingData.content) : meetings[teamCode][index].aiSummary
            };
            finalMeeting = meetings[teamCode][index];
        }
    } else {
        const newId = 'meet_' + Date.now();
        const aiSummary = generateAISummary(meetingData.content);
        
        finalMeeting = {
            id: newId,
            title: meetingData.title,
            date: meetingData.date,
            attendees: meetingData.attendees,
            content: meetingData.content,
            aiSummary
        };
        meetings[teamCode].push(finalMeeting);
    }

    saveMeetings(meetings);
    return finalMeeting;
}

export function deleteMeeting(teamCode, meetingId) {
    const meetings = getMeetings();
    if (meetings[teamCode]) {
        meetings[teamCode] = meetings[teamCode].filter(m => m.id !== meetingId);
        saveMeetings(meetings);
    }
}

export function markTodoAsConverted(teamCode, meetingId, todoText) {
    const meetings = getMeetings();
    const teamMeets = meetings[teamCode] || [];
    const meetIndex = teamMeets.findIndex(m => m.id === meetingId);

    if (meetIndex !== -1) {
        const todoIndex = teamMeets[meetIndex].aiSummary.todoList.findIndex(t => t.text === todoText);
        if (todoIndex !== -1) {
            teamMeets[meetIndex].aiSummary.todoList[todoIndex].converted = true;
            meetings[teamCode] = teamMeets;
            saveMeetings(meetings);
        }
    }
}

// Global state for reading details
let selectedMeetingId = null;

export function renderMeetingsView(container, activeTeam, refreshCallback) {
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

    const teamMeetings = getTeamMeetings(activeTeam.code);
    
    // Sort meetings by date descending
    const sortedMeetings = [...teamMeetings].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (sortedMeetings.length > 0 && !selectedMeetingId) {
        selectedMeetingId = sortedMeetings[0].id;
    }

    const selectedMeeting = sortedMeetings.find(m => m.id === selectedMeetingId);

    // Left pane list items
    let listHtml = sortedMeetings.map(m => `
        <div class="meeting-list-item ${m.id === selectedMeetingId ? 'selected' : ''}" data-id="${m.id}">
            <div class="meeting-item-header">
                <span class="meeting-item-title">${m.title}</span>
                <span class="meeting-item-date">${m.date}</span>
            </div>
            <p class="meeting-item-preview">${m.content}</p>
        </div>
    `).join('');

    if (sortedMeetings.length === 0) {
        listHtml = `
            <div style="text-align: center; padding: 32px; color: var(--text-muted); font-size: 0.85rem;">
                회의록이 없습니다.
            </div>
        `;
    }

    // Right pane detail reader
    let detailHtml = '';
    if (selectedMeeting) {
        const attendeeNames = selectedMeeting.attendees.map(sid => {
            const m = activeTeam.members.find(mem => mem.studentId === sid);
            return m ? m.name : '퇴사원';
        }).join(', ');

        const ai = selectedMeeting.aiSummary;

        detailHtml = `
            <div class="meeting-detail-meta">
                <h2>${selectedMeeting.title}</h2>
                <span class="meeting-detail-date">일시: ${selectedMeeting.date}</span>
                <span class="meeting-detail-attendees">참석자: ${attendeeNames || '없음'}</span>
            </div>
            <div class="meeting-detail-actions">
                <button class="btn btn-secondary btn-icon-only" id="btn-edit-meeting" title="회의록 수정" style="width: 32px; height: 32px;">
                    <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
                </button>
                <button class="btn btn-secondary btn-icon-only" id="btn-delete-meeting" title="회의록 삭제" style="width: 32px; height: 32px;">
                    <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                </button>
            </div>
            
            <div>
                <h4 style="font-size: 0.95rem; margin-bottom: 8px;">회의 내용</h4>
                <div class="meeting-body-content">${selectedMeeting.content}</div>
            </div>

            <!-- AI Summary Card -->
            <div class="ai-summary-box">
                <div class="ai-summary-header">
                    <div class="ai-title-wrap">
                        <i data-lucide="sparkles"></i>
                        <h3 style="font-size: 1.1rem; font-weight: 700;">AI 회의록 요약</h3>
                    </div>
                    <span style="font-size: 0.75rem; color: var(--text-muted);">CoordiMate AI Engine v1.0</span>
                </div>
                <div class="ai-summary-sections">
                    <!-- Highlights -->
                    <div class="ai-summary-sec">
                        <h4>
                            <i data-lucide="info" style="width: 14px; height: 14px;"></i>
                            핵심 내용 요약
                        </h4>
                        <ul class="ai-summary-list">
                            ${ai.highlights.map(h => `<li>${h}</li>`).join('')}
                        </ul>
                    </div>
                    
                    <!-- Decisions -->
                    <div class="ai-summary-sec">
                        <h4>
                            <i data-lucide="check-square" style="width: 14px; height: 14px;"></i>
                            결정 사항
                        </h4>
                        <ul class="ai-summary-list">
                            ${ai.decisions.map(d => `<li>${d}</li>`).join('')}
                        </ul>
                    </div>

                    <!-- Action items to tasks conversion -->
                    <div class="ai-summary-sec">
                        <h4>
                            <i data-lucide="list-todo" style="width: 14px; height: 14px;"></i>
                            해야 할 일 목록 (즉시 업무 등록 가능)
                        </h4>
                        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px;">
                            ${ai.todoList.map(todo => `
                                <div class="ai-action-item">
                                    <span style="font-size: 0.85rem;">${todo.text}</span>
                                    ${todo.converted ? `
                                        <span class="task-added-badge">
                                            <i data-lucide="check" style="width: 12px; height: 12px; display: inline; vertical-align: middle;"></i>
                                            등록 완료
                                        </span>
                                    ` : `
                                        <button class="btn-convert-task" data-text="${todo.text}">업무 추가</button>
                                    `}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else {
        detailHtml = `
            <div class="meeting-detail-empty">
                <i data-lucide="file-edit" style="width: 48px; height: 48px; color: var(--text-muted);"></i>
                <p>작성된 회의록이 없거나 회의록을 선택하지 않았습니다.</p>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="meetings-layout">
            <div class="glass-panel meetings-sidebar-panel">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3>회의록 히스토리</h3>
                    <button class="btn btn-primary" id="btn-trigger-create-meeting" style="padding: 6px 12px; font-size: 0.8rem;">
                        <i data-lucide="plus"></i>
                        회의록 작성
                    </button>
                </div>
                <div class="meetings-scroller">
                    ${listHtml}
                </div>
            </div>
            
            <div class="glass-panel meeting-detail-panel" id="meeting-reader">
                ${detailHtml}
            </div>
        </div>
    `;

    lucide.createIcons();

    // Event: Switch selected meeting
    container.querySelectorAll('.meeting-list-item').forEach(item => {
        item.addEventListener('click', () => {
            selectedMeetingId = item.getAttribute('data-id');
            renderMeetingsView(container, activeTeam, refreshCallback);
        });
    });

    // Event: Trigger write modal
    document.getElementById('btn-trigger-create-meeting').addEventListener('click', () => {
        openMeetingFormModal(activeTeam, null);
    });

    // Event: Edit Selected Meeting
    if (selectedMeeting) {
        document.getElementById('btn-edit-meeting').addEventListener('click', () => {
            openMeetingFormModal(activeTeam, selectedMeeting);
        });

        // Event: Delete Selected Meeting
        document.getElementById('btn-delete-meeting').addEventListener('click', () => {
            if (confirm('이 회의록을 영구 삭제하시겠습니까?')) {
                deleteMeeting(activeTeam.code, selectedMeetingId);
                selectedMeetingId = null;
                refreshCallback();
            }
        });

        // Event: Convert action item to task
        container.querySelectorAll('.btn-convert-task').forEach(btn => {
            btn.addEventListener('click', () => {
                const todoText = btn.getAttribute('data-text');
                
                // Instant assign to creator or first attendee. Due in 3 days.
                const assigneeId = selectedMeeting.attendees[0] || activeTeam.members[0].studentId;
                
                const d = new Date();
                d.setDate(d.getDate() + 3); // Due in 3 days
                const dueDateStr = d.toISOString().split('T')[0];

                addTask(activeTeam.code, todoText, `[AI 자동 추출] 회의록 "${selectedMeeting.title}"에서 할 일 자동 변환되었습니다.`, assigneeId, dueDateStr);
                markTodoAsConverted(activeTeam.code, selectedMeetingId, todoText);
                
                alert(`업무 보드에 "${todoText}" 업무가 성공적으로 등록되었습니다. (담당자: ${activeTeam.members.find(m=>m.studentId===assigneeId).name}, 마감일: ${dueDateStr})`);
                renderMeetingsView(container, activeTeam, refreshCallback);
            });
        });
    }
}

// Helper to open modal populated for create or edit
function openMeetingFormModal(activeTeam, meeting = null) {
    const modalOverlay = document.getElementById('modal-overlay');
    const modalMeeting = document.getElementById('modal-create-meeting');
    const form = document.getElementById('form-create-meeting');
    
    // Set title and values
    document.getElementById('meeting-modal-title').textContent = meeting ? '회의록 수정' : '회의록 작성';
    document.getElementById('meeting-edit-id').value = meeting ? meeting.id : '';
    document.getElementById('meeting-title').value = meeting ? meeting.title : '';
    document.getElementById('meeting-date').value = meeting ? meeting.date : new Date().toISOString().split('T')[0];
    document.getElementById('meeting-content').value = meeting ? meeting.content : '';

    // Populate attendees checkboxes
    const checkboxesWrap = document.getElementById('meeting-attendees-checkboxes');
    checkboxesWrap.innerHTML = activeTeam.members.map(m => {
        const isChecked = meeting ? meeting.attendees.includes(m.studentId) : true; // checked by default on new
        return `
            <label class="checkbox-item">
                <input type="checkbox" name="meeting-attendees" value="${m.studentId}" ${isChecked ? 'checked' : ''}>
                <span>${m.name} (${m.dept})</span>
            </label>
        `;
    }).join('');

    modalOverlay.classList.remove('modal-hidden');
    modalMeeting.classList.remove('modal-hidden');
}
