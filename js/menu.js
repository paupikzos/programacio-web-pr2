/**
 * menu.js — Menú de navegación y control de la sesión
 *
 * Se incluye en todas las páginas que requieren haber iniciado sesión
 * (series, mis series y detalle).
 */

/**
 * Comprueba si hay una sesión iniciada (STORAGE_KEYS.session).
 * Si no la hay, redirige a la página de login (index.html).
 */
function requireLogin() {
  try {
    const activeUser = localStorage.getItem(STORAGE_KEYS.session);
    if (!activeUser || activeUser.trim() === "") {
      window.location.href = "index.html";
      return false;
    }
    return true;
  } catch (error) {
    console.warn("requireLogin: error comprovant la sessió.", error);
    window.location.href = "index.html";
    return false;
  }
}

const getActiveUserData = (username) => {
  if (!username) {
    return null;
  }
  try {
    const usersRaw = localStorage.getItem(STORAGE_KEYS.users);
    if (!usersRaw) {
      return null;
    }
    const users = JSON.parse(usersRaw);
    if (!Array.isArray(users)) {
      return null;
    }
    return users.find((user) => user.username === username) ?? null;
  } catch (error) {
    console.warn("getActiveUserData: error llegint els usuaris.", error);
    return null;
  }
};

/**
 * Muestra el menú (quitando el atributo hidden de #mainMenu) y lo actualiza
 * con los datos del usuario: su nombre (#userName) y el número de series
 * que sigue (#followingCount).
 *
 * Hay que llamarla también cada vez que el usuario sigue o deja de seguir
 * una serie, para que el contador se actualice.
 */
function updateMenu() {
  const hiddenMenu = document.getElementById("mainMenu");
  const userName = document.getElementById("userName");
  const followingCountEl = document.getElementById("followingCount");

  hiddenMenu?.removeAttribute("hidden");

  const activeUsername = localStorage.getItem(STORAGE_KEYS.session);
  const activeUser = getActiveUserData(activeUsername);
  const followingList = Array.isArray(activeUser?.following?.following)
    ? activeUser.following.following
    : [];

  if (userName) {
    userName.textContent = activeUsername ?? "";
  }
  if (followingCountEl) {
    followingCountEl.textContent = String(followingList.length);
  }
}

/**
 * Cierra la sesión y redirige a la página de login.
 * La lista y el progreso del usuario deben mantenerse.
 */
function logout() {
  localStorage.removeItem(STORAGE_KEYS.session);
  window.location.href = "index.html";
}

/* =====================================================
   DESPLEGABLE DEL USUARIO (facilitado)
   Se abre y se cierra con un clic, en lugar de al pasar el ratón,
   para que funcione también en pantallas táctiles.
===================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const userMenuButton = document.getElementById("userMenuButton");
  const userMenu = document.getElementById("userMenu");

  userMenuButton.addEventListener("click", (event) => {
    event.preventDefault();
    // Evitamos que el clic llegue al document y cierre el menú enseguida.
    event.stopPropagation();
    userMenu.classList.toggle("open");
  });

  // Un clic en cualquier otro punto de la página cierra el desplegable.
  document.addEventListener("click", () => userMenu.classList.remove("open"));

  document.getElementById("logoutButton").addEventListener("click", (event) => {
    event.preventDefault();
    logout();
  });
});

/*
--------------------------
ETAPA 6
--------------------------
*/

function getActiveSessionUser(getShowById) {
  const session = readJson(STORAGE_KEYS.session, null);
  if (!session.username) {
    return null;
  }

  const users = readJson(STORAGE_KEYS.users, []);
  if (!Array.isArray(users)) {
    return null;
  }

  const rawUser = users.find((user) => user.username === session.username);
  if (!rawUser) {
    return null;
  }

  return typeof getShowById === "function"
    ? User.fromJSON(rawUser, getShowById)
    : rawUser;
}

function persistUser(user) {
  if (!user) {
    return;
  }

  const users = readJson(STORAGE_KEYS.users, []);
  if (!Array.isArray(users)) {
    return;
  }

  const serialized = user.toJSON();
  const exists = users.some((u) => u.username === user.username);
  const updatedUsers = exists
    ? users.map((u) => (u.username === user.username ? serialized : u))
    : [...users, serialized];
  writeJson(STORAGE_KEYS.users, updatedUsers);
}
