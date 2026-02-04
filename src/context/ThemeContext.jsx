import React, { createContext, useState, useContext, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    const [printTheme, setPrintTheme] = useState(() => {
        return localStorage.getItem('print_theme') || 'theatrical';
    });

    useEffect(() => {
        localStorage.setItem('print_theme', printTheme);
        // Apply class to body for global print styling
        document.body.classList.remove('print-theatrical', 'print-eco');
        document.body.classList.add(`print-${printTheme}`);
    }, [printTheme]);

    return (
        <ThemeContext.Provider value={{ printTheme, setPrintTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
