// CoordiMate Team Management Module

const STORAGE_TEAMS_KEY = 'coordimate_teams';
const STORAGE_ACTIVE_TEAM_KEY = 'coordimate_active_team';

export function getTeams() {
    return JSON.parse(localStorage.getItem(STORAGE_TEAMS_KEY)) || {};
}

export function saveTeams(teams) {
    localStorage.setItem(STORAGE_TEAMS_KEY, JSON.stringify(teams));
}

export function getActiveTeamCode() {
    return localStorage.getItem(STORAGE_ACTIVE_TEAM_KEY) || null;
}

export function setActiveTeamCode(code) {
    localStorage.setItem(STORAGE_ACTIVE_TEAM_KEY, code || '');
}

// Generate unique random invite code (e.g. CM-X7A9)
function generateInviteCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `CM-${code}`;
}

export function createTeam(name, subject, desc, currentUser) {
    const teams = getTeams();
    let inviteCode = generateInviteCode();
    
    // Ensure uniqueness
    while (teams[inviteCode]) {
        inviteCode = generateInviteCode();
    }

    const newTeam = {
        code: inviteCode,
        name: name,
        subject: subject,
        desc: desc,
        creatorId: currentUser.studentId,
        members: [{
            studentId: currentUser.studentId,
            name: currentUser.name,
            dept: currentUser.dept
        }]
    };

    teams[inviteCode] = newTeam;
    saveTeams(teams);
    setActiveTeamCode(inviteCode);
    return newTeam;
}

export function joinTeam(inviteCode, currentUser) {
    const teams = getTeams();
    const team = teams[inviteCode];

    if (!team) {
        throw new Error('존재하지 않는 초대 코드입니다.');
    }

    // Check if user already joined
    const alreadyMember = team.members.some(m => m.studentId === currentUser.studentId);
    if (alreadyMember) {
        throw new Error('이미 가입된 팀입니다.');
    }

    team.members.push({
        studentId: currentUser.studentId,
        name: currentUser.name,
        dept: currentUser.dept
    });

    teams[inviteCode] = team;
    saveTeams(teams);
    setActiveTeamCode(inviteCode);
    return team;
}

export function getMyTeams(studentId) {
    const teams = getTeams();
    return Object.values(teams).filter(team => 
        team.members.some(m => m.studentId === studentId)
    );
}

export function getActiveTeamDetails() {
    const activeCode = getActiveTeamCode();
    if (!activeCode) return null;
    const teams = getTeams();
    return teams[activeCode] || null;
}

// Render Teams View Template
export function renderTeamsView(container, currentUser, refreshCallback) {
    const myTeams = getMyTeams(currentUser.studentId);
    const activeCode = getActiveTeamCode();
    const activeTeam = getActiveTeamDetails();

    let teamsHtml = myTeams.map(team => {
        const isActive = team.code === activeCode;
        return `
            <div class="glass-panel team-card ${isActive ? 'active-team' : ''}" data-code="${team.code}">
                <div class="team-card-header">
                    <span class="team-subject">${team.subject}</span>
                    ${isActive ? '<span class="team-label" style="color: var(--color-success)">현재 선택됨</span>' : ''}
                </div>
                <h3>${team.name}</h3>
                <p>${team.desc || '설명이 없습니다.'}</p>
                <div class="team-card-footer">
                    <span class="team-members-count">
                        <i data-lucide="users" style="width: 14px; height: 14px;"></i>
                        팀원 ${team.members.length}명
                    </span>
                    <div class="invite-code-box">
                        <span>${team.code}</span>
                        <i data-lucide="copy" class="btn-copy-code" data-code="${team.code}" title="초대코드 복사"></i>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    if (myTeams.length === 0) {
        teamsHtml = `
            <div class="glass-panel" style="padding: 40px; text-align: center; color: var(--text-muted);">
                <i data-lucide="users" style="width: 48px; height: 48px; margin-bottom: 16px;"></i>
                <p>소속된 팀이 없습니다. 새 팀을 생성하거나 초대 코드를 입력하여 참여해보세요!</p>
            </div>
        `;
    }

    let membersHtml = '';
    if (activeTeam) {
        membersHtml = activeTeam.members.map(m => `
            <div class="member-item">
                <div class="member-avatar">${m.name.charAt(0)}</div>
                <div class="member-info">
                    <span class="member-name">${m.name} ${m.studentId === currentUser.studentId ? '(나)' : ''}</span>
                    <span class="member-dept-id">${m.dept} | ${m.studentId}</span>
                </div>
            </div>
        `).join('');
    } else {
        membersHtml = `<p style="color: var(--text-muted); font-size: 0.85rem;">팀을 선택하시면 팀원 목록이 여기에 표시됩니다.</p>`;
    }

    container.innerHTML = `
        <div class="teams-view-container">
            <div class="team-list-section">
                <div class="section-header">
                    <h3>내 프로젝트 팀 목록</h3>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn btn-secondary" id="btn-trigger-join-team">
                            <i data-lucide="user-plus"></i>
                            팀 참여
                        </button>
                        <button class="btn btn-primary" id="btn-trigger-create-team">
                            <i data-lucide="plus"></i>
                            새 팀 생성
                        </button>
                    </div>
                </div>
                <div class="teams-grid">
                    ${teamsHtml}
                </div>
            </div>
            <div class="glass-panel team-details-panel">
                <h3>선택된 팀 정보</h3>
                <div style="margin-top: 12px;">
                    <h4 style="font-size: 1.1rem; color: var(--color-primary);">${activeTeam ? activeTeam.name : '선택된 팀 없음'}</h4>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 6px;">
                        ${activeTeam ? (activeTeam.desc || '팀 설명이 없습니다.') : '팀을 선택하여 협업을 진행하세요.'}
                    </p>
                </div>
                <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 8px 0;">
                <div>
                    <h4 style="font-size: 0.9rem; font-weight: 700;">팀 멤버 리스트</h4>
                    <div class="member-list">
                        ${membersHtml}
                    </div>
                </div>
            </div>
        </div>
    `;

    // Re-initialize Lucide Icons
    lucide.createIcons();

    // Attach Event Listeners
    // Switch Active Team click
    container.querySelectorAll('.team-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-copy-code') || e.target.closest('.invite-code-box')) return;
            const code = card.getAttribute('data-code');
            setActiveTeamCode(code);
            refreshCallback();
        });
    });

    // Copy Code Click
    container.querySelectorAll('.btn-copy-code').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const code = btn.getAttribute('data-code');
            navigator.clipboard.writeText(code).then(() => {
                const originalIcon = btn.getAttribute('data-lucide');
                btn.style.color = 'var(--color-success)';
                setTimeout(() => {
                    btn.style.color = '';
                }, 1500);
            });
        });
    });

    // Modal Triggers
    const modalOverlay = document.getElementById('modal-overlay');
    const modalCreate = document.getElementById('modal-create-team');
    const modalJoin = document.getElementById('modal-join-team');

    container.getElementById = (id) => document.getElementById(id); // helper mock
    
    document.getElementById('btn-trigger-create-team').addEventListener('click', () => {
        modalOverlay.classList.remove('modal-hidden');
        modalCreate.classList.remove('modal-hidden');
    });

    document.getElementById('btn-trigger-join-team').addEventListener('click', () => {
        modalOverlay.classList.remove('modal-hidden');
        modalJoin.classList.remove('modal-hidden');
    });
}
