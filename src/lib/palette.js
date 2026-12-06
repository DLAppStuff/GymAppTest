// Colours that always mean the same thing, in every chart, tile and card
// (the same system as MoneyGenius, with GymGenius' own kinds of training):
//   ember  = strength training (gym sets, weight, volume)
//   blue   = running (runs, km, pace)
//   violet = other activities (padel, HIIT, ...)
//   gold   = records (PRs, bests, the newest point)
//   green  = improvement / positive change
//   red    = decline / lagging
export const SEMANTIC = {
  strength: '#f97316',
  strengthSoft: 'rgba(249,115,22,0.22)',
  run: '#38bdf8',
  runSoft: 'rgba(56,189,248,0.22)',
  activity: '#a78bfa',
  activitySoft: 'rgba(167,139,250,0.22)',
  record: '#f4c35a',
  recordSoft: 'rgba(244,195,90,0.22)',
  growth: '#34c77b',
  loss: '#ef5a6f',
  neutral: '#94a3b8',
};

export const signColor = (n) => (!n ? SEMANTIC.neutral : n > 0 ? SEMANTIC.growth : SEMANTIC.loss);

// Axis/grid/tooltip styling shared by the Recharts charts.
export function chartChrome(isDarkMode) {
  return {
    grid: isDarkMode ? 'rgba(244,195,90,0.10)' : '#e4e4e7',
    axis: isDarkMode ? '#b3a99c' : '#52525b',
    tooltipBg: isDarkMode ? '#1c1726' : '#ffffff',
    tooltipBorder: isDarkMode ? 'rgba(201,154,69,0.45)' : '#e4e4e7',
    text: isDarkMode ? '#ece4d0' : '#18181b',
    muted: isDarkMode ? '#b3a99c' : '#71717a',
  };
}
