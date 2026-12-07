import type { Boton } from '../motor/entrada';
export type Control = { pulsado(b: Boton): boolean; presionado(b: Boton): boolean; ejeX(): number; ejeY(): number };
