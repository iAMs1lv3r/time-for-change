import Car from './car.js';

const STORAGE_KEY = 'time-for-change:cars';

export function loadCars() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;

    try {
        const data = JSON.parse(saved);
        return Array.isArray(data) ? data.map((item) => new Car(item)) : null;
    } catch (error) {
        console.warn('Не удалось прочитать сохранённые автомобили', error);
        return null;
    }
}

export function saveCars(cars) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cars));
    } catch (error) {
        console.warn('Не удалось сохранить автомобили', error);
    }
}
