// CoordiMate Authentication Module

const STORAGE_USERS_KEY = 'coordimate_users';
const STORAGE_SESSION_KEY = 'coordimate_session';

export function getUsers() {
    return JSON.parse(localStorage.getItem(STORAGE_USERS_KEY)) || {};
}

export function getCurrentUser() {
    return JSON.parse(localStorage.getItem(STORAGE_SESSION_KEY)) || null;
}

export function saveUser(user) {
    const users = getUsers();
    users[user.studentId] = user;
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

export function setCurrentSession(user) {
    localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(user));
}

export function clearSession() {
    localStorage.removeItem(STORAGE_SESSION_KEY);
}

export function initAuth(onAuthSuccess, onLogout) {
    const authContainer = document.getElementById('auth-container');
    const appContainer = document.getElementById('app-container');
    
    const formLogin = document.getElementById('form-login');
    const formSignup = document.getElementById('form-signup');
    
    const btnShowSignup = document.getElementById('btn-show-signup');
    const btnShowLogin = document.getElementById('btn-show-login');
    
    const loginError = document.getElementById('login-error');
    const signupError = document.getElementById('signup-error');
    const btnLogout = document.getElementById('btn-logout');

    // Toggle forms
    btnShowSignup.addEventListener('click', () => {
        formLogin.classList.add('auth-hidden');
        formSignup.classList.remove('auth-hidden');
        loginError.textContent = '';
        formLogin.reset();
    });

    btnShowLogin.addEventListener('click', () => {
        formSignup.classList.add('auth-hidden');
        formLogin.classList.remove('auth-hidden');
        signupError.textContent = '';
        formSignup.reset();
    });

    // Login Action
    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const studentId = document.getElementById('login-student-id').value.trim();
        const password = document.getElementById('login-password').value;

        const users = getUsers();
        const user = users[studentId];

        if (!user || user.password !== password) {
            loginError.textContent = '학번 또는 비밀번호가 일치하지 않습니다.';
            return;
        }

        loginError.textContent = '';
        setCurrentSession({
            studentId: user.studentId,
            name: user.name,
            dept: user.dept
        });

        formLogin.reset();
        checkAuthState(onAuthSuccess);
    });

    // Signup Action
    formSignup.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const studentId = document.getElementById('signup-student-id').value.trim();
        const dept = document.getElementById('signup-dept').value.trim();
        const password = document.getElementById('signup-password').value;

        const users = getUsers();
        if (users[studentId]) {
            signupError.textContent = '이미 등록된 학번입니다.';
            return;
        }

        const newUser = { name, studentId, dept, password };
        saveUser(newUser);

        signupError.textContent = '';
        setCurrentSession({ studentId, name, dept });
        
        formSignup.reset();
        checkAuthState(onAuthSuccess);
    });

    // Logout Action
    btnLogout.addEventListener('click', () => {
        clearSession();
        checkAuthState(null, onLogout);
    });
}

export function checkAuthState(onLoginCallback, onLogoutCallback) {
    const authContainer = document.getElementById('auth-container');
    const appContainer = document.getElementById('app-container');
    const currentUser = getCurrentUser();

    if (currentUser) {
        authContainer.classList.add('auth-hidden');
        appContainer.classList.remove('app-hidden');
        
        // Render user details in sidebar
        document.getElementById('sidebar-user-name').textContent = currentUser.name;
        document.getElementById('sidebar-user-dept').textContent = `${currentUser.dept} (${currentUser.studentId})`;
        document.getElementById('user-avatar-initials').textContent = currentUser.name.charAt(0);
        
        if (onLoginCallback) onLoginCallback(currentUser);
    } else {
        authContainer.classList.remove('auth-hidden');
        appContainer.classList.add('app-hidden');
        
        // Show login form by default
        document.getElementById('form-login').classList.remove('auth-hidden');
        document.getElementById('form-signup').classList.add('auth-hidden');
        
        if (onLogoutCallback) onLogoutCallback();
    }
}
