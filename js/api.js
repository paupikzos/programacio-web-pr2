/**
 * api.js — Acceso a la API de TVmaze y caché
 *
 * Todas las peticiones a la API deben hacerse con fetchWithRetry.
 * Las funciones delay y fetchWithRetry se facilitan hechas.
 */

/* =====================================================
   FUNCIONES FACILITADAS
===================================================== */

/**
 * Devuelve una promesa que se resuelve pasados `ms` milisegundos.
 * Uso: await delay(1000);
 *
 * @param {number} ms
 * @returns {Promise<void>}
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Hace una petición GET a la API y devuelve los datos de la respuesta.
 *
 * Si la API responde con un 429 (demasiadas peticiones), espera
 * API_RETRY_DELAY_MS y vuelve a intentarlo, hasta API_MAX_RETRIES veces.
 * Con cualquier otro error, o si se agotan los reintentos, lanza una
 * excepción que debe capturar quien la llame.
 *
 * @param {string} url - URL completa de la petición.
 * @param {number} [retriesLeft=API_MAX_RETRIES] - Reintentos que quedan.
 * @returns {Promise<any>} Datos de la respuesta (ya convertidos desde JSON).
 */
async function fetchWithRetry(url, retriesLeft = API_MAX_RETRIES) {
  const response = await fetch(url);

  if (response.ok) {
    return response.json();
  }

  if (response.status === 429 && retriesLeft > 0) {
    console.warn(
      `429 en ${url}. Reintento en ${API_RETRY_DELAY_MS} ms (quedan ${retriesLeft}).`,
    );
    await delay(API_RETRY_DELAY_MS);
    return fetchWithRetry(url, retriesLeft - 1);
  }

  throw new Error(`Error HTTP ${response.status} al consultar ${url}`);
}

/* Añadid las funciones que consideréis necesarias
   (por ejemplo, para leer y escribir la caché en localStorage) */

const readJson = (key, safe) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return safe;
    }
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`readJson: error llegint ${key} de localStorage.`);
    return safe;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`writeJson: error escrivint ${key} a localStorage`);
  }
};

const userFollowingShow = (showId) => {
  const users = readJson(STORAGE_KEYS.users, []);
  if (!Array.isArray(users)) {
    return false;
  }
  return users.some((user) => {
    const following = user?.following;
    if (!Array.isArray(following)) {
      return false;
    }
    return following.some((entry) => entry?.showId === showId);
  });
};

const adaptEpisode = (episodes) => ({
  season: episodes?.season ?? null,
  number: episodes?.number ?? null,
  name: episodes?.name ?? "",
  airdate: episodes?.airdate ?? null,
  summary: episodes?.summary ?? "",
  runtime: episodes?.runtime ?? null,
});
/* =====================================================
   CATÁLOGO (a implementar)
===================================================== */

/**
 * Devuelve el catálogo de series como un array de objetos Show.
 *
 * Si el catálogo ya está en localStorage (STORAGE_KEYS.catalog), lo lee de
 * ahí sin hacer ninguna petición. Si no, lo pide a la API
 * (/shows?page=CATALOG_PAGE), se queda con CATALOG_SIZE series, las
 * convierte con Show.fromApi y lo guarda en localStorage.
 *
 * @returns {Promise<Show[]>}
 */
async function loadCatalog() {
  const catalog = readJson(STORAGE_KEYS.catalog, null);

  if (Array.isArray(catalog) && catalog.length > 0) {
    const restoredShow = catalog
      .map((item) => Show.fromJSON(item))
      .filter((show) => show instanceof Show);

    if (restoredShow.length > 0) {
      return restoredShow;
    }
  }

  const url = `${API_BASE}/shows?page=${CATALOG_PAGE}`;
  const rawShows = await fetchWithRetry(url);
  const slicedShows = Array.isArray(rawShows)
    ? rawShows.slice(0, CATALOG_SIZE)
    : [];

  const shows = slicedShows
    .map((item) => Show.fromApi(item))
    .filter((show) => show instanceof Show);

  writeJson(
    STORAGE_KEYS.catalog,
    shows.map((show) => show.toJSON()),
  );

  return shows;
}

/* =====================================================
   EPISODIOS (a implementar)
===================================================== */

/**
 * Devuelve los episodios de una serie, ya adaptados al formato de la clase
 * Show ({ season, number, name, airdate, summary, runtime }).
 *
 * Si están guardados en localStorage (STORAGE_KEYS.episodes) y no hay que
 * actualizarlos, los devuelve sin hacer ninguna petición. Hay que volver a
 * pedirlos a la API si la serie está en emisión (Running) y los datos
 * guardados tienen más de EPISODES_MAX_AGE_HOURS horas.
 *
 * Recordad: guardad solo los episodios de las series que sigue algún usuario.
 *
 * @param {Show} show
 * @returns {Promise<Object[]>}
 */
async function loadEpisodes(show) {
  if (!show || typeof show.id === "undefined") {
    console.warn(`loadEpisodes: sèrie no vàlida.`);
    return [];
  }

  const cache = readJson(STORAGE_KEYS.episodes, {});
  const cacheObject = cache && typeof cache === "object" ? cache : {};
  const entry = cacheObject[show.id];

  const isRunning = show.status === "Running";
  const maxAge = EPISODES_MAX_AGE_HOURS * 60 * 60 * 1000;
  const isExpired =
    isRunning &&
    (!entry?.fetchedAt || Date.now() - Number(entry.fetchedAt) > maxAge);

  if (entry && Array.isArray(entry.episodes) && !isExpired) {
    return entry.episodes;
  }
  const url = `${API_BASE}/shows/${show.id}/episodes`;
  const rawEp = await fetchWithRetry(url);
  const epAdapted = Array.isArray(rawEp) ? rawEp.map(adaptEpisode) : [];

  if (userFollowingShow(show.id)) {
    cacheObject[show.id] = {
      fetchedAt: Date.now(),
      episodes: epAdapted,
    };
    writeJson(STORAGE_KEYS.episodes, cacheObject);
  }
  return epAdapted;
}
