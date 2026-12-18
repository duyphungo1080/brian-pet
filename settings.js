const scaleInput = document.getElementById('scale');
const scaleValue = document.getElementById('scale-value');
const xNumber = document.getElementById('x-number');
const yNumber = document.getElementById('y-number');
const xRange = document.getElementById('x-range');
const yRange = document.getElementById('y-range');
const centerButton = document.getElementById('center');
const resetButton = document.getElementById('reset');
const doneButton = document.getElementById('done');

let currentState = null;

function isEditing(...inputs) {
  return inputs.includes(document.activeElement);
}

function syncAxis(numberInput, rangeInput, value, min, max) {
  numberInput.min = min;
  numberInput.max = max;
  rangeInput.min = min;
  rangeInput.max = Math.max(min, max);

  if (!isEditing(numberInput, rangeInput)) {
    numberInput.value = value;
    rangeInput.value = value;
  }
}

function render(state) {
  currentState = state;

  const percent = Math.round(state.scale * 100);
  scaleValue.textContent = `${percent}%`;
  if (!isEditing(scaleInput)) scaleInput.value = percent;

  const maxX = state.workArea.x + state.workArea.width - state.size;
  const maxY = state.workArea.y + state.workArea.height - state.size;
  syncAxis(xNumber, xRange, state.x, state.workArea.x, maxX);
  syncAxis(yNumber, yRange, state.y, state.workArea.y, maxY);
}

scaleInput.addEventListener('input', () => {
  window.settingsAPI.update({ scale: Number(scaleInput.value) / 100 });
});

xRange.addEventListener('input', () => {
  window.settingsAPI.update({ x: Number(xRange.value) });
});

yRange.addEventListener('input', () => {
  window.settingsAPI.update({ y: Number(yRange.value) });
});

xNumber.addEventListener('change', () => {
  window.settingsAPI.update({ x: Number(xNumber.value) });
});

yNumber.addEventListener('change', () => {
  window.settingsAPI.update({ y: Number(yNumber.value) });
});

centerButton.addEventListener('click', () => {
  if (!currentState) return;
  const { workArea, size } = currentState;
  const x = Math.round(workArea.x + (workArea.width - size) / 2);
  const y = Math.round(workArea.y + (workArea.height - size) / 2);
  window.settingsAPI.update({ x, y });
});

resetButton.addEventListener('click', () => {
  window.settingsAPI.reset();
});

doneButton.addEventListener('click', () => {
  window.settingsAPI.close();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') window.settingsAPI.close();
});

window.settingsAPI.onState(render);
window.settingsAPI.getState().then(render);
