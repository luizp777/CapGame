import { describe, expect, it } from 'vitest';
import {
  computeDpadDirection,
  computeJoystickDirection,
} from '../src/ui/TouchMath';

describe('TouchMath: Joystick Flutuante & D-Pad 8 Direções', () => {
  it('respeita deadzone circular no joystick flutuante', () => {
    const res = computeJoystickDirection(5, 5, 44, 0.22);
    expect(res.moveX).toBe(0);
    expect(res.moveZ).toBe(0);
    expect(res.knobX).toBeCloseTo(5, 3);
    expect(res.knobY).toBeCloseTo(5, 3);
  });

  it('limita o knob ao maxRadius quando o dedo ultrapassa a borda', () => {
    const res = computeJoystickDirection(100, 0, 44, 0.22);
    expect(res.knobX).toBeCloseTo(44, 3);
    expect(res.knobY).toBeCloseTo(0, 3);
    expect(res.moveX).toBe(1);
    expect(res.moveZ).toBe(0);
  });

  it('quantiza 4 direções cardeais e 4 diagonais corretamente no joystick', () => {
    expect(computeJoystickDirection(-35, 0, 44)).toMatchObject({ moveX: -1, moveZ: 0 });
    expect(computeJoystickDirection(0, -35, 44)).toMatchObject({ moveX: 0, moveZ: -1 });
    expect(computeJoystickDirection(0, 35, 44)).toMatchObject({ moveX: 0, moveZ: 1 });
    expect(computeJoystickDirection(30, 30, 44)).toMatchObject({ moveX: 1, moveZ: 1 });
    expect(computeJoystickDirection(-30, -30, 44)).toMatchObject({ moveX: -1, moveZ: -1 });
    expect(computeJoystickDirection(30, -30, 44)).toMatchObject({ moveX: 1, moveZ: -1 });
    expect(computeJoystickDirection(-30, 30, 44)).toMatchObject({ moveX: -1, moveZ: 1 });
  });

  it('calcula direções e deadzone no D-Pad deslizável', () => {
    expect(computeDpadDirection(0.1, -0.1)).toEqual({ moveX: 0, moveZ: 0 });
    expect(computeDpadDirection(0.8, 0.05)).toEqual({ moveX: 1, moveZ: 0 });
    expect(computeDpadDirection(-0.7, 0.7)).toEqual({ moveX: -1, moveZ: 1 });
    expect(computeDpadDirection(0, -0.9)).toEqual({ moveX: 0, moveZ: -1 });
  });
});
