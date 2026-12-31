/**
 * series.js — Índice de series
 * Carga del catálogo, filtros, ordenación, paginación y seguimiento.
 */

/* =====================================================
   Estado de la página
===================================================== */
let catalog = []; // Todas las series del catálogo (objetos Show)
let filteredShows = []; // Series que cumplen los filtros, ya ordenadas
let displayedCount = 0; // Cuántas se muestran actualmente
let currentUser; // Objeto User con la sesión iniciada

/* =====================================================
   Inicialización
===================================================== */
document.addEventListener("DOMContentLoaded", async () => {
  // Comprobamos la sesión y cargamos el usuario
  requireLogin();
  updateMenu();

  showLoader(true);
  try {
    // Cargamos el catálogo (desde localStorage o desde la API)
    catalog = await loadCatalog();
  } catch (error) {
    console.error("Error al cargar el catálogo:", error);
    // Informamos al usuario del error
    showLoader(false);
    renderCatalogError();
    return;
  }
  showLoader(false);

  // Generamos las opciones de los filtros a partir del catálogo
  currentUser = getActiveSessionUser(getCatalogShowById);

  // Si venimos del detalle, restauramos los filtros y la ordenación
  populateFilterOptions();

  // Aplicamos filtros y ordenación, y mostramos la primera página
  applyFiltersAndSort();

  // Eventos de los filtros (#searchFilter, #genreFilter, #statusFilter,
  // #platformFilter, #clearFiltersBtn), de la ordenación (#sortSelect) y
  // del botón "Cargar más" (#loadMoreBtn). La búsqueda por título se
  // aplica mientras se escribe (evento 'input').
  document
    .getElementById("searchFilter")
    ?.addEventListener("input", applyFiltersAndSort);
  document
    .getElementById("genreFilter")
    ?.addEventListener("change", applyFiltersAndSort);
  document
    .getElementById("statusFilter")
    ?.addEventListener("change", applyFiltersAndSort);
  document
    .getElementById("platformFilter")
    ?.addEventListener("change", applyFiltersAndSort);
  document
    .getElementById("sortSelect")
    ?.addEventListener("change", applyFiltersAndSort);

  document
    .getElementById("clearFiltersBtn")
    ?.addEventListener("click", (event) => {
      event.preventDefault();
      clearFilters();
    });

  document.getElementById("loadMoreBtn")?.addEventListener("click", () => {
    renderNextPage();
  });
});

/* =====================================================
   Filtros y ordenación
===================================================== */

function getCatalogShowById(showId) {
  const id = Number(showId);
  return catalog.find((show) => show.id === id) ?? null;
}

function loadCurrentUser() {
  const username = localStorage.getItem(STORAGE_KEYS.session);
  if (!username) {
    return null;
  }
  const users = readJson(STORAGE_KEYS.users, []);
  if (!Array.isArray(users)) {
    return null;
  }
  const rawUser = users.find((user) => user.username === username);
  if (!rawUser) {
    return null;
  }

  return User.fromJSON(rawUser, getCatalogShowById);
}

function saveCurrentUser() {
  if (!currentUser) {
    return;
  }

  const users = readJson(STORAGE_KEYS.users, []);
  if (!Array.isArray(users)) {
    return;
  }

  const serializedUser = currentUser.toJSON();
  const updatedUsers = users.map((user) =>
    user.username === currentUser.username ? serializedUser : user,
  );
  writeJson(STORAGE_KEYS.users, updatedUsers);
}

function fillSelectOptions(selectId, values) {
  const select = document.getElementById(selectId);
  if (!select) {
    return;
  }

  const firstOption = select.options[0];
  select.innerHTML = "";
  if (firstOption) {
    select.appendChild(firstOption);
  }

  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  });
}

function populateFilterOptions() {
  const genres = new Set();
  const statuses = new Set();
  const platforms = new Set();

  catalog.forEach((show) => {
    if (Array.isArray(show.genres)) {
      show.genres.forEach((genre) => {
        if (genre) {
          genres.add(genre);
        }
      });
    }
    if (show.status) {
      statuses.add(show.status);
    }
    if (show.platform) {
      platforms.add(show.platform);
    }
  });

  const collator = new Intl.Collator(undefined, { sensitivity: "base" });
  fillSelectOptions("genreFilter", [...genres].sort(collator.compare));
  fillSelectOptions("statusFilter", [...statuses].sort(collator.compare));
  fillSelectOptions("platformFilter", [...platforms].sort(collator.compare));
}

function clearFilters() {
  const searchInput = document.getElementById("searchFilter");
  const genreSelect = document.getElementById("genreFilter");
  const statusSelect = document.getElementById("statusFilter");
  const platformSelect = document.getElementById("platformFilter");
  const sortSelect = document.getElementById("sortSelect");

  if (searchInput) searchInput.value = "";
  if (genreSelect) genreSelect.value = "";
  if (statusSelect) statusSelect.value = "";
  if (platformSelect) platformSelect.value = "";
  if (sortSelect) sortSelect.value = "nameAsc";

  applyFiltersAndSort();
}

function sortShows(shows, sortBy) {
  const collator = new Intl.Collator(undefined, { sensitivity: "base" });
  return [...shows].sort((a, b) => {
    switch (sortBy) {
      case `nameDesc`:
        return collator.compare(b.name, a.name);
      case `ratingDesc`:
        return (b.rating ?? -1) - (a.rating ?? -1);
      case `ratingAsc`:
        return (a.rating ?? 999) - (b.rating ?? 999);
      case "premieredDesc":
        return (b.premiered ?? "").localeCompare(a.premiered ?? "");
      case "premieredAsc":
        return (a.premiered ?? "").localeCompare(b.premiered ?? "");
      case "nameAsc":
      default:
        return collator.compare(a.name ?? "", b.name ?? "");
    }
  });
}

function updateResultCount() {
  const resultCount = document.getElementById("resultCount");
  if (!resultCount) {
    return;
  }
  const total = filteredShows.length;
  resultCount.textContent =
    total === 1 ? "una serie trobada" : `${total} series trobades`;
}

function applyFiltersAndSort() {
  const query = (document.getElementById("searchFilter")?.value ?? "")
    .trim()
    .toLowerCase();
  const genre = document.getElementById("genreFilter")?.value ?? "";
  const status = document.getElementById("statusFilter")?.value ?? "";
  const platform = document.getElementById("platformFilter")?.value ?? "";
  const sortBy = document.getElementById("sortSelect")?.value ?? "nameAsc";

  const matches = catalog.filter((show) => {
    const matchesTitle =
      !query || (show.name ?? "").toLowerCase().includes(query);
    const matchesGenre =
      !genre || (Array.isArray(show.genres) && show.genres.includes(genre));
    const matchesStatus = !status || show.status === status;
    const matchesPlatform = !platform || show.platform === platform;

    return matchesTitle && matchesGenre && matchesStatus && matchesPlatform;
  });

  filteredShows = sortShows(matches, sortBy);

  displayedCount = 0;
  const container = document.getElementById("showsContainer");
  if (container) {
    container.innerHTML = "";
  }

  updateResultCount();
  renderNextPage();
}

/* =====================================================
   Tarjetas y paginación
===================================================== */

function renderCatalogError() {
  const container = document.getElementById("showsContainer");
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  const resultCount = document.getElementById("resultCount");

  if (resultCount) {
    resultCount.textContent = "";
  }
  if (loadMoreBtn) {
    loadMoreBtn.hidden = true;
  }
  if (container) {
    container.innerHTML =
      '<p class="empty-state">No s`ha pogut carregar el catàleg de sèries.</p>';
  }
}

function createShowCard(show) {
  const card = document.createElement("article");
  card.className = "show-card";

  const detailUrl = `detalle.html?id=${encodeURIComponent(show.id)}`;
  const imageSrc = show.imageUrl || DEFAULT_IMAGE;
  const genresText =
    Array.isArray(show.genres) && show.genres.length > 0
      ? show.genres.join(", ")
      : "Sense genere";

  const ratingText =
    show.rating !== null && show.rating !== undefined
      ? `⭐${show.rating}`
      : `sense valoració`;

  const statusText = show.status || "Desconegut";

  const posterLink = document.createElement("a");
  posterLink.href = detailUrl;
  posterLink.className = "show-poster-link";

  const img = document.createElement("img");
  img.src = imageSrc;
  img.alt = show.name || "Serie";
  img.className = "show-poster";
  img.loading = "lazy";
  img.addEventListener(
    "error",
    () => {
      img.src = DEFAULT_IMAGE;
    },
    { once: true },
  );
  posterLink.appendChild(img);

  const body = document.createElement("div");
  body.className = "show-card-body";

  const titleLink = document.createElement("a");
  titleLink.href = detailUrl;
  titleLink.className = "show-title";
  titleLink.textContent = show.name || "Sense títol";

  const meta = document.createElement("p");
  meta.className = "show-meta";
  meta.textContent = `${ratingText} · ${statusText}`;

  const genres = document.createElement("p");
  genres.className = "show-genres";
  genres.textContent = genresText;

  const followBtn = document.createElement("button");
  followBtn.type = "button";
  followBtn.className = "btn-follow";

  updateFollowButton(followBtn, isFollowingShow(show.id));
  followBtn.addEventListener("click", (event) => {
    event.preventDefault();
    toggleFollow(show, followBtn);
  });

  body.append(titleLink, meta, genres, followBtn);
  card.append(posterLink, body);

  return card;
}

function renderNextPage() {
  const container = document.getElementById("showsContainer");
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  if (!container) {
    return;
  }

  if (filteredShows.length === 0) {
    container.innerHTML =
      '<p class="empty-state">No hi ha sèries que coincideixien amb els filtres seleccionats.</p>';
    if (loadMoreBtn) {
      loadMoreBtn.hidden = true;
    }
    return;
  }

  const nextBatch = filteredShows.slice(
    displayedCount,
    displayedCount + PAGE_SIZE,
  );

  nextBatch.forEach((show) => container.appendChild(createShowCard(show)));
  displayedCount += nextBatch.length;

  if (loadMoreBtn) {
    loadMoreBtn.hidden = displayedCount >= filteredShows.length;
  }
}
/* =====================================================
      Seguimiento (seguir / dejar de seguir)
   ===================================================== */

function isFollowingShow(showId) {
  if (!currentUser?.following) {
    return false;
  }
  return currentUser.following.entries.some(
    (entry) => entry.show?.id === showId,
  );
}

function updateFollowButton(button, isFollowing) {
  if (!button) {
    return;
  }
  button.classList.toggle("is-following", isFollowing);
  button.innerHTML = isFollowing ? "Deixar de seguir" : "Seguir";
}

async function toggleFollow(show, button) {
  if (!currentUser || !show) {
    return;
  }
  const wasFollowing = isFollowingShow(show.id);

  if (wasFollowing) {
    currentUser.following.removeShow(show.id);
    saveCurrentUser();
  } else {
    currentUser.following.addShow(show);
  }
  saveCurrentUser();
  updateMenu();
  updateFollowButton(button, !wasFollowing);
  alert(
    wasFollowing
      ? `Has deixat de seguir "${show.name}".`
      : `Segueixes "${show.name}".`,
  );

  if (wasFollowing) {
    if (!isFollowingShow(show.id)) {
      const cache = readJson(STORAGE_KEYS.episodes, {});
      delete cache[show.id];
      writeJson(STORAGE_KEYS.episodes, cache);
    }
    return;
  }

  try {
    await loadEpisodes(show);
  } catch (error) {
    console.error("toggleFollow: Error al carregar episodis:", error);
    alert(`No s'han pogut carregar els episodis de "${show.name}".`);
  }
}
/* =====================================================
   Indicador de carga (facilitado)
===================================================== */
function showLoader(visible) {
  document.getElementById("loader").hidden = !visible;
}
