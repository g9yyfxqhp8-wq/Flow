// Task Manager App
class TaskApp {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('flow-tasks')) || [];
        this.filter = 'all';
        this.editingId = null;
        
        this.init();
    }

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.updateDate();
        this.render();
    }

    cacheDOM() {
        this.taskInput = document.getElementById('taskInput');
        this.addBtn = document.getElementById('addBtn');
        this.taskList = document.getElementById('taskList');
        this.emptyState = document.getElementById('emptyState');
        this.progressCircle = document.getElementById('progressCircle');
        this.progressPercent = document.getElementById('progressPercent');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.bottomSheet = document.getElementById('bottomSheet');
        this.overlay = document.getElementById('overlay');
        this.editInput = document.getElementById('editInput');
        this.saveEditBtn = document.getElementById('saveEdit');
        this.cancelEditBtn = document.getElementById('cancelEdit');
    }

    bindEvents() {
        // Add task
        this.addBtn.addEventListener('click', () => this.addTask());
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        // Filter tabs
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filter = btn.dataset.filter;
                this.render();
            });
        });

        // Bottom sheet
        this.overlay.addEventListener('click', () => this.closeEdit());
        this.cancelEditBtn.addEventListener('click', () => this.closeEdit());
        this.saveEditBtn.addEventListener('click', () => this.saveEdit());
        this.editInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.saveEdit();
        });

        // Prevent zoom on double tap
        let lastTouchEnd = 0;
        document.addEventListener('touchend', (e) => {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) {
                e.preventDefault();
            }
            lastTouchEnd = now;
        }, false);
    }

    updateDate() {
        const date = new Date();
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        document.getElementById('currentDate').textContent = date.toLocaleDateString('en-US', options);
    }

    addTask() {
        const text = this.taskInput.value.trim();
        if (!text) return;

        const task = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.taskInput.value = '';
        this.taskInput.focus();
        this.render();
        
        if (navigator.vibrate) navigator.vibrate(10);
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.render();
            if (navigator.vibrate) navigator.vibrate(20);
        }
    }

    deleteTask(id) {
        const item = document.querySelector(`[data-id="${id}"]`);
        if (item) {
            item.classList.add('removing');
            setTimeout(() => {
                this.tasks = this.tasks.filter(t => t.id !== id);
                this.saveTasks();
                this.render();
            }, 300);
        }
        if (navigator.vibrate) navigator.vibrate([30, 50, 30]);
    }

    openEdit(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            this.editingId = id;
            this.editInput.value = task.text;
            this.bottomSheet.classList.add('open');
            this.overlay.classList.add('open');
            setTimeout(() => this.editInput.focus(), 100);
        }
    }

    closeEdit() {
        this.bottomSheet.classList.remove('open');
        this.overlay.classList.remove('open');
        this.editingId = null;
    }

    saveEdit() {
        const text = this.editInput.value.trim();
        if (text && this.editingId) {
            const task = this.tasks.find(t => t.id === this.editingId);
            if (task) {
                task.text = text;
                this.saveTasks();
                this.render();
            }
        }
        this.closeEdit();
    }

    getFilteredTasks() {
        switch (this.filter) {
            case 'active': return this.tasks.filter(t => !t.completed);
            case 'completed': return this.tasks.filter(t => t.completed);
            default: return this.tasks;
        }
    }

    updateProgress() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
        
        const circumference = 2 * Math.PI * 42;
        const offset = circumference - (percent / 100) * circumference;
        this.progressCircle.style.strokeDashoffset = offset;
        
        this.progressPercent.textContent = `${percent}%`;
        
        if (percent === 100) {
            this.progressCircle.style.stroke = '#10b981';
        } else {
            this.progressCircle.style.stroke = 'url(#gradient)';
        }
    }

    render() {
        const filtered = this.getFilteredTasks();
        
        // Clear task list
        this.taskList.innerHTML = '';
        
        if (filtered.length === 0) {
            // Show empty state as list item (no icon, just text)
            this.emptyState.classList.add('visible');
            this.taskList.appendChild(this.emptyState);
        } else {
            // Hide empty state
            this.emptyState.classList.remove('visible');
            
            // Render tasks
            filtered.forEach(task => {
                const el = document.createElement('div');
                el.innerHTML = this.createTaskHTML(task);
                const taskEl = el.firstElementChild;
                this.taskList.appendChild(taskEl);
                
                // Bind events
                taskEl.querySelector('.checkbox').addEventListener('click', () => this.toggleTask(task.id));
                taskEl.querySelector('.task-text').addEventListener('click', () => this.toggleTask(task.id));
                taskEl.querySelector('.edit').addEventListener('click', () => this.openEdit(task.id));
                taskEl.querySelector('.delete').addEventListener('click', () => this.deleteTask(task.id));
            });
        }
        
        this.updateProgress();
    }

    createTaskHTML(task) {
        return `
            <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                <div class="checkbox">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </div>
                <span class="task-text">${this.escapeHtml(task.text)}</span>
                <div class="task-actions">
                    <button class="action-btn edit" aria-label="Edit">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button color: var(--text-primary);
    line-height: 1;
}

.progress-label {
    font-size: 12px;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 1px;
}

/* Input Section */
.input-section {
    padding: 0 24px 16px;
    flex-shrink: 0;
}

.input-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    background: var(--bg-secondary);
    border-radius: var(--radius-lg);
    padding: 4px;
    box-shadow: var(--shadow-sm);
    transition: var(--transition);
    border: 1px solid transparent;
}

.input-wrapper:focus-within {
    border-color: var(--accent-primary);
    box-shadow: var(--shadow-glow);
}

#taskInput {
    flex: 1;
    border: none;
    background: transparent;
    padding: 16px 20px;
    font-size: 16px;
    color: var(--text-primary);
    outline: none;
}

#taskInput::placeholder {
    color: var(--text-muted);
}

.add-btn {
    width: 48px;
    height: 48px;
    border: none;
    background: var(--accent-gradient);
    border-radius: var(--radius-md);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: var(--transition);
    box-shadow: 0 4px 12px rgba(99,102,241,0.4);
}

.add-btn svg {
    width: 24px;
    height: 24px;
    color: white;
    transition: transform 0.2s;
}

.add-btn:active {
    transform: scale(0.95);
}

.add-btn:active svg {
    transform: rotate(90deg);
}

/* Filter Tabs */
.filter-tabs {
    display: flex;
    gap: 8px;
    padding: 0 24px 16px;
    flex-shrink: 0;
}

.filter-btn {
    flex: 1;
    padding: 10px 16px;
    border: none;
    background: var(--bg-secondary);
    color: var(--text-secondary);
    font-size: 14px;
    font-weight: 600;
    border-radius: var(--radius-sm);
    cursor: pointer;
    transition: var(--transition);
}

.filter-btn.active {
    background: var(--accent-gradient);
    color: white;
    box-shadow: 0 4px 12px rgba(99,102,241,0.3);
}

.filter-btn:not(.active):active {
    background: var(--bg-tertiary);
    transform: scale(0.98);
}

/* Task List */
.task-list {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 0 24px;
    list-style: none;
    -webkit-overflow-scrolling: touch;
}

/* Empty State - Now appears as a list item */
.empty-state {
    display: none;
    padding: 40px 24px;
    margin: 0 24px 12px;
    background: var(--bg-secondary);
    border-radius: var(--radius-md);
    border: 2px dashed var(--bg-tertiary);
    text-align: center;
    animation: fadeIn 0.3s ease-out;
}

.empty-state.visible {
    display: block;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(-10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.empty-state p {
    font-size: 16px;
    color: var(--text-secondary);
    font-weight: 600;
    margin-bottom: 4px;
}

.empty-state span {
    font-size: 14px;
    color: var(--text-muted);
}

/* Task Item */
.task-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    background: var(--bg-secondary);
    border-radius: var(--radius-md);
    margin-bottom: 12px;
    animation: slideIn 0.3s ease-out;
    transition: var(--transition);
    position: relative;
    overflow: hidden;
}

@keyframes slideIn {
    from {
        opacity: 0;
        transform: translateX(-20px);
    }
    to {
        opacity: 1;
        transform: translateX(0);
    }
}

.task-item.removing {
    animation: slideOut 0.3s ease-in forwards;
}

@keyframes slideOut {
    to {
        opacity: 0;
        transform: translateX(100%);
    }
}

.task-item.completed {
    opacity: 0.6;
}

.task-item.completed .task-text {
    text-decoration: line-through;
    color: var(--text-muted);
}

.checkbox {
    width: 24px;
    height: 24px;
    border: 2px solid var(--text-muted);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: var(--transition);
    flex-shrink: 0;
}

.checkbox svg {
    width: 14px;
    height: 14px;
    color: white;
    opacity: 0;
    transform: scale(0);
    transition: all 0.2s;
}

.task-item.completed .checkbox {
    background: var(--success);
    border-color: var(--success);
}

.task-item.completed .checkbox svg {
    opacity: 1;
    transform: scale(1);
}

.task-text {
    flex: 1;
    font-size: 15px;
    color: var(--text-primary);
    cursor: pointer;
    user-select: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.task-actions {
    display: flex;
    gap: 8px;
    opacity: 0;
    transform: translateX(10px);
    transition: var(--transition);
}

.task-item:active .task-actions,
.task-item:hover .task-actions {
    opacity: 1;
    transform: translateX(0);
}

.action-btn {
    width: 32px;
    height: 32px;
    border: none;
    background: var(--bg-tertiary);
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--text-secondary);
    transition: var(--transition);
}

.action-btn.edit:hover {
    background: var(--accent-primary);
    color: white;
}

.action-btn.delete:hover {
    background: var(--danger);
    color: white;
}

.action-btn svg {
    width: 16px;
    height: 16px;
}

/* Bottom Sheet */
.bottom-sheet {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: var(--bg-secondary);
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    padding: 20px 24px 32px;
    transform: translateY(100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    z-index: 1000;
    max-width: 480px;
    margin: 0 auto;
}

.bottom-sheet.open {
    transform: translateY(0);
}

.sheet-handle {
    width: 40px;
    height: 4px;
    background: var(--bg-tertiary);
    border-radius: 2px;
    margin: 0 auto 20px;
}

.sheet-content h3 {
    font-size: 20px;
    margin-bottom: 16px;
    color: var(--text-primary);
}

#editInput {
    width: 100%;
    padding: 16px;
    background: var(--bg-tertiary);
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    color: var(--text-primary);
    font-size: 16px;
    margin-bottom: 20px;
    outline: none;
}

#editInput:focus {
    border-color: var(--accent-primary);
}

.sheet-actions {
    display: flex;
    gap: 12px;
}

.btn-secondary, .btn-primary {
    flex: 1;
    padding: 14px;
    border: none;
    border-radius: var(--radius-sm);
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    transition: var(--transition);
}

.btn-secondary {
    background: var(--bg-tertiary);
    color: var(--text-secondary);
}

.btn-primary {
    background: var(--accent-gradient);
    color: white;
    box-shadow: 0 4px 12px rgba(99,102,241,0.3);
}

.btn-secondary:active, .btn-primary:active {
    transform: scale(0.98);
}

/* Overlay */
.overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    backdrop-filter: blur(4px);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s;
    z-index: 999;
}

.overlay.open {
    opacity: 1;
    pointer-events: all;
}

/* Scrollbar */
::-webkit-scrollbar {
    width: 6px;
}

::-webkit-scrollbar-track {
    background: transparent;
}

::-webkit-scrollbar-thumb {
    background: var(--bg-tertiary);
    border-radius: 3px;
}

/* Mobile optimizations */
@media (max-width: 480px) {
    .empty-state {
        margin: 0 16px 12px;
    }
}
