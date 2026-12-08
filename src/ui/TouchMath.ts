export interface JoystickResult {
  moveX: number;
  moveZ: number;
  knobX: number;
  knobY: number;
}

export interface DirectionResult {
  moveX: number;
  moveZ: number;
}

function snapVectorToEightWay(x: number, y: number): DirectionResult {
  const angle = Math.atan2(y, x);
  const sector = Math.round(angle / (Math.PI / 4));
  const snappedAngle = sector * (Math.PI / 4);
  const cos = Math.cos(snappedAngle);
  const sin = Math.sin(snappedAngle);

  return {
    moveX: Math.abs(cos) > 0.35 ? Math.sign(cos) : 0,
    moveZ: Math.abs(sin) > 0.35 ? Math.sign(sin) : 0,
  };
}

/**
 * Calcula a direção quantizada em 8 setores (45°) e a posição limitada do knob
 * para o joystick virtual com deadzone circular suave.
 */
export function computeJoystickDirection(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzoneRatio = 0.22
): JoystickResult {
  const dist = Math.hypot(dx, dy);
  if (dist === 0 || maxRadius <= 0) {
    return { moveX: 0, moveZ: 0, knobX: 0, knobY: 0 };
  }

  const clampedDist = Math.min(maxRadius, dist);
  const angle = Math.atan2(dy, dx);
  const knobX = Math.cos(angle) * clampedDist;
  const knobY = Math.sin(angle) * clampedDist;

  if (dist < maxRadius * deadzoneRatio) {
    return { moveX: 0, moveZ: 0, knobX, knobY };
  }

  return { ...snapVectorToEightWay(dx, dy), knobX, knobY };
}

/**
 * Calcula a direção em 8 eixos para um D-Pad contínuo/deslizável a partir de
 * coordenadas normalizadas (-1..1) relativas ao centro do D-Pad.
 */
export function computeDpadDirection(
  normX: number,
  normY: number,
  deadzone = 0.22
): DirectionResult {
  if (Math.hypot(normX, normY) < deadzone) {
    return { moveX: 0, moveZ: 0 };
  }

  return snapVectorToEightWay(normX, normY);
}
