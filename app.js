// ============================================================
// 数据管理
// ============================================================
const STORAGE_KEY = 'english_study_data';

function getDefaultData() {
    return {
        units: {
            default: {
                name: '默认单元',
                words: [
                    { en: 'apple', zh: '苹果' },
                    { en: 'book', zh: '书' },
                    { en: 'cat', zh: '猫' },
                    { en: 'dog', zh: '狗' },
                    { en: 'elephant', zh: '大象' },
                ],
            },
        },
        currentUnitId: 'default',
    };
}

function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const data = JSON.parse(raw);
            // 确保数据结构完整
            if (!data.units) data.units = {};
            if (!data.currentUnitId || !data.units[data.currentUnitId]) {
                data.currentUnitId = Object.keys(data.units)[0] || 'default';
            }
            return data;
        }
    } catch (e) {
        console.warn('数据加载失败，使用默认数据', e);
    }
    const defaultData = getDefaultData();
    saveData(defaultData);
    return defaultData;
}

function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ============================================================
// 应用状态
// ============================================================
let appData = loadData();
let quizState = {
    words: [],
    currentIndex: 0,
    answered: 0,
    correct: 0,
    wrong: 0,
    isFinished: false,
    isSubmitted: false,
};

// ============================================================
// DOM 引用
// ============================================================
const $ = (id) => document.getElementById(id);

const unitNameInput = $('unit-name-input');
const addUnitBtn = $('add-unit-btn');
const unitSelect = $('unit-select');
const unitList = $('unit-list');

const currentUnitLabel = $('current-unit-label');
const wordCount = $('word-count');
const wordEnInput = $('word-en-input');
const wordZhInput = $('word-zh-input');
const addWordBtn = $('add-word-btn');
const batchInput = $('batch-input');
const batchImportBtn = $('batch-import-btn');
const wordSearch = $('word-search');
const wordTableBody = $('word-table-body');
const emptyWordMsg = $('empty-word-msg');
const clearWordsBtn = $('clear-words-btn');

const quizDirection = $('quiz-direction');
const quizStartBtn = $('quiz-start-btn');
const quizArea = $('quiz-area');
const quizCurrent = $('quiz-current');
const quizTotal = $('quiz-total');
const quizScore = $('quiz-score');
const quizQuestion = $('quiz-question');
const quizAnswer = $('quiz-answer');
const quizSubmitBtn = $('quiz-submit-btn');
const quizNextBtn = $('quiz-next-btn');
const quizResult = $('quiz-result');
const quizAnswered = $('quiz-answered');
const quizCorrect = $('quiz-correct');
const quizWrong = $('quiz-wrong');
const quizRate = $('quiz-rate');
const quizResultList = $('quiz-result-list');

// ============================================================
// 工具函数
// ============================================================
function getCurrentUnit() {
    return appData.units[appData.currentUnitId];
}

function getCurrentWords() {
    const unit = getCurrentUnit();
    return unit ? unit.words : [];
}

function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// ============================================================
// 导航标签切换
// ============================================================
document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
});

// ============================================================
// 单元管理
// ============================================================
function renderUnitList() {
    unitList.innerHTML = '';
    const unitIds = Object.keys(appData.units);
    if (unitIds.length === 0) {
        unitList.innerHTML = '<li class="empty-msg">暂无单元，请添加。</li>';
        return;
    }
    unitIds.forEach((id) => {
        const li = document.createElement('li');
        const unit = appData.units[id];
        const isCurrent = id === appData.currentUnitId;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'unit-name';
        nameSpan.textContent = unit.name + (isCurrent ? ' (当前)' : '');
        if (isCurrent) nameSpan.style.color = '#1a73e8';

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'unit-actions';

        if (!isCurrent) {
            const switchBtn = document.createElement('button');
            switchBtn.className = 'btn primary small';
            switchBtn.textContent = '切换';
            switchBtn.addEventListener('click', () => switchUnit(id));

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn danger small';
            deleteBtn.textContent = '删除';
            deleteBtn.addEventListener('click', () => deleteUnit(id));

            actionsDiv.appendChild(switchBtn);
            actionsDiv.appendChild(deleteBtn);
        } else {
            const renameBtn = document.createElement('button');
            renameBtn.className = 'btn secondary small';
            renameBtn.textContent = '重命名';
            renameBtn.addEventListener('click', () => renameUnit(id));

            // 只有一个单元时不能删除
            if (unitIds.length > 1) {
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'btn danger small';
                deleteBtn.textContent = '删除';
                deleteBtn.addEventListener('click', () => deleteUnit(id));
                actionsDiv.appendChild(deleteBtn);
            }

            actionsDiv.appendChild(renameBtn);
        }

        li.appendChild(nameSpan);
        li.appendChild(actionsDiv);
        unitList.appendChild(li);
    });
}

function renderUnitSelect() {
    unitSelect.innerHTML = '';
    const unitIds = Object.keys(appData.units);
    unitIds.forEach((id) => {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = appData.units[id].name;
        if (id === appData.currentUnitId) opt.selected = true;
        unitSelect.appendChild(opt);
    });
}

function switchUnit(id) {
    appData.currentUnitId = id;
    saveData(appData);
    renderUnitSelect();
    renderUnitList();
    updateWordsPanel();
}

function addUnit() {
    const name = unitNameInput.value.trim();
    if (!name) {
        alert('请输入单元名称');
        return;
    }
    const id = 'unit_' + Date.now();
    appData.units[id] = { name, words: [] };
    appData.currentUnitId = id;
    saveData(appData);
    unitNameInput.value = '';
    renderUnitSelect();
    renderUnitList();
    updateWordsPanel();
}

function deleteUnit(id) {
    const unitIds = Object.keys(appData.units);
    if (unitIds.length <= 1) {
        alert('至少保留一个单元');
        return;
    }
    if (!confirm(`确定要删除单元「${appData.units[id].name}」吗？`)) return;

    delete appData.units[id];
    if (appData.currentUnitId === id) {
        appData.currentUnitId = Object.keys(appData.units)[0];
    }
    saveData(appData);
    renderUnitSelect();
    renderUnitList();
    updateWordsPanel();
}

function renameUnit(id) {
    const unit = appData.units[id];
    const newName = prompt('输入新的单元名称：', unit.name);
    if (newName && newName.trim()) {
        unit.name = newName.trim();
        saveData(appData);
        renderUnitSelect();
        renderUnitList();
        updateWordsPanel();
    }
}

// ============================================================
// 单词管理
// ============================================================
function updateWordsPanel() {
    const unit = getCurrentUnit();
    if (!unit) {
        currentUnitLabel.textContent = '未选择';
        wordCount.textContent = '0 个单词';
        renderWordTable([]);
        return;
    }
    currentUnitLabel.textContent = unit.name;
    wordCount.textContent = `${unit.words.length} 个单词`;
    filterAndRenderWords();
}

function filterAndRenderWords() {
    const keyword = wordSearch.value.trim().toLowerCase();
    const words = getCurrentWords();
    const filtered = keyword
        ? words.filter(
              (w) =>
                  w.en.toLowerCase().includes(keyword) || w.zh.includes(keyword)
          )
        : words;
    renderWordTable(filtered);
}

function renderWordTable(words) {
    wordTableBody.innerHTML = '';
    if (words.length === 0) {
        wordTableBody.innerHTML = '';
        emptyWordMsg.style.display = 'block';
        return;
    }
    emptyWordMsg.style.display = 'none';
    words.forEach((w, idx) => {
        const tr = document.createElement('tr');
        // 找到单词在原始数组中的索引
        const origWords = getCurrentWords();
        const origIdx = origWords.indexOf(w);

        tr.innerHTML = `
            <td>${escapeHtml(w.en)}</td>
            <td>${escapeHtml(w.zh)}</td>
            <td><button class="btn danger small delete-word-btn" data-index="${origIdx}">删除</button></td>
        `;
        wordTableBody.appendChild(tr);
    });

    // 绑定删除事件
    document.querySelectorAll('.delete-word-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.index);
            deleteWord(idx);
        });
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function deleteWord(index) {
    const unit = getCurrentUnit();
    if (!unit) return;
    if (index < 0 || index >= unit.words.length) return;

    unit.words.splice(index, 1);
    saveData(appData);
    updateWordsPanel();
}

function addWord() {
    const en = wordEnInput.value.trim();
    const zh = wordZhInput.value.trim();
    if (!en || !zh) {
        alert('请输入英文和中文');
        return;
    }
    const unit = getCurrentUnit();
    if (!unit) {
        alert('请先选择单元');
        return;
    }
    unit.words.push({ en, zh });
    saveData(appData);
    wordEnInput.value = '';
    wordZhInput.value = '';
    updateWordsPanel();
}

function batchImport() {
    const text = batchInput.value.trim();
    if (!text) {
        alert('请输入要导入的数据');
        return;
    }
    const unit = getCurrentUnit();
    if (!unit) {
        alert('请先选择单元');
        return;
    }

    const lines = text.split('\n').filter((line) => line.trim());
    let count = 0;

    lines.forEach((line) => {
        // 支持格式: "en - zh" 或 "en, zh" 或 "en\tzh"
        let parts = null;
        if (line.includes(' - ')) {
            parts = line.split(' - ');
        } else if (line.includes(',')) {
            parts = line.split(',');
        } else if (line.includes('\t')) {
            parts = line.split('\t');
        }

        if (parts && parts.length >= 2) {
            const en = parts[0].trim();
            const zh = parts[1].trim();
            if (en && zh) {
                unit.words.push({ en, zh });
                count++;
            }
        }
    });

    if (count === 0) {
        alert('未能识别有效数据，请确保每行格式为：英文 - 中文');
        return;
    }

    saveData(appData);
    batchInput.value = '';
    updateWordsPanel();
    alert(`成功导入 ${count} 个单词`);
}

function clearAllWords() {
    const unit = getCurrentUnit();
    if (!unit || unit.words.length === 0) return;
    if (!confirm('确定要清空当前单元所有单词吗？')) return;
    unit.words = [];
    saveData(appData);
    updateWordsPanel();
}

// ============================================================
// 测验功能
// ============================================================
function startQuiz() {
    const unit = getCurrentUnit();
    if (!unit || unit.words.length === 0) {
        alert('当前单元没有单词，请先添加单词');
        return;
    }
    if (unit.words.length < 3) {
        alert('单词数太少（至少3个），请添加更多单词');
        return;
    }

    const direction = quizDirection.value;
    const words = shuffleArray(unit.words);

    // 只抽取最多 20 个单词进行测验（避免太长）
    const quizWords = words.slice(0, Math.min(20, words.length));

    quizState = {
        words: quizWords.map((w) => ({
            ...w,
            direction, // en2zh or zh2en
        })),
        currentIndex: 0,
        answered: 0,
        correct: 0,
        wrong: 0,
        isFinished: false,
        isSubmitted: false,
        results: [], // 记录每道题的结果
    };

    quizArea.classList.remove('hidden');
    quizStartBtn.textContent = '重新开始';
    renderQuiz();
}

function renderResultList(results) {
    quizResultList.classList.remove('hidden');
    quizResultList.innerHTML = '<h3 style="margin-bottom:10px;color:#555;">答题详情</h3>';

    results.forEach((r, i) => {
        const item = document.createElement('div');
        item.className = `quiz-result-item ${r.isCorrect ? 'correct-item' : 'wrong-item'}`;

        const directionLabel = r.direction === 'en2zh' ? '英→中' : '中→英';
        item.innerHTML = `
            <span class="result-icon">${r.isCorrect ? '✅' : '❌'}</span>
            <div class="result-detail">
                <div class="result-question">#${i + 1} [${directionLabel}] ${escapeHtml(r.question)}</div>
                <div class="result-answer">你的答案：${escapeHtml(r.userAnswer)}</div>
                ${!r.isCorrect ? `<div class="result-correct-ans">正确答案：${escapeHtml(r.correctAnswer)}</div>` : ''}
            </div>
        `;
        quizResultList.appendChild(item);
    });
}

function updateStatsDisplay() {
    const state = quizState;
    const total = state.words.length;
    const current = state.currentIndex + 1;

    quizCurrent.textContent = state.isFinished ? total : current;
    quizTotal.textContent = total;
    quizScore.textContent = `正确: ${state.correct}`;
    quizAnswered.textContent = state.answered;
    quizCorrect.textContent = state.correct;
    quizWrong.textContent = state.wrong;
    quizRate.textContent =
        state.answered > 0
            ? Math.round((state.correct / state.answered) * 100) + '%'
            : '0%';
}

function renderQuiz() {
    const state = quizState;
    const total = state.words.length;
    const current = state.currentIndex + 1;

    updateStatsDisplay();

    if (state.isFinished) {
        quizQuestion.textContent = '🎉 测验完成！';
        quizAnswer.value = '';
        quizAnswer.disabled = true;
        quizSubmitBtn.classList.add('hidden');
        quizNextBtn.classList.add('hidden');
        quizResult.classList.remove('hidden');
        quizResult.className = 'quiz-result';
        const rate = Math.round((state.correct / state.answered) * 100);
        quizResult.textContent = `测验结束！共 ${state.answered} 题，正确 ${state.correct} 题，正确率 ${rate}%`;
        quizResult.style.color = rate >= 70 ? '#2e7d32' : '#c62828';

        // 渲染结果详情列表
        renderResultList(state.results);

        return;
    }

    // 非完成状态时隐藏结果列表
    quizResultList.classList.add('hidden');

    const word = state.words[state.currentIndex];
    quizAnswer.disabled = false;
    quizAnswer.value = '';
    quizAnswer.focus();

    if (word.direction === 'en2zh') {
        quizQuestion.textContent = word.en;
    } else {
        quizQuestion.textContent = word.zh;
    }

    quizSubmitBtn.classList.remove('hidden');
    quizNextBtn.classList.add('hidden');
    quizResult.classList.add('hidden');
    state.isSubmitted = false;
}

function submitAnswer() {
    const state = quizState;
    if (state.isFinished || state.isSubmitted) return;

    const word = state.words[state.currentIndex];
    const answer = quizAnswer.value.trim().toLowerCase();
    if (!answer) {
        alert('请输入答案');
        return;
    }

    state.isSubmitted = true;
    state.answered++;

    let isCorrect = false;
    if (word.direction === 'en2zh') {
        // 英翻中：比较中文答案
        const correctAnswers = word.zh.split('/').map((s) => s.trim());
        isCorrect = correctAnswers.some(
            (a) => a.toLowerCase() === answer
        );
    } else {
        // 中翻英：比较英文答案（不区分大小写）
        const correctAnswers = word.en.split('/').map((s) => s.trim().toLowerCase());
        isCorrect = correctAnswers.some((a) => a === answer);
    }

    if (isCorrect) {
        state.correct++;
        quizResult.className = 'quiz-result correct';
        quizResult.textContent = '✅ 正确！';
    } else {
        state.wrong++;
        quizResult.className = 'quiz-result wrong';
        if (word.direction === 'en2zh') {
            quizResult.textContent = `❌ 错误！正确答案：${word.zh}`;
        } else {
            quizResult.textContent = `❌ 错误！正确答案：${word.en}`;
        }
    }

    // 记录每道题结果
    state.results.push({
        question: word.direction === 'en2zh' ? word.en : word.zh,
        userAnswer: answer,
        correctAnswer: word.direction === 'en2zh' ? word.zh : word.en,
        isCorrect,
        direction: word.direction,
    });

    quizResult.classList.remove('hidden');
    quizSubmitBtn.classList.add('hidden');

    if (state.currentIndex >= state.words.length - 1) {
        state.isFinished = true;
        renderQuiz();
    } else {
        quizNextBtn.classList.remove('hidden');
        updateStatsDisplay();
    }
}

function nextQuestion() {
    const state = quizState;
    if (state.isFinished) return;
    state.currentIndex++;
    renderQuiz();
    quizAnswer.focus();
}

// ============================================================
// 事件绑定
// ============================================================

// 单元管理
addUnitBtn.addEventListener('click', addUnit);
unitNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addUnit();
});
unitSelect.addEventListener('change', (e) => {
    switchUnit(e.target.value);
});

// 单词管理
addWordBtn.addEventListener('click', addWord);
wordEnInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addWord();
});
wordZhInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addWord();
});
batchImportBtn.addEventListener('click', batchImport);
clearWordsBtn.addEventListener('click', clearAllWords);
wordSearch.addEventListener('input', filterAndRenderWords);

// 测验
quizStartBtn.addEventListener('click', startQuiz);
quizSubmitBtn.addEventListener('click', submitAnswer);
quizNextBtn.addEventListener('click', nextQuestion);
quizAnswer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        if (!quizState.isSubmitted) {
            submitAnswer();
        } else if (!quizState.isFinished) {
            nextQuestion();
        }
    }
});

// ============================================================
// 初始化
// ============================================================
renderUnitSelect();
renderUnitList();
updateWordsPanel();