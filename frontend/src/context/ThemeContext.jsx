// Import React and hooks for managing theme context states, effects, and creations
import React, { createContext, useContext, useEffect, useState } from 'react';

// Create a ThemeContext namespace to share theme data across different elements
const ThemeContext = createContext();

// Create and export a ThemeProvider wrapper component
export const ThemeProvider = ({ children }) => {
  // Start first-time visitors in the calmer light palette and retain their newer saved preference.
  const [theme, setTheme] = useState(localStorage.getItem('acina_theme_v2') || 'light');

  // Trigger side-effect class additions/removals on the html document element when the theme changes
  useEffect(() => {
    // Reference root html element
    const root = window.document.documentElement;
    // Add or remove Tailwind's 'dark' mode class from the root layout
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    // Save the refreshed theme preference separately from the previous dark-default setting.
    localStorage.setItem('acina_theme_v2', theme);
  }, [theme]); // Re-run effect when state variable 'theme' updates

  // Toggles between 'dark' and 'light' mode strings
  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Render context provider wrapper carrying the theme state and toggle function down to child routes
  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Custom hook helper to directly import and consume ThemeContext in components.
// The colocated hook is intentionally exported with the provider in this small shared module.
// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);
