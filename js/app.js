// Initialize LeanCloud
const APP_ID = 'iAfvq43LoAVYEPCIcfsdvGe0-gzGzoHsz';
const APP_KEY = 'fCN4P4NsMk0Imuh4QOIYqixp';
const SERVER_URL = 'https://iafvq43l.lc-cn-n1-shared.com';

// Import template data (Need to use module type or simple global for vanilla JS without bundler)
// Since we are in simple HTML/JS, we'll fetch it or define it. 
// For simplicity in this environment, let's duplicate the template array here or assume it's loaded.
// To keep it clean, let's define it inside the init function.

const TEMPLATE_DATA = [
    { points: 0, subject: 'Roots of Polynomials / 多项式的根', paper: 'Paper 1' },
    { points: 0, subject: 'Rational Functions & Graphs / 有理函数与图像', paper: 'Paper 1' },
    { points: 0, subject: 'Summation of Series / 级数求和', paper: 'Paper 1' },
    { points: 0, subject: 'Matrices & Transformations / 矩阵与变换', paper: 'Paper 1' },
    { points: 0, subject: 'Polar Coordinates / 极坐标', paper: 'Paper 1' },
    { points: 0, subject: 'Vectors & 3D Space / 向量与3D空间', paper: 'Paper 1' },
    { points: 0, subject: 'Proof by Induction / 归纳证明', paper: 'Paper 1' },
    { points: 0, subject: 'Hyperbolic Functions / 双曲函数', paper: 'Paper 2' },
    { points: 0, subject: 'Differential Equations / 微分方程', paper: 'Paper 2' },
    { points: 0, subject: 'Differentiation and Integration / 微分与积分', paper: 'Paper 2' },
    { points: 0, subject: 'Complex Numbers / 复数', paper: 'Paper 2' },
    { points: 0, subject: 'Motion of Projectiles / 抛体运动', paper: 'Paper 3' },
    { points: 0, subject: 'Momentum & Impulse / 动量与冲量', paper: 'Paper 3' },
    { points: 0, subject: 'Equilibrium of Rigid Bodies / 刚体平衡', paper: 'Paper 3' },
    { points: 0, subject: 'Continuous Random Variables / 连续随机变量', paper: 'Paper 4' },
    { points: 0, subject: 'Chi-squared Tests / 卡方检验', paper: 'Paper 4' }
];

AV.init({
    appId: APP_ID,
    appKey: APP_KEY,
    serverURL: SERVER_URL
});

// DOM Elements
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const showRegisterBtn = document.getElementById('show-register');
const showLoginBtn = document.getElementById('show-login');
const loginBox = document.querySelector('.auth-box:not(.hidden)');
const registerBox = document.getElementById('register-box');

// Auth Toggle Logic
if (showRegisterBtn && showLoginBtn) {
    showRegisterBtn.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelector('.auth-box').classList.add('hidden');
        registerBox.classList.remove('hidden');
    });

    showLoginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        registerBox.classList.add('hidden');
        document.querySelector('.auth-box').classList.remove('hidden'); // Fix selector to be more specific if needed
        // Simpler toggle logic:
        // Actually the first auth-box doesn't have an ID, let's just toggle classes
        loginForm.parentElement.classList.remove('hidden');
    });
}

// Login Handler
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorMsg = document.getElementById('login-error');

        try {
            const user = await AV.User.logIn(username, password);
            console.log('Logged in:', user);
            window.location.href = 'dashboard.html';
        } catch (error) {
            console.error(error);
            errorMsg.textContent = `Error: ${error.message}`;
        }
    });
}

// Register Handler
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('reg-username').value;
        // Email removed as per request
        // const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        // Default role is always student
        const role = 'student'; 
        const errorMsg = document.getElementById('reg-error');

        try {
            const user = new AV.User();
            user.setUsername(username);
            user.setPassword(password);
            // Email is optional in LeanCloud if not set
            // user.setEmail(email);
            // Set ACL to allow public read but only owner write for profile
            user.set('role', role); 
            
            const signedUpUser = await user.signUp();
            console.log('Registered:', signedUpUser);

            // Initialize Student Data with Template
            await initializeStudentData(signedUpUser);

            alert('Registration successful! Please login. / 注册成功！请登录。');
            // Switch to login view
            registerBox.classList.add('hidden');
            loginForm.parentElement.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            errorMsg.textContent = `Error: ${error.message} / 错误：${error.message}`;
        }
    });
}

async function initializeStudentData(user) {
    const Record = AV.Object.extend('LearningRecord');
    const recordsToSave = [];

    TEMPLATE_DATA.forEach(template => {
        const record = new Record();
        record.set('student', user);
        record.set('subject', template.subject);
        record.set('paper', template.paper);
        record.set('points', template.points);
        // Initialize difficulties array
        record.set('difficulties', []);
        record.set('date', new Date()); // Set initial date

        // Set ACL
        const acl = new AV.ACL();
        acl.setPublicReadAccess(true);
        acl.setWriteAccess(user, true);
        record.setACL(acl);

        recordsToSave.push(record);
    });

    try {
        await AV.Object.saveAll(recordsToSave);
        console.log('Initialized template data for user');
    } catch (error) {
        console.error('Failed to initialize template data:', error);
    }
}

// Check if already logged in
const currentUser = AV.User.current();
if (currentUser && window.location.pathname.endsWith('index.html')) {
    window.location.href = 'dashboard.html';
}
