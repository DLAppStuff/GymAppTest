// Chart.js tooltip styling for the dark fantasy theme (canvas charts can't be
// styled with CSS). Returns nothing extra in light mode.
export const fxTooltip = (isDarkMode) =>
  isDarkMode
    ? {
        backgroundColor: 'rgba(26, 20, 30, 0.96)',
        borderColor: '#c99a45',
        borderWidth: 1,
        titleColor: '#ffe3a3',
        titleFont: { family: 'Cinzel, serif', weight: '700' },
        bodyColor: '#ece4d0',
        padding: 10,
        cornerRadius: 10,
      }
    : {};
