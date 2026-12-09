import { API_BASE_URL } from "../api-config.js";

const login_form = document.querySelector("#login-form");
const signupForm = document.querySelector("#signup-form");
const forgotPasswordForm = document.querySelector("#forgot-password-form");
const resendVerificationForm = document.querySelector("#resend-verification-form");

async function postPublicJson(url, body) {
    const response = await fetch(url, {
        method: "POST",
        credentials: "omit",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });

    const contentType = response.headers.get("content-type") || "";
    let result = null;
    if (response.status !== 204 && contentType.includes("json")) {
        try {
            result = await response.json();
        } catch (error) {
            if (response.ok) {
                throw error;
            }
        }
    } else if (contentType.includes("text/plain")) {
        const message = (await response.text()).trim();
        if (message) {
            result = { message };
        }
    }

    if (!response.ok || result?.success === false) {
        const message = [result?.message, result?.data?.message, result?.error]
            .find((value) => typeof value === "string" && value.trim());
        const error = new Error(
            message || `Request failed with status ${response.status}.`
        );
        error.status = response.status;
        throw error;
    }

    return result;
}

function showAuthFeedback(element, message, isSuccess) {
    element.textContent = message;
    element.className = `auth-feedback${isSuccess ? " auth-feedback--success" : ""}`;
    element.hidden = false;
}

login_form.addEventListener("submit",async (e)=>{
    e.preventDefault();
    const email = document.querySelector("#login_email").value;
    const password = document.querySelector("#login_password").value;
    const feedback = document.querySelector("#login-feedback");
    const submitButton = login_form.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    feedback.hidden = true;
    try{
        const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`,{
            method :"POST",
            headers : {
                "Content-Type" : "application/json"
            },credentials :"include",
            body : JSON.stringify({
                email,
                password
            })
        })
        const contentType = response.headers.get("content-type") || "";
        let result = null;
        if (response.status !== 204 && contentType.includes("json")) {
            try {
                result = await response.json();
            } catch (error) {
                if (response.ok) {
                    throw error;
                }
            }
        } else if (contentType.includes("text/plain")) {
            const message = (await response.text()).trim();
            if (message) {
                result = { message };
            }
        }

        if(response.ok && result?.success){
            window.location.href = "../pages/dashboard/dashboard.html"
            return;
        }
        const message = [result?.message, result?.data?.message, result?.error]
            .find((value) => typeof value === "string" && value.trim());
        showAuthFeedback(
            feedback,
            message || `Login failed with status ${response.status}.`,
            false
        );
    }catch(error){
        showAuthFeedback(
            feedback,
            error.message || "Unable to log in. Please try again.",
            false
        );
    } finally {
        submitButton.disabled = false;
    }

});

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = signupForm.querySelector('button[type="submit"]');
    const feedback = document.querySelector("#signup-feedback");
    const fullName = document.querySelector("#signup_name").value.trim();
    const body = {
        email: document.querySelector("#signup_email").value.trim(),
        username: document.querySelector("#signup_username").value.trim(),
        password: document.querySelector("#signup_password").value
    };
    if (fullName) {
        body.fullName = fullName;
    }

    submitButton.disabled = true;
    feedback.hidden = true;
    try {
        const result = await postPublicJson(
            `${API_BASE_URL}/api/v1/auth/register`,
            body
        );
        const message = [result?.message, result?.data?.message]
            .find((value) => typeof value === "string" && value.trim());
        showAuthFeedback(
            feedback,
            message || "Account created successfully. You can now sign in.",
            true
        );
    } catch (error) {
        const message = error.status === 409
            ? "An account with this email or username already exists."
            : error.message || "Unable to create your account.";
        showAuthFeedback(feedback, message, false);
    } finally {
        submitButton.disabled = false;
    }
});

forgotPasswordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = forgotPasswordForm.querySelector('button[type="submit"]');
    const feedback = document.querySelector("#forgot-password-feedback");
    const email = document.querySelector("#forgot_password_email").value.trim();

    submitButton.disabled = true;
    feedback.hidden = true;
    try {
        const result = await postPublicJson(
            `${API_BASE_URL}/api/v1/auth/forgot-password`,
            { email }
        );
        const message = [result?.message, result?.data?.message]
            .find((value) => typeof value === "string" && value.trim());
        showAuthFeedback(
            feedback,
            message || "If an account exists for this email, reset instructions will be sent.",
            true
        );
    } catch (error) {
        showAuthFeedback(
            feedback,
            error.message || "Unable to request a password reset.",
            false
        );
    } finally {
        submitButton.disabled = false;
    }
});

resendVerificationForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = resendVerificationForm.querySelector('button[type="submit"]');
    const feedback = document.querySelector("#resend-verification-feedback");
    const email = document.querySelector("#resend_verification_email").value.trim();

    submitButton.disabled = true;
    feedback.hidden = true;
    try {
        const result = await postPublicJson(
            `${API_BASE_URL}/api/v1/auth/resend-email-verification`,
            { email }
        );
        const message = [result?.message, result?.data?.message]
            .find((value) => typeof value === "string" && value.trim());
        showAuthFeedback(
            feedback,
            message || "Verification email sent if the account is eligible.",
            true
        );
    } catch (error) {
        showAuthFeedback(
            feedback,
            error.message || "Unable to resend the verification email.",
            false
        );
    } finally {
        submitButton.disabled = false;
    }
});