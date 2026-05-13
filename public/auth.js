const Auth = {
    token: localStorage.getItem('sanad_token'),
    user: JSON.parse(localStorage.getItem('sanad_user')),

    init() {
        if (this.token) {
            this.showApp();
        } else {
            this.showLogin();
        }

        const loginForm = document.getElementById('loginForm');
        loginForm.onsubmit = (e) => this.handleAuth(e);
        
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
        
        const toggleLink = document.getElementById('toggleAuth');
        this.isSignup = false;
        toggleLink.onclick = (e) => {
            e.preventDefault();
            this.isSignup = !this.isSignup;
            document.getElementById('nameGroup').style.display = this.isSignup ? 'block' : 'none';
            document.getElementById('loginBtn').innerText = this.isSignup ? 'إنشاء حساب' : 'دخول';
            document.getElementById('loginTitle').innerText = this.isSignup ? 'إنشاء حساب جديد' : 'سند لإدارة المصانع';
            toggleLink.innerText = this.isSignup ? 'تسجيل الدخول' : 'إنشاء حساب جديد';
            document.getElementById('toggleText').innerText = this.isSignup ? 'لديك حساب بالفعل؟' : 'ليس لديك حساب؟';
            document.getElementById('loginError').innerText = '';
        };
    },

    async handleAuth(e) {
        e.preventDefault();
        const email = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const name = document.getElementById('signupName').value;
        const errorEl = document.getElementById('loginError');
        errorEl.innerText = '';

        const endpoint = this.isSignup ? '/api/auth/signup' : '/api/auth/login';
        const body = this.isSignup ? { email, password, name } : { username: email, password };

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            
            if (data.token) {
                this.login(data.token, data.user);
            } else if (data.success && this.isSignup) {
                alert('تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.');
                document.getElementById('toggleAuth').click();
            } else {
                errorEl.innerText = data.error || 'حدث خطأ في العملية';
            }
        } catch (err) {
            errorEl.innerText = 'حدث خطأ في الاتصال بالخادم';
        }
    },

    login(token, user) {
        this.token = token;
        this.user = user;
        localStorage.setItem('sanad_token', token);
        localStorage.setItem('sanad_user', JSON.stringify(user));
        this.showApp();
    },

    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('sanad_token');
        localStorage.removeItem('sanad_user');
        this.showLogin();
    },

    showApp() {
        document.getElementById('loginOverlay').style.display = 'none';
        document.getElementById('appContent').style.display = 'block';
        document.getElementById('userNameDisplay').innerText = this.user.name;
        
        // Show/Hide Admin sections
        const isAdmin = this.user.role === 'admin' || this.user.username === 'admin';
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = isAdmin ? 'flex' : 'none';
        });

        if (window.App) window.App.switchSection('dashboard');
    },

    showLogin() {
        document.getElementById('loginOverlay').style.display = 'flex';
        document.getElementById('appContent').style.display = 'none';
        document.getElementById('loginForm').reset();
        document.getElementById('loginError').innerText = '';
    }
};

document.addEventListener('DOMContentLoaded', () => Auth.init());
window.Auth = Auth;
