/**
 * registro.js — Formulario de registro
 *
 * Todas las validaciones se hacen con JavaScript: no se admiten las
 * validaciones de HTML (required, pattern, minlength…).
 * Cada campo tiene un elemento #<campo>Error donde podéis mostrar su error.
 */

/* Añadid las funciones que consideréis necesarias */

const populateCitiesSelect = (citySelect, cityList) => {
  if (!citySelect || !Array.isArray(cityList)) {
    console.warn(
      "populateCitiesSelect: element select o llistat de ciutats no vàlid.",
    );
    return;
  }

  // Es neteja i s'afegeix una opció inicial buida per forçar una selecció explícita
  citySelect.innerHTML = "";
  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.textContent = "Selecciona una población";
  citySelect.appendChild(placeholderOption);

  cityList.forEach(({ name }) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    citySelect.appendChild(option);
  });
};

// Comprova que tant el <select> de poblacions com l'<input> de codi postal existeixen
// i que cityList és un array abans de fer res
const syncPostalCodeFromCity = (citySelect, postalCodeInput, cityList) => {
  if (!citySelect || !postalCodeInput || !Array.isArray(cityList)) {
    console.warn(
      "syncPostalCodeFromCity: elements o llistat de ciutats no vàlids.",
    );
    return;
  }

  //Busca dins de cities l'objecte el name del qual coincideix exactament (===) amb citySelect.value
  const selectedCity = cityList.find(({ name }) => name === citySelect.value);
  postalCodeInput.value = selectedCity ? selectedCity.postalCode : "";
};

const syncCityFromPostalCode = (postalCodeInput, citySelect, cityList) => {
  if (!postalCodeInput || !citySelect || !Array.isArray(cityList)) {
    console.warn(
      "syncCityFromPostalCode: elements o llistat de ciutats no vàlids.",
    );
    return;
  }

  //Fem servir .trim() per ignorar espais en blanc accidentals al principi
  //o al final mentre l'usuari escriu el codi postal.
  const normalizedPostalCode = postalCodeInput.value.trim();
  const matchedCity = cityList.find(
    ({ postalCode }) => postalCode === normalizedPostalCode,
  );

  if (matchedCity) {
    citySelect.value = matchedCity.name;
  }
};

const autocompleteEmailDomain = (emailInput, defaultDomain = "uoc.edu") => {
  if (!emailInput) {
    console.warn("autocompleteEmailDomain: element email no vàlid.");
    return;
  }

  const value = emailInput.value;

  // Només completem quan el text acaba just en "@" per no interferir si ja hi ha un domini escrit o editat
  if (value.endsWith("@") && value.indexOf("@") === value.length - 1) {
    emailInput.value = `${value}${defaultDomain}`;
  }
};

const clearValidationErrors = (errorElements) => {
  errorElements.forEach((el) => {
    if (el) {
      el.textContent = "";
    }
  });
};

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

const saveStoredUsers = (usersList) => {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(usersList));
};

const isValidPassword = (password) => {
  if (typeof password !== "string" || password.length < 8) {
    return false;
  }
  const hasLetter = /[A-Za-zÀ-ÿ]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[^A-Za-zÀ-ÿ\d]/.test(password);
  return hasLetter && hasNumber && hasSpecialChar;
};

const isValidEmailFormat = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
};

const validateRegistrationForm = (fields, cityList, existingUsers) => {
  const errors = {};

  if (!fields.name.trim()) {
    errors.name = "El nombre es obligatorio.";
  }

  if (!fields.surname.trim()) {
    errors.surname = "Los apellidos son obligatorios.";
  }

  if (!fields.address.trim()) {
    errors.address = "La dirección es obligatoria.";
  }

  const normalizedPostalCode = fields.postalCode.trim();
  const matchedCityByCode = cityList.find(
    ({ postalCode }) => postalCode === normalizedPostalCode,
  );

  if (!fields.city) {
    errors.city = "Debes seleccionar una población.";
  }

  if (!normalizedPostalCode || !matchedCityByCode) {
    errors.postalCode = "Introduce un código postal válido de una población.";
  }

  if (!fields.email.trim() || !isValidEmailFormat(fields.email.trim())) {
    errors.email =
      "Introduce un correo electrónico válido (ejemplo@dominio.com).";
  }

  const normalizedUsername = fields.username.trim();
  const isDuplicateUser = existingUsers.some(
    (storedUser) => storedUser.username === normalizedUsername,
  );

  if (!normalizedUsername) {
    errors.username = "El nombre de usuario es obligatorio.";
  } else if (isDuplicateUser) {
    errors.username = "Este nombre de usuario ya está registrado.";
  }

  if (!isValidPassword(fields.password)) {
    errors.password =
      "La contraseña debe tener al menos 8 caracteres, una letra, un número y un carácter especial.";
  }

  return errors;
};

const displayValidationErrors = (errorSpans, errors) => {
  Object.entries(errorSpans).forEach(([key, span]) => {
    if (span) {
      span.textContent = errors[key] ?? "";
    }
  });
};

document.addEventListener("DOMContentLoaded", () => {
  const citySelect = document.getElementById("city");
  const postalCodeInput = document.getElementById("postalCode");
  const emailInput = document.getElementById("email");
  const nameInput = document.getElementById("name");
  const surnameInput = document.getElementById("surname");
  const addressInput = document.getElementById("address");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const saveButton = document.getElementById("saveButton");
  const backToLoginButton = document.getElementById("backToLoginButton");

  const errorSpans = {
    name: document.getElementById("nameError"),
    surname: document.getElementById("surnameError"),
    address: document.getElementById("addressError"),
    city: document.getElementById("cityError"),
    postalCode: document.getElementById("postalCodeError"),
    email: document.getElementById("emailError"),
    username: document.getElementById("usernameError"),
    password: document.getElementById("passwordError"),
  };

  // Generem les opcions del desplegable de poblacions (#city)
  // a partir del array `cities` de datos.js
  populateCitiesSelect(citySelect, cities);

  // Al elegir una población, rellenamos su código postal (#postalCode)
  citySelect?.addEventListener("change", () => {
    syncPostalCodeFromCity(citySelect, postalCodeInput, cities);
  });

  // Al escribir un código postal, comprobamos que existe una población
  // con ese código y la seleccionamos
  postalCodeInput?.addEventListener("input", () => {
    syncCityFromPostalCode(postalCodeInput, citySelect, cities);
  });

  // Al escribir "@" en el email, lo completamos con "@uoc.edu"
  emailInput?.addEventListener("input", () => {
    autocompleteEmailDomain(emailInput);
  });

  // Botón "Guardar" (#saveButton): validamos todos los campos. Si son
  // correctos, guardamos el usuario en localStorage y volvemos al login.
  saveButton?.addEventListener("click", () => {
    clearValidationErrors(Object.values(errorSpans));

    const fields = {
      name: nameInput?.value ?? "",
      surname: surnameInput?.value ?? "",
      address: addressInput?.value ?? "",
      city: citySelect?.value ?? "",
      postalCode: postalCodeInput?.value ?? "",
      email: emailInput?.value ?? "",
      username: usernameInput?.value ?? "",
      password: passwordInput?.value ?? "",
    };

    const storedUsers = getStoredUsers();
    const errors = validateRegistrationForm(fields, cities, storedUsers);
    displayValidationErrors(errorSpans, errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const newUser = new User({
      name: fields.name.trim(),
      surname: fields.surname.trim(),
      address: fields.address.trim(),
      city: fields.city,
      postalCode: fields.postalCode.trim(),
      email: fields.email.trim(),
      username: fields.username.trim(),
      password: fields.password,
    });

    const updatedUsers = [...storedUsers, newUser.toJSON()];
    saveStoredUsers(updatedUsers);
    window.location.href = "../index.html";
  });

  // Botón "Volver al login" (#backToLoginButton)
  backToLoginButton?.addEventListener("click", () => {
    window.location.href = "../index.html";
  });
});
