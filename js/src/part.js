import { createId } from './utils.js';

const MONTH_IN_MS = 30 * 24 * 60 * 60 * 1000;

function toNonNegativeNumber(value) {
    return Math.max(0, Number(value) || 0);
}

export default class Part {
    constructor({ id, name, mileageLimit, timeLimit, replacedAtMileage, replacedAtDate } = {}) {
        this.id = id ?? createId();
        this.name = name ?? 'Новая деталь';
        this.mileageLimit = toNonNegativeNumber(mileageLimit);
        this.timeLimit = toNonNegativeNumber(timeLimit);
        this.replacedAtMileage = toNonNegativeNumber(replacedAtMileage);
        this.replacedAtDate = replacedAtDate || new Date().toISOString().slice(0, 10);
    }

    getStatus(carMileage) {
        const usedKm = Math.max(0, toNonNegativeNumber(carMileage) - this.replacedAtMileage);
        const replacedAt = new Date(this.replacedAtDate).getTime();
        const usedMonths = Number.isNaN(replacedAt)
            ? 0
            : Math.max(0, (Date.now() - replacedAt) / MONTH_IN_MS);

        let mileageLeft = null;
        let monthsLeft = null;
        let health = 100;

        if (this.mileageLimit > 0) {
            mileageLeft = Math.max(0, this.mileageLimit - usedKm);
            health = Math.min(health, (mileageLeft / this.mileageLimit) * 100);
        }

        if (this.timeLimit > 0) {
            monthsLeft = Math.max(0, this.timeLimit - usedMonths);
            health = Math.min(health, (monthsLeft / this.timeLimit) * 100);
        }

        health = Math.round(Math.max(0, Math.min(100, health)));
        const level = health >= 50 ? 'ok' : health >= 20 ? 'warn' : 'danger';

        return { health, level, mileageLeft, monthsLeft };
    }

    replace(carMileage) {
        this.replacedAtMileage = toNonNegativeNumber(carMileage);
        this.replacedAtDate = new Date().toISOString().slice(0, 10);
    }
}
