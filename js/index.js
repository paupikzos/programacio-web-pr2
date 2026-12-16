/**
 * index.js — Página de login
 */

/* Añadid las funciones que consideréis necesarias */

// funció per recuperar els usuaris del local storage
const getStoredUsers = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.users);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn(
      "getStoredUsers: error llegint usuaris de localStorage.",
      error,
    );
    return [];
  }
};

const findMatchingUser = (users, username, password) => {
  if (!Array.isArray(users) || !username || !password) {
    return null;
  }
  return (
    users.find(
      (user) => user.username === username && user.password === password,
    ) ?? null
  );
};

document.addEventListener("DOMContentLoaded", () => {
  // Si ya hay una sesión iniciada, redirigimos al índice de series (series.html)
  const loggedIn = localStorage.getItem(STORAGE_KEYS.session);
  if (loggedIn) {
    window.location.href = "series.html";
  }

  // Botón "Aceptar" (#loginButton): comprobamos usuario y contraseña con los
  // datos guardados en localStorage. Si son correctos, guardamos la sesión y
  // vamos al índice; si no, avisamos con un alert.
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const loginButton = document.getElementById("loginButton");
  const newUserButton = document.getElementById("newUserButton");

  loginButton?.addEventListener("click", () => {
    const username = usernameInput?.value.trim() ?? "";
    const password = passwordInput?.value ?? "";
    const users = getStoredUsers();
    const matchedUser = findMatchingUser(users, username, password);

    if (!matchedUser) {
      alert("Usuario o contraseña incorrectos.");
      return;
    }

    localStorage.setItem(STORAGE_KEYS.session, matchedUser.username);
    window.location.href = "series.html";
  });

  // Botón "Nuevo usuario" (#newUserButton): vamos a la página de registro
  newUserButton?.addEventListener("click", () => {
    window.location.href = "registro.html";
  });
});
