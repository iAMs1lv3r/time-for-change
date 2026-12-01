export function createId() {
    return String(Date.now() + Math.random());
}

export function formatNumber(value) {
    return Math.round(value).toLocaleString('ru-RU');
}
