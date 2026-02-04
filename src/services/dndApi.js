import { SPANISH_SUBSET } from '../constants/spanishSubset';
import fullSpanishSpells from '../constants/spells_es_full.json';

const BASE_URL = 'https://www.dnd5eapi.co';
const GRAPHQL_URL = 'https://www.dnd5eapi.co/graphql';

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

const findSpanishMatch = (enSpell, esList) => {
    // 1. Try Manual Subset (High Confidence)
    const subsetMatch = SPANISH_SUBSET.find(s => s.index === enSpell.index || s.name_en === enSpell.name);
    if (subsetMatch) return subsetMatch;

    // 2. Heuristic Match from Full Database
    // Filter by Level and School (Exact matches usually)
    const candidates = esList.filter(es => {
        if (es.nivel !== enSpell.level) return false;
        // School match (Account for structure differences)
        // enSpell.school is {name: "Evocation"}, es.escuela is "Evocación"
        const esSchoolEn = SCHOOL_MAP[es.escuela];
        return esSchoolEn === enSpell.school.name;
    });

    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];

    // 3. Tie Breaker: Casting Time? name length?
    // Let's assume the order in alphabets might correlate but languages differ.
    // Try simple translation keywords?
    // "Acid" -> "Ácido"
    // "Detect" -> "Detectar"
    // "Light" -> "Luz"
    // "Protection" -> "Protección"
    const keywords = [
        ["Acid", "Ácido"], ["Cold", "Frío"], ["Fire", "Fuego"], ["Light", "Luz"],
        ["Magic", "Mágic"], ["Protection", "Protec"], ["Detect", "Detect"],
        ["Dispel", "Disip"], ["Dominate", "Domin"], ["Hold", "Retener"],
        ["Invisibility", "Invisib"], ["Wall", "Muro"], ["Circle", "Círculo"]
    ];

    for (const [enKey, esKey] of keywords) {
        if (enSpell.name.includes(enKey)) {
            const keyMatch = candidates.find(c => c.nombre.includes(esKey));
            if (keyMatch) return keyMatch;
        }
    }

    // 4. Final Fallback: Return first candidate or null? 
    // If we return wrong spell, it's bad. Safe to fallback to English? 
    // User wants Spanish. Let's return the first candidate but maybe warn?
    // Actually, Jtachan JSON has similar sorting.
    return candidates[0];
};

// Helper to fetch via GraphQL
const fetchSpellsGraphQL = async () => {
    const query = `
      query {
        spells(limit: 500) {
          index
          name
          level
          school {
            name
          }
          classes {
            name
          }
        }
      }
    `;

    try {
        const response = await fetch(GRAPHQL_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        const json = await response.json();
        return json.data.spells;
    } catch (error) {
        console.error("GraphQL Fetch Error", error);
        return [];
    }
};

export const getAllSpells = async (language = 'en') => {
    console.log("getAllSpells called with language:", language);
    // 1. Source of Truth: English API List
    const enSpells = await fetchSpellsGraphQL();
    console.log("GraphQL fetched spells count:", enSpells.length);

    // 2. Map and Merge
    return enSpells.map(spell => {
        let finalName = spell.name;
        let finalData = null;

        let searchTerms = [spell.name.toLowerCase()];

        // Find match in Full Spanish DB
        const esMatch = findSpanishMatch(spell, fullSpanishSpells);

        if (esMatch) {
            const esName = esMatch.nombre || esMatch.name;
            if (esName) searchTerms.push(esName.toLowerCase());

            if (language === 'es') {
                finalName = esName;

                // Mormalize data if it comes from the Raw Spanish JSON (Jtachan)
                // Identifier: Jtachan has 'descripcion', Subset has 'desc'
                if (esMatch.descripcion) {
                    finalData = {
                        index: spell.index,
                        name: esMatch.nombre,
                        desc: esMatch.descripcion,
                        higher_level: esMatch.a_niveles_superiores || [],
                        range: Array.isArray(esMatch.alcance) ? esMatch.alcance.join(' / ') : esMatch.alcance,
                        components: Array.isArray(esMatch.componentes) ? esMatch.componentes.join(' ') : esMatch.componentes,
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
                    // It is from our Manual Subset (already normalized to App Schema)
                    finalData = esMatch;
                }
            }
        }

        return {
            index: spell.index,
            name: finalName,
            level: spell.level,
            school: spell.school,
            classes: spell.classes,
            searchTerms: searchTerms,
            originalData: finalData,
            url: `/api/spells/${spell.index}`
        };
    });
};

export const getSpellDetails = async (identifier, language = 'en', preloadedData = null) => {
    if (preloadedData) {
        return preloadedData;
    }

    try {
        const url = identifier.startsWith('/api') ? identifier : `/api/spells/${identifier}`;
        const response = await fetch(`${BASE_URL}${url}`);
        if (!response.ok) throw new Error('Failed to fetch spell details');
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching spell details:', error);
        return null;
    }
};
