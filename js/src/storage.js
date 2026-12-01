import Car from './car.js';

const STORAGE_KEY = 'time-for-change:cars';

export function loadCars() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    return JSON.parse(saved).map((data) => new Car(data));
}

export function saveCars(cars) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cars));
}
