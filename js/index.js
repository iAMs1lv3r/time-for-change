import Car from './src/car.js';
import Part from './src/part.js';
import { loadCars, saveCars } from './src/storage.js';
import { formatNumber } from './src/utils.js';

const carList = document.getElementById('car-list');
const addCarBtn = document.getElementById('car-add-btn');
const partsGrid = document.getElementById('parts-grid');
const addPartBtn = document.getElementById('part-add-btn');
const partsTitle = document.getElementById('parts-title');

const carDialog = document.getElementById('car-dialog');
const partDialog = document.getElementById('part-dialog');
const carForm = document.getElementById('car-form');
const partForm = document.getElementById('part-form');
const partError = document.getElementById('part-error');
const themeToggle = document.getElementById('theme-toggle');

const STATUS_LABELS = {
    ok: 'В норме',
    warn: 'Скоро замена',
    danger: 'Требуется замена',
};

const storedCars = loadCars();
let cars = storedCars ?? createStarterCars();
let selectedId = cars[0]?.id ?? null;

function createStarterCars() {
    const monthsAgo = (months) => {
        const date = new Date();
        date.setMonth(date.getMonth() - months);
        return date.toISOString().slice(0, 10);
    };

    return [new Car({
        govId: 'А777АА 777',
        brand: 'Renault',
        model: 'Logan',
        name: 'Личный автомобиль',
        mileage: 124500,
        parts: [
            new Part({ name: 'Масло двигателя', mileageLimit: 10000, timeLimit: 12, replacedAtMileage: 122500, replacedAtDate: monthsAgo(6) }),
            new Part({ name: 'Масляный фильтр', mileageLimit: 10000, timeLimit: 12, replacedAtMileage: 122500, replacedAtDate: monthsAgo(6) }),
            new Part({ name: 'Воздушный фильтр', mileageLimit: 30000, timeLimit: 24, replacedAtMileage: 109500, replacedAtDate: monthsAgo(12) }),
            new Part({ name: 'Тормозные колодки', mileageLimit: 40000, timeLimit: 24, replacedAtMileage: 104500, replacedAtDate: monthsAgo(18) }),
        ],
    })];
}

function getSelectedCar() {
    return cars.find((car) => car.id === selectedId) ?? null;
}

function createElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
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
        info.append(createElement('span', 'car-card__gov-id', car.govId || 'Без номера'));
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

carList.addEventListener('click', (event) => {
    const card = event.target.closest('.car-card');
    if (!card) return;

    if (event.target.closest('.car-card__delete')) {
        const car = cars.find((item) => item.id === card.dataset.id);
        if (!car) return;
        if (!confirm(`Удалить автомобиль "${car.fullModel}"?`)) return;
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

partsGrid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const card = event.target.closest('.part-card');
    const car = getSelectedCar();
    const part = car?.parts.find((item) => item.id === card.dataset.id);
    if (!part) return;

    if (button.dataset.action === 'replace') {
        part.replace(car.mileage);
    }

    if (button.dataset.action === 'delete') {
        if (!confirm(`Удалить деталь "${part.name}"?`)) return;
        car.removePart(part.id);
    }

    saveAndRender();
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
        dialog.querySelector('form').reset();
        partError.hidden = true;
    });
});

addCarBtn.addEventListener('click', () => {
    carDialog.showModal();
});

addPartBtn.addEventListener('click', () => {
    const car = getSelectedCar();
    if (!car) return;
    partForm.elements.replacedAtMileage.value = car.mileage;
    partForm.elements.replacedAtDate.value = new Date().toISOString().slice(0, 10);
    partDialog.showModal();
});

carForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(carForm));
    const car = new Car(data);
    cars.push(car);
    selectedId = car.id;
    saveAndRender();
    carDialog.close();
});

partForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(partForm));

    if (!Number(data.mileageLimit) && !Number(data.timeLimit)) {
        partError.hidden = false;
        return;
    }

    getSelectedCar().addPart(new Part(data));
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

applyTheme(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');
if (!storedCars) saveCars(cars);
render();
