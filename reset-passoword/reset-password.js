import { API_BASE_URL } from "../api-config.js";

const resetForm = document.querySelector("#reset-password-form");
const newPasswordInput = document.querySelector("#new-password");
const confirmPasswordInput = document.querySelector("#confirm-password");
const feedback = document.querySelector("#reset-feedback");
const submitButton = document.querySelector("#reset-submit");

function getResetToken() {
    const url = new URL(window.location.href);
    const queryToken = url.searchParams.get("resetToken") || url.searchParams.get("token");
    if (queryToken) {
        return queryToken;
    }

    const pathSegments = url.pathname.split("/").filter(Boolean);
    const resetRouteIndex = pathSegments.findIndex((segment) =>
        ["reset-password", "reset-passoword"].includes(segment.toLowerCase())
    );
    if (resetRouteIndex >= 0 && pathSegments[resetRouteIndex + 1]) {
        try {
            return decodeURIComponent(pathSegments[resetRouteIndex + 1]);
        } catch {
            return null;
        }
    }

    return null;
}

function showFeedback(message, isSuccess = false) {
    feedback.textContent = message;
    feedback.className = `feedback${isSuccess ? " feedback--success" : ""}`;
    feedback.hidden = false;
}

async function readResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("json")) {
        return response.json();
    }

    if (contentType.includes("text/plain")) {
        const message = (await response.text()).trim();
        return message ? { message } : null;
    }

    return null;
}

function responseMessage(result) {
    return [result?.message, result?.data?.message, result?.error]
        .find((message) => typeof message === "string" && message.trim());
}

const resetToken = getResetToken();
if (!resetToken) {
    showFeedback("This reset link is invalid or expired. Request a new password reset link.");
    submitButton.disabled = true;
}

resetForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    feedback.hidden = true;

    if (!resetToken) {
        showFeedback("This reset link is invalid or expired. Request a new password reset link.");
        return;
    }

    if (newPasswordInput.value !== confirmPasswordInput.value) {
        showFeedback("The passwords do not match.");
        confirmPasswordInput.focus();
        return;
    }

    submitButton.disabled = true;
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/v1/auth/reset-password/${encodeURIComponent(resetToken)}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "omit",
                body: JSON.stringify({ newPassword: newPasswordInput.value })
            }
        );
        const result = await readResponse(response);

        if (!response.ok || result?.success === false) {
            const message = responseMessage(result);
            showFeedback(
                message ||
                    (response.status === 404
                        ? "This reset link is invalid or expired. Request a new password reset link."
                        : `Unable to reset your password (status ${response.status}).`)
            );
            return;
        }

        showFeedback(
            responseMessage(result) || "Your password has been reset. You can now log in.",
            true
        );
        resetForm.reset();
    } catch (error) {
        showFeedback(error.message || "Unable to reset your password. Please try again.");
    } finally {
        submitButton.disabled = false;
    }
});
