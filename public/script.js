// ==============================
// 1. NAVBAR TOGGLE (CODELAB)
// ==============================
const menuButton = document.getElementById("menu-button");
const mobileMenu = document.getElementById("mobile-menu");

if (menuButton && mobileMenu) {
  menuButton.addEventListener("click", function () {
    mobileMenu.classList.toggle("hidden");

    const isOpen = !mobileMenu.classList.contains("hidden");
    menuButton.setAttribute("aria-expanded", isOpen);
    menuButton.textContent = isOpen ? "Tutup" : "Menu";
  });

  // Tutup menu setelah link mobile diklik.
  const mobileLinks = mobileMenu.querySelectorAll("a");
  mobileLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      mobileMenu.classList.add("hidden");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.textContent = "Menu";
    });
  });
}

// ==============================
// 2. VALIDASI FORM (CODELAB)
// ==============================
const contactForm = document.getElementById("contact-form");
const formMessage = document.getElementById("form-message");

if (contactForm && formMessage) {
  contactForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const message = document.getElementById("message").value.trim();

    // Format email sederhana.
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    formMessage.classList.remove(
      "hidden",
      "bg-red-950",
      "text-red-300",
      "bg-green-950",
      "text-green-300"
    );

    if (name === "" || email === "" || message === "") {
      formMessage.textContent = "Semua field wajib diisi.";
      formMessage.classList.add("bg-red-950", "text-red-300");
      return;
    }

    if (!emailPattern.test(email)) {
      formMessage.textContent = "Format email belum benar.";
      formMessage.classList.add("bg-red-950", "text-red-300");
      return;
    }

    formMessage.textContent = "Form berhasil divalidasi.";
    formMessage.classList.add("bg-green-950", "text-green-300");
    contactForm.reset();
  });
}
