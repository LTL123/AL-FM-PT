// Initialize LeanCloud
const APP_ID = 'iAfvq43LoAVYEPCIcfsdvGe0-gzGzoHsz';
const APP_KEY = 'fCN4P4NsMk0Imuh4QOIYqixp';
const SERVER_URL = 'https://iafvq43l.lc-cn-n1-shared.com';

AV.init({
    appId: APP_ID,
    appKey: APP_KEY,
    serverURL: SERVER_URL
});

// Auth Check
const currentUser = AV.User.current();
if (!currentUser) {
    window.location.href = 'index.html';
}

// UI Elements
const welcomeMsg = document.getElementById('welcome-msg');
const logoutBtn = document.getElementById('logout-btn');
const totalPointsSpan = document.getElementById('total-points');
const lastUpdateSpan = document.getElementById('last-update');
const topicsMasteredSpan = document.getElementById('topics-mastered');
const tabButtons = document.querySelectorAll('.tab-btn');

// Defined Standard Order for Topics
const TOPIC_ORDER = [
    // Paper 1
    'Roots of Polynomials / 多项式的根',
    'Roots of Polynomials',
    'Rational Functions & Graphs / 有理函数与图像',
    'Rational Functions & Graphs',
    'Summation of Series / 级数求和',
    'Summation of Series',
    'Matrices & Transformations / 矩阵与变换',
    'Matrices & Transformations',
    'Polar Coordinates / 极坐标',
    'Polar Coordinates',
    'Vectors & 3D Space / 向量与3D空间',
    'Vectors & 3D Space',
    'Proof by Induction / 归纳证明',
    'Proof by Induction',
    // Paper 2
    'Hyperbolic Functions / 双曲函数',
    'Hyperbolic Functions',
    'Differential Equations / 微分方程',
    'Differential Equations',
    'Differentiation and Integration / 微分与积分',
    'Differentiation and Integration',
    'Complex Numbers / 复数',
    'Complex Numbers',
    // Paper 3
    'Motion of Projectiles / 抛体运动',
    'Motion of Projectiles',
    'Momentum & Impulse / 动量与冲量',
    'Momentum & Impulse',
    'Equilibrium of Rigid Bodies / 刚体平衡',
    'Equilibrium of Rigid Bodies',
    // Paper 4
    'Continuous Random Variables / 连续随机变量',
    'Continuous Random Variables',
    'Chi-squared Tests / 卡方检验',
    'Chi-squared Tests'
];

let currentPaperFilter = 'all';
let currentStudentRecords = []; // Store loaded records to allow filtering without re-fetching

// Setup UI based on Role
welcomeMsg.textContent = `Welcome, ${currentUser.getUsername()} / 欢迎, ${currentUser.getUsername()}`;

// Tab Event Listeners
tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        // Update Active State
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Update Filter
        currentPaperFilter = btn.dataset.paper;
        
        // Re-render
        if (currentStudentRecords.length > 0) {
            filterAndRender(currentStudentRecords);
        }
    });
});

// Load Data Automatically (Student View Only)
loadStudentData();

// Logout
logoutBtn.addEventListener('click', async () => {
    localStorage.removeItem('childUsername'); // Clear session data
    await AV.User.logOut();
    window.location.href = 'index.html';
});

// --- Student/Chart Functions ---

async function loadStudentData(targetUsername = null) {
    // If targetUsername is 'test', we can keep the mock data for demonstration purposes
    // Or we can treat 'test' as a real user now. 
    // Given the prompt "save the data for user 'test' as a template for every new user", 
    // it implies we want 'test' data logic to be the standard.
    // However, if we want to UPLOAD/DOWNLOAD from LeanCloud, we must use real queries.
    
    // Let's modify this to ALWAYS fetch from LeanCloud, 
    // but if the user is 'test' AND no data exists, we might want to init it (handled by registration now).
    
    let targetUser = currentUser;

    if (targetUsername) {
        // Resolve username to user object
        const userQuery = new AV.Query('_User');
        userQuery.equalTo('username', targetUsername);
        try {
            targetUser = await userQuery.first();
            if (!targetUser) {
                alert('Student not found! / 未找到学生！');
                return;
            }
        } catch (error) {
            console.error('Error finding student:', error);
            alert('Error searching for student. / 搜索学生时出错。');
            return;
        }
    }
    
    const query = new AV.Query('LearningRecord');
    query.equalTo('student', targetUser);
    // query.ascending('date'); // Not strictly necessary if we sort later, but good practice
    query.limit(1000); // Fetch all records (assuming < 1000 topics)
    
    try {
        const records = await query.find();
        
        if (records.length === 0 && targetUser.getUsername() === 'test') {
             // Optional: If 'test' user has no data in DB, fallback to mock display? 
             // Or better, let's just stick to DB.
             console.log('No records found for user.');
        }

        // --- Auto-migration for old data / 自动迁移旧数据 ---
        const recordsToSave = [];
        
        // 1. Ensure 'difficulties' column exists
        records.forEach(r => {
            if (!r.has('difficulties')) {
                r.set('difficulties', []);
                recordsToSave.push(r);
            }
        });

        // 2. Add missing topic: 'Differentiation and Integration'
        // Check if the current user already has this topic
        const hasDiffIntTopic = records.some(r => r.get('subject') === 'Differentiation and Integration / 微分与积分' || r.get('subject') === 'Differentiation and Integration');
        
        if (!hasDiffIntTopic) {
            console.log("Missing topic detected. Adding 'Differentiation and Integration'...");
            const Record = AV.Object.extend('LearningRecord');
            const newRecord = new Record();
            newRecord.set('student', targetUser);
            newRecord.set('subject', 'Differentiation and Integration / 微分与积分');
            newRecord.set('paper', 'Paper 2');
            newRecord.set('points', 0);
            newRecord.set('difficulties', []);
            newRecord.set('date', new Date());
            
            // Set ACL
            const acl = new AV.ACL();
            acl.setPublicReadAccess(true);
            acl.setWriteAccess(targetUser, true);
            newRecord.setACL(acl);
            
            recordsToSave.push(newRecord);
            // Add to local array to show immediately
            records.push(newRecord); 
        }

        if (recordsToSave.length > 0) {
            console.log(`Migrating/Saving ${recordsToSave.length} records...`);
            // Save in background
            AV.Object.saveAll(recordsToSave)
                .then(() => console.log('Migration complete.'))
                .catch(e => console.error('Migration failed:', e));
        }
        // ----------------------------------------------------

        currentStudentRecords = records;
        filterAndRender(records);
    } catch (error) {
        console.error('Error loading student data:', error);
    }
}

function filterAndRender(records) {
    let filteredRecords = records;
    
    if (currentPaperFilter !== 'all') {
        filteredRecords = records.filter(r => r.get('paper') === currentPaperFilter);
    }
    
    processAndRenderChart(filteredRecords);
    renderTopicList(filteredRecords);
}

function renderTopicList(records) {
    const listContainer = document.getElementById('topic-list');
    if (!listContainer) return;

    listContainer.innerHTML = '';

    // Sort by standard order defined in TOPIC_ORDER
    const sortedRecords = [...records].sort((a, b) => {
        const subA = a.get('subject');
        const subB = b.get('subject');
        const idxA = TOPIC_ORDER.indexOf(subA);
        const idxB = TOPIC_ORDER.indexOf(subB);
        
        // Handle unlisted topics: put them at the end
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        
        return idxA - idxB;
    }); 

    if (sortedRecords.length === 0) {
        listContainer.innerHTML = '<p>No learning records found. / 未找到学习记录。</p>';
        return;
    }

    sortedRecords.forEach((record, index) => {
        const subject = record.get('subject');
        const points = record.get('points'); // Interpreted as percentage
        const recordId = record.id || `mock-${index}`; // Handle mock data IDs
        
        // Determine color based on score
        let barColor = '#10b981'; // Green
        if (points < 60) barColor = '#ef4444'; // Red
        else if (points < 80) barColor = '#f59e0b'; // Orange
        
        const item = document.createElement('div');
        item.className = 'topic-item';
        item.dataset.id = recordId;
        
        // Get difficulties (handle AV.Object or plain object)
        const difficulties = (typeof record.get === 'function') 
            ? (record.get('difficulties') || []) 
            : (record.difficulties || []);

        item.innerHTML = `
            <div class="topic-header">
                <span class="topic-title">${subject}</span>
                <div class="score-display">
                    <span class="topic-score" id="score-val-${recordId}">${points}%</span>
                    <button class="edit-btn" onclick="toggleEdit('${recordId}')"><i class="fa-solid fa-pen"></i></button>
                </div>
            </div>
            
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" id="bar-${recordId}" style="width: ${points}%; background-color: ${barColor}"></div>
            </div>

            <!-- Difficulties Section -->
            <div class="difficulties-section">
                <div class="difficulties-header">
                    <span>Difficult Questions / 难点问题</span>
                </div>
                <ul class="difficulty-list" id="diff-list-${recordId}">
                    ${difficulties.map((diff, idx) => `
                        <li class="difficulty-item">
                            <span>${diff}</span>
                            <button class="btn-sm" onclick="deleteDifficulty('${recordId}', ${idx})" style="color: #ef4444; border: none; background: none; cursor: pointer; padding: 0;">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </li>
                    `).join('')}
                </ul>
                <div class="add-difficulty">
                    <input type="text" id="new-diff-${recordId}" placeholder="Add difficulty / 添加难点" style="flex:1; padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                    <button class="add-diff-btn" onclick="addDifficulty('${recordId}')">Add / 添加</button>
                </div>
            </div>

            <!-- Edit Controls (Hidden by default) -->
            <div class="edit-controls hidden" id="edit-${recordId}">
                <div class="slider-container">
                    <input type="range" min="0" max="100" value="${points}" 
                           oninput="updatePreview('${recordId}', this.value)" class="score-slider">
                </div>
                <div class="edit-actions">
                    <button class="btn-sm btn-cancel" onclick="toggleEdit('${recordId}')">Cancel / 取消</button>
                    <button class="btn-sm btn-save" onclick="saveScore('${recordId}', ${index})">Save / 保存</button>
                </div>
            </div>
        `;
        listContainer.appendChild(item);
    });
}

window.addDifficulty = async function(id) {
    const input = document.getElementById(`new-diff-${id}`);
    const question = input.value.trim();
    if (!question) return;

    // UI Feedback
    const btn = input.nextElementSibling;
    const originalText = btn.textContent;
    btn.textContent = '...';
    btn.disabled = true;

    try {
        // Handle Mock Data (basic support)
        if (id.startsWith('mock-')) {
            alert('Adding difficulties is only supported for real data (saved in cloud).');
            return;
        }

        // 1. Save to LeanCloud
        const record = AV.Object.createWithoutData('LearningRecord', id);
        record.add('difficulties', question);
        await record.save();
        console.log('Difficulty uploaded to LeanCloud successfully.');

        // 2. Update local cache
        const localRecord = currentStudentRecords.find(r => r.id === id);
        if (localRecord) {
            // Get current array or empty
            const currentDiffs = localRecord.get('difficulties') || [];
            // Update local object explicitly to reflect change immediately
            localRecord.set('difficulties', [...currentDiffs, question]);
        }
        
        // 3. Clear input and Re-render
        input.value = '';
        filterAndRender(currentStudentRecords);
        
    } catch (error) {
        console.error('Error adding difficulty:', error);
        alert('Failed to add difficulty: ' + error.message);
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

window.deleteDifficulty = async function(id, diffIndex) {
    if (!confirm('Delete this difficulty? / 删除此难点？')) return;

    try {
        if (id.startsWith('mock-')) {
            alert('Deleting difficulties is only supported for real data.');
            return;
        }

        const localRecord = currentStudentRecords.find(r => r.id === id);
        if (!localRecord) return;

        let difficulties = localRecord.get('difficulties') || [];
        if (diffIndex >= difficulties.length) return;

        // Create a copy and remove the item
        const newDifficulties = [...difficulties];
        newDifficulties.splice(diffIndex, 1);

        // 1. Save to LeanCloud
        const record = AV.Object.createWithoutData('LearningRecord', id);
        record.set('difficulties', newDifficulties);
        await record.save();
        console.log('Difficulty deleted from LeanCloud successfully.');

        // 2. Update local cache
        localRecord.set('difficulties', newDifficulties);
        
        // 3. Re-render
        filterAndRender(currentStudentRecords);

    } catch (error) {
        console.error('Error deleting difficulty:', error);
        alert('Failed to delete difficulty: ' + error.message);
    }
}


// Global functions for inline editing
window.toggleEdit = function(id) {
    const controls = document.getElementById(`edit-${id}`);
    controls.classList.toggle('hidden');
}

window.updatePreview = function(id, value) {
    const scoreVal = document.getElementById(`score-val-${id}`);
    const bar = document.getElementById(`bar-${id}`);
    
    scoreVal.textContent = `${value}%`;
    bar.style.width = `${value}%`;
    
    // Dynamic color update
    if (value < 60) bar.style.backgroundColor = '#ef4444';
    else if (value < 80) bar.style.backgroundColor = '#f59e0b';
    else bar.style.backgroundColor = '#10b981';
}

window.saveScore = async function(id, index) {
    const controls = document.getElementById(`edit-${id}`);
    const input = controls.querySelector('input');
    const newScore = parseInt(input.value);

    // Check if it's mock data or real DB data
    if (id.startsWith('mock-')) {
        // Update mock data in memory
        currentStudentRecords[index].points = newScore; // This works because mock objects are just JS objects in our implementation
        // For real app consistency, we might need a better way to map mock index if filtered
        // But since currentStudentRecords is what's being rendered, this is okay for a demo
        
        // Re-render to update chart and totals
        filterAndRender(currentStudentRecords);
        alert('Progress updated! (Mock Data) / 进度更新成功！(模拟数据)');
    } else {
        // Update LeanCloud Record
        try {
            const record = AV.Object.createWithoutData('LearningRecord', id);
            record.set('points', newScore);
            await record.save();
            
            // Update local cache and re-render
            const localRecord = currentStudentRecords.find(r => r.id === id);
            if (localRecord) {
                localRecord.set('points', newScore);
            }
            
            filterAndRender(currentStudentRecords);
            alert('Progress updated successfully! / 进度更新成功！');
        } catch (error) {
            console.error('Error updating score:', error);
            alert('Failed to update score: ' + error.message + ' / 更新分数失败：' + error.message);
        }
    }
    
    toggleEdit(id); // Close controls
}

function processAndRenderChart(records) {
    let totalPoints = 0;
    let masteredCount = 0;
    const labels = [];
    const dataPoints = [];
    
    // Sort records by defined TOPIC_ORDER
    const sortedRecords = [...records].sort((a, b) => {
        const subA = a.get('subject');
        const subB = b.get('subject');
        const idxA = TOPIC_ORDER.indexOf(subA);
        const idxB = TOPIC_ORDER.indexOf(subB);
        
        // Handle unlisted topics: put them at the end
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        
        return idxA - idxB;
    });
    
    sortedRecords.forEach(record => {
        const p = record.get('points');
        // No longer cumulative
        totalPoints += p;
        
        if (p >= 80) masteredCount++;
        
        const date = record.get('date');
        // Format: Topic Name (Date) for better context in bar chart
        const dateStr = date ? new Date(date).toLocaleDateString() : 'N/A';
        const subject = record.get('subject');
        
        // Use Subject as main label, maybe date in tooltip
        labels.push(subject); 
        dataPoints.push(p);
    });

    if (totalPointsSpan) totalPointsSpan.textContent = totalPoints;
    if (topicsMasteredSpan) topicsMasteredSpan.textContent = masteredCount;
    
    if (records.length > 0) {
        const lastDate = records[records.length - 1].get('date');
        if (lastUpdateSpan) lastUpdateSpan.textContent = lastDate ? new Date(lastDate).toLocaleDateString() : 'N/A';
    }

    renderChart(labels, dataPoints);
}

function renderChart(labels, data) {
    const ctx = document.getElementById('progressChart').getContext('2d');
    
    // Destroy previous chart if exists
    const existingChart = Chart.getChart("progressChart");
    if (existingChart) existingChart.destroy();

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Topic Mastery (%) / 主题掌握率 (%)',
                data: data,
                backgroundColor: data.map(score => {
                    if (score >= 80) return 'rgba(16, 185, 129, 0.7)'; // Green
                    if (score >= 60) return 'rgba(245, 158, 11, 0.7)'; // Orange
                    return 'rgba(239, 68, 68, 0.7)'; // Red
                }),
                borderColor: data.map(score => {
                    if (score >= 80) return '#10b981';
                    if (score >= 60) return '#f59e0b';
                    return '#ef4444';
                }),
                borderWidth: 1,
                borderRadius: 4,
                barPercentage: 0.6,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#111827',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return `Score: ${context.raw}% / 分数：${context.raw}%`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100, // Percentage cap
                    title: {
                        display: true,
                        text: 'Score (%) / 分数 (%)',
                        font: { family: 'Inter', weight: 600 }
                    },
                    grid: {
                        color: '#f3f4f6'
                    },
                    ticks: {
                        font: { family: 'Inter' }
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: { family: 'Inter', size: 11 },
                        autoSkip: false,
                        maxRotation: 45,
                        minRotation: 45
                    }
                }
            }
        }
    });
}
