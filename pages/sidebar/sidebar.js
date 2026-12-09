function initializeSidebar() {
  const navLinks = document.querySelector("#nav-mid");
  if (!navLinks) {
    throw new Error("Sidebar navigation was not found");
  }

  const currentPage = document.body.dataset.page;
  if (!currentPage) {
    throw new Error("Current page is not identified with a data-page value");
  }

  navLinks.querySelectorAll(".nav-link[data-page]").forEach((link) => {
    const isActive = link.dataset.page === currentPage;
    link.classList.toggle("active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

export {initializeSidebar};

