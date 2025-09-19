// 할일 관리 앱 JavaScript
class TodoApp {
    constructor() {
        this.todos = this.loadTodos();
        this.currentFilter = 'all';
        this.editingId = null;
        
        this.initializeElements();
        this.bindEvents();
        this.render();
    }
    
    // DOM 요소 초기화
    initializeElements() {
        this.todoInput = document.getElementById('todoInput');
        this.addBtn = document.getElementById('addBtn');
        this.todoList = document.getElementById('todoList');
        this.todoCount = document.getElementById('todoCount');
        this.clearCompleted = document.getElementById('clearCompleted');
        this.filterBtns = document.querySelectorAll('.filter-btn');
    }
    
    // 이벤트 리스너 바인딩
    bindEvents() {
        // 할일 추가
        this.addBtn.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });
        
        // 필터 버튼
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });
        
        // 완료된 항목 삭제
        this.clearCompleted.addEventListener('click', () => this.clearCompletedTodos());
    }
    
    // 할일 추가
    addTodo() {
        const text = this.todoInput.value.trim();
        if (!text) {
            alert('할일을 입력해주세요!');
            return;
        }
        
        const todo = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        this.todos.unshift(todo);
        this.todoInput.value = '';
        this.saveTodos();
        this.render();
        
        // 입력 필드에 포커스
        this.todoInput.focus();
    }
    
    // 할일 삭제
    deleteTodo(id) {
        if (confirm('정말로 이 할일을 삭제하시겠습니까?')) {
            this.todos = this.todos.filter(todo => todo.id !== id);
            this.saveTodos();
            this.render();
        }
    }
    
    // 할일 완료 상태 토글
    toggleTodo(id) {
        const todo = this.todos.find(todo => todo.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveTodos();
            this.render();
        }
    }
    
    // 할일 수정 시작
    startEdit(id) {
        this.editingId = id;
        this.render();
    }
    
    // 할일 수정 저장
    saveEdit(id, newText) {
        const text = newText.trim();
        if (!text) {
            alert('할일을 입력해주세요!');
            return;
        }
        
        const todo = this.todos.find(todo => todo.id === id);
        if (todo) {
            todo.text = text;
            this.editingId = null;
            this.saveTodos();
            this.render();
        }
    }
    
    // 할일 수정 취소
    cancelEdit() {
        this.editingId = null;
        this.render();
    }
    
    // 필터 설정
    setFilter(filter) {
        this.currentFilter = filter;
        
        // 필터 버튼 활성화 상태 업데이트
        this.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        this.render();
    }
    
    // 필터링된 할일 목록 가져오기
    getFilteredTodos() {
        switch (this.currentFilter) {
            case 'active':
                return this.todos.filter(todo => !todo.completed);
            case 'completed':
                return this.todos.filter(todo => todo.completed);
            default:
                return this.todos;
        }
    }
    
    // 완료된 할일 모두 삭제
    clearCompletedTodos() {
        const completedCount = this.todos.filter(todo => todo.completed).length;
        if (completedCount === 0) {
            alert('완료된 할일이 없습니다.');
            return;
        }
        
        if (confirm(`완료된 ${completedCount}개의 할일을 모두 삭제하시겠습니까?`)) {
            this.todos = this.todos.filter(todo => !todo.completed);
            this.saveTodos();
            this.render();
        }
    }
    
    // 할일 목록 렌더링
    render() {
        const filteredTodos = this.getFilteredTodos();
        
        // 할일 목록이 비어있는 경우
        if (filteredTodos.length === 0) {
            this.todoList.innerHTML = this.getEmptyStateHTML();
        } else {
            this.todoList.innerHTML = filteredTodos.map(todo => 
                this.getTodoItemHTML(todo)
            ).join('');
        }
        
        // 이벤트 리스너 재바인딩
        this.bindTodoEvents();
        
        // 통계 업데이트
        this.updateStats();
    }
    
    // 빈 상태 HTML
    getEmptyStateHTML() {
        const messages = {
            all: '아직 할일이 없습니다.<br>새로운 할일을 추가해보세요! 📝',
            active: '진행중인 할일이 없습니다.<br>모든 할일을 완료했네요! 🎉',
            completed: '완료된 할일이 없습니다.<br>할일을 완료해보세요! ✅'
        };
        
        return `
            <li class="empty-state">
                <h3>😊</h3>
                <p>${messages[this.currentFilter]}</p>
            </li>
        `;
    }
    
    // 할일 항목 HTML 생성
    getTodoItemHTML(todo) {
        if (this.editingId === todo.id) {
            return `
                <li class="todo-item ${todo.completed ? 'completed' : ''}">
                    <input type="text" class="edit-input" value="${this.escapeHtml(todo.text)}" data-id="${todo.id}">
                    <div class="todo-actions">
                        <button class="save-btn" data-id="${todo.id}">저장</button>
                        <button class="cancel-btn">취소</button>
                    </div>
                </li>
            `;
        }
        
        return `
            <li class="todo-item ${todo.completed ? 'completed' : ''}">
                <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''} data-id="${todo.id}">
                <span class="todo-text">${this.escapeHtml(todo.text)}</span>
                <div class="todo-actions">
                    <button class="edit-btn" data-id="${todo.id}">수정</button>
                    <button class="delete-btn" data-id="${todo.id}">삭제</button>
                </div>
            </li>
        `;
    }
    
    // HTML 이스케이프
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // 할일 항목 이벤트 바인딩
    bindTodoEvents() {
        // 체크박스 이벤트
        document.querySelectorAll('.todo-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.toggleTodo(parseInt(e.target.dataset.id));
            });
        });
        
        // 수정 버튼 이벤트
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.startEdit(parseInt(e.target.dataset.id));
            });
        });
        
        // 삭제 버튼 이벤트
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.deleteTodo(parseInt(e.target.dataset.id));
            });
        });
        
        // 저장 버튼 이벤트
        document.querySelectorAll('.save-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                const input = document.querySelector(`.edit-input[data-id="${id}"]`);
                this.saveEdit(id, input.value);
            });
        });
        
        // 취소 버튼 이벤트
        document.querySelectorAll('.cancel-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.cancelEdit();
            });
        });
        
        // 수정 입력 필드 엔터 키 이벤트
        document.querySelectorAll('.edit-input').forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const id = parseInt(e.target.dataset.id);
                    this.saveEdit(id, e.target.value);
                }
            });
            
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    this.cancelEdit();
                }
            });
            
            // 포커스 및 텍스트 선택
            input.focus();
            input.select();
        });
    }
    
    // 통계 업데이트
    updateStats() {
        const total = this.todos.length;
        const completed = this.todos.filter(todo => todo.completed).length;
        const active = total - completed;
        
        this.todoCount.textContent = `총 ${total}개의 할일 (완료: ${completed}, 진행중: ${active})`;
        
        // 완료된 항목 삭제 버튼 표시/숨김
        this.clearCompleted.style.display = completed > 0 ? 'block' : 'none';
    }
    
    // 로컬 스토리지에서 할일 불러오기
    loadTodos() {
        try {
            const stored = localStorage.getItem('todos');
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('할일 데이터를 불러오는 중 오류가 발생했습니다:', error);
            return [];
        }
    }
    
    // 로컬 스토리지에 할일 저장
    saveTodos() {
        try {
            localStorage.setItem('todos', JSON.stringify(this.todos));
        } catch (error) {
            console.error('할일 데이터를 저장하는 중 오류가 발생했습니다:', error);
            alert('데이터 저장에 실패했습니다. 브라우저의 저장 공간을 확인해주세요.');
        }
    }
}

// 앱 초기화
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});

// 페이지 언로드 시 데이터 저장 (안전장치)
window.addEventListener('beforeunload', () => {
    // 이미 saveTodos()가 각 작업마다 호출되므로 추가 저장은 불필요
    // 하지만 안전을 위해 마지막으로 한 번 더 저장
});