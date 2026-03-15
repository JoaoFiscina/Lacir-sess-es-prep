const crosswordEntries = [
  {
    answer: "APENDICITE",
    clue: "Inflamação apendicular cuja dor costuma migrar do periumbilical para a FID.",
    row: 0,
    col: 7,
    direction: "across",
  },
  {
    answer: "COLECISTITE",
    clue: "Complicação inflamatória biliar frequentemente associada a Murphy evocável.",
    row: 1,
    col: 4,
    direction: "down",
  },
  {
    answer: "PANCREATITE",
    clue: "Dor epigástrica transfixante que costuma caminhar junto de lipase elevada.",
    row: 0,
    col: 8,
    direction: "down",
  },
  {
    answer: "MESENTERICA",
    clue: "Adjetivo que completa a síndrome vascular intestinal mais temida.",
    row: 4,
    col: 1,
    direction: "across",
  },
  {
    answer: "LAPAROTOMIA",
    clue: "Acesso cirúrgico clássico quando o abdome agudo exige exploração imediata.",
    row: 6,
    col: 7,
    direction: "across",
  },
  {
    answer: "PERITONITE",
    clue: "Inflamação serosa difusa sugerida por defesa involuntária e dor à descompressão.",
    row: 8,
    col: 6,
    direction: "down",
  },
  {
    answer: "OBSTRUCAO",
    clue: "Mecanismo de abdome agudo marcado por distensão, timpanismo e parada de eliminação.",
    row: 6,
    col: 14,
    direction: "down",
  },
  {
    answer: "DIVERTICULITE",
    clue: "Inflamação diverticular, frequente no sigmoide, que pode complicar com abscesso.",
    row: 9,
    col: 3,
    direction: "across",
  },
  {
    answer: "ABSCESSO",
    clue: "Coleção infecciosa delimitada, muitas vezes reconhecida como complicação localizada.",
    row: 6,
    col: 17,
    direction: "down",
  },
  {
    answer: "SEPSIS",
    clue: "Disfunção orgânica potencialmente fatal desencadeada por resposta infecciosa desregulada.",
    row: 7,
    col: 0,
    direction: "down",
  },
  {
    answer: "ISQUEMIA",
    clue: "Sofrimento tecidual intestinal ligado a hipoperfusão ou oclusão vascular.",
    row: 11,
    col: 0,
    direction: "across",
  },
  {
    answer: "VOLVO",
    clue: "Torção de segmento intestinal sobre o próprio meso, capaz de fechar a alça.",
    row: 13,
    col: 2,
    direction: "across",
  },
  {
    answer: "PERFURACAO",
    clue: "Evento visceral que pode produzir pneumoperitônio subdiafragmático.",
    row: 13,
    col: 8,
    direction: "across",
  },
  {
    answer: "ANEURISMA",
    clue: "Dilatação arterial cuja ruptura pode simular catástrofe abdominal súbita.",
    row: 15,
    col: 1,
    direction: "across",
  },
  {
    answer: "HERNIA",
    clue: "Defeito parietal que, ao encarcerar, pode tornar-se causa de obstrução de alça.",
    row: 17,
    col: 5,
    direction: "across",
  },
];

const gridElement = document.querySelector("#crossword-grid");
const acrossCluesElement = document.querySelector("#across-clues");
const downCluesElement = document.querySelector("#down-clues");
const progressTextElement = document.querySelector("#progress-text");
const progressFillElement = document.querySelector("#progress-fill");
const metaElement = document.querySelector("#crossword-meta");
const feedbackElement = document.querySelector("#crossword-feedback");
const checkButton = document.querySelector("#check-btn");
const hintButton = document.querySelector("#hint-btn");
const revealButton = document.querySelector("#reveal-btn");
const resetButton = document.querySelector("#reset-btn");
const mobileProxyInput = document.querySelector("#mobile-proxy");
const mobileEntryHintElement = document.querySelector("#mobile-entry-hint");
const mobileModeQuery = window.matchMedia("(max-width: 720px), (pointer: coarse)");

const cellMap = new Map();
const inputMap = new Map();
const cellElementMap = new Map();

let selectedEntryId = null;
let selectedDirection = "across";
let currentCellKey = null;
let pointerDownKey = null;
let recentlyFocusedKey = null;

function normalizeText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase();
}

function getCellKey(row, col) {
  return `${row}-${col}`;
}

function isMobileTypingMode() {
  return mobileModeQuery.matches;
}

function getSelectedEntry() {
  return crosswordEntries.find((item) => item.id === selectedEntryId) ?? null;
}

function getEntryProgress(entry) {
  const correctLetters = entry.cells.filter((key) => cellMap.get(key).value === cellMap.get(key).solution)
    .length;
  return `${correctLetters}/${entry.cells.length}`;
}

function updateMobileTypingHint(entry = getSelectedEntry()) {
  if (!mobileEntryHintElement) {
    return;
  }

  if (!entry) {
    mobileEntryHintElement.textContent =
      "Toque em uma casa e siga digitando sem perder o teclado.";
    return;
  }

  const directionLabel = entry.direction === "across" ? "horizontal" : "vertical";
  mobileEntryHintElement.textContent = `${entry.number} ${directionLabel} • ${getEntryProgress(entry)} letras corretas.`;
}

function focusTypingTarget() {
  if (!currentCellKey) {
    return;
  }

  if (isMobileTypingMode()) {
    mobileProxyInput?.focus({ preventScroll: true });
    if (mobileProxyInput) {
      mobileProxyInput.value = "";
    }
    return;
  }

  const input = inputMap.get(currentCellKey);
  input?.focus();
  input?.select();
}

function buildCrosswordData() {
  const maxRow = crosswordEntries.reduce((limit, entry) => {
    const end = entry.row + (entry.direction === "down" ? entry.answer.length - 1 : 0);
    return Math.max(limit, end);
  }, 0);

  const maxCol = crosswordEntries.reduce((limit, entry) => {
    const end = entry.col + (entry.direction === "across" ? entry.answer.length - 1 : 0);
    return Math.max(limit, end);
  }, 0);

  const size = Math.max(maxRow, maxCol) + 1;

  crosswordEntries.forEach((entry, index) => {
    entry.id = `entry-${index}`;
    entry.normalizedAnswer = normalizeText(entry.answer);
    entry.cells = [];
  });

  crosswordEntries.forEach((entry) => {
    for (let offset = 0; offset < entry.normalizedAnswer.length; offset += 1) {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const col = entry.col + (entry.direction === "across" ? offset : 0);
      const key = getCellKey(row, col);
      const expectedLetter = entry.normalizedAnswer[offset];

      if (!cellMap.has(key)) {
        cellMap.set(key, {
          row,
          col,
          solution: expectedLetter,
          entries: [],
          value: "",
          number: null,
        });
      }

      const cell = cellMap.get(key);
      cell.entries.push(entry.id);
      entry.cells.push(key);
    }
  });

  let clueNumber = 1;

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const key = getCellKey(row, col);
      if (!cellMap.has(key)) {
        continue;
      }

      const cell = cellMap.get(key);
      const hasLeft = cellMap.has(getCellKey(row, col - 1));
      const hasAbove = cellMap.has(getCellKey(row - 1, col));
      const hasRight = cellMap.has(getCellKey(row, col + 1));
      const hasBelow = cellMap.has(getCellKey(row + 1, col));
      const startsAcross = !hasLeft && hasRight;
      const startsDown = !hasAbove && hasBelow;

      if (startsAcross || startsDown) {
        cell.number = clueNumber;
        clueNumber += 1;
      }

      if (startsAcross) {
        const entry = crosswordEntries.find(
          (item) => item.row === row && item.col === col && item.direction === "across",
        );

        if (entry) {
          entry.number = cell.number;
        }
      }

      if (startsDown) {
        const entry = crosswordEntries.find(
          (item) => item.row === row && item.col === col && item.direction === "down",
        );

        if (entry) {
          entry.number = cell.number;
        }
      }
    }
  }

  return size;
}

function renderGrid(size) {
  gridElement.style.gridTemplateColumns = `repeat(${size}, var(--cell-size))`;
  gridElement.style.gridTemplateRows = `repeat(${size}, var(--cell-size))`;

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const key = getCellKey(row, col);
      const wrapper = document.createElement("div");
      wrapper.className = "crossword-cell";

      if (!cellMap.has(key)) {
        wrapper.classList.add("crossword-cell--block");
        wrapper.setAttribute("aria-hidden", "true");
        gridElement.append(wrapper);
        continue;
      }

      const cell = cellMap.get(key);
      wrapper.dataset.key = key;

      if (cell.number) {
        const number = document.createElement("span");
        number.className = "crossword-cell__number";
        number.textContent = String(cell.number);
        wrapper.append(number);
      }

      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 1;
      input.inputMode = "text";
      input.autocomplete = "off";
      input.autocapitalize = "characters";
      input.autocorrect = "off";
      input.spellcheck = false;
      input.className = "crossword-input";
      input.setAttribute(
        "aria-label",
        `Linha ${row + 1}, coluna ${col + 1}. ${describeCellEntries(cell)}`,
      );

      input.addEventListener("focus", () => handleCellFocus(key));
      input.addEventListener("pointerdown", () => {
        pointerDownKey = key;
      });
      input.addEventListener("click", () => handleCellClick(key));
      input.addEventListener("input", (event) => handleInput(event, key));
      input.addEventListener("keydown", (event) => handleKeydown(event, key));

      wrapper.append(input);
      gridElement.append(wrapper);
      inputMap.set(key, input);
      cellElementMap.set(key, wrapper);
    }
  }
}

function describeCellEntries(cell) {
  const labels = cell.entries
    .map((entryId) => {
      const entry = crosswordEntries.find((item) => item.id === entryId);
      const directionLabel = entry.direction === "across" ? "horizontal" : "vertical";
      return `${entry.number} ${directionLabel}`;
    })
    .join(" e ");

  return `Pertence à palavra ${labels}.`;
}

function renderClues() {
  const acrossEntries = crosswordEntries
    .filter((entry) => entry.direction === "across")
    .sort((left, right) => left.number - right.number);
  const downEntries = crosswordEntries
    .filter((entry) => entry.direction === "down")
    .sort((left, right) => left.number - right.number);

  acrossEntries.forEach((entry) => acrossCluesElement.append(createClueItem(entry)));
  downEntries.forEach((entry) => downCluesElement.append(createClueItem(entry)));
}

function createClueItem(entry) {
  const listItem = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "clue-button";
  button.dataset.entryId = entry.id;
  button.innerHTML = `<span class="clue-button__index">${entry.number}.</span><span class="clue-button__text">${entry.clue}</span>`;
  button.addEventListener("click", () => selectEntry(entry.id, entry.direction, true));
  listItem.append(button);
  return listItem;
}

function setCellValue(key, value) {
  const normalizedValue = normalizeText(value).slice(0, 1);
  const cell = cellMap.get(key);
  const input = inputMap.get(key);

  if (!cell || !input) {
    return;
  }

  cell.value = normalizedValue;
  input.value = normalizedValue;
  clearValidationState(key);
}

function writeCharacter(key, rawValue) {
  const normalizedValue = normalizeText(rawValue).slice(0, 1);

  if (!normalizedValue) {
    return;
  }

  setCellValue(key, normalizedValue);
  updateProgress();

  const nextKey = getAdjacentKey(key, 1);
  currentCellKey = nextKey ?? key;
  updateHighlights();
  updateMobileTypingHint();

  if (isMobileTypingMode()) {
    focusTypingTarget();
  } else if (nextKey) {
    inputMap.get(nextKey)?.focus();
    inputMap.get(nextKey)?.select();
  }
}

function eraseCurrentOrPreviousCell(key) {
  const cell = cellMap.get(key);

  if (!cell) {
    return;
  }

  if (cell.value) {
    setCellValue(key, "");
    currentCellKey = key;
  } else {
    const previousKey = getAdjacentKey(key, -1);

    if (!previousKey) {
      return;
    }

    setCellValue(previousKey, "");
    currentCellKey = previousKey;
  }

  updateHighlights();
  updateProgress();
  updateMobileTypingHint();

  if (isMobileTypingMode()) {
    focusTypingTarget();
  }
}

function selectEntry(entryId, preferredDirection = null, moveFocus = false) {
  const entry = crosswordEntries.find((item) => item.id === entryId);

  if (!entry) {
    return;
  }

  selectedEntryId = entryId;
  selectedDirection = preferredDirection ?? entry.direction;

  const nextCellKey =
    currentCellKey && entry.cells.includes(currentCellKey)
      ? currentCellKey
      : entry.cells.find((key) => !isCellCorrect(key)) ?? entry.cells[0];

  currentCellKey = nextCellKey;

  updateHighlights();
  updateMeta(entry);
  updateMobileTypingHint(entry);

  if (moveFocus && currentCellKey) {
    focusTypingTarget();
  }
}

function updateMeta(entry) {
  const directionLabel = entry.direction === "across" ? "horizontal" : "vertical";
  metaElement.textContent = `${entry.number} ${directionLabel}: ${entry.clue}`;
}

function updateHighlights() {
  cellElementMap.forEach((element) => {
    element.classList.remove("crossword-cell--active", "crossword-cell--current");
  });

  document.querySelectorAll(".clue-button").forEach((button) => {
    button.classList.toggle("clue-button--active", button.dataset.entryId === selectedEntryId);
  });

  if (!selectedEntryId) {
    return;
  }

  const entry = crosswordEntries.find((item) => item.id === selectedEntryId);

  entry.cells.forEach((key) => {
    cellElementMap.get(key)?.classList.add("crossword-cell--active");
  });

  if (currentCellKey) {
    cellElementMap.get(currentCellKey)?.classList.add("crossword-cell--current");
  }
}

function handleCellFocus(key) {
  const cell = cellMap.get(key);

  if (!cell) {
    return;
  }

  if (pointerDownKey === key) {
    recentlyFocusedKey = key;
  }

  if (!selectedEntryId || !cell.entries.includes(selectedEntryId)) {
    const preferredId =
      cell.entries.find((entryId) => {
        const entry = crosswordEntries.find((item) => item.id === entryId);
        return entry.direction === selectedDirection;
      }) ?? cell.entries[0];

    selectEntry(preferredId, selectedDirection, false);
  } else {
    currentCellKey = key;
    updateHighlights();
    updateMobileTypingHint();
  }

  if (isMobileTypingMode()) {
    window.setTimeout(() => {
      focusTypingTarget();
    }, 0);
  }
}

function handleCellClick(key) {
  const cell = cellMap.get(key);

  if (!cell) {
    return;
  }

  if (recentlyFocusedKey === key) {
    recentlyFocusedKey = null;
    pointerDownKey = null;
    currentCellKey = key;
    handleCellFocus(key);
    return;
  }

  if (cell.entries.length > 1 && currentCellKey === key) {
    const currentIndex = cell.entries.indexOf(selectedEntryId);
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % cell.entries.length;
    const nextEntry = crosswordEntries.find((item) => item.id === cell.entries[nextIndex]);
    currentCellKey = key;
    selectEntry(nextEntry.id, nextEntry.direction, false);
    pointerDownKey = null;
    return;
  }

  pointerDownKey = null;
  currentCellKey = key;
  handleCellFocus(key);
}

function handleInput(event, key) {
  const input = event.target;
  const normalizedValue = normalizeText(input.value).slice(0, 1);

  if (!normalizedValue) {
    setCellValue(key, "");
    updateProgress();
    updateMobileTypingHint();
    return;
  }

  writeCharacter(key, normalizedValue);
}

function handleKeydown(event, key) {
  if (event.key === "Backspace") {
    eraseCurrentOrPreviousCell(key);
    event.preventDefault();
    return;
  }

  if (event.key === " ") {
    const cell = cellMap.get(key);
    if (cell.entries.length > 1) {
      event.preventDefault();
      handleCellClick(key);
    }
    return;
  }

  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
    const arrowDirection = getArrowDirection(event.key);
    const nextKey = getNeighborKeyByArrow(key, arrowDirection);

    if (nextKey) {
      const targetEntry = selectEntryForArrow(nextKey, arrowDirection);
      currentCellKey = nextKey;

      if (targetEntry) {
        selectEntry(targetEntry.id, targetEntry.direction, false);
      } else {
        updateHighlights();
        updateMobileTypingHint();
      }

      focusTypingTarget();
    }
  }
}

function getAdjacentKey(key, step) {
  const entry = crosswordEntries.find((item) => item.id === selectedEntryId);

  if (!entry) {
    return null;
  }

  const index = entry.cells.indexOf(key);

  if (index === -1) {
    return entry.cells[0] ?? null;
  }

  return entry.cells[index + step] ?? null;
}

function getArrowDirection(keyName) {
  switch (keyName) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    default:
      return null;
  }
}

function getNeighborKeyByArrow(key, arrowDirection) {
  const [rowValue, colValue] = key.split("-").map(Number);
  const offsets = {
    up: [-1, 0],
    down: [1, 0],
    left: [0, -1],
    right: [0, 1],
  };

  const offset = offsets[arrowDirection];

  if (!offset) {
    return null;
  }

  const nextKey = getCellKey(rowValue + offset[0], colValue + offset[1]);
  return cellMap.has(nextKey) ? nextKey : null;
}

function selectEntryForArrow(key, arrowDirection) {
  const cell = cellMap.get(key);

  if (!cell) {
    return null;
  }

  const expectedDirection =
    arrowDirection === "left" || arrowDirection === "right" ? "across" : "down";

  return (
    cell.entries
      .map((entryId) => crosswordEntries.find((item) => item.id === entryId))
      .find((entry) => entry.direction === expectedDirection) ??
    cell.entries.map((entryId) => crosswordEntries.find((item) => item.id === entryId))[0]
  );
}

function clearValidationState(key) {
  const element = cellElementMap.get(key);
  element?.classList.remove("crossword-cell--correct", "crossword-cell--wrong");
}

function isCellCorrect(key) {
  const cell = cellMap.get(key);
  return cell.value && cell.value === cell.solution;
}

function updateProgress() {
  const total = cellMap.size;
  let correct = 0;

  cellMap.forEach((cell) => {
    if (cell.value === cell.solution) {
      correct += 1;
    }
  });

  const percentage = Math.round((correct / total) * 100);
  progressTextElement.textContent = `${percentage}%`;
  progressFillElement.style.width = `${percentage}%`;
}

function checkAnswers() {
  let filled = 0;
  let correct = 0;

  cellMap.forEach((cell, key) => {
    const element = cellElementMap.get(key);
    element.classList.remove("crossword-cell--correct", "crossword-cell--wrong");

    if (!cell.value) {
      return;
    }

    filled += 1;

    if (cell.value === cell.solution) {
      correct += 1;
      element.classList.add("crossword-cell--correct");
    } else {
      element.classList.add("crossword-cell--wrong");
    }
  });

  const wrong = filled - correct;

  if (!filled) {
    feedbackElement.textContent = "Preencha pelo menos uma letra antes de conferir.";
    return;
  }

  if (wrong === 0 && filled === cellMap.size) {
    feedbackElement.textContent = "Excelente. A cruzada inteira foi concluída corretamente.";
    return;
  }

  feedbackElement.textContent = `${correct} letra(s) corretas e ${wrong} para revisar.`;
}

function revealLetter() {
  ensureSelection();
  const entry = crosswordEntries.find((item) => item.id === selectedEntryId);

  if (!entry) {
    return;
  }

  const targetKey =
    entry.cells.find((key) => cellMap.get(key).value !== cellMap.get(key).solution) ?? currentCellKey;

  if (!targetKey) {
    return;
  }

  const cell = cellMap.get(targetKey);
  cell.value = cell.solution;
  const input = inputMap.get(targetKey);
  input.value = cell.solution;
  clearValidationState(targetKey);
  cellElementMap.get(targetKey)?.classList.add("crossword-cell--correct");
  currentCellKey = targetKey;
  updateHighlights();
  updateProgress();
  updateMobileTypingHint(entry);
  feedbackElement.textContent = "Uma letra foi revelada na palavra selecionada.";
  if (isMobileTypingMode()) {
    focusTypingTarget();
  }
}

function revealAll() {
  cellMap.forEach((cell, key) => {
    cell.value = cell.solution;
    const input = inputMap.get(key);
    input.value = cell.solution;
    clearValidationState(key);
    cellElementMap.get(key)?.classList.add("crossword-cell--correct");
  });

  updateProgress();
  updateMobileTypingHint();
  feedbackElement.textContent = "Todas as respostas foram reveladas.";
}

function resetCrossword() {
  cellMap.forEach((cell, key) => {
    cell.value = "";
    const input = inputMap.get(key);
    input.value = "";
    clearValidationState(key);
  });

  updateProgress();
  feedbackElement.textContent =
    "A cruzada foi resetada. Letras maiúsculas e minúsculas são aceitas; acentos são desconsiderados.";

  const firstEntry = crosswordEntries
    .slice()
    .sort((left, right) => left.number - right.number)[0];

  currentCellKey = firstEntry.cells[0];
  selectEntry(firstEntry.id, firstEntry.direction, false);
  updateMobileTypingHint(firstEntry);

  if (isMobileTypingMode()) {
    focusTypingTarget();
  }
}

function ensureSelection() {
  if (selectedEntryId) {
    return;
  }

  const firstEntry = crosswordEntries
    .slice()
    .sort((left, right) => left.number - right.number)[0];
  currentCellKey = firstEntry.cells[0];
  selectEntry(firstEntry.id, firstEntry.direction, false);
}

function handleMobileProxyBeforeInput(event) {
  if (!isMobileTypingMode()) {
    return;
  }

  ensureSelection();

  if (event.inputType === "deleteContentBackward") {
    event.preventDefault();
    eraseCurrentOrPreviousCell(currentCellKey);
    return;
  }

  if (event.inputType === "insertText") {
    const normalizedValue = normalizeText(event.data ?? "").slice(0, 1);

    if (!normalizedValue) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    writeCharacter(currentCellKey, normalizedValue);
  }
}

function handleMobileProxyInput() {
  if (mobileProxyInput) {
    mobileProxyInput.value = "";
  }
}

function handleMobileProxyKeydown(event) {
  if (!isMobileTypingMode()) {
    return;
  }

  ensureSelection();

  if (event.key === "Backspace") {
    event.preventDefault();
    eraseCurrentOrPreviousCell(currentCellKey);
    return;
  }

  const normalizedValue = normalizeText(event.key).slice(0, 1);

  if (normalizedValue) {
    event.preventDefault();
    writeCharacter(currentCellKey, normalizedValue);
  }
}

function bindControls() {
  checkButton.addEventListener("click", checkAnswers);
  hintButton.addEventListener("click", revealLetter);
  revealButton.addEventListener("click", revealAll);
  resetButton.addEventListener("click", resetCrossword);

  mobileProxyInput?.addEventListener("beforeinput", handleMobileProxyBeforeInput);
  mobileProxyInput?.addEventListener("input", handleMobileProxyInput);
  mobileProxyInput?.addEventListener("keydown", handleMobileProxyKeydown);
  mobileProxyInput?.addEventListener("focus", ensureSelection);
}

function initializeCrossword() {
  const size = buildCrosswordData();
  renderGrid(size);
  renderClues();
  bindControls();
  updateProgress();

  const firstEntry = crosswordEntries
    .slice()
    .sort((left, right) => left.number - right.number)[0];
  currentCellKey = firstEntry.cells[0];
  selectEntry(firstEntry.id, firstEntry.direction, false);
}

initializeCrossword();
