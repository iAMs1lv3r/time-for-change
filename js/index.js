import Car from './src/car.js';
import Part from './src/part.js';
import { loadCars, saveCars } from './src/storage.js';
import { formatNumber } from './src/utils.js';
import { loadPartPresets, loadCarCatalog } from './src/data.js';

const carList = document.getElementById('car-list');
const addCarBtn = document.getElementById('car-add-btn');
const partsGrid = document.getElementById('parts-grid');
const addPartBtn = document.getElementById('part-add-btn');
const partsTitle = document.getElementById('parts-title');
const partsNotice = document.getElementById('parts-notice');

const carDialog = document.getElementById('car-dialog');
const partDialog = document.getElementById('part-dialog');
const confirmDialog = document.getElementById('confirm-dialog');
const carForm = document.getElementById('car-form');
const partForm = document.getElementById('part-form');
const partError = document.getElementById('part-error');
const carError = document.getElementById('car-error');
const themeToggle = document.getElementById('theme-toggle');

const carGovIdField = document.getElementById('car-gov-id-field');
const carGovId = document.getElementById('car-gov-id');
const carAnonymous = document.getElementById('car-anonymous');
const carBrandSelect = document.getElementById('car-brand');
const carBrandOtherField = document.getElementById('car-brand-other-field');
const carBrandCustom = document.getElementById('car-brand-custom');
const carModelField = document.getElementById('car-model-field');
const carModelSelect = document.getElementById('car-model');
const carModelOtherField = document.getElementById('car-model-other-field');
const carModelCustom = document.getElementById('car-model-custom');

const partPresetSelect = document.getElementById('part-preset');
const partNameInput = document.getElementById('part-name');

const confirmTitle = document.getElementById('confirm-dialog-title');
const confirmMessage = document.getElementById('confirm-dialog-message');
const confirmOk = document.getElementById('confirm-ok');
const confirmCancel = document.getElementById('confirm-cancel');

const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const toastTimer = document.getElementById('toast-timer');
const toastUndo = document.getElementById('toast-undo');

const onboardingDialog = document.getElementById('onboarding-dialog');
const onboardingSteps = [...onboardingDialog.querySelectorAll('[data-onboarding-step]')];
const onboardingProgress = document.getElementById('onboarding-progress');

const STATUS_LABELS = {
    ok: 'В норме',
    warn: 'Скоро замена',
    danger: 'Требуется замена',
};

const TOAST_DURATION = 10000;
const ONBOARDING_KEY = 'time-for-change:onboarding-seen';

const STARTER_PART_NAMES = ['Масло двигателя', 'Масляный фильтр', 'Воздушный фильтр', 'Тормозные колодки'];

function isStarterCar(car) {
    return car.govId === 'А777АА 777'
        && car.brand === 'Renault'
        && car.model === 'Logan'
        && car.name === 'Личный автомобиль'
        && car.parts.length === STARTER_PART_NAMES.length
        && car.parts.every((part, index) => part.name === STARTER_PART_NAMES[index]);
}

const storedCars = loadCars();
let cars = (storedCars ?? []).filter((car) => !isStarterCar(car));
let selectedId = cars[0]?.id ?? null;

let partPresets = [];
let carCatalog = [];

let confirmResolver = null;

let onboardingStep = 0;

let toastInterval = null;
let toastEndsAt = 0;
let toastUndoAction = null;

function getSelectedCar() {
    return cars.find((car) => car.id === selectedId) ?? null;
}

function createElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function byName(first, second) {
    return first.name.localeCompare(second.name, 'ru');
}

function saveAndRender() {
    saveCars(cars);
    render();
}

function render() {
    renderCars();
    renderParts();
}

function renderCars() {
    carList.querySelectorAll('.car-card, .empty-state').forEach((node) => node.remove());

    if (cars.length === 0) {
        carList.insertBefore(createElement('p', 'empty-state', 'Автомобили пока не добавлены.'), addCarBtn);
        return;
    }

    cars.forEach((car) => {
        const card = createElement('article', 'car-card');
        card.dataset.id = car.id;
        if (car.id === selectedId) card.classList.add('car-card--active');

        const info = createElement('div', 'car-card__info');
        const govId = createElement('span', 'car-card__gov-id', car.anonymous ? 'Анонимный' : car.govId || 'Без номера');
        if (car.anonymous) govId.classList.add('car-card__gov-id--anonymous');
        info.append(govId);
        info.append(createElement('h3', 'car-card__model', car.fullModel || 'Автомобиль'));
        if (car.name) info.append(createElement('p', 'car-card__name', car.name));

        const mileage = createElement('label', 'car-card__mileage');
        mileage.append(createElement('span', 'car-card__mileage-label', 'Текущий пробег'));

        const mileageField = createElement('div', 'car-card__mileage-field');
        const mileageInput = createElement('input', 'car-card__mileage-input');
        mileageInput.type = 'number';
        mileageInput.min = '0';
        mileageInput.value = car.mileage;
        mileageField.append(mileageInput, createElement('span', 'car-card__mileage-unit', 'км'));
        mileage.append(mileageField);

        const deleteBtn = createElement('button', 'car-card__delete', '×');
        deleteBtn.type = 'button';
        deleteBtn.title = 'Удалить автомобиль';

        card.append(info, mileage, deleteBtn);
        carList.insertBefore(card, addCarBtn);
    });
}

function renderParts() {
    partsGrid.querySelectorAll('.part-card, .empty-state').forEach((node) => node.remove());

    const car = getSelectedCar();
    partsTitle.textContent = car ? `Запчасти — ${car.fullModel || 'Автомобиль'}` : 'Запчасти';

    if (car) partsNotice.hidden = true;

    if (!car) {
        partsGrid.insertBefore(createElement('p', 'empty-state', 'Выберите или добавьте автомобиль.'), addPartBtn);
        return;
    }

    if (car.parts.length === 0) {
        partsGrid.insertBefore(createElement('p', 'empty-state', 'Для выбранного автомобиля детали не добавлены.'), addPartBtn);
        return;
    }

    car.parts.forEach((part) => {
        const status = part.getStatus(car.mileage);
        const card = createElement('article', 'part-card');
        card.dataset.id = part.id;

        const header = createElement('div', 'part-card__header');
        header.append(
            createElement('h3', 'part-card__name', part.name),
            createElement('span', `part-card__status part-card__status--${status.level}`, STATUS_LABELS[status.level]),
        );

        const progress = createElement('progress', `part-card__progress part-card__progress--${status.level}`);
        progress.max = 100;
        progress.value = status.health;

        const metrics = createElement('dl', 'part-card__metrics');
        metrics.append(
            createMetric('Остаток по пробегу', status.mileageLeft === null ? '—' : `${formatNumber(status.mileageLeft)} км`),
            createMetric('Остаток по времени', status.monthsLeft === null ? '—' : `${formatNumber(status.monthsLeft)} мес.`),
        );

        const actions = createElement('div', 'part-card__actions');
        const replaceBtn = createElement('button', 'part-card__replace', 'Отметить замену');
        replaceBtn.type = 'button';
        replaceBtn.dataset.action = 'replace';

        const deleteBtn = createElement('button', 'part-card__delete', 'Удалить');
        deleteBtn.type = 'button';
        deleteBtn.dataset.action = 'delete';

        actions.append(replaceBtn, deleteBtn);
        card.append(header, progress, metrics, actions);
        partsGrid.insertBefore(card, addPartBtn);
    });
}

function createMetric(label, value) {
    const item = createElement('div', 'part-card__metric');
    item.append(createElement('dt', '', label), createElement('dd', '', value));
    return item;
}

function buildBrandGroup(label, brands) {
    const group = document.createElement('optgroup');
    group.label = label;
    brands.forEach((brand) => group.append(new Option(brand.name, brand.id)));
    return group;
}

function populatePartPresets() {
    partPresetSelect.replaceChildren(new Option('Выберите деталь', ''));
    partPresets.forEach((preset) => {
        partPresetSelect.append(new Option(preset.name, preset.id));
    });
    partPresetSelect.append(new Option('Другое', '__other__'));
}

function populateBrands() {
    carBrandSelect.replaceChildren(new Option('Выберите марку', ''));

    const brands = [...carCatalog].sort(byName);
    const popular = brands.filter((brand) => brand.popular);
    const regular = brands.filter((brand) => !brand.popular);

    if (popular.length) {
        carBrandSelect.append(buildBrandGroup('Популярные', popular));
    }
    if (regular.length) {
        carBrandSelect.append(buildBrandGroup(popular.length ? 'Все марки' : 'Марки', regular));
    }

    carBrandSelect.append(new Option('Другое', '__other__'));
}

function populateModels(brandId) {
    const brand = carCatalog.find((item) => item.id === brandId);

    carModelSelect.replaceChildren(new Option('Выберите модель', ''));
    carModelSelect.disabled = false;

    [...(brand?.models ?? [])].sort(byName).forEach((model) => {
        carModelSelect.append(new Option(model.name, model.id));
    });

    carModelSelect.append(new Option('Другое', '__other__'));
}

function syncAnonymousField() {
    const anonymous = carAnonymous.checked;
    carGovId.disabled = anonymous;
    if (anonymous) carGovId.value = '';
    carGovIdField.classList.toggle('field--disabled', anonymous);
}

function resetCarForm() {
    carForm.reset();
    carError.hidden = true;
    carBrandOtherField.hidden = true;
    carModelOtherField.hidden = true;
    carModelField.hidden = false;
    carModelSelect.disabled = true;
    carModelSelect.replaceChildren(new Option('Сначала выберите марку', ''));
    syncAnonymousField();
}

function resetPartForm() {
    partForm.reset();
    partError.hidden = true;
    partPresetSelect.value = '';

    const car = getSelectedCar();
    partForm.elements.replacedAtMileage.value = car ? car.mileage : 0;
    partForm.elements.replacedAtDate.value = new Date().toISOString().slice(0, 10);
}

function showCarError(message) {
    carError.textContent = message;
    carError.hidden = false;
}

function showPartError(message) {
    partError.textContent = message;
    partError.hidden = false;
}

function resolveCarBrand(data) {
    if (data.brand === '__other__') return (data.brandCustom || '').trim();
    const brand = carCatalog.find((item) => item.id === data.brand);
    return brand?.name ?? '';
}

function resolveCarModel(data) {
    if (data.brand === '__other__' || data.model === '__other__') {
        return (data.modelCustom || '').trim();
    }

    const brand = carCatalog.find((item) => item.id === data.brand);
    const model = brand?.models.find((item) => item.id === data.model);
    return model?.name ?? '';
}

function finishConfirm(result) {
    if (!confirmResolver) return;

    const resolve = confirmResolver;
    confirmResolver = null;
    if (confirmDialog.open) confirmDialog.close();
    resolve(result);
}

function confirmAction({ title = 'Подтверждение', message = '', confirmLabel = 'Подтвердить' } = {}) {
    if (confirmResolver) finishConfirm(false);

    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOk.textContent = confirmLabel;
    confirmDialog.showModal();

    return new Promise((resolve) => {
        confirmResolver = resolve;
    });
}

function showOnboardingStep(index) {
    onboardingStep = Math.max(0, Math.min(onboardingSteps.length - 1, index));
    onboardingSteps.forEach((step, stepIndex) => {
        step.hidden = stepIndex !== onboardingStep;
    });
    onboardingProgress.textContent = `Шаг ${onboardingStep + 1} из ${onboardingSteps.length}`;
    onboardingSteps[onboardingStep].querySelector('button')?.focus();
}

function openOnboarding() {
    onboardingDialog.showModal();
    showOnboardingStep(0);
}

function renderToastTimer() {
    const secondsLeft = Math.max(0, Math.ceil((toastEndsAt - Date.now()) / 1000));
    toastTimer.textContent = `${secondsLeft} с`;
}

function stopToast() {
    if (toastInterval !== null) {
        clearInterval(toastInterval);
        toastInterval = null;
    }
    toastUndoAction = null;
}

function hideToast() {
    stopToast();
    toast.hidden = true;
    toast.classList.remove('toast--visible');
}

function showUndoToast(message, onUndo) {
    stopToast();
    toastUndoAction = onUndo;
    toastMessage.textContent = message;
    toast.hidden = false;
    toastEndsAt = Date.now() + TOAST_DURATION;
    renderToastTimer();

    toast.classList.remove('toast--visible');
    void toast.offsetWidth;
    toast.classList.add('toast--visible');

    toastInterval = window.setInterval(() => {
        renderToastTimer();
        if (Date.now() >= toastEndsAt) hideToast();
    }, 200);
}

toastUndo.addEventListener('click', () => {
    const action = toastUndoAction;
    hideToast();
    action?.();
});

confirmOk.addEventListener('click', () => finishConfirm(true));
confirmCancel.addEventListener('click', () => finishConfirm(false));

confirmDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    finishConfirm(false);
});

confirmDialog.addEventListener('click', (event) => {
    if (event.target === confirmDialog) finishConfirm(false);
});

onboardingDialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-onboarding-next]')) {
        showOnboardingStep(onboardingStep + 1);
        return;
    }

    if (event.target.closest('[data-onboarding-prev]')) {
        showOnboardingStep(onboardingStep - 1);
        return;
    }

    if (event.target.closest('[data-onboarding-finish]')) {
        onboardingDialog.close();
    }
});

onboardingDialog.addEventListener('close', () => {
    localStorage.setItem(ONBOARDING_KEY, '1');
});

carAnonymous.addEventListener('change', syncAnonymousField);

carBrandSelect.addEventListener('change', () => {
    carError.hidden = true;

    const brandId = carBrandSelect.value;
    const isCustomBrand = brandId === '__other__';

    carBrandOtherField.hidden = !isCustomBrand;
    carModelOtherField.hidden = true;

    if (isCustomBrand) {
        carModelField.hidden = true;
        carModelSelect.disabled = true;
        carModelSelect.replaceChildren(new Option('Сначала выберите марку', ''));
        carModelOtherField.hidden = false;
        carBrandCustom.focus();
        return;
    }

    carModelField.hidden = false;

    if (!brandId) {
        carModelSelect.disabled = true;
        carModelSelect.replaceChildren(new Option('Сначала выберите марку', ''));
        return;
    }

    populateModels(brandId);
});

carModelSelect.addEventListener('change', () => {
    carError.hidden = true;

    const isCustomModel = carModelSelect.value === '__other__';
    carModelOtherField.hidden = !isCustomModel;
    if (isCustomModel) carModelCustom.focus();
});

partPresetSelect.addEventListener('change', () => {
    partError.hidden = true;

    const value = partPresetSelect.value;
    if (value === '__other__') {
        partNameInput.value = '';
        partForm.elements.mileageLimit.value = 0;
        partForm.elements.timeLimit.value = 0;
        partNameInput.focus();
        return;
    }

    const preset = partPresets.find((item) => item.id === value);
    if (!preset) return;

    partNameInput.value = preset.name;
    partForm.elements.mileageLimit.value = preset.mileageLimit;
    partForm.elements.timeLimit.value = preset.timeLimit;
});

carList.addEventListener('click', async (event) => {
    const card = event.target.closest('.car-card');
    if (!card) return;

    if (event.target.closest('.car-card__delete')) {
        const car = cars.find((item) => item.id === card.dataset.id);
        if (!car) return;

        const confirmed = await confirmAction({
            title: 'Удалить автомобиль?',
            message: `Автомобиль «${car.fullModel || 'Автомобиль'}» и все его запчасти будут удалены.`,
            confirmLabel: 'Удалить',
        });
        if (!confirmed) return;

        cars = cars.filter((item) => item.id !== car.id);
        if (selectedId === car.id) selectedId = cars[0]?.id ?? null;
        saveAndRender();
        return;
    }

    if (event.target.closest('.car-card__mileage-input')) return;
    selectedId = card.dataset.id;
    render();
});

carList.addEventListener('change', (event) => {
    if (!event.target.classList.contains('car-card__mileage-input')) return;
    const card = event.target.closest('.car-card');
    const car = cars.find((item) => item.id === card.dataset.id);
    if (!car) return;
    car.updateMileage(event.target.value);
    event.target.value = car.mileage;
    saveAndRender();
});

partsGrid.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const card = event.target.closest('.part-card');
    const car = getSelectedCar();
    const part = car?.parts.find((item) => item.id === card?.dataset.id);
    if (!part) return;

    if (button.dataset.action === 'replace') {
        const previous = {
            mileage: part.replacedAtMileage,
            date: part.replacedAtDate,
        };
        const carId = car.id;
        const partId = part.id;

        part.replace(car.mileage);
        saveAndRender();

        showUndoToast(`Замена «${part.name}» отмечена`, () => {
            const targetCar = cars.find((item) => item.id === carId);
            const targetPart = targetCar?.parts.find((item) => item.id === partId);
            if (!targetPart) return;

            targetPart.replacedAtMileage = previous.mileage;
            targetPart.replacedAtDate = previous.date;
            saveAndRender();
        });
        return;
    }

    if (button.dataset.action === 'delete') {
        const confirmed = await confirmAction({
            title: 'Удалить деталь?',
            message: `Деталь «${part.name}» будет удалена из списка.`,
            confirmLabel: 'Удалить',
        });
        if (!confirmed) return;

        car.removePart(part.id);
        saveAndRender();
    }
});

document.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => button.closest('dialog').close());
});

[carDialog, partDialog].forEach((dialog) => {
    let mouseDownOnBackdrop = false;

    dialog.addEventListener('mousedown', (event) => {
        mouseDownOnBackdrop = event.target === dialog;
    });

    dialog.addEventListener('click', (event) => {
        if (mouseDownOnBackdrop && event.target === dialog) dialog.close();
    });

    dialog.addEventListener('close', () => {
        if (dialog === carDialog) {
            resetCarForm();
        } else {
            resetPartForm();
        }
    });
});

addCarBtn.addEventListener('click', () => {
    resetCarForm();
    carDialog.showModal();
});

addPartBtn.addEventListener('click', () => {
    const car = getSelectedCar();
    if (!car) {
        partsNotice.hidden = false;
        return;
    }
    partsNotice.hidden = true;
    resetPartForm();
    partDialog.showModal();
});

carForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(carForm));
    const brand = resolveCarBrand(data);
    const model = resolveCarModel(data);

    if (!brand) {
        showCarError('Выберите или укажите марку автомобиля.');
        return;
    }

    if (!model) {
        showCarError('Выберите или укажите модель автомобиля.');
        return;
    }

    const car = new Car({
        govId: data.anonymous ? '' : (data.govId || '').trim(),
        anonymous: Boolean(data.anonymous),
        brand,
        model,
        name: (data.name || '').trim(),
        mileage: data.mileage,
    });

    cars.push(car);
    selectedId = car.id;
    saveAndRender();
    carDialog.close();
});

partForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const car = getSelectedCar();
    if (!car) {
        showPartError('Сначала добавьте автомобиль.');
        return;
    }

    const data = Object.fromEntries(new FormData(partForm));
    const name = (data.name || '').trim();

    if (!name) {
        showPartError('Укажите название детали.');
        return;
    }

    if (!Number(data.mileageLimit) && !Number(data.timeLimit)) {
        showPartError('Укажите интервал по пробегу или по времени.');
        return;
    }

    car.addPart(new Part({
        name,
        mileageLimit: data.mileageLimit,
        timeLimit: data.timeLimit,
        replacedAtMileage: data.replacedAtMileage,
        replacedAtDate: data.replacedAtDate,
    }));
    saveAndRender();
    partDialog.close();
});

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === 'dark';
    themeToggle.querySelector('.theme-toggle__icon').textContent = isDark ? '☀' : '☾';
    themeToggle.title = isDark ? 'Светлая тема' : 'Темная тема';
    themeToggle.setAttribute('aria-label', themeToggle.title);
}

themeToggle.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', nextTheme);
    applyTheme(nextTheme);
});

async function loadRemoteData() {
    const [presets, catalog] = await Promise.all([loadPartPresets(), loadCarCatalog()]);
    partPresets = Array.isArray(presets) ? presets : [];
    carCatalog = Array.isArray(catalog) ? catalog : [];
    populatePartPresets();
    populateBrands();
}

function init() {
    const storedTheme = localStorage.getItem('theme');
    const preferredTheme = storedTheme === 'dark' || storedTheme === 'light'
        ? storedTheme
        : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyTheme(preferredTheme);
    if (!storedCars || cars.length !== storedCars.length) saveCars(cars);
    populatePartPresets();
    populateBrands();
    render();

    if (!localStorage.getItem(ONBOARDING_KEY)) openOnboarding();

    loadRemoteData();
}

init();
