import React from 'react';
import './Card.css';

const Card = ({ spell, onRemove, condensed = false, t }) => {
    if (!spell) return null;

    // Helper to format level
    const getLevelStr = (level) => {
        if (level === 0 || level === "Cantrip" || level === "Truco") return t ? t.cantrip : 'Cantrip';
        return `${level} ${t ? t.level : 'Level'}`; // "1 Level" is a bit weird but OK for now in Spanish "1 Nivel"
    };

    // Safe accessor for description (can be string or array)
    const renderDescription = () => {
        if (!spell.desc) return null;
        if (Array.isArray(spell.desc)) {
            return spell.desc.map((paragraph, idx) => <p key={idx}>{paragraph}</p>);
        }
        // Newline split if string
        return spell.desc.split('\n').map((p, i) => <p key={i}>{p}</p>);
    };

    return (
        <div className={`spell-card ${condensed ? 'condensed' : ''}`}>
            <div className="card-header">
                <h3>{spell.name}</h3>
                <span className="spell-level">{getLevelStr(spell.level)}</span>
            </div>

            <div className="card-meta">
                <div className="meta-item">
                    <strong>{t ? t.time : 'Time'}:</strong> {spell.casting_time}
                </div>
                <div className="meta-item">
                    <strong>{t ? t.range : 'Range'}:</strong> {spell.range}
                </div>
                <div className="meta-item">
                    <strong>{t ? t.components : 'Components'}:</strong> {Array.isArray(spell.components) ? spell.components.join(', ') : spell.components}
                </div>
                <div className="meta-item">
                    <strong>{t ? t.duration : 'Duration'}:</strong> {spell.duration}
                </div>
            </div>

            <div className="card-body">
                {renderDescription()}

                {spell.higher_level && spell.higher_level.length > 0 && (
                    <div className="higher-level">
                        <strong>{t ? t.higherLevels : 'At Higher Levels'}:</strong>
                        {Array.isArray(spell.higher_level) ? spell.higher_level.map((p, idx) => <p key={idx}>{p}</p>) : <p>{spell.higher_level}</p>}
                    </div>
                )}
            </div>

            <div className="card-footer">
                <span className="school-tag">{spell.school?.name || spell.school}</span>
                {onRemove && (
                    <button className="remove-btn" onClick={() => onRemove(spell.index || spell.name)}>
                        {t ? t.remove : 'Remove'}
                    </button>
                )}
            </div>
        </div>
    );
};

export default Card;
