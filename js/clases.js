/**
 * clases.js — Clases de la aplicación
 * Incluye: Show, Progress, ShowList y User
 *
 * Show, Progress y ShowList parten de las clases de la PRA1, con sus getters
 * y setters: podéis copiar vuestra implementación o la de la solución
 * oficial de la PRA1 y añadir lo que se pide en la PRA2.
 *
 * Recordad: al guardar un objeto en localStorage con JSON.stringify y
 * recuperarlo con JSON.parse, se obtiene un objeto plano, sin métodos ni
 * getters, y los campos privados (#) no se guardan. Por eso cada clase tiene
 * un método toJSON() y un método estático fromJSON(data).
 */

/* =====================================================
   CLASE SHOW
   Una serie con sus datos de catálogo.
===================================================== */
class Show {
  /* Constructor, getters y setters (los de la PRA1) */

  #rating = null;

  constructor({
    id,
    name,
    summary,
    premiered,
    status,
    rating,
    type,
    genres,
    network,
    webChannel,
    imageUrl,
    weight,
    episodes,
  }) {
    this.id = id;
    this.name = name;
    this.summary = summary;
    this.premiered = premiered;
    this.status = status;
    this.rating = rating;
    this.type = type;
    this.genres = genres;
    this.network = network;
    this.webChannel = webChannel;
    this.imageUrl = imageUrl;
    this.weight = weight;
    this.episodes = episodes;
  }

  get rating() {
    return this.#rating;
  }

  set rating(newRating) {
    if (
      newRating !== null &&
      (typeof newRating !== "number" || newRating < 0 || newRating > 10)
    ) {
      console.warn(
        `Show.rating: Rating ha de ser null o major a 0 i menor a 10. Número: ${newRating}`,
      );
      return;
    }
    this.#rating = newRating;
  }

  get platform() {
    if (this.network && this.network.name) {
      return this.network.name;
    }
    if (this.webChannel && this.webChannel.name) {
      return this.webChannel.name;
    }
    return null;
  }

  /**
   * Crea un Show a partir de los datos de la API de TVmaze, adaptándolos
   * al formato de la clase (ver "Adaptación de los datos de la API" en
   * el enunciado).
   *
   * @param {Object}   data       - Serie tal como la devuelve la API.
   * @param {Object[]} [episodes] - Episodios tal como los devuelve la API.
   * @returns {Show}
   */
  static fromApi(data, episodes = []) {
    if (!data || typeof data !== "object") {
      console.warn("Show.fromApi: dades de l'API no vàlides.");
      return null;
    }

    const imageUrl =
      data.image?.medium || data.image?.original || "../img/no-image.svg";

    return new Show({
      id: data.id,
      name: data.name ?? "",
      summary: data.summary ?? "",
      premiered: data.premiered ?? null,
      status: data.status ?? "",
      rating: data.rating?.average ?? null,
      type: data.type ?? "",
      genres: Array.isArray(data.genres) ? [...data.genres] : [],
      network: data.network ?? null,
      webChannel: data.webChannel ?? null,
      imageUrl,
      weight: data.weight ?? 0,
      episodes: Array.isArray(episodes) ? [...episodes] : [],
    });
  }

  /** Objeto plano con todos los datos que hay que guardar. */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      summary: this.summary,
      premiered: this.premiered,
      status: this.status,
      rating: this.rating,
      type: this.type,
      genres: Array.isArray(this.genres) ? [...this.genres] : [],
      network: this.network,
      webChannel: this.webChannel,
      imageUrl: this.imageUrl,
      weight: this.weight,
      episodes: Array.isArray(this.episodes) ? [...this.episodes] : [],
    };
  }

  /** Crea un Show a partir del objeto que devuelve toJSON(). */
  static fromJSON(data) {
    if (!data || typeof data !== "object") {
      console.warn("Show.fromJSON: dades no vàlides per reconstruir Show.");
      return null;
    }

    return new Show({
      id: data.id,
      name: data.name,
      summary: data.summary,
      premiered: data.premiered,
      status: data.status,
      rating: data.rating,
      type: data.type,
      genres: data.genres,
      network: data.network,
      webChannel: data.webChannel,
      imageUrl: data.imageUrl,
      weight: data.weight,
      episodes: data.episodes,
    });
  }

  /* Añadid las funciones que consideréis necesarias */
}

/* =====================================================
   CLASE PROGRESS
   Progreso de visionado de un usuario en una serie.
===================================================== */
class Progress {
  /* Constructor, advance, reset y getter hasStarted (los de la PRA1) */
  //  0 / 0  vol dir "sense començar", encara no s'ha vist cap episodi
  constructor(showId, currentSeason = 0, currentEpisode = 0) {
    this.showId = showId;
    this.currentSeason = currentSeason;
    this.currentEpisode = currentEpisode;
  }

  /**
   * marca com a últim vist l'episodi indicat.
   * retorna true si s'ha actualitzat el progrés.
   * només accepta nombres positius, 0 queda exclòs
   */
  advance(season, number) {
    if (
      !Number.isInteger(season) ||
      season <= 0 ||
      !Number.isInteger(number) ||
      number <= 0
    ) {
      console.warn(
        `Progress.advance: season i number han de ser enters positius. Rebut: season=${season} (${typeof season}), number=${number} (${typeof number})`,
      );
      return false;
    }
    this.currentSeason = season;
    this.currentEpisode = number;
    return true;
  }

  /**
   * torna el progrés a 0 / 0
   */
  reset() {
    this.currentSeason = 0;
    this.currentEpisode = 0;
  }

  get hasStarted() {
    return this.currentEpisode > 0;
  }

  toJSON() {
    return {
      showId: this.showId,
      currentSeason: this.currentSeason,
      currentEpisode: this.currentEpisode,
    };
  }

  static fromJSON(data) {
    if (!data || typeof data !== "object") {
      console.warn(
        "Progress.fromJSON: dades no vàlides per reconstruir Progress.",
      );
      return null;
    }

    return new Progress(
      data.showId,
      data.currentSeason ?? 0,
      data.currentEpisode ?? 0,
    );
  }
}

/* =====================================================
   CLASE SHOWLIST
   Lista de series que sigue un usuario: pares { show, progress }.
===================================================== */

const hasEpisodeAired = (episode, today = new Date()) => {
  const dateValue = episode?.airstamp || episode?.airdate;
  if (!dateValue) {
    return true;
  }
  const airDate = new Date(dateValue);
  if (Number.isNaN(airDate.getTime())) {
    return true;
  }
  return airDate.getTime() <= today.getTime();
};

const isEpisodeAlreadyWatched = (progress, season, number) => {
  if (!progress?.hasStarted) {
    return false;
  }
  if (season < progress.currentSeason) {
    return true;
  }
  if (season === progress.currentSeason && number <= progress.currentEpisode) {
    return true;
  }
  return false;
};
class ShowList {
  /* Constructor y métodos de la PRA1 (addShow, removeShow,
       resetProgress, markEpisodeWatched, getters entries y shows…).
       En la PRA2, markEpisodeWatched no debe permitir marcar como visto
       un episodio que todavía no se ha emitido. */

  /**
   * cada element és una parella {show, progress}, cada serie porta el seu progrés associat.
   * és privat perquè només es pot modificat  amb addShow o removeShow
   */
  #entries;

  constructor() {
    this.#entries = [];
  }

  /**
   * retorna la parella amb el mateix id o null si no exiteix
   * és privat perquè retorna la parella  real
   */
  #findEntry(showId) {
    const entry = this.#entries.find((entry) => entry.show.id === showId);
    return entry !== undefined ? entry : null;
  }

  // get entries()  → copia de l'array de parells { show, progress }
  // és una copia  perquè no es pugui modificar externament
  get entries() {
    return [...this.#entries];
  }

  // get shows()    → array nou sol amb els objectes Show
  get shows() {
    return this.#entries.map((entry) => entry.show);
  }

  /**
   * afegeix la sèrie i crea el seu Progress 0 / 0
   * retorna true si s'ha afegit
   */
  addShow(show) {
    if (!(show instanceof Show)) {
      console.warn(`ShowList.addshow: ${show} no ès una instància de Show`);
      return false;
    }

    if (this.#findEntry(show.id) !== null) {
      console.warn(`ShowList.addShow: ${show} ja apareix a la llista`);
      return false;
    }

    const progress = new Progress(show.id);
    this.#entries.push({ show, progress });
    return true;
  }

  /**
   * elimina la parella sencera, així el progrés desapareix amb la sèrie.
   * retorna true si s'ha eliminat.
   */
  removeShow(showId) {
    if (this.#findEntry(showId) === null) {
      console.warn(
        `ShowList.removeShow: no existeix cap sèrie amb id=${showId} a la llista.`,
      );
      return false;
    }
    // filter crea un array nou, per això cal tornar-lo a assignar a #entries.
    this.#entries = this.#entries.filter((entry) => entry.show.id !== showId);
    return true;
  }

  /**
   * reinicia el progrés d'una sèrie de la llista.
   * retorna true si s'ha reiniciat.
   */
  resetProgress(showId) {
    const resetEntry = this.#findEntry(showId);

    if (resetEntry === null) {
      console.warn(
        `ShowList.resetProgress: no existeix cap sèrie amb id=${showId} a la llista.`,
      );
      return false;
    }

    resetEntry.progress.reset();
    return true;
  }

  /**
   * mostra una línia per sèrie. Una llista buida no és un error: només
   * s'informa amb console.log, no amb warn.
   */

  showList() {
    if (this.#entries.length === 0) {
      console.log(`ShowList.showList: La llista està buida.`);
      return;
    }

    this.#entries.forEach(({ show, progress }) => {
      // Format T2E5 si ha començat; si no, "Sense començar"
      const progressText = progress.hasStarted
        ? `T${progress.currentSeason}E${progress.currentEpisode}`
        : "Sense començar";
      const ratingText = show.rating !== null ? show.rating : "Sense valoració";
      console.log(
        `${show.name}, ${show.type} - Valoració: ${ratingText} - Progrés: ${progressText}`,
      );
    });
  }

  /**
   * afegeix més d'una serie a la vegada
   * retorna el número de series afegides realment
   */
  addMultipleShows = (...shows) => {
    let count = 0;
    shows.forEach((show) => {
      if (this.addShow(show)) {
        count++;
      }
    });
    return count;
  };

  /**
   * retorna els parells { show, progress } amb rating dins el rang.
   * [minRating, maxRating].
   * Retorna les parelles amb rating dins de [minRating, maxRating], extrems inclosos.
   */
  getShowsByRatingRange = (minRating, maxRating) => {
    if (
      typeof minRating !== "number" ||
      minRating < 0 ||
      minRating > 10 ||
      typeof maxRating !== "number" ||
      maxRating > 10 ||
      maxRating < 0 ||
      minRating > maxRating
    ) {
      console.warn(
        `ShowList.getShowsByRating: Els numeros han de estar enre 0 i 10 i el min rating ha de ser menor que max rating Rebut: ${minRating}, ${maxRating}`,
      );
      return [];
    }
    return this.#entries.filter((entry) => {
      // el null s'ha de descartar a mà.
      const rating = entry.show.rating;
      return rating !== null && rating >= minRating && rating <= maxRating;
    });
  };

  /**
   * sort modifica l'array sobre el qual s'aplica, per això s'ordena una còpia: la llista interna ha de quedar intacta.
   * b - a ordena de més a menys popular.
   */
  sortShowsByPopularity = () => {
    return [...this.#entries].sort((a, b) => b.show.weight - a.show.weight);
  };

  /**
   * Avanza el progreso de una serie hasta su siguiente episodio.
   * Devuelve el episodio marcado como visto, o null.
   */
  markEpisodeWatched(showId, today = new Date()) {
    const entry = this.#findEntry(showId);

    if (entry === null) {
      console.warn(
        `ShowList.markEpisodeWatched: no existeix cap sèrie amb id=${showId} a la llista.`,
      );
      return null;
    }
    const nextEpisode = findNextEpisode(entry.progress, entry.show.episodes);

    if (nextEpisode === null) {
      console.warn(
        `ShowList.markEpisodeWatched: no hi ha més episodis pendents per a la sèrie amb id=${showId}.`,
      );
      return null;
    }

    if (!hasEpisodeAired(nextEpisode, today)) {
      console.warn(
        `ShowList.markEpisodeWatched: l'episodi T${nextEpisode.season}E${nextEpisode.number} encara no s'ha emès.`,
      );
      return null;
    }

    entry.progress.advance(nextEpisode.season, nextEpisode.number);
    return nextEpisode;
  }

  /**
   * Marca como vistos todos los episodios hasta el indicado, incluido
   * (botón "Visto hasta aquí" del detalle).
   * Si la serie o el episodio no existen, si el episodio ya está visto o si
   * todavía no se ha emitido, muestra un aviso por consola y devuelve null.
   *
   * @param {number} showId
   * @param {number} season
   * @param {number} number
   * @param {Date}   [today=new Date()]
   * @returns {Object|null} El episodio marcado, o null.
   */
  markWatchedUpTo(showId, season, number, today = new Date()) {
    const entry = this.#findEntry(showId);

    if (entry === null) {
      console.warn(
        `ShowList.markWatchedUpTo: no existeix cap serie amb id = ${showId}`,
      );
      return null;
    }
    const episodes = Array.isArray(entry.show.episodes)
      ? entry.show.episodes
      : [];
    const findEpisode = episodes.find(
      (ep) => ep.season === season && ep.number === number,
    );

    if (!findEpisode) {
      console.warn(
        `ShowList.markWatchedUpTo: no existeix l'epiosdi T${season}E${number} a la sèrie amb id=${showId}.`,
      );
      return null;
    }

    if (isEpisodeAlreadyWatched(entry.progress, season, number)) {
      console.warn(
        `ShowList.markWatchedUpTo: l'episodi T${season}E${number} ja està marcat com a vist.`,
      );
      return null;
    }

    if (!hasEpisodeAired(findEpisode, today)) {
      console.warn(
        `ShowList.markWatchedUpTo: l'episodi T${season}E${number} encara no s'ha emès.`,
      );
      return null;
    }

    const advanced = entry.progress.advance(season, number);
    return advanced ? findEpisode : null;
  }

  /**
   * Objeto plano para guardar la lista. No incluye los datos de las series:
   * solo, para cada serie seguida, su id y su progreso.
   */
  toJSON() {
    return this.#entries.map(({ show, progress }) => ({
      showId: show.id,
      progress: progress.toJSON(),
    }));
  }

  /**
   * Reconstruye la lista a partir del objeto que devuelve toJSON().
   *
   * @param {Object}   data
   * @param {Function} getShowById - Función que recibe un id y devuelve
   *                                 el objeto Show correspondiente.
   * @returns {ShowList}
   */
  static fromJSON(data, getShowById) {
    const list = new ShowList();

    if (!Array.isArray(data) || typeof getShowById !== "function") {
      console.warn("ShowList.fromJSON: dades o funció getShowById no vàlides.");
      return list;
    }

    data.forEach((item) => {
      const show = getShowById(item?.showId);
      if (!(show instanceof Show)) {
        return;
      }
      list.addShow(show);
      const restoredEntry = list.#findEntry(show.id);
      const restoredProgress = Progress.fromJSON(item?.progress);
      if (restoredEntry && restoredProgress) {
        restoredEntry.progress = restoredProgress;
      }
    });

    return list;
  }
}

const findNextEpisode = (progress, episodes) => {
  //  sense començar, el pròxim és T1E1.
  if (!progress.hasStarted) {
    return findEpisodeByNumber(episodes, 1, 1);
  }

  //  següent episodi de la mateixa temporada.
  const sameSeason = findEpisodeByNumber(
    episodes,
    progress.currentSeason,
    progress.currentEpisode + 1,
  );

  //  si no existeix, primer episodi de la temporada següent.
  //  si tampoc, findEpisodeByNumber retorna null (sèrie acabada).
  return sameSeason !== null
    ? sameSeason
    : findEpisodeByNumber(episodes, progress.currentSeason + 1, 1);
};

/* =====================================================
   CLASE USER
   Usuario registrado, con sus datos y su lista de seguimiento.
===================================================== */
class User {
  // Datos del formulario de registro: name, surname, address, city, ✔️
  // postalCode, email, username y password.✔️
  // Lista de seguimiento: following (objeto ShowList).

  /* Constructor */
  constructor({
    name,
    surname,
    address,
    city,
    postalCode,
    email,
    username,
    password,
    following,
  } = {}) {
    this.name = name ?? "";
    this.surname = surname ?? "";
    this.address = address ?? "";
    this.city = city ?? "";
    this.postalCode = postalCode ?? "";
    this.email = email ?? "";
    this.username = username ?? "";
    this.password = password ?? "";
    this.following = following instanceof ShowList ? following : new ShowList();
  }

  toJSON() {
    return {
      name: this.name,
      surname: this.surname,
      address: this.address,
      city: this.city,
      postalCode: this.postalCode,
      email: this.email,
      username: this.username,
      password: this.password,
      following: this.following.toJSON(),
    };
  }

  /**
   * @param {Object}   data
   * @param {Function} getShowById - Se pasa a ShowList.fromJSON.
   * @returns {User}
   */
  static fromJSON(data, getShowById) {
    if (!data || typeof data !== "object") {
      console.warn("User.fromJSON: dades no vàlides per reconstruir User.");
      return null;
    }
    const restoredFollow = ShowList.fromJSON(data.following, getShowById);

    return new User({
      name: data.name,
      surname: data.surname,
      address: data.address,
      city: data.city,
      postalCode: data.postalCode,
      email: data.email,
      username: data.username,
      password: data.password,
      following: restoredFollow,
    });
  }
}
