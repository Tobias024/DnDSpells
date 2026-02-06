import { SPANISH_SUBSET } from '../constants/spanishSubset';
import fullSpanishSpells from '../constants/spells_es_full.json';
import fullEnglishSpells from '../constants/spells_en_full.json';

// School Translation Map
const SCHOOL_MAP = {
    "Abjuración": "Abjuration",
    "Conjuración": "Conjuration",
    "Adivinación": "Divination",
    "Encantamiento": "Enchantment",
    "Evocación": "Evocation",
    "Ilusión": "Illusion",
    "Nigromancia": "Necromancy",
    "Transmutación": "Transmutation"
};

const normalizeTime = (t) => {
    if (!t) return "";
    const lower = t.toLowerCase();
    if (lower.includes("acción") || lower.includes("action")) return "action";
    if (lower.includes("minuto") || lower.includes("minute")) return "minute";
    if (lower.includes("hora") || lower.includes("hour")) return "hour";
    if (lower.includes("reacción") || lower.includes("reaction")) return "reaction";
    if (lower.includes("bonus") || lower.includes("bonificón")) return "bonus";
    return "other";
};

const createSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const findSpanishMatch = (enSpell, esList) => {
    // 1. Try Manual Subset (High Confidence)
    const subsetMatch = SPANISH_SUBSET.find(s => s.name_en === enSpell.name);
    if (subsetMatch) return subsetMatch;

    // 2. Heuristic Match from Full Database
    const candidates = esList.filter(es => {
        // Tie breaker: Level must match
        // Note: es.nivel is integer, enSpell.level might be string "cantrip" or "1"
        const enLevel = (enSpell.level === "cantrip" || enSpell.level === 0) ? 0 : parseInt(enSpell.level);
        if (es.nivel !== enLevel) return false;

        // Tie breaker: School
        // enSpell.school might be string (Local JSON) or object (Old API)
        // ensure we compare apple to apple. Local JSON has string school.
        const enSchoolName = typeof enSpell.school === 'string' ? enSpell.school.toLowerCase() : enSpell.school.name.toLowerCase();

        const esSchoolEn = SCHOOL_MAP[es.escuela];
        return esSchoolEn && esSchoolEn.toLowerCase() === enSchoolName;
    });

    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];

    // 3. Keywords/Name Match
    const keywords = [
        ["Acid", "Ácido"], ["Cold", "Frío"], ["Fire", "Fuego"], ["Light", "Luz"],
        ["Magic", "Mágic"], ["Protection", "Protec"], ["Detect", "Detect"],
        ["Dispel", "Disip"], ["Dominate", "Domin"], ["Hold", "Retener"],
        ["Invisibility", "Invisib"], ["Wall", "Muro"], ["Circle", "Círculo"],
        ["Hex", "Maleficio"], ["Armor", "Armadura"], ["Bolt", "Rayo"],
        ["Hand", "Mano"], ["Word", "Palabra"]
    ];

    for (const [enKey, esKey] of keywords) {
        if (enSpell.name.includes(enKey)) {
            const keyMatch = candidates.find(c => c.nombre.includes(esKey));
            if (keyMatch) return keyMatch;
        }
    }

    return candidates[0];
};


export const getAllSpells = async (language = 'en') => {
    // NO API CALLS. Pure local data.
    console.log("Loading spells from Local JSON...");

    return fullEnglishSpells.map(spell => {
        // Normalize properties from the English JSON structure
        // structure: { name, level, school, classes: [], casting_time, description... }
        const index = createSlug(spell.name);
        const levelInt = (spell.level === "cantrip") ? 0 : parseInt(spell.level);

        let finalName = spell.name;
        let finalData = null; // Full data bundle

        // Base English Data
        // Convert to App Schema
        const englishData = {
            index: index,
            name: spell.name,
            desc: Array.isArray(spell.description) ? spell.description : [spell.description],
            higher_level: spell.higher_levels ? [spell.higher_levels] : [],
            range: spell.range,
            components: spell.components.raw || "V, S, M",
            material: spell.components.materials_needed ? spell.components.materials_needed.join(', ') : "",
            ritual: spell.ritual,
            duration: spell.duration,
            concentration: spell.duration.toLowerCase().includes("concentration"),
            casting_time: spell.casting_time,
            level: levelInt,
            school: { name: spell.school }, // App expects object
            classes: spell.classes.map(c => ({ name: c.charAt(0).toUpperCase() + c.slice(1) })) // Capitalize
        };

        const esMatch = findSpanishMatch(spell, fullSpanishSpells);
        let searchTerms = [spell.name.toLowerCase()];

        if (esMatch) {
            const esName = esMatch.nombre || esMatch.name;
            if (esName) searchTerms.push(esName.toLowerCase());

            if (language === 'es') {
                finalName = esName;
                if (esMatch.descripcion) {
                    // Spanish Full Data
                    // IMPORTANT: descripcion may be an array with [imperial, metric] versions
                    // Take only the FIRST element to avoid duplication
                    const descArray = Array.isArray(esMatch.descripcion)
                        ? [esMatch.descripcion[0]]  // Take only first (imperial) version
                        : [esMatch.descripcion];

                    const higherLevelArray = Array.isArray(esMatch.a_niveles_superiores)
                        ? [esMatch.a_niveles_superiores[0]] // Same for higher level
                        : esMatch.a_niveles_superiores ? [esMatch.a_niveles_superiores] : [];

                    finalData = {
                        index: index,
                        name: esMatch.nombre,
                        desc: descArray,
                        higher_level: higherLevelArray,
                        range: Array.isArray(esMatch.alcance) ? esMatch.alcance[0] : esMatch.alcance,
                        components: Array.isArray(esMatch.componentes) ? esMatch.componentes.join(', ') : esMatch.componentes,
                        material: esMatch.materiales,
                        ritual: esMatch.ritual,
                        duration: esMatch.duracion,
                        concentration: esMatch.concentracion,
                        casting_time: esMatch.tiempo_de_lanzamiento,
                        level: esMatch.nivel,
                        school: { name: esMatch.escuela },
                        classes: esMatch.clases ? esMatch.clases.map(c => ({ name: c })) : []
                    };
                } else {
                    // Spanish Subset Data
                    finalData = esMatch;
                }
            }
        }

        // If language is EN, use English Data
        if (language === 'en' || !finalData) {
            finalData = englishData;
        }

        return {
            index: index,
            name: finalName,
            level: levelInt,
            school: { name: spell.school }, // Consistent API shape
            classes: spell.classes.map(c => ({ name: c })),
            searchTerms: searchTerms,
            originalData: finalData,
            url: null // Local only
        };
    });
};

export const getSpellDetails = async (identifier, language = 'en', preloadedData = null) => {
    // Everything is preloaded now!
    if (preloadedData) {
        return preloadedData;
    }
    // Fallback if somehow called without data using index?
    const all = await getAllSpells(language);
    const found = all.find(s => s.index === identifier || s.url === identifier);
    return found ? found.originalData : null;
};
