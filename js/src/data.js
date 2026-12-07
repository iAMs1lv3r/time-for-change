const jsonCache = new Map();

function loadJson(path) {
    if (!jsonCache.has(path)) {
        jsonCache.set(
            path,
            fetch(path)
                .then((response) => {
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    return response.json();
                })
                .catch((error) => {
                    console.warn(`Не удалось загрузить ${path}`, error);
                    return [];
                }),
        );
    }

    return jsonCache.get(path);
}

export function loadPartPresets() {
    return loadJson('./json/parts.json');
}

export function loadCarCatalog() {
    return loadJson('./json/cars.json');
}
