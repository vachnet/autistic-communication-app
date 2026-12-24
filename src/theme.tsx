import { createContext, useContext } from 'react';
import { PALETTES, shapeFor, type Palette, type Shape } from './design';

export const ThemeContext = createContext<Palette>(PALETTES.sage);
export const ShapeContext = createContext<Shape>(shapeFor('calm', 'android'));
/** False when the parent or the device's reduced-motion setting turns motion off. */
export const MotionContext = createContext(false);
export const useTheme = () => useContext(ThemeContext);
export const useShape = () => useContext(ShapeContext);
