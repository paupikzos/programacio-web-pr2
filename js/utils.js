/**
 * utils.js — Funciones de utilidad
 *
 * Incluye las funciones de la PRA1 que se reutilizan (podéis copiar las
 * vuestras y adaptarlas) y las funciones nuevas de la PRA2.
 */

/* =====================================================
   FUNCIONES DE LA PRA1
===================================================== */

/**
 * Busca recursivamente un episodio por temporada y número.
 *
 * @param {Object[]} episodes
 * @param {number}   season
 * @param {number}   number
 * @returns {Object|null}
 */
function findEpisodeByNumber(episodes, season, number, index = 0) {
  if (
    !Array.isArray(episodes) ||
    !Number.isInteger(season) ||
    season < 1 ||
    !Number.isInteger(number) ||
    number < 1
  ) {
    return null;
  }
  if (index >= episodes.length) {
    return null;
  }
  return episodes[index].season === season && episodes[index].number === number
    ? episodes[index]
    : findEpisodeByNumber(episodes, season, number, index + 1);
}

/**
 * Días naturales que faltan desde `today` hasta `isoDate` (aaaa-mm-dd).
 * Negativo si la fecha ya ha pasado; null si la fecha no es válida.
 *
 * @param {string} isoDate
 * @param {Date}   [today=new Date()]
 * @returns {number|null}
 */

function daysUntil(isoDate, today = new Date()) {
  if (typeof isoDate !== "string") {
    console.warn(
      `daysUntil: isoDate ha de ser una cadena de text. Rebut: ${isoDate}`,
    );
    return null;
  }

  const parts = isoDate.split("-");

  if (parts.length !== 3) {
    console.warn(
      `daysUntil: EL format de la data ha de ser aaaa-mm-dd. Data introduida: ${isoDate}`,
    );
    return null;
  }

  //   força aaaa-mm-dd: longituds 4, 2 i 2 (rebutja "2026-1-5").
  if (parts[0].length !== 4 || parts[1].length !== 2 || parts[2].length !== 2) {
    console.warn(
      `daysUntil: Format de la data no valida. Data introduida: ${isoDate}. Data: aaaa-mm-dd`,
    );
    return null;
  }

  const [year, month, day] = parts.map(Number);

  //  no s'usa new Date("aaaa-mm-dd"): eixe format s'interpreta com a UTC, mentre que new Date(any, mes, dia) és hora local.
  //  el mes es resta 1 perquè en Date van de 0 (gener) a 11 (desembre).

  const date = new Date(year, month - 1, day);

  //  date no falla amb dates impossibles: "2026-02-30" passa al 2 de març. Si any, mes o dia han canviat, la data original no existia.
  //  https://www.w3schools.com/js/js_dates.asp

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    console.warn(`daysUntil: La data no existeix. Rebut: ${isoDate}`);
    return null;
  }
  const todayTime = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const msPerDay = 1000 * 60 * 60 * 24;

  return Math.round((date - todayTime) / msPerDay);
}

/**
 * Siguiente episodio pendiente de una serie según el progreso del usuario,
 * o null si no quedan episodios pendientes.
 *
 * @param {Show}     show
 * @param {Progress} progress
 * @returns {Object|null}
 */
function getNextPendingEpisode(show, progress) {
  if (!(show instanceof Show) || !(progress instanceof Progress)) {
    console.warn(
      `getNextPendingEpisode: s'esperava un Show i un Progress. Rebut: show=${typeof show}, progress=${typeof progress}`,
    );
    return null;
  }

  if (progress.showId !== show.id) {
    console.warn(
      `getNextPendingEpisode: el progrés no pertany a la sèrie. progress.showId=${progress.showId}, show.id=${show.id}`,
    );
    return null;
  }

  return findNextEpisode(progress, show.episodes);
}

/* =====================================================
   FUNCIONES NUEVAS DE LA PRA2
===================================================== */

/**
 * true si el episodio ya se ha emitido (hoy o antes). Un episodio sin fecha
 * se considera no emitido.
 *
 * @param {Object} episode
 * @param {Date}   [today=new Date()]
 * @returns {boolean}
 */
function isEpisodeAired(episode, today = new Date()) {
  //...
}

/**
 * Convierte un texto HTML (como el summary de la API) en texto plano.
 * Pista: DOMParser y textContent.
 *
 * @param {string|null} html
 * @returns {string}
 */
function stripHtml(html) {
  //...
}

/**
 * Texto de la cuenta atrás a partir de los días que devuelve daysUntil:
 * "Hoy", "Mañana", "En X días", "Ya emitido" o "Fecha por confirmar" (null).
 *
 * @param {number|null} days
 * @returns {string}
 */
function formatRelative(days) {
  //...
}

/**
 * Devuelve un array nuevo con los pares { show, progress } de la lista,
 * ordenados por la fecha de emisión de su próximo episodio pendiente
 * (de la más antigua a la más reciente). Las series sin episodio pendiente,
 * o cuyo próximo episodio no tiene fecha, van al final.
 *
 * @param {ShowList} showList
 * @param {Date}     [today=new Date()]
 * @returns {Object[]}
 */
function sortByNextAiring(showList, today = new Date()) {
  //...
}

/* Añadid las funciones que consideréis necesarias */
