// CoordiMate Roles Management Module

const STORAGE_ROLES_KEY = 'coordimate_roles';

export function getRoles() {
    return JSON.parse(localStorage.getItem(STORAGE_ROLES_KEY)) || {};
}

export function saveRoles(roles) {
    localStorage.setItem(STORAGE_ROLES_KEY, JSON.stringify(roles));
}

export function getTeamRoles(teamCode) {
    const roles = getRoles();
    return roles[teamCode] || [];
}

export function addRole(teamCode, roleName, assigneeId = '') {
    const roles = getRoles();
    if (!roles[teamCode]) roles[teamCode] = [];

    const newRole = {
        id: 'role_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name: roleName,
        studentId: assigneeId
    };

    roles[teamCode].push(newRole);
    saveRoles(roles);
    return newRole;
}

export function updateRoleAssignee(teamCode, roleId, assigneeId) {
    const roles = getRoles();
    const teamRoles = roles[teamCode] || [];
    const roleIndex = teamRoles.findIndex(r => r.id === roleId);

    if (roleIndex !== -1) {
        teamRoles[roleIndex].studentId = assigneeId;
        roles[teamCode] = teamRoles;
        saveRoles(roles);
    }
}

export function deleteRole(teamCode, roleId) {
    const roles = getRoles();
    if (roles[teamCode]) {
        roles[teamCode] = roles[teamCode].filter(r => r.id !== roleId);
        saveRoles(roles);
    }
}

export function renderRolesView(container, activeTeam, refreshCallback) {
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

    const teamRoles = getTeamRoles(activeTeam.code);

    // Render Options for User Selection
    const membersOptionsHtml = activeTeam.members.map(m => `
        <option value="${m.studentId}">${m.name} (${m.studentId.substr(-4)})</option>
    `).join('');

    // Pre-defined role template recommendation buttons
    const recommendations = ['발표', '자료조사', 'PPT 제작', '보고서 작성', '디자인', '자료 취합'];
    const recButtonsHtml = recommendations.map(rec => `
        <button type="button" class="btn btn-secondary btn-sm btn-rec-role" style="padding: 5px 10px; font-size: 0.75rem;" data-name="${rec}">${rec}</button>
    `).join('');

    // Render Roles Grid Card list
    let rolesCardsHtml = teamRoles.map(role => {
        const assignedMember = activeTeam.members.find(m => m.studentId === role.studentId);
        
        return `
            <div class="glass-panel role-card">
                <div class="role-header">
                    <span class="role-name-tag">${role.name}</span>
                    <button class="btn-delete-role" data-id="${role.id}" title="역할 삭제">
                        <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                    </button>
                </div>
                <div class="form-group" style="margin: 8px 0 0 0;">
                    <label style="font-size: 0.7rem; margin-bottom: 4px;">담당 팀원</label>
                    <select class="role-assignee-select" data-id="${role.id}" style="padding: 6px 10px; font-size: 0.8rem; background-color: var(--bg-card-inner);">
                        <option value="">미배정</option>
                        ${activeTeam.members.map(m => `
                            <option value="${m.studentId}" ${role.studentId === m.studentId ? 'selected' : ''}>
                                ${m.name} (${m.dept})
                            </option>
                        `).join('')}
                    </select>
                </div>
                ${assignedMember ? `
                    <div class="role-assigned-user" style="margin-top: 8px;">
                        <div class="role-assigned-avatar">${assignedMember.name.charAt(0)}</div>
                        <span class="role-assigned-name">${assignedMember.name}</span>
                    </div>
                ` : `
                    <div class="role-unassigned" style="margin-top: 8px;">배정된 팀원이 없습니다.</div>
                `}
            </div>
        `;
    }).join('');

    if (teamRoles.length === 0) {
        rolesCardsHtml = `
            <div style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-muted);">
                <p>등록된 역할이 없습니다. 왼쪽의 폼을 통해 역할을 추가하세요.</p>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="roles-layout">
            <div class="glass-panel role-form-panel">
                <h3>역할 등록 및 배정</h3>
                <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px; margin-bottom: 20px;">
                    팀 내의 역할(R&R)을 추가하고, 적절한 팀원을 배정하여 책임 분담을 명확하게 합니다.
                </p>
                <form id="form-add-role">
                    <div class="form-group">
                        <label for="role-input-name">역할명</label>
                        <input type="text" id="role-input-name" required placeholder="역할명을 입력하거나 아래 추천 항목 클릭">
                        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">
                            ${recButtonsHtml}
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="role-input-assignee">담당자 지정 (선택)</label>
                        <select id="role-input-assignee">
                            <option value="">미배정</option>
                            ${membersOptionsHtml}
                        </select>
                    </div>
                    <button type="submit" class="btn btn-primary btn-block">
                        <i data-lucide="plus"></i>
                        역할 추가
                    </button>
                </form>
            </div>
            
            <div class="glass-panel roles-grid-panel">
                <h3>역할 분배 현황</h3>
                <div class="roles-card-grid">
                    ${rolesCardsHtml}
                </div>
            </div>
        </div>
    `;

    lucide.createIcons();

    // Event: Click Recommendation role name
    container.querySelectorAll('.btn-rec-role').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('role-input-name').value = btn.getAttribute('data-name');
        });
    });

    // Event: Submit Role Form
    document.getElementById('form-add-role').addEventListener('submit', (e) => {
        e.preventDefault();
        const roleName = document.getElementById('role-input-name').value.trim();
        const assigneeId = document.getElementById('role-input-assignee').value;

        addRole(activeTeam.code, roleName, assigneeId);
        refreshCallback();
    });

    // Event: Change assignee directly from role card selector
    container.querySelectorAll('.role-assignee-select').forEach(select => {
        select.addEventListener('change', () => {
            const roleId = select.getAttribute('data-id');
            const assigneeId = select.value;
            updateRoleAssignee(activeTeam.code, roleId, assigneeId);
            refreshCallback();
        });
    });

    // Event: Delete Role
    container.querySelectorAll('.btn-delete-role').forEach(btn => {
        btn.addEventListener('click', () => {
            const roleId = btn.getAttribute('data-id');
            if (confirm('이 역할을 삭제하시겠습니까?')) {
                deleteRole(activeTeam.code, roleId);
                refreshCallback();
            }
        });
    });
}
