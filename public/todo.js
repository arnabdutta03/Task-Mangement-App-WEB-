
const text = document.querySelector(".text");
const reply = document.querySelector(".reply");
const logoutBox = document.querySelector(".logout-box")
const mainContent = document.querySelector(".main-content")
const inp = document.querySelector(".inp");

document.querySelector(".logoutBu").addEventListener('click', () => {
    logoutBox.classList.remove('off')
    mainContent.style.filter = 'blur(5px)';
    mainContent.style.pointerEvents = 'none';

})
document.querySelector(".t3").addEventListener('click', () => {
    logoutBox.classList.add('off')
    mainContent.style.filter = 'blur(0px)';
    mainContent.style.pointerEvents = 'auto';
})


// menu icons
const handleMenu = (e) => {

    e.stopPropagation();
    const menu = e.target.parentElement.nextElementSibling;

    document.querySelectorAll('.menu.on').forEach((item) => {
        if (item !== menu) {
            item.classList.replace('on', 'off');
            const icon = item.previousElementSibling?.querySelector('img');
            if (icon) {
                icon.style.transform = 'rotate(0deg)';
            }
        }
    });

    const body = document.body;
    if (menu.classList.contains('off')) {
        menu.classList.replace('off', 'on')
        e.target.style.transform = 'rotate(90deg)'
    } else {
        menu.classList.replace('on', 'off')
        e.target.style.transform = 'rotate(0deg)'
    }

}


// Add todo
const handleAddTodo = async () => {

    const inpText = inp.value;
    const todoBox = document.querySelector(".todo-box");

    inp.value = ''
    try {

        const res = await axios.post('http://localhost:3000/add-todo', {
            text: inpText,
            completed: false,
        }, {
            withCredentials: true
        })

        if (res.data.success) {
            handleGetTodos()
            success(res)
        } else {
            error(res)
        }

    } catch (err) {
        console.log(err);
        error(err)
    }
};


// delete todo
const handleDeleteTodo = async (e) => {

    if (editMode === 'off') {
        try {
            const todoId = e.currentTarget.dataset.id;

            const res = await axios.delete('http://localhost:3000/delete-todo', {
                data: {
                    todoId: todoId
                },
                withCredentials: true
            });

            if (res.data.success) {
                handleGetTodos()
                success(res)
            } else {
                error(res)
            }

        } catch (err) {
            console.log(err);
            error(err)
        }
    } else {
        error("Please complete the Edit process");
    }

}


// get todo
const handleGetTodos = async () => {

    try {
        const todoBox = document.querySelector('.todo-box')

        const res = await axios.get('http://localhost:3000/get-todos', { withCredentials: true })

        if (!res.data.todos)
            error(res)

        todos = res.data.todos;

        todoBox.innerHTML = ``
        todos.forEach((todo) => {
            const isCompleted = todo.completed;
            todoBox.insertAdjacentHTML('beforeend', `
                <div class="todo" id="${todo._id.toString()}">
                    
                    <p class="description ${isCompleted}">${todo.text}</p>

                    <div class="bu-box">
                        <img src="../icons/dots.png" class="dots true" onclick="handleMenu(event)" alt="menu-button">
                    </div>

                    <div class="menu off">

                        <div class="menu-done" onclick="handleDoneTodo(event)" data-id="${todo._id}">
                            <img src="${isCompleted ? "../icons/undo.png" : "../icons/done.png"}" class="done-btn ${todo.completed}" alt="done-button">
                            <p class="done-text">${isCompleted ? "Undo" : "Done"}</p>
                        </div>
                        
                        <div class="menu-edit" onclick="handleEditTodo(event)" data-id="${todo._id}">
                            <img src="../icons/edit.png" class="edit-btn" width="35" alt="edit2-button">
                            <p class="edit-text">Edit</p>
                        </div>

                        <div class="menu-delete" onclick="handleDeleteTodo(event)" data-id="${todo._id}">
                            <img src="../icons/remove.png" class="delete-btn" alt="remove2-button">
                            <p class="delete-text">Delete</p>
                        </div>

                    </div>
                </div>`);
        })
    } catch (err) {
        console.log(err);
        error(err)
    }
}


// Edit todo
let editTodoId = ''
let editMode = 'off'
const handleEditTodo = async (e) => {
    try {
        const inpImg = document.querySelector(".img-todo");
        const inpFeild = inp;

        if (inpImg.classList.contains('edit')) {

            const inpText = inpFeild.value;

            if (editTodoId && inpText) {

                const res = await axios.put('http://localhost:3000/edit-todo', {
                    todoId: editTodoId,
                    todoDes: inpText
                }, { withCredentials: true })

                if (res.data.success) {
                    handleGetTodos()
                    success(res)

                    inpImg.src = '../icons/add.png'
                    inpImg.classList.replace('edit', 'add')
                    inpImg.setAttribute('onClick', 'handleAddTodo()')
                    editMode = 'off'
                } else {
                    error(res)
                }
            }
        } else {
            inpImg.src = '../icons/done.png'
            inpImg.classList.replace('add', 'edit')
            inpImg.setAttribute('onClick', 'handleEditTodo()')

            editTodoId = e.currentTarget.dataset.id;

            inpFeild.value = e.currentTarget.parentElement.parentElement.children[0].innerHTML;

            e.currentTarget.parentElement.parentElement.children[0].innerHTML = '';
            editMode = 'on'
        }

    } catch (err) {
        console.log(err);
        error(err)
    }
}


// Done todo
const handleDoneTodo = async (e) => {

    if (editMode === 'off') {
        try {

            const TodoId = e.currentTarget.dataset.id;
            const todoCompleted = e.currentTarget.children[0].classList[1] === 'false' ? true : false;

            const res = await axios.put('http://localhost:3000/done-todo', {
                todoId: TodoId,
                todoCompleted: todoCompleted,
            }, { withCredentials: true })


            console.log(res);
            if (res.data.success) {
                handleGetTodos()
                success(res)
            } else {
                error(res)
            }

        } catch (err) {
            console.log(err);
            error(err)
        }
    } else {
        error("Please complete the Edit process");
    }
}


// logout 
const logOut = async () => {
    if (editMode === 'off') {
        try {
            const res = await axios.post('http://localhost:3000/logout', {}, { withCredentials: true });
            logoutBox.classList.add('off')
            mainContent.style.filter = 'blur(0px)';
            mainContent.style.pointerEvents = 'auto';
            if (res.data.success) {
                success(res)
                setTimeout(() => {
                    text.innerHTML = '';
                    reply.classList.remove('on');
                    window.location.href = './app.html'
                }, 2000);
            } else {
                error(res)
            }

        } catch (err) {
            console.log(err);
            error(err)
        }
    } else {
        error("Please complete the Edit process");
    }
}


const error = (res) => {

    reply.classList.add('on');
    reply.style.background = 'red'
    text.innerHTML = res.response?.data?.message || (typeof res === 'string' ? res : "Something went wrong");

    if (res.response?.data?.type === 'AUTH_ERROR') {
        setTimeout(() => {
            text.innerHTML = '';
            reply.classList.remove('on');
            window.location.href = './app.html'
        }, 1000);
    } else {
        setTimeout(() => {
            text.innerHTML = '';
            reply.classList.remove('on');
        }, 3000);
    }
}

const success = (res) => {
    reply.classList.add('on');
    reply.style.background = '#16a34a'
    text.innerHTML = res.data.message;

    setTimeout(() => {
        text.innerHTML = ''
        reply.classList.remove('on');
    }, 3000);
}

handleGetTodos()