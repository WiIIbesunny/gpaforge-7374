/**
 * GPAForge - Main Application
 * 主应用程序逻辑
 */

// 全局状态
let calculator = null;
let courses = [];
let editingCourseId = null;

// DOM 元素
const gpaScaleSelect = document.getElementById('gpaScale');
const mappingRuleSelect = document.getElementById('mappingRule');
const retakePolicySelect = document.getElementById('retakePolicy');
const passingGradeInput = document.getElementById('passingGrade');
const excludeFailedCheck = document.getElementById('excludeFailed');

const transcriptInput = document.getElementById('transcriptInput');
const parseBtn = document.getElementById('parseBtn');
const clearAllBtn = document.getElementById('clearAllBtn');

const exportJsonBtn = document.getElementById('exportJsonBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const importJsonBtn = document.getElementById('importJsonBtn');
const importJsonFile = document.getElementById('importJsonFile');

const courseList = document.getElementById('courseList');
const addCourseBtn = document.getElementById('addCourseBtn');

const totalCredits = document.getElementById('totalCredits');
const earnedCredits = document.getElementById('earnedCredits');
const weightedScore = document.getElementById('weightedScore');
const gpaValue = document.getElementById('gpaValue');

const verificationSection = document.getElementById('verificationSection');
const officialGpa = document.getElementById('officialGpa');
const verifyBtn = document.getElementById('verifyBtn');
const verificationResult = document.getElementById('verificationResult');

const courseModal = document.getElementById('courseModal');
const modalTitle = document.getElementById('modalTitle');
const modalClose = document.getElementById('modalClose');
const courseName = document.getElementById('courseName');
const courseCredits = document.getElementById('courseCredits');
const courseScore = document.getElementById('courseScore');
const courseType = document.getElementById('courseType');
const isRetake = document.getElementById('isRetake');
const saveCourseBtn = document.getElementById('saveCourseBtn');
const cancelCourseBtn = document.getElementById('cancelCourseBtn');

// 初始化
function init() {
    calculator = new GPACalculator({
        gpaScale: parseFloat(gpaScaleSelect.value),
        mappingRule: mappingRuleSelect.value,
        retakePolicy: retakePolicySelect.value,
        passingGrade: parseInt(passingGradeInput.value),
        excludeFailed: excludeFailedCheck.checked
    });
    
    setupEventListeners();
    loadFromLocalStorage();
    renderCourses();
    updateResults();
}

// 事件监听
function setupEventListeners() {
    // 配置变更
    [gpaScaleSelect, mappingRuleSelect, retakePolicySelect, passingGradeInput, excludeFailedCheck].forEach(el => {
        el.addEventListener('change', () => {
            updateCalculatorConfig();
            updateResults();
        });
    });
    
    // 成绩单解析
    parseBtn.addEventListener('click', parseTranscript);
    clearAllBtn.addEventListener('click', clearAll);
    
    // 导入导出
    exportJsonBtn.addEventListener('click', exportJson);
    exportCsvBtn.addEventListener('click', exportCsv);
    importJsonBtn.addEventListener('click', () => importJsonFile.click());
    importJsonFile.addEventListener('change', importJson);
    
    // 课程操作
    addCourseBtn.addEventListener('click', () => openModal());
    saveCourseBtn.addEventListener('click', saveCourse);
    cancelCourseBtn.addEventListener('click', closeModal);
    modalClose.addEventListener('click', closeModal);
    
    // 验证
    verifyBtn.addEventListener('click', verifyGpa);
    
    // 课程列表变化时显示验证区域
    if (courses.length > 0) {
        verificationSection.style.display = 'block';
    }
}

// 更新计算器配置
function updateCalculatorConfig() {
    calculator.updateConfig({
        gpaScale: parseFloat(gpaScaleSelect.value),
        mappingRule: mappingRuleSelect.value,
        retakePolicy: retakePolicySelect.value,
        passingGrade: parseInt(passingGradeInput.value),
        excludeFailed: excludeFailedCheck.checked
    });
}

// 解析成绩单
function parseTranscript() {
    const text = transcriptInput.value.trim();
    if (!text) {
        alert('请输入成绩单文本');
        return;
    }
    
    const parsed = TranscriptParser.parse(text);
    if (parsed.length === 0) {
        alert('无法解析成绩单，请检查格式');
        return;
    }
    
    courses.push(...parsed);
    transcriptInput.value = '';
    renderCourses();
    updateResults();
    saveToLocalStorage();
    
    verificationSection.style.display = 'block';
}

// 清空全部
function clearAll() {
    if (courses.length === 0) return;
    
    if (confirm('确定清空所有课程数据吗？')) {
        courses = [];
        renderCourses();
        updateResults();
        saveToLocalStorage();
        verificationSection.style.display = 'none';
    }
}

// 渲染课程列表
function renderCourses() {
    if (courses.length === 0) {
        courseList.innerHTML = `
            <div class="empty-state">
                <p>暂无课程数据</p>
                <p class="hint">点击「添加课程」或粘贴成绩单文本</p>
            </div>
        `;
        return;
    }
    
    courseList.innerHTML = courses.map(course => `
        <div class="course-item" data-id="${course.id}">
            <div class="course-info">
                <div class="course-name">${course.name}${course.isRetake ? ' (重修)' : ''}</div>
                <div class="course-meta">
                    ${course.credits} 学分 | ${course.score} 分 | 绩点: ${formatNumber(calculator.scoreToGradePoint(course.score), 2)}
                </div>
            </div>
            <div class="course-actions">
                <button class="edit-btn" onclick="editCourse(${course.id})">编辑</button>
                <button class="delete-btn" onclick="deleteCourse(${course.id})">删除</button>
            </div>
        </div>
    `).join('');
}

// 更新结果
function updateResults() {
    if (courses.length === 0) {
        totalCredits.textContent = '0.0';
        earnedCredits.textContent = '0.0';
        weightedScore.textContent = '0.0';
        gpaValue.textContent = '0.000';
        return;
    }
    
    const result = calculator.calculate(courses);
    totalCredits.textContent = formatNumber(result.totalCredits);
    earnedCredits.textContent = formatNumber(result.earnedCredits);
    weightedScore.textContent = formatNumber(result.weightedScore);
    gpaValue.textContent = result.gpa.toFixed(3);
}

// 打开模态框
function openModal(courseId = null) {
    editingCourseId = courseId;
    
    if (courseId) {
        const course = courses.find(c => c.id === courseId);
        if (course) {
            modalTitle.textContent = '编辑课程';
            courseName.value = course.name;
            courseCredits.value = course.credits;
            courseScore.value = course.score;
            courseType.value = course.type;
            isRetake.checked = course.isRetake;
        }
    } else {
        modalTitle.textContent = '添加课程';
        courseName.value = '';
        courseCredits.value = '';
        courseScore.value = '';
        courseType.value = 'required';
        isRetake.checked = false;
    }
    
    courseModal.style.display = 'flex';
}

// 关闭模态框
function closeModal() {
    courseModal.style.display = 'none';
    editingCourseId = null;
}

// 保存课程
function saveCourse() {
    const name = courseName.value.trim();
    const credits = parseFloat(courseCredits.value);
    const score = parseFloat(courseScore.value);
    const type = courseType.value;
    const retake = isRetake.checked;
    
    if (!name || isNaN(credits) || isNaN(score)) {
        alert('请填写完整信息');
        return;
    }
    
    if (score < 0 || score > 100) {
        alert('分数范围应为 0-100');
        return;
    }
    
    if (editingCourseId) {
        // 编辑
        const index = courses.findIndex(c => c.id === editingCourseId);
        if (index !== -1) {
            courses[index] = {
                ...courses[index],
                name,
                credits,
                score,
                type,
                isRetake: retake
            };
        }
    } else {
        // 新增
        courses.push({
            id: Date.now(),
            name,
            credits,
            score,
            type,
            isRetake: retake
        });
    }
    
    closeModal();
    renderCourses();
    updateResults();
    saveToLocalStorage();
    
    if (courses.length > 0) {
        verificationSection.style.display = 'block';
    }
}

// 编辑课程
function editCourse(id) {
    openModal(id);
}

// 删除课程
function deleteCourse(id) {
    if (confirm('确定删除这门课程吗？')) {
        courses = courses.filter(c => c.id !== id);
        renderCourses();
        updateResults();
        saveToLocalStorage();
        
        if (courses.length === 0) {
            verificationSection.style.display = 'none';
        }
    }
}

// 导出 JSON
function exportJson() {
    if (courses.length === 0) {
        alert('暂无数据可导出');
        return;
    }
    
    downloadJSON({
        config: calculator.config,
        courses
    });
}

// 导出 CSV
function exportCsv() {
    if (courses.length === 0) {
        alert('暂无数据可导出');
        return;
    }
    
    downloadCSV(courses);
}

// 导入 JSON
function importJson(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);
            
            if (data.courses && Array.isArray(data.courses)) {
                courses = data.courses;
                
                if (data.config) {
                    calculator.updateConfig(data.config);
                    gpaScaleSelect.value = data.config.gpaScale;
                    mappingRuleSelect.value = data.config.mappingRule;
                    retakePolicySelect.value = data.config.retakePolicy;
                    passingGradeInput.value = data.config.passingGrade;
                    excludeFailedCheck.checked = data.config.excludeFailed;
                }
                
                renderCourses();
                updateResults();
                saveToLocalStorage();
                
                if (courses.length > 0) {
                    verificationSection.style.display = 'block';
                }
                
                alert('导入成功');
            } else {
                alert('文件格式错误');
            }
        } catch (err) {
            alert('导入失败：' + err.message);
        }
    };
    reader.readAsText(file);
    
    // 清空文件输入
    importJsonFile.value = '';
}

// 验证 GPA
function verifyGpa() {
    const official = parseFloat(officialGpa.value);
    if (isNaN(official)) {
        alert('请输入有效的 GPA');
        return;
    }
    
    const calculated = parseFloat(gpaValue.textContent);
    const diff = Math.abs(calculated - official);
    
    if (diff < 0.01) {
        verificationResult.className = 'verification-result match';
        verificationResult.textContent = '✓ 匹配！计算结果与官方 GPA 一致';
    } else {
        verificationResult.className = 'verification-result mismatch';
        verificationResult.innerHTML = `
            ✗ 不匹配<br>
            计算结果：${calculated.toFixed(3)}<br>
            官方 GPA：${official.toFixed(3)}<br>
            差值：${diff.toFixed(3)}<br><br>
            可能原因：<br>
            • 计算规则设置不正确（GPA 制度、映射规则）<br>
            • 重修策略选择错误<br>
            • 部分课程未计入或多计入<br>
            • 学校有特殊的加权规则
        `;
    }
}

// 本地存储
function saveToLocalStorage() {
    localStorage.setItem('gpaforge_courses', JSON.stringify(courses));
    localStorage.setItem('gpaforge_config', JSON.stringify(calculator.config));
}

function loadFromLocalStorage() {
    const savedCourses = localStorage.getItem('gpaforge_courses');
    const savedConfig = localStorage.getItem('gpaforge_config');
    
    if (savedCourses) {
        try {
            courses = JSON.parse(savedCourses);
        } catch (err) {
            console.error('加载课程数据失败', err);
        }
    }
    
    if (savedConfig) {
        try {
            const config = JSON.parse(savedConfig);
            calculator.updateConfig(config);
            gpaScaleSelect.value = config.gpaScale;
            mappingRuleSelect.value = config.mappingRule;
            retakePolicySelect.value = config.retakePolicy;
            passingGradeInput.value = config.passingGrade;
            excludeFailedCheck.checked = config.excludeFailed;
        } catch (err) {
            console.error('加载配置失败', err);
        }
    }
}

// 启动应用
init();
