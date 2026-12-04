import { describe, expect, it, vi } from 'vitest';
import { INPUT_BUFFER_WINDOW_MS, InputManager, type MoveInput2D } from '../engine/InputManager';

describe('InputManager (WASD Normalization & 150ms Input Buffer)', () => {
  it('normalizes diagonal WASD movement into reusable vector without allocation', () => {
    let clock = 1000;
    const input = new InputManager({ now: () => clock });
    const move: MoveInput2D = { x: 0, z: 0 };

    input.setKeyState('KeyW', true);
    input.setKeyState('KeyD', true);

    const result = input.getMoveInput(move);
    expect(result).toBe(move); // Same object reference (zero allocation)
    expect(Math.hypot(move.x, move.z)).toBeCloseTo(1, 5);
    expect(move.x).toBeCloseTo(Math.SQRT1_2, 5);
    expect(move.z).toBeCloseTo(Math.SQRT1_2, 5);

    // Cancelling opposite keys produces zero vector
    input.setKeyState('KeyA', true);
    input.getMoveInput(move);
    expect(move.x).toBe(0);
    expect(move.z).toBe(1);

    clock += 10;
    input.dispose();
  });

  it('buffers actions within 150ms window and expires stale inputs', () => {
    let clock = 500;
    const onBuffered = vi.fn();
    const input = new InputManager({
      now: () => clock,
      onActionBuffered: onBuffered,
    });

    input.bufferAction('ATTACK');
    expect(onBuffered).toHaveBeenCalledWith('ATTACK', 500);

    // Still valid at 140ms
    clock = 640;
    expect(input.hasBufferedAction('ATTACK')).toBe(true);
    expect(input.consumeBufferedAction('ATTACK')).toBe(true);
    // Consumed once -> cannot be consumed twice
    expect(input.consumeBufferedAction('ATTACK')).toBe(false);

    // Buffer a dodge via Shift key and let it expire past 150ms
    input.setKeyState('ShiftLeft', true, clock);
    expect(input.hasBufferedAction('DODGE', clock + INPUT_BUFFER_WINDOW_MS)).toBe(true);
    expect(input.consumeBufferedAction('DODGE', clock + INPUT_BUFFER_WINDOW_MS + 1)).toBe(false);

    input.dispose();
  });

  it('maps element switch and combat keys to their expected InputActions', () => {
    let clock = 100;
    const input = new InputManager({ now: () => clock });

    input.setKeyState('Digit1', true);
    input.setKeyState('KeyQ', true);
    input.setKeyState('KeyE', true);
    input.setKeyState('KeyF', true);
    input.setKeyState('Tab', true);

    expect(input.consumeBufferedAction('SWITCH_1')).toBe(true);
    expect(input.consumeBufferedAction('SKILL')).toBe(true);
    expect(input.consumeBufferedAction('PET')).toBe(true);
    expect(input.consumeBufferedAction('HENSHIN')).toBe(true);
    expect(input.consumeBufferedAction('LOCK_ON')).toBe(true);

    clock += 50;
    input.dispose();
  });

  it('supports zero-allocation virtual touch joystick, camera look delta, and buffered touch actions', () => {
    let clock = 200;
    const onGesture = vi.fn();
    const input = new InputManager({
      now: () => clock,
      onUserGesture: onGesture,
    });
    const move: MoveInput2D = { x: 0, z: 0 };
    const look = { dx: 0, dy: 0 };

    // Oversized diagonal joystick vector clamps cleanly to unit circle
    input.setVirtualMove(2, 2);
    const ref = input.getMoveInput(move);
    expect(ref).toBe(move);
    expect(Math.hypot(move.x, move.z)).toBeCloseTo(1, 5);
    expect(move.x).toBeCloseTo(Math.SQRT1_2, 5);
    expect(move.z).toBeCloseTo(Math.SQRT1_2, 5);

    // Clear virtual move resets cleanly
    input.clearVirtualInputs();
    input.getMoveInput(move);
    expect(move.x).toBe(0);
    expect(move.z).toBe(0);

    // Virtual look delta accumulates and resets on consume
    input.addVirtualLookDelta(12.5, -4.5);
    input.addVirtualLookDelta(2.5, 1.5);
    input.consumeLookDelta(look);
    expect(look.dx).toBeCloseTo(15, 5);
    expect(look.dy).toBeCloseTo(-3, 5);
    input.consumeLookDelta(look);
    expect(look.dx).toBe(0);
    expect(look.dy).toBe(0);

    // Touch combat action buffers within 150ms window and unlocks user gesture
    input.triggerVirtualAction('SWITCH_2', clock);
    input.triggerVirtualAction('RIDER_KICK', clock);
    expect(onGesture).toHaveBeenCalledTimes(2);
    expect(input.consumeBufferedAction('SWITCH_2', clock + 120)).toBe(true);
    expect(input.consumeBufferedAction('RIDER_KICK', clock + INPUT_BUFFER_WINDOW_MS)).toBe(true);

    input.dispose();
  });
});
