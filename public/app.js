const text = document.querySelector(".text");
const reply = document.querySelector(".reply");

let signin = document.querySelector(".signin")
let signup = document.querySelector(".signup")
let toggle = document.querySelector(".toggle")
signin.style.display = 'none'

let page = ''
const move = () => {
    const isSigninActive = toggle.classList.toggle('on');

    toggle.classList.toggle('off', !isSigninActive);

    signup.style.display = isSigninActive ? 'none' : 'flex';
    signin.style.display = isSigninActive ? 'flex' : 'none';

    page = isSigninActive ? 'signin' : 'signup';

}

const togglePassword = () => {

    const img = document.getElementById(page === 'signup' ? "eye" : "eye2");
    const password = document.getElementById(page === 'signup' ? "password" : "password2");

    const isPassword = password.type === "password"

    password.type = isPassword ? 'text' : 'password'
    img.src = isPassword ? '../icons/eye.png' : '../icons/eye3.png'

}

const handleSignUp = async (event) => {
    event.preventDefault();
    const username = document.querySelector("#username").value;
    const email = document.querySelector("#email").value;
    const password = document.querySelector("#password").value;

    try {
        const res = await axios.post('http://localhost:3000/signup', {
            username,
            email,
            password
        }, {
            withCredentials: true
        })

        success(res)

    } catch (err) {
        console.log(err);
        error(err)
    }
};

const handleSignIn = async (event) => {
    event.preventDefault();
    const email2 = document.querySelector("#email2").value;
    const password2 = document.querySelector("#password2").value;

    try {
        const res = await axios.post('http://localhost:3000/signin', {
            email: email2,
            password: password2
        }, {
            withCredentials: true
        })

        success(res)

        if (res.data.success) {
            setTimeout(() => {
                window.location.href = '../public/Todo.html'
                text.innerHTML = ''
                reply.classList.remove('on')
            }, 1000)
        }

    } catch (err) {
        console.log(err);
        error(err)
    }

}

const error = (res) => {
    reply.classList.add('on');
    reply.style.background = 'red'
    text.innerHTML = res.response?.data?.message || "Something went wrong";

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
