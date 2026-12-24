import { createContext, useContext } from 'react';
import { CARD_SIZES, PALETTES, shapeFor, type CardShape, type Palette, type Shape } from './design';

export const ThemeContext = createContext<Palette>(PALETTES.sage);
export const ShapeContext = createContext<Shape>(shapeFor('calm', 'android'));
export const CardContext = createContext<CardShape>(CARD_SIZES.medium.card);
/** False shows cards as pictures only. Screen readers still get the word. */
export const LabelContext = createContext(true);
export const TextScaleContext = createContext(1);
/** False when the parent or the device's reduced-motion setting turns motion off. */
export const MotionContext = createContext(false);
export const useTheme = () => useContext(ThemeContext);
export const useShape = () => useContext(ShapeContext);
