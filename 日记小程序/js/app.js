/**
 * 日记 & 打卡 小程序
 * 数据存储在 localStorage，无需后端
 */

// ==================== 数据管理 ====================

/* 存储键名 */
var STORAGE_KEY_DIARIES = 'mini_app_diaries';
var STORAGE_KEY_HABITS = 'mini_app_habits';

/* 从 localStorage 读取数据 */
function loadDiaries() {
  try {
    var data = localStorage.getItem(STORAGE_KEY_DIARIES);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveDiaries(diaries) {
  localStorage.setItem(STORAGE_KEY_DIARIES, JSON.stringify(diaries));
}

function loadHabits() {
  try {
    var data = localStorage.getItem(STORAGE_KEY_HABITS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveHabits(habits) {
  localStorage.setItem(STORAGE_KEY_HABITS, JSON.stringify(habits));
}

/* 生成唯一 ID */
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
}

/* 获取今天的日期字符串 YYYY-MM-DD */
function todayStr() {
  var d = new Date();
  var y = d.getFullYear();
  var m = ('0' + (d.getMonth() + 1)).slice(-2);
  var day = ('0' + d.getDate()).slice(-2);
  return y + '-' + m + '-' + day;
}

// ==================== 状态 ====================

/* 当前选中的日记 ID（null 表示未选择或新建中） */
var currentDiaryId = null;
/* 当前选中的习惯索引 */
var currentHabitIndex = -1;
/* 日记是否处于编辑/新建模式 */
var isDiaryEditing = false;

// ==================== 日记功能 ====================

/* 渲染日记列表 */
function renderDiaryList(filterText) {
  var diaries = loadDiaries();
  var listEl = document.getElementById('diary-list');
  var emptyEl = document.getElementById('diary-empty');

  /* 按日期降序排列 */
  diaries.sort(function(a, b) {
    return b.date.localeCompare(a.date);
  });

  /* 过滤搜索关键词 */
  if (filterText) {
    var lower = filterText.toLowerCase();
    diaries = diaries.filter(function(d) {
      return d.title.toLowerCase().indexOf(lower) !== -1 ||
             d.content.toLowerCase().indexOf(lower) !== -1;
    });
  }

  listEl.innerHTML = '';

  if (diaries.length === 0) {
    emptyEl.style.display = 'block';
    listEl.style.display = 'none';
    return;
  }

  emptyEl.style.display = 'none';
  listEl.style.display = 'block';

  diaries.forEach(function(diary) {
    var li = document.createElement('li');
    li.className = 'diary-item';
    if (diary.id === currentDiaryId) {
      li.classList.add('active');
    }
    li.innerHTML =
      '<div class="diary-item-date">' + escapeHtml(diary.date) + '</div>' +
      '<div class="diary-item-title">' + escapeHtml(diary.title || '无标题') + '</div>' +
      '<div class="diary-item-preview">' + escapeHtml(diary.content || '') + '</div>';
    li.addEventListener('click', function() {
      selectDiary(diary.id);
    });
    listEl.appendChild(li);
  });
}

/* 选中一篇日记，在编辑区展示 */
function selectDiary(id) {
  var diaries = loadDiaries();
  var diary = null;
  for (var i = 0; i < diaries.length; i++) {
    if (diaries[i].id === id) {
      diary = diaries[i];
      break;
    }
  }
  if (!diary) return;

  currentDiaryId = id;
  isDiaryEditing = false;

  document.getElementById('diary-title').value = diary.title;
  document.getElementById('diary-date').value = diary.date;
  document.getElementById('diary-content').value = diary.content;
  document.getElementById('diary-form').style.display = 'flex';
  document.querySelector('#diary-editor-panel .editor-placeholder').style.display = 'none';
  document.getElementById('btn-delete-diary').style.display = 'inline-block';

  renderDiaryList(document.getElementById('diary-search').value);
}

/* 新建日记 */
function newDiary() {
  currentDiaryId = null;
  isDiaryEditing = true;

  document.getElementById('diary-title').value = '';
  document.getElementById('diary-date').value = todayStr();
  document.getElementById('diary-content').value = '';
  document.getElementById('diary-form').style.display = 'flex';
  document.querySelector('#diary-editor-panel .editor-placeholder').style.display = 'none';
  document.getElementById('btn-delete-diary').style.display = 'none';

  renderDiaryList(document.getElementById('diary-search').value);
}

/* 保存日记（新建或更新） */
function saveDiary() {
  var title = document.getElementById('diary-title').value.trim();
  var date = document.getElementById('diary-date').value || todayStr();
  var content = document.getElementById('diary-content').value.trim();

  if (!title && !content) {
    alert('标题和内容至少填一项');
    return;
  }

  var diaries = loadDiaries();

  if (currentDiaryId) {
    /* 更新已有日记 */
    for (var i = 0; i < diaries.length; i++) {
      if (diaries[i].id === currentDiaryId) {
        diaries[i].title = title;
        diaries[i].date = date;
        diaries[i].content = content;
        break;
      }
    }
  } else {
    /* 新建日记 */
    diaries.push({
      id: genId(),
      title: title,
      date: date,
      content: content,
      createdAt: new Date().toISOString()
    });
    currentDiaryId = diaries[diaries.length - 1].id;
  }

  saveDiaries(diaries);
  isDiaryEditing = false;
  document.getElementById('btn-delete-diary').style.display = 'inline-block';
  document.getElementById('diary-search').value = '';
  renderDiaryList('');
}

/* 删除日记 */
function deleteDiary() {
  if (!currentDiaryId) return;
  if (!confirm('确定删除这篇日记吗？')) return;

  var diaries = loadDiaries();
  diaries = diaries.filter(function(d) { return d.id !== currentDiaryId; });
  saveDiaries(diaries);

  currentDiaryId = null;
  isDiaryEditing = false;
  document.getElementById('diary-title').value = '';
  document.getElementById('diary-date').value = todayStr();
  document.getElementById('diary-content').value = '';
  document.getElementById('diary-form').style.display = 'none';
  document.querySelector('#diary-editor-panel .editor-placeholder').style.display = 'flex';

  renderDiaryList('');
}

/* 取消编辑 */
function cancelDiary() {
  if (currentDiaryId) {
    /* 恢复选中日记的查看状态 */
    selectDiary(currentDiaryId);
  } else {
    /* 新建中取消，清空编辑区 */
    currentDiaryId = null;
    isDiaryEditing = false;
    document.getElementById('diary-title').value = '';
    document.getElementById('diary-content').value = '';
    document.getElementById('diary-form').style.display = 'none';
    document.querySelector('#diary-editor-panel .editor-placeholder').style.display = 'flex';
  }
  document.getElementById('diary-search').value = '';
  renderDiaryList('');
}

// ==================== 打卡功能 ====================

/* 预设图标 */
var HABIT_ICONS = ['📖', '🏃', '💪', '🧘', '🎯', '💡', '✍️', '🎨', '🎵', '🌱', '🍎', '💧', '😴', '⏰', '📱', '🌟'];

/* 渲染习惯列表 */
function renderHabitList() {
  var habits = loadHabits();
  var listEl = document.getElementById('habit-list');
  var emptyEl = document.getElementById('habit-empty');
  var today = todayStr();

  listEl.innerHTML = '';

  if (habits.length === 0) {
    emptyEl.style.display = 'block';
    listEl.style.display = 'none';
    /* 清空详情区 */
    document.getElementById('habit-detail').style.display = 'none';
    document.querySelector('#checkin-detail-panel .editor-placeholder').style.display = 'flex';
    currentHabitIndex = -1;
    return;
  }

  emptyEl.style.display = 'none';
  listEl.style.display = 'block';

  habits.forEach(function(habit, index) {
    var checkedToday = habit.checkins.indexOf(today) !== -1;
    var streak = calcStreak(habit.checkins);

    var li = document.createElement('li');
    li.className = 'habit-item';
    if (index === currentHabitIndex) {
      li.classList.add('active');
    }
    li.innerHTML =
      '<span class="habit-item-icon">' + habit.icon + '</span>' +
      '<div class="habit-item-info">' +
        '<div class="habit-item-name">' + escapeHtml(habit.name) + '</div>' +
        '<div class="habit-item-streak">🔥 ' + streak + ' 天</div>' +
      '</div>' +
      '<span class="habit-item-today' + (checkedToday ? ' checked' : '') + '">' +
        (checkedToday ? '✅' : '⬜') +
      '</span>';
    li.addEventListener('click', function() {
      selectHabit(index);
    });
    listEl.appendChild(li);
  });
}

/* 选中一个习惯，展示详情 */
function selectHabit(index) {
  var habits = loadHabits();
  if (index < 0 || index >= habits.length) return;

  currentHabitIndex = index;
  var habit = habits[index];
  var today = todayStr();
  var checkedToday = habit.checkins.indexOf(today) !== -1;

  document.getElementById('habit-icon').textContent = habit.icon;
  document.getElementById('habit-name-display').textContent = habit.name;
  document.getElementById('habit-streak').textContent = '🔥 连续打卡 ' + calcStreak(habit.checkins) + ' 天';

  var btn = document.getElementById('btn-checkin-today');
  if (checkedToday) {
    btn.textContent = '✅ 今日已打卡';
    btn.classList.add('done');
  } else {
    btn.textContent = '✅ 今日打卡';
    btn.classList.remove('done');
  }

  document.getElementById('stat-streak').textContent = calcStreak(habit.checkins);
  document.getElementById('stat-total').textContent = habit.checkins.length;

  document.getElementById('habit-detail').style.display = 'flex';
  document.querySelector('#checkin-detail-panel .editor-placeholder').style.display = 'none';

  renderCalendar(habit);
  renderHabitList();
}

/* 计算连续打卡天数（从今天往前算） */
function calcStreak(checkins) {
  if (checkins.length === 0) return 0;

  /* 排序日期 */
  var sorted = checkins.slice().sort();
  var today = todayStr();
  var streak = 0;

  /* 从今天开始往前检查 */
  var checkDate = new Date(today);
  while (true) {
    var ds = formatDate(checkDate);
    if (sorted.indexOf(ds) !== -1) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/* 渲染近30天的打卡日历 */
function renderCalendar(habit) {
  var calEl = document.getElementById('checkin-calendar');
  var today = todayStr();
  var checkins = habit.checkins;

  /* 生成近30天的日期 */
  var days = [];
  var d = new Date();
  d.setDate(d.getDate() - 30);
  for (var i = 0; i < 35; i++) {
    d.setDate(d.getDate() + 1);
    days.push(formatDate(d));
  }

  /* 星期头 */
  var weekHeaders = ['一', '二', '三', '四', '五', '六', '日'];
  var html = '';
  for (var w = 0; w < weekHeaders.length; w++) {
    html += '<span class="cal-header">' + weekHeaders[w] + '</span>';
  }

  /* 计算第一天是周几（周一=0） */
  var firstDay = new Date(days[0]).getDay();
  var offset = firstDay === 0 ? 6 : firstDay - 1;
  for (var j = 0; j < offset; j++) {
    html += '<span class="cal-day" style="visibility:hidden;"></span>';
  }

  for (var k = 0; k < days.length; k++) {
    var ds = days[k];
    var cls = 'cal-day';
    if (checkins.indexOf(ds) !== -1) cls += ' checked';
    if (ds === today) cls += ' today';
    if (ds > today) cls += ' future';
    html += '<span class="' + cls + '">' + ds.slice(-2) + '</span>';
  }

  calEl.innerHTML = html;
}

/* 今日打卡 */
function checkinToday() {
  if (currentHabitIndex < 0) return;
  var habits = loadHabits();
  var habit = habits[currentHabitIndex];
  var today = todayStr();

  if (habit.checkins.indexOf(today) !== -1) {
    /* 已经打过卡 */
    return;
  }

  habit.checkins.push(today);
  habit.checkins.sort();
  saveHabits(habits);
  selectHabit(currentHabitIndex);
}

/* 新建习惯弹窗 */
function openHabitModal() {
  var modal = document.getElementById('modal-habit');
  modal.style.display = 'flex';
  document.getElementById('habit-name-input').value = '';
  document.getElementById('habit-name-input').focus();

  /* 渲染图标选择器 */
  var picker = document.getElementById('icon-picker');
  picker.innerHTML = '';
  HABIT_ICONS.forEach(function(icon, i) {
    var span = document.createElement('span');
    span.className = 'icon-option';
    if (i === 0) span.classList.add('selected');
    span.textContent = icon;
    span.dataset.icon = icon;
    span.addEventListener('click', function() {
      var prev = picker.querySelector('.icon-option.selected');
      if (prev) prev.classList.remove('selected');
      span.classList.add('selected');
    });
    picker.appendChild(span);
  });
}

function closeHabitModal() {
  document.getElementById('modal-habit').style.display = 'none';
}

function confirmHabit() {
  var name = document.getElementById('habit-name-input').value.trim();
  if (!name) {
    alert('请输入习惯名称');
    return;
  }

  var selected = document.querySelector('#icon-picker .icon-option.selected');
  var icon = selected ? selected.dataset.icon : '📌';

  var habits = loadHabits();
  habits.push({
    id: genId(),
    name: name,
    icon: icon,
    checkins: [],
    createdAt: new Date().toISOString()
  });
  saveHabits(habits);

  closeHabitModal();
  renderHabitList();
}

/* 删除习惯 */
function deleteHabit() {
  if (currentHabitIndex < 0) return;
  if (!confirm('确定删除这个习惯吗？')) return;

  var habits = loadHabits();
  habits.splice(currentHabitIndex, 1);
  saveHabits(habits);

  currentHabitIndex = -1;
  document.getElementById('habit-detail').style.display = 'none';
  document.querySelector('#checkin-detail-panel .editor-placeholder').style.display = 'flex';

  renderHabitList();
}

// ==================== Tab 切换 ====================

function switchTab(tabName) {
  /* 更新 tab 按钮状态 */
  var tabs = document.querySelectorAll('.tab');
  tabs.forEach(function(t) {
    t.classList.remove('active');
    if (t.dataset.tab === tabName) t.classList.add('active');
  });

  /* 切换内容区 */
  var contents = document.querySelectorAll('.tab-content');
  contents.forEach(function(c) {
    c.classList.remove('active');
  });
  document.getElementById('tab-' + tabName).classList.add('active');

  /* 刷新对应列表 */
  if (tabName === 'diary') {
    renderDiaryList('');
  } else {
    renderHabitList();
  }
}

// ==================== 工具函数 ====================

function escapeHtml(str) {
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

function formatDate(dateObj) {
  var y = dateObj.getFullYear();
  var m = ('0' + (dateObj.getMonth() + 1)).slice(-2);
  var d = ('0' + dateObj.getDate()).slice(-2);
  return y + '-' + m + '-' + d;
}

// ==================== 事件绑定 ====================

document.addEventListener('DOMContentLoaded', function() {
  /* Tab 切换 */
  document.querySelectorAll('.tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      switchTab(tab.dataset.tab);
    });
  });

  /* 日记操作 */
  document.getElementById('btn-new-diary').addEventListener('click', newDiary);
  document.getElementById('btn-save-diary').addEventListener('click', saveDiary);
  document.getElementById('btn-delete-diary').addEventListener('click', deleteDiary);
  document.getElementById('btn-cancel-diary').addEventListener('click', cancelDiary);

  /* 日记搜索（实时过滤） */
  document.getElementById('diary-search').addEventListener('input', function() {
    renderDiaryList(this.value);
  });

  /* 打卡操作 */
  document.getElementById('btn-new-habit').addEventListener('click', openHabitModal);
  document.getElementById('btn-checkin-today').addEventListener('click', checkinToday);
  document.getElementById('btn-delete-habit').addEventListener('click', deleteHabit);

  /* 新建习惯弹窗 */
  document.getElementById('btn-confirm-habit').addEventListener('click', confirmHabit);
  document.getElementById('btn-cancel-habit').addEventListener('click', closeHabitModal);

  /* 点击弹窗遮罩关闭 */
  document.getElementById('modal-habit').addEventListener('click', function(e) {
    if (e.target === this) closeHabitModal();
  });

  /* 按 Escape 关闭弹窗 */
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var modal = document.getElementById('modal-habit');
      if (modal.style.display === 'flex') {
        closeHabitModal();
      }
    }
  });

  /* 初始加载 */
  switchTab('diary');
});
