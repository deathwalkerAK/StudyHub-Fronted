// password visibility

document.querySelectorAll(".password_group button").forEach((toggle) => {
    const password = toggle.closest(".password_group").querySelector("input");

    toggle.addEventListener("click", () => {
        const isHidden = password.type === "password";
        password.type = isHidden ? "text" : "password";
        toggle.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        toggle.setAttribute("aria-pressed", String(isHidden));
    });
});

// login to signup
const login_div = document.getElementById("login");
const signup_div = document.getElementById("create");
const forgot_password_div = document.getElementById("forgot_password");
const resend_verify_email_div = document.getElementById("resend_verify_email");
const signup_div_btn = document.getElementById("signup_div_btn");
const forgot_password_btn = document.getElementById("forgot_password_btn");
const resend_verification_btn = document.getElementById("resend_verification_btn");
const login_btn = document.getElementById("login_btn");

function toggleAuth() {
  login_div.classList.toggle("hide");
  signup_div.classList.toggle("hide");

  signup_div_btn.classList.toggle("hide");
  forgot_password_btn.classList.toggle("hide");
  login_btn.classList.toggle("hide");
}

const showSignup = ()=>{
    login_div.classList.add("hide");
    forgot_password_div.classList.add("hide");
    resend_verify_email_div.classList.add("hide");
    signup_div.classList.remove("hide");

    login_btn.classList.remove("hide");
    signup_div_btn.classList.add("hide");
    forgot_password_btn.classList.add("hide");
    resend_verification_btn.classList.add("hide");
}
const showLogin = ()=>{
    login_div.classList.remove("hide");
    forgot_password_div.classList.add("hide");
    resend_verify_email_div.classList.add("hide");
    signup_div.classList.add("hide");

    login_btn.classList.add("hide");
    signup_div_btn.classList.remove("hide");
    forgot_password_btn.classList.remove("hide");
    resend_verification_btn.classList.remove("hide");
}
const showForgotPassword = ()=>{
    login_div.classList.add("hide");
    forgot_password_div.classList.remove("hide");
    resend_verify_email_div.classList.add("hide");
    signup_div.classList.add("hide");

    login_btn.classList.remove("hide");
    signup_div_btn.classList.remove("hide");
    forgot_password_btn.classList.add("hide");
    resend_verification_btn.classList.remove("hide");
}
const showResendVerification = ()=>{
    login_div.classList.add("hide");
    forgot_password_div.classList.add("hide");
    resend_verify_email_div.classList.remove("hide");
    signup_div.classList.add("hide");

    login_btn.classList.remove("hide");
    signup_div_btn.classList.remove("hide");
    forgot_password_btn.classList.remove("hide");
    resend_verification_btn.classList.add("hide");
}

signup_div_btn.addEventListener("click",showSignup)
forgot_password_btn.addEventListener("click",showForgotPassword)
resend_verification_btn.addEventListener("click",showResendVerification)
login_btn.addEventListener("click",showLogin)
