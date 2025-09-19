// Firebase Firestore를 사용한 할일 관리 앱
class TodoApp {
    constructor() {
        this.db = null;
        this.todos = [];
        this.currentFilter = 'all';
        this.editingId = null;
        
        this.initializeFirebase();
    }
    
    // Firebase 초기화 및 앱 시작
    async initializeFirebase() {
        // Firebase가 로드될 때까지 대기
        while (!window.firebaseDb) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        this.db = window.firebaseDb;
        
        // Realtime Database 함수들을 동적으로 import
        const databaseModule = await import('https://www.gstatic.com/firebasejs/12.3.0/firebase-database.js');
        this.ref = databaseModule.ref;
        this.push = databaseModule.push;
        this.set = databaseModule.set;
        this.remove = databaseModule.remove;
        this.get = databaseModule.get;
        this.on = databaseModule.on;
        this.off = databaseModule.off;
        this.orderByChild = databaseModule.orderByChild;
        this.orderByKey = databaseModule.orderByKey;
        this.query = databaseModule.query;
        
        this.initializeElements();
        this.bindEvents();
        await this.loadTodos();
        this.render();
        
        // 실시간 업데이트 리스너 설정
        this.setupRealtimeListener();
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
    
    // 실시간 업데이트 리스너 설정
    setupRealtimeListener() {
        const todosRef = this.ref(this.db, 'todos');
        
        this.on(todosRef, 'value', (snapshot) => {
            this.todos = [];
            const data = snapshot.val();
            if (data) {
                Object.keys(data).forEach((key) => {
                    this.todos.push({
                        id: key,
                        ...data[key]
                    });
                });
                // createdAt으로 정렬 (최신순)
                this.todos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }
            this.render();
        });
    }
    
    // Realtime Database에서 할일 목록 로드
    async loadTodos() {
        try {
            const todosRef = this.ref(this.db, 'todos');
            const snapshot = await this.get(todosRef);
            
            this.todos = [];
            const data = snapshot.val();
            if (data) {
                Object.keys(data).forEach((key) => {
                    this.todos.push({
                        id: key,
                        ...data[key]
                    });
                });
                // createdAt으로 정렬 (최신순)
                this.todos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }
        } catch (error) {
            console.error('할일 목록을 불러오는 중 오류가 발생했습니다:', error);
            alert('할일 목록을 불러오는 중 오류가 발생했습니다. 네트워크 연결을 확인해주세요.');
        }
    }
    
    // 할일 추가
    async addTodo() {
        const text = this.todoInput.value.trim();
        if (!text) {
            alert('할일을 입력해주세요!');
            return;
        }
        
        try {
            const todo = {
                text: text,
                completed: false,
                createdAt: new Date().toISOString()
            };
            
            const todosRef = this.ref(this.db, 'todos');
            const newTodoRef = await this.push(todosRef, todo);
            
            // 로컬 배열에도 즉시 추가하고 화면 업데이트
            const newTodo = {
                id: newTodoRef.key,
                ...todo
            };
            this.todos.unshift(newTodo); // 최신 항목을 맨 위에 추가
            this.render();
            
            this.todoInput.value = '';
            this.todoInput.focus();
        } catch (error) {
            console.error('할일 추가 중 오류가 발생했습니다:', error);
            alert('할일 추가 중 오류가 발생했습니다. 다시 시도해주세요.');
        }
    }
    
    // 할일 삭제
    async deleteTodo(id) {
        if (confirm('정말로 이 할일을 삭제하시겠습니까?')) {
            try {
                const todoRef = this.ref(this.db, `todos/${id}`);
                await this.remove(todoRef);
                
                // 로컬 배열에서도 즉시 제거하고 화면 업데이트
                this.todos = this.todos.filter(todo => todo.id !== id);
                this.render();
            } catch (error) {
                console.error('할일 삭제 중 오류가 발생했습니다:', error);
                alert('할일 삭제 중 오류가 발생했습니다. 다시 시도해주세요.');
            }
        }
    }
    
    // 할일 완료 상태 토글
    async toggleTodo(id) {
        try {
            const todo = this.todos.find(todo => todo.id === id);
            if (todo) {
                const todoRef = this.ref(this.db, `todos/${id}/completed`);
                await this.set(todoRef, !todo.completed);
            }
        } catch (error) {
            console.error('할일 상태 변경 중 오류가 발생했습니다:', error);
            alert('할일 상태 변경 중 오류가 발생했습니다. 다시 시도해주세요.');
        }
    }
    
    // 할일 수정 시작
    startEdit(id) {
        this.editingId = id;
        this.render();
    }
    
    // 할일 수정 저장
    async saveEdit(id, newText) {
        const text = newText.trim();
        if (!text) {
            alert('할일을 입력해주세요!');
            return;
        }
        
        try {
            const todoRef = this.ref(this.db, `todos/${id}/text`);
            await this.set(todoRef, text);
            
            // 로컬 배열에서도 즉시 업데이트하고 화면 갱신
            const todoIndex = this.todos.findIndex(todo => todo.id === id);
            if (todoIndex !== -1) {
                this.todos[todoIndex].text = text;
            }
            this.editingId = null;
            this.render();
        } catch (error) {
            console.error('할일 수정 중 오류가 발생했습니다:', error);
            alert('할일 수정 중 오류가 발생했습니다. 다시 시도해주세요.');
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
    async clearCompletedTodos() {
        const completedTodos = this.todos.filter(todo => todo.completed);
        if (completedTodos.length === 0) {
            alert('완료된 할일이 없습니다.');
            return;
        }
        
        if (confirm(`완료된 ${completedTodos.length}개의 할일을 모두 삭제하시겠습니까?`)) {
            try {
                const deletePromises = completedTodos.map(todo => {
                    const todoRef = this.ref(this.db, `todos/${todo.id}`);
                    return this.remove(todoRef);
                });
                await Promise.all(deletePromises);
            } catch (error) {
                console.error('완료된 할일 삭제 중 오류가 발생했습니다:', error);
                alert('완료된 할일 삭제 중 오류가 발생했습니다. 다시 시도해주세요.');
            }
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
                this.toggleTodo(e.target.dataset.id);
            });
        });
        
        // 수정 버튼 이벤트
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.startEdit(e.target.dataset.id);
            });
        });
        
        // 삭제 버튼 이벤트
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.deleteTodo(e.target.dataset.id);
            });
        });
        
        // 저장 버튼 이벤트
        document.querySelectorAll('.save-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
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
                    const id = e.target.dataset.id;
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
}

// 앱 초기화
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});