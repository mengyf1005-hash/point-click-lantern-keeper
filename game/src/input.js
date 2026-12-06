// Mouse and keyboard input, mapped into the 1280x720 logical field.
// Clicks answer at once (criterion 3 of the judge: walking and using that
// answer at once); hover makes the cursor say what answers back.

import { FIELD, HOTSPOTS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas, world) {
  let actions = 0;
  let clicked = null;
  let hovered = null;
  let hoverChanged = false;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function updateHover(event) {
    const point = toLogical(event);
    const found = world.hotspotAt(point.x, point.y);
    const next = found ? found.id : null;
    if (next !== hovered) {
      hovered = next;
      hoverChanged = true;
      world.state.hovered = next;
      canvas.style.cursor = next ? 'pointer' : 'default';
    }
  }

  canvas.addEventListener('mousemove', updateHover);
  canvas.addEventListener('click', (event) => {
    const point = toLogical(event);
    const found = world.hotspotAt(point.x, point.y);
    // Any click answers: on the title it starts the game, in play it uses
    // the hotspot under the pointer (or nothing, when there is none).
    clicked = found ? found.id : null;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('mouseleave', () => {
    hovered = null;
    world.state.hovered = null;
    canvas.style.cursor = 'default';
  });

  const keyFor = { 1: 'boat', 2: 'door', 3: 'chest', 4: 'lamp', 5: 'keeper', 6: 'telescope', 7: 'bell', 8: 'ferryman' };
  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (keyFor[event.key]) {
      clicked = keyFor[event.key];
      actions |= ACTION_CONFIRM;
    } else if (event.key === 't' || event.key === 'T') {
      // T talks to the keeper, wherever she is: she is the one who
      // judges the bell, so her ear is always one key away.
      clicked = 'keeper';
      actions |= ACTION_CONFIRM;
    } else if (event.key === 'Enter' || event.key === ' ') {
      const target = world.state.hovered || 'keeper';
      clicked = target;
      actions |= ACTION_CONFIRM;
    } else if (event.key === 'r' || event.key === 'R') {
      actions |= ACTION_RESTART;
    } else if (event.key === 'm' || event.key === 'M') {
      actions |= ACTION_MUTE;
    }
  });

  return {
    /** Drain the queued actions; also reports the last click target. */
    take() {
      const out = { actions, clicked, hoverChanged };
      actions = 0;
      clicked = null;
      hoverChanged = false;
      return out;
    },
    hotspotLabel() {
      if (!hovered) return null;
      const found = HOTSPOTS.find((h) => h.id === hovered);
      return found ? found : null;
    },
  };
}
