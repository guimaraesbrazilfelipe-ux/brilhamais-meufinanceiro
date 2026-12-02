document.addEventListener("DOMContentLoaded", () => {
    const retryBtn = document.getElementById("btnRetryConnection");
    if (retryBtn) {
        retryBtn.addEventListener("click", () => {
            window.location.reload();
        });
    }
    window.addEventListener("online", () => {
        window.location.reload();
    });
});
