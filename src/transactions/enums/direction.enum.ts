/**
 * Transaction type enumeration
 */

export enum DirectionType {
  POSITIVE = 1,
  NEGATIVE = -1,
}

export const DIRECTION_TYPE_VALUES = Object.values(DirectionType).filter(
  (value): value is number => typeof value === 'number',
);
