/**
 * Gerenciador de Vibração Haptica para Gamepad (vibrationActuator) e Mobile (navigator.vibrate).
 */
export class HapticsManager {
  public enabled = true;

  public trigger(intensity: 'light' | 'medium' | 'heavy'): void {
    if (!this.enabled) return;

    const ms = intensity === 'heavy' ? 85 : intensity === 'medium' ? 45 : 22;
    const weakMag = intensity === 'heavy' ? 0.9 : intensity === 'medium' ? 0.55 : 0.25;
    const strongMag = intensity === 'heavy' ? 0.85 : intensity === 'medium' ? 0.45 : 0.15;

    // Mobile Vibration API
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignora em navegadores que bloqueiam vibrate
      }
    }

    // Gamepad Rumble API
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const gp = navigator.getGamepads()?.[0];
      const actuator = gp?.vibrationActuator as
        | { playEffect?: (type: string, params: Record<string, number>) => Promise<unknown> }
        | undefined;
      if (actuator && typeof actuator.playEffect === 'function') {
        void actuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: ms,
          weakMagnitude: weakMag,
          strongMagnitude: strongMag,
        });
      }
    }
  }
}
