// lib/tokens.ts
// ============================================================
// 🎨 DESIGN TOKENS — capa semántica sobre theme.tsx
// ============================================================
// NO define colores. Los colores vienen de useColores() (theme.tsx).
// Define: spacing, radius, typography, motion, backgrounds, sombras.
// ============================================================

// ---------- ESCALA TIPOGRÁFICA PROPORCIONAL ----------
// Ratio 1.125 (major second). Base 16.
export const tipografia = (base: number = 16) => ({
    xs: base * 0.75,      // 12
    sm: base * 0.875,     // 14
    base,                 // 16
    lg: base * 1.125,     // 18
    xl: base * 1.25,      // 20
    '2xl': base * 1.5,    // 24
    '3xl': base * 1.875,  // 30
    '4xl': base * 2.25,   // 36
});

const T = tipografia(16);

// ---------- SPACING (escala 4pt) ----------
export const spacing = {
    0: 0,
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    10: 40,
    12: 48,
    16: 64,
} as const;

// ---------- RADIUS ----------
export const radius = {
    none: 0,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    full: 999,
} as const;

// ---------- TYPOGRAPHY ----------
export const typography = {
    size: {
        xs: T.xs,        // 12
        sm: T.sm,        // 14
        base: T.base,    // 16
        lg: T.lg,        // 18
        xl: T.xl,        // 20
        '2xl': T['2xl'], // 24
        '3xl': T['3xl'], // 30
        '4xl': T['4xl'], // 36
    },
    lineHeight: {
        xs: T.xs * 1.4,        // ~16.8
        sm: T.sm * 1.4,        // ~19.6
        base: T.base * 1.4,    // 22.4
        lg: T.lg * 1.4,        // ~25.2
        xl: T.xl * 1.4,        // 28
        '2xl': T['2xl'] * 1.3, // ~31.2
        '3xl': T['3xl'] * 1.2, // 36
        '4xl': T['4xl'] * 1.2, // ~43.2
    },
    weight: {
        regular: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
        black: '900' as const,
    },
} as const;

// ---------- MOTION ----------
export const motion = {
    duration: {
        instant: 100,
        fast: 150,
        base: 250,
        slow: 400,
        slower: 600,
        slowest: 800,
    },
    easing: {
        // React Native no tiene cubic-bezier nativo en Animated.timing,
        // pero estos valores sirven para documentar la intención.
        standard: 'ease-in-out',
        entrance: 'ease-out',
        exit: 'ease-in',
    },
} as const;

// ---------- BACKGROUNDS / GRADIENTES ----------
// Solo los que NO dependen del tema (los del tema salen de useColores()).
// El fondo "cálido con manchas" de auth es fijo (no cambia con dark mode).
export const backgrounds = {
    auth: {
        gradient: ['#FFF9EF', '#FFF2E5'] as const,
        manchaAmarilla: { color: '#F5C518', opacity: 0.13 },
        manchaCoral: { color: '#E53935', opacity: 0.08 },
        manchaAmarillaSize: 250,
        manchaCoralSize: 210,
    },
    // Gradientes que sí dependen del tema se arman en el componente con useColores()
} as const;

// ---------- SOMBRAS (independientes del tema) ----------
export const shadows = {
    none: {},
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 3,
    },
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
        elevation: 6,
    },
    xl: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.16,
        shadowRadius: 20,
        elevation: 10,
    },
} as const;

// ---------- ACCESIBILIDAD ----------
export const hitSlop = {
    sm: { top: 8, bottom: 8, left: 8, right: 8 },
    md: { top: 12, bottom: 12, left: 12, right: 12 },
    lg: { top: 16, bottom: 16, left: 16, right: 16 },
} as const;

// ---------- EXPORT AGRUPADO ----------
export const tokens = {
    spacing,
    radius,
    typography,
    motion,
    backgrounds,
    shadows,
    hitSlop,
} as const;

export type Tokens = typeof tokens;